/** Validate backups and settings before committing any mutation. */
'use strict';
globalThis.IYT_validate = function (input, portable = false) {
  const defaults = StorageManager.getDefaultSettings();
  const fail = path => { throw new Error(`Invalid setting: ${path}`); };
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  if (!object(input)) fail('settings');
  // The worker validates and restores pending commands separately. A clear
  // snapshot can duplicate an entire list and is not part of the preferences.
  if (!portable && input.focusLock?.pendingUnlock?.command?.op === 'clearList') {
    input = { ...input, focusLock: { ...input.focusLock, pendingUnlock: null } };
  }
  if (JSON.stringify(input).length > 250000) fail('file too large');
  const visit = (value, template, path = '') => {
    if (!object(value)) fail(path);
    const result = { ...template };
    const legacyEndScreens = StorageManager.legacyEndScreenKeys;
    if (!path && !Object.hasOwn(value, 'blockEndScreens')) {
      const present = legacyEndScreens.filter(key => Object.hasOwn(value, key));
      if (present.length) result.blockEndScreens = present.some(key => value[key] === true);
    }
    for (const [key, v] of Object.entries(value)) {
      const name = path ? `${path}.${key}` : key;
      if (key === 'syncEnabled') continue;
      if (!path && legacyEndScreens.includes(key)) {
        if (typeof v !== 'boolean') fail(name);
        continue;
      }
      if (!Object.hasOwn(template, key) || ['__proto__','constructor','prototype'].includes(key)) fail(name);
      const d = template[key];
      if (name === 'focusLock.pendingUnlock') { result[key] = null; continue; }
      if (name === 'videoSession') {
        if (v === null) { result[key] = null; continue; }
        const fields = ['token','phase','videoId','title','ownerTabId','ownerEpoch','startedAt','sessionDeadline','completedAt','breakUntil'];
        if (!object(v) || Object.keys(v).length !== fields.length || fields.some(k => !Object.hasOwn(v, k)) || Object.keys(v).some(k => !fields.includes(k))) fail(name);
        if (![v.token, v.ownerEpoch].every(t => typeof t === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(t))) fail(name);
        if (!/^[a-zA-Z0-9_-]{11}$/.test(v.videoId) || typeof v.videoId !== 'string' || typeof v.title !== 'string' || v.title.length > 200 || /[\u0000-\u001f]/.test(v.title)) fail(name);
        if (!Number.isInteger(v.ownerTabId) || v.ownerTabId < 0 || !Number.isSafeInteger(v.startedAt) || v.startedAt < 0 || v.sessionDeadline !== v.startedAt + 86400000) fail(name);
        if (v.phase === 'watching') {
          if (v.completedAt !== null || v.breakUntil !== null) fail(name);
        } else if (v.phase === 'break') {
          if (!Number.isSafeInteger(v.completedAt) || v.completedAt < v.startedAt || v.breakUntil !== v.completedAt + 300000) fail(name);
        } else fail(name);
        result[key] = { ...v }; continue;
      }
      if (name === 'snoozeUntil' || name === 'focusSessionUntil') {
        if (v !== null && (!Number.isFinite(v) || v < 0)) fail(name);
      } else if (name === 'focusLock.pin') {
        if (v !== null && (typeof v !== 'string' || !/^[a-f0-9]{64}$/.test(v))) fail(name);
      } else if (name === 'focusLock.unlockType') {
        if (!['pin', 'phrase', 'both', 'strict'].includes(v)) fail(name);
      } else if (name === 'focusLock.phraseType') {
        if (!['reflective', 'stoic', 'custom'].includes(v)) fail(name);
      } else if (name === 'focusLock.customPhrase') {
        if (typeof v !== 'string' || v.length > 200) fail(name);
        result[key] = v; continue;
      } else if (Array.isArray(d)) {
        if (!Array.isArray(v) || v.length > (key === 'schedules' ? 100 : 1000)) fail(name);
        if (key === 'schedules') {
          const ids = new Set();
          for (const schedule of v) {
            if (!object(schedule) || Object.keys(schedule).some(k => !['id','label','enabled','days','startTime','endTime','mode'].includes(k))) fail(name);
            if (typeof schedule.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(schedule.id) || ids.has(schedule.id)) fail(`${name}.id`);
            ids.add(schedule.id);
            if (typeof schedule.label !== 'string' || schedule.label.length > 200 || typeof schedule.enabled !== 'boolean') fail(name);
            if (!Array.isArray(schedule.days) || !schedule.days.length || schedule.days.length > 7 || schedule.days.some(day => !Number.isInteger(day) || day < 0 || day > 6)) fail(`${name}.days`);
            if (![schedule.startTime, schedule.endTime].every(t => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) fail(`${name}.time`);
            if (!['full','strict','study_allowlist'].includes(schedule.mode)) fail(`${name}.mode`);
          }
        } else if (v.some(x => typeof x !== 'string' || !x.trim() || x.length > 200)) fail(name);
        else if (['channelBlocklist', 'keywordBlocklist', 'channelAllowlist', 'keywordAllowlist'].includes(key)) {
          result[key] = [...new Set(v.map(x => x.trim()))];
          continue;
        }
      } else if (object(d)) {
        result[key] = visit(v, d, name); continue;
      } else if (typeof d === 'boolean') {
        if (typeof v !== 'boolean') fail(name);
      } else if (typeof d === 'number') {
        if (!Number.isFinite(v) || v < 0) fail(name);
        if (name === 'dailyLimit.resetHour') {
          if (!Number.isInteger(v) || v < 0 || v > 23) fail(name);
        } else if (name === 'intentGate.durationSeconds') {
          if (!Number.isInteger(v) || v < 0 || v > 60) fail(name);
        } else if (name === 'intentGate.recheckMinutes' || name === 'leisureLimitMinutes') {
          if (!Number.isInteger(v) || v < 0 || v > 1440) fail(name);
        } else {
          if (name !== 'stats.todayWatchSeconds' && (!Number.isInteger(v) || v < 1 || v > 1440)) fail(name);
          if (name === 'stats.todayWatchSeconds' && v > 8640000) fail(name);
        }
      } else if (name === 'intentGate.scope') {
        if (!['tab', 'site'].includes(v)) fail(name);
      } else if (typeof v !== 'string' || v.length > 100) fail(name);
      result[key] = v;
    }
    return result;
  };
  const result = visit(input, defaults);
  // Older setups allowed both flags. Hidden already took visual precedence.
  if (result.hideThumbnails) result.neutralThumbnails = false;
  if (!['auto','light','dark'].includes(result.themeMode)) fail('themeMode');
  if (!['default','paper','graphite','zen'].includes(result.appearancePreset)) fail('appearancePreset');
  if (!['none','subscriptions','watchLater','history'].includes(result.homeRedirect)) fail('homeRedirect');
  if (!['blocklist','allowlist'].includes(result.filterMode)) fail('filterMode');
  // Migrate legacy 'dim' allowlist configs/backups cleanly to 'hide'.
  if (result.allowlistAction === 'dim') result.allowlistAction = 'hide';
  if (result.allowlistAction !== 'hide') fail('allowlistAction');
  if (!['auto','id','cs','de','el','en','es','fr','it','nl','pl','pt_BR','ro','sv','vi','tr','ru','uk','he','ar','hi','bn','th','ja','zh_CN','zh_TW','ko'].includes(result.userLanguage)) fail('userLanguage');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result.stats.lastStatsReset)) fail('stats.lastStatsReset');
  if (portable) {
    result.focusLock = { ...defaults.focusLock };
    result.stats = { ...defaults.stats };
    result.snoozeUntil = null;
    result.focusSessionUntil = null;
    result.focusSessionLocked = false;
    result.videoSession = null;
  }
  return result;
};
