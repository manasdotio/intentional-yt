/**
 * StorageManager — Intentional YT v3
 */

'use strict';

var browser = globalThis.browser || globalThis.chrome;
if (typeof globalThis !== 'undefined' && !globalThis.browser && globalThis.chrome) {
  globalThis.browser = globalThis.chrome;
}


class StorageManager {
  static legacyEndScreenKeys = ['blockEndScreenVideowall', 'blockEndScreenCards', 'disableAnnotations'];

  static getActivityDate(resetHour = 4, now = Date.now()) {
    const h = (Number.isFinite(resetHour) && resetHour >= 0 && resetHour <= 23) ? resetHour : 4;
    // Compare the local clock before doing calendar arithmetic on 23/25-hour days.
    const d = new Date(now);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - Number(d.getHours() < h), 12);
  }

  static getTodayString(resetHour = 4, now = Date.now()) {
    const d = StorageManager.getActivityDate(resetHour, now);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  // Retain these defaults for existing/partial settings, backups and explicit resets.
  static getDefaultSettings() {
    return {
      extensionEnabled: true,
      snoozeUntil: null,
      focusSessionUntil: null,
      focusSessionLocked: false,
      videoSession: null,
      userLanguage: 'auto',
      themeMode: 'auto',
      appearancePreset: 'default',

      blockHomeFeed: true,
      blockChannelHome: false,
      limitHomeFeed: false,
      blockSidebar: true,
      blockRecommended: true,
      blockLiveChat: true,
      blockPlaylist: false,
      blockEndScreens: true,
      blockComments: false,
      blockMixPlaylists: true,
      blockMerch: true,
      blockVideoInfo: false,
      blockVideoButtons: false,
      blockChannelInfo: false,
      blockVideoDescription: false,
      blockIrrelevantSearchResults: true,
      blockExploreAndTrending: true,
      blockShorts: true,
      redirectShorts: true,
      homeRedirect: 'none',
      blockSubscriptionsFeed: false,
      disableAutoplay: true,
      disableHoverPreviews: false,
      fullWindowPlayer: false,

      hideThumbnails: false,
      neutralThumbnails: false,
      grayscaleMode: false,

      channelBlocklist: [],
      keywordBlocklist: [],
      channelAllowlist: [],
      keywordAllowlist: [],
      filterMode: 'blocklist',
      allowlistAction: 'hide',
      enableQuickBlock: true,

      softReminder: { enabled: false, intervalMinutes: 30 },
      dailyLimit:   { enabled: false, limitMinutes: 60, warningEnabled: true, resetHour: 4 },
      exemptStudyChannels: false,
      leisureLimitMinutes: 0,

      focusLock: {
        enabled: false,
        pin: null,
        cooldownMinutes: 10,
        unlockType: 'pin',
        phraseType: 'reflective',
        customPhrase: '',
        lockedSettings: [],
        pendingUnlock: null
      },

      scheduledBlocking: {
        enabled: false,
        schedules: []
      },

      intentGate: {
        enabled: false,
        durationSeconds: 5,
        recheckMinutes: 0,
        scope: 'tab'
      },

      stats: {
        resetId: '',
        todayWatchSeconds: 0,
        limitDismissedToday: false,
        lastStatsReset: StorageManager.getTodayString()
      }
    };
  }

  static getInitialSettings() {
    const settings = this.getDefaultSettings();
    // Start with the three core distractions hidden. Setup reflects these
    // choices; advanced restrictions remain opt-in on a fresh install.
    for (const key of Object.keys(settings)) {
      if (typeof settings[key] === 'boolean' && !['extensionEnabled', 'enableQuickBlock'].includes(key)) settings[key] = false;
    }
    settings.blockShorts = true;
    settings.blockHomeFeed = true;
    settings.blockRecommended = true;
    return settings;
  }

  static _merge(target, source) {
    const result = { ...target };
    for (const key of Object.keys(source)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      if (source[key] !== null && source[key] !== undefined &&
          typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = StorageManager._merge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }

  static _background = false;
  // Background-only, serialized with other local writes so two popups cannot
  // claim the same prompt. Kept outside settings/backups and settings resets.
  static reviewPrompt(claim = false) {
    return this._enqueue(async () => {
      const state = await browser.storage.local.get(['reviewEligibleAt', 'reviewPromptShown']);
      if (state.reviewPromptShown) return false;
      if (!Number.isFinite(state.reviewEligibleAt)) {
        await browser.storage.local.set({ reviewEligibleAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });
        return false;
      }
      if (!claim || Date.now() < state.reviewEligibleAt) return false;
      // Persist before displaying: closing the popup must not cause a repeat.
      await browser.storage.local.set({ reviewPromptShown: true });
      return true;
    });
  }
  static _writeQueue = Promise.resolve();
  static onProtectedChange = null;
  static _enqueue(fn) {
    const result = this._writeQueue.then(fn);
    this._writeQueue = result.catch(() => {});
    return result;
  }
  static async _request(command) {
    if (this._background) return this.execute(command);
    const runtime = globalThis.browser?.runtime || globalThis.chrome?.runtime || (typeof browser !== 'undefined' ? browser?.runtime : null);
    if (!runtime?.sendMessage) {
      const error = new Error('Extension context invalidated. Reload the page.');
      error.code = 'CONTEXT_INVALIDATED';
      throw error;
    }
    let response;
    try {
      response = await runtime.sendMessage({ type: 'IYT_STORAGE', command });
    } catch (e) {
      if (/Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(String(e?.stack || e?.message || e || ''))) {
        const error = new Error('Extension context invalidated. Reload the page.');
        error.code = 'CONTEXT_INVALIDATED';
        throw error;
      }
      throw e;
    }
    if (!response?.ok) {
      if (response?.code === 'LOCKED' && this.onProtectedChange) return this.onProtectedChange(command);
      const message = response?.code === 'SESSION_LOCKED' && typeof I18N !== 'undefined'
        ? I18N.getMessage('focus_session_lock_hint') : response?.error;
      const error = new Error(message || 'Extension background unavailable. Reload the page.');
      error.code = response?.code;
      throw error;
    }
    return response.settings;
  }
  static getSettings() { return this._request({ op: 'read' }); }
  static updateSetting(key, value) { return this.updateSettings({ [key]: value }); }
  static updateSettings(updates) { return this._request({ op: 'update', updates }); }
  static applyPreset(name, updates) { return this._request({ op: 'preset', name, updates }); }
  static updateNestedSetting(parentKey, childKey, value) {
    if (parentKey === 'focusLock' && childKey === 'pendingUnlock' && value === null) return this._request({ op: 'cancelUnlock' });
    return this._request({ op: 'nested', parentKey, childKey, value });
  }
  static resetDailyStats() { return this._request({ op: 'resetStats' }); }
  static resetToDefaults() { return this._request({ op: 'reset' }); }
  static importSettings(settings) {
    // Older standalone downloads used "channels" for both kinds of lists.
    if (settings?.version === 1 && typeof settings.generated === 'string') {
      const formats = new Map([
        ['Study Only YouTube Allowlist', ['channels', 'channelAllowlist', 'allowlist']],
        ['Brainrot and Drama Channel Blocklist', ['channels', 'channelBlocklist', 'blocklist']],
        ['YouTube Clickbait and Ragebait Keyword Filter', ['keywords', 'keywordBlocklist', 'blocklist']]
      ]);
      const [field, key, filterMode] = formats.get(settings.name) || [];
      if (!field || !Array.isArray(settings[field])
          || Object.keys(settings).some(k => !['name', 'version', 'generated', field].includes(k))) {
        throw new Error('Invalid list download');
      }
      return this.updateSettings(this.extractShareableSettings({ filterMode, [key]: settings[field] }));
    }
    if (settings && Object.hasOwn(settings, 'schemaVersion')) {
      if (settings.schemaVersion !== 1) throw new Error('Unsupported backup version');
      // Website downloads carry preset metadata. Only native backups replace
      // the entire configuration and reset usage.
      if (typeof settings.name === 'string' && typeof settings.exportedAt === 'string'
          && Object.keys(settings).every(k => ['schemaVersion','settings','name','exportedAt'].includes(k))) {
        return this.updateSettings(this.extractShareableSettings(settings.settings));
      }
      if (Object.keys(settings).some(k => !['schemaVersion','settings'].includes(k))) throw new Error('Unsupported backup version');
      settings = settings.settings;
    }
    return this._request({ op: 'import', settings: IYT_validate(settings, true) });
  }
  static snooze(minutes) { return this._request({ op: 'snooze', minutes }); }
  static startFocusSession(minutes, locked = false) { return this._request({ op: 'focusStart', minutes, locked }); }
  static async endFocusSession() {
    const settings = await this.getSettings();
    return this._request({ op: 'focusEnd', until: settings.focusSessionUntil });
  }
  static finishVideoNow(token) { return this._request({ op: 'videoFinishNow', token }); }
  static claimLimitWarning() { return this._request({ op: 'claimLimitWarning' }); }
  static changeList(key, value, remove = false) { return this._request({ op: 'list', key, value, remove }); }
  static clearList(key, items) { return this._request({ op: 'clearList', key, items: [...items] }); }
  static saveSchedule(schedule) { return this._request({ op: 'scheduleSave', schedule }); }
  static deleteSchedule(id) { return this._request({ op: 'scheduleDelete', id }); }
  static setScheduleEnabled(id, enabled) { return this._request({ op: 'scheduleToggle', id, enabled }); }
  static recordWatch(seconds, batchId, day, playback) {
    return this._request({ op: 'watch', seconds, batchId, day, playback });
  }
  static getFrictionPhrase(lock) {
    if (lock?.phraseType === 'stoic') {
      return "You have power over your mind, not outside events. Realize this, and you will find strength.";
    }
    if (lock?.phraseType === 'custom' && typeof lock?.customPhrase === 'string' && lock.customPhrase.trim()) {
      return lock.customPhrase.trim();
    }
    return "I am consciously choosing to break my focus and trade my goals for quick dopamine.";
  }

  static queueUnlock(command, pin, phrase, replacePending = false) {
    if (pin && typeof pin === 'object') {
      return this._request({
        op: 'queueUnlock',
        command,
        pin: pin.pin,
        phrase: pin.phrase,
        replacePending: Boolean(pin.replacePending)
      });
    }
    return this._request({ op: 'queueUnlock', command, pin, phrase, replacePending: Boolean(replacePending) });
  }

  static _mutate(current, command) {
    const next = this._merge({}, current);
    switch (command.op) {
      case 'preset':
        // Keep study and player valid for pending Focus Lock commands from older versions.
        if (!['balanced','antiShorts','study','zen','player'].includes(command.name) || !command.updates ||
            !Object.entries(command.updates).every(([key, value]) => this._presetKey(key) && typeof value === 'boolean')) throw new Error('Invalid preset');
        // Presets use the same validation and lock policy as individual changes.
      case 'update':
        if (!command.updates || typeof command.updates !== 'object' || Array.isArray(command.updates)) throw new Error('Invalid update');
        for (const [key, value] of Object.entries(command.updates)) {
          if (['stats','videoSession','focusSessionLocked','__proto__','prototype','constructor'].includes(key)) throw new Error('Invalid update key');
          if (key === 'appearancePreset' && !['default','paper','graphite','zen'].includes(value)) throw new Error('Invalid appearance preset');
          next[key] = value;
        }
        // A partial update can switch from Hidden to Neutral.
        if (command.updates.neutralThumbnails === true && !('hideThumbnails' in command.updates)) {
          next.hideThumbnails = false;
        }
        break;
      case 'nested':
        if (!['dailyLimit','softReminder','focusLock','scheduledBlocking','stats','intentGate'].includes(command.parentKey) || ['pendingUnlock','__proto__','prototype','constructor'].includes(command.childKey)) throw new Error('Invalid nested update');
        if (command.parentKey === 'stats' && command.childKey !== 'limitDismissedToday') throw new Error('Invalid stats update');
        next[command.parentKey] = { ...next[command.parentKey], [command.childKey]: command.value }; break;
      case 'clearList': {
        if (!['channelBlocklist','keywordBlocklist','channelAllowlist','keywordAllowlist'].includes(command.key)
            || !Array.isArray(command.items) || command.items.length > 1000
            || command.items.some(item => typeof item !== 'string' || item.length > 200)) throw new Error('Invalid list clear');
        const confirmed = new Set(command.items);
        next[command.key] = next[command.key].filter(item => !confirmed.has(item));
        break;
      }
      case 'list':
        if (!['channelBlocklist','keywordBlocklist','channelAllowlist','keywordAllowlist'].includes(command.key) || typeof command.value !== 'string') throw new Error('Invalid list update');
        next[command.key] = command.remove ? next[command.key].filter(x => x !== command.value) : [...new Set([...next[command.key], command.value])]; break;
      case 'resetStats': next.stats = this.getDefaultSettings().stats; break;
      case 'scheduleSave': {
        const list = next.scheduledBlocking.schedules;
        const index = list.findIndex(s => s.id === command.schedule?.id);
        next.scheduledBlocking.schedules = index < 0 ? [...list, command.schedule] : list.map((s, i) => i === index ? command.schedule : s);
        break;
      }
      case 'scheduleDelete': next.scheduledBlocking.schedules = next.scheduledBlocking.schedules.filter(s => s.id !== command.id); break;
      case 'scheduleToggle': next.scheduledBlocking.schedules = next.scheduledBlocking.schedules.map(s => s.id === command.id ? { ...s, enabled: command.enabled } : s); break;
      case 'snooze':
        if (!Number.isInteger(command.minutes) || command.minutes < 1 || command.minutes > 1440) throw new Error('Invalid snooze duration');
        next.snoozeUntil = Date.now() + command.minutes * 60000; break;
      case 'focusStart':
        if (!Number.isInteger(command.minutes) || command.minutes < 1 || command.minutes > 1440) throw new Error('Invalid focus duration');
        if (command.locked !== undefined && typeof command.locked !== 'boolean') throw new Error('Invalid session lock');
        if (current.focusSessionUntil > Date.now()) throw new Error('A focus session is already running');
        next.focusSessionUntil = Date.now() + command.minutes * 60000;
        next.focusSessionLocked = command.locked === true;
        next.extensionEnabled = true;
        next.snoozeUntil = null;
        break;
      case 'focusEnd':
        if (command.until === current.focusSessionUntil) {
          next.focusSessionUntil = null;
          next.focusSessionLocked = false;
        }
        break;
      case 'reset': return this.getDefaultSettings();
      case 'import': return IYT_validate(command.settings, true);
      default: throw new Error('Unknown settings command');
    }
    const validated = IYT_validate(next);
    validated.focusLock.pendingUnlock = current.focusLock.pendingUnlock;
    return validated;
  }

  static _presetKey(key) {
    return Object.hasOwn(this.getDefaultSettings(), key) &&
      (/^(block|disable)/.test(key) || ['limitHomeFeed','redirectShorts','hideThumbnails','neutralThumbnails','grayscaleMode','fullWindowPlayer'].includes(key));
  }

  static execute(command, context = {}) {
    return this._enqueue(async () => {
      const sessionLockedError = () => Object.assign(new Error('You cannot end a locked session early or weaken protections, even with a PIN.'), { code: 'SESSION_LOCKED' });
      if (command.op === 'analytics') {
        if (typeof IYT_Analytics === 'undefined' || typeof IYT_Analytics._executeLocal !== 'function') {
          throw new Error('Analytics unavailable');
        }
        if (command.action === 'setChannelTag' && command.payload?.tag === 'study') {
          const { settings: saved } = await browser.storage.local.get('settings');
          if (IYT_Policy.focusSessionLocked(saved) && ((saved.dailyLimit?.enabled && saved.exemptStudyChannels)
              || saved.scheduledBlocking?.enabled && saved.scheduledBlocking.schedules.some(rule => rule.enabled && rule.mode === 'study_allowlist'))) {
            throw sessionLockedError();
          }
        }
        return IYT_Analytics._executeLocal(command.action, command.payload);
      }
      const stored = await browser.storage.local.get(['settings','usage','presetUndo']);
      let checkSettings = stored.settings === undefined;
      let checkUsage = stored.usage === undefined;
      let settings;
      try { settings = IYT_validate(stored.settings === undefined ? this.getInitialSettings() : stored.settings); }
      catch (error) {
        await browser.storage.local.set({ settingsRecovery: stored.settings });
        settings = this.getDefaultSettings();
        checkSettings = true;
      }
      const pending = stored.settings?.focusLock?.pendingUnlock;
      // Retire queued preset undo without changing the user's current protections.
      if (pending?.command && pending.command.op !== 'undoPreset' && Number.isFinite(pending.unlocksAt)) settings.focusLock.pendingUnlock = pending;
      if (stored.usage?.stats) settings.stats = stored.usage.stats;
      const resetHour = settings.dailyLimit?.resetHour ?? 4;
      const today = this.getTodayString(resetHour);
      let batches = stored.usage?.batches || [];
      let warningKey = stored.usage?.warningKey || null;
      let resetDate = null;
      let watchBatch = null;
      const prior = stored.usage?.stats;
      if (settings.stats.lastStatsReset !== today) {
        settings.stats = { ...this.getDefaultSettings().stats, lastStatsReset: today };
        batches = [];
        checkUsage = true;
      }
      if (settings.snoozeUntil && settings.snoozeUntil <= Date.now()) { settings.snoozeUntil = null; checkSettings = true; }
      if (settings.focusSessionUntil <= Date.now() && (settings.focusSessionUntil !== null || settings.focusSessionLocked)) {
        settings.focusSessionUntil = null;
        settings.focusSessionLocked = false;
        checkSettings = true;
      }
      const toBreak = (when = Date.now()) => {
        if (settings.videoSession?.phase !== 'watching') return;
        settings.videoSession = { ...settings.videoSession, phase: 'break', completedAt: when, breakUntil: when + 300000 };
        checkSettings = true;
      };
      if (settings.videoSession?.phase === 'watching' && settings.videoSession.sessionDeadline <= Date.now()) toBreak(settings.videoSession.sessionDeadline);
      if (settings.videoSession?.phase === 'break' && settings.videoSession.breakUntil <= Date.now()) { settings.videoSession = null; checkSettings = true; }
      let _proPromise = null;
      const getPro = () => (_proPromise ??= typeof context.isPro === 'function'
        ? Promise.resolve(context.isPro()).then(Boolean)
        : Promise.resolve(true));
      const commitmentError = () => IYT_Policy.focusSessionLocked(settings) ? sessionLockedError()
        : Object.assign(new Error('Finish this video and take the 5-minute break before changing these protections.'), { code: 'COMMITMENT' });
      const apply = async (action, authorized = false) => {
        const isPro = await getPro();
        const next = this._mutate(settings, action);
        if (IYT_Policy.commitmentWeakens(settings, next, action.op, isPro)) throw commitmentError();
        if (!authorized && IYT_Policy.weakens(settings, next, action.op, isPro)) {
          const error = new Error('Focus Lock requires a PIN and cooldown for this change.'); error.code = 'LOCKED'; throw error;
        }
        settings = next;
        checkSettings = true;
        if (['resetStats', 'reset', 'import'].includes(action.op)) {
          settings.stats.lastStatsReset = this.getTodayString(settings.dailyLimit.resetHour);
          if (action.op === 'resetStats') {
            resetDate = settings.stats.lastStatsReset;
            settings.stats.resetId = crypto.randomUUID();
            warningKey = null;
          }
          checkUsage = true;
        } else if (action.op === 'nested' && action.parentKey === 'stats') checkUsage = true;
      };
      if (!IYT_Policy.focusSessionLocked(settings) && settings.focusLock.pendingUnlock?.unlocksAt <= Date.now()) {
        const queued = settings.focusLock.pendingUnlock.command;
        settings.focusLock.pendingUnlock = null;
        checkSettings = true;
        try { await apply(queued, true); }
        catch (error) {
          if (error.code !== 'COMMITMENT') throw error;
          await browser.storage.local.set({ videoSessionNotice: 'pending-change-cancelled' });
        }
      }
      const commit = async () => {
        const updates = {};
        // Keep a previously authorized change, but never apply it mid-lock.
        if (settings.focusSessionLocked && settings.focusLock.pendingUnlock?.unlocksAt < settings.focusSessionUntil) {
          settings.focusLock.pendingUnlock = { ...settings.focusLock.pendingUnlock, unlocksAt: settings.focusSessionUntil };
          checkSettings = true;
        }
        if (checkSettings) {
          const preferences = { ...settings }; delete preferences.stats;
          if (JSON.stringify(preferences) !== JSON.stringify(stored.settings)) updates.settings = preferences;
        }
        if (checkUsage) {
          const usage = { stats: settings.stats, batches, warningKey };
          if (JSON.stringify(usage) !== JSON.stringify(stored.usage)) updates.usage = usage;
          // Close only the actual stored day. Never fill gaps after a long absence.
          const closePrior = prior?.lastStatsReset < today && /^\d{4}-\d{2}-\d{2}$/.test(prior.lastStatsReset)
              && Number.isFinite(prior.todayWatchSeconds) && prior.todayWatchSeconds >= 0
              && (prior.todayWatchSeconds > 0 || IYT_Policy.active(stored.settings))
              && typeof IYT_Analytics !== 'undefined';
          if (closePrior || resetDate || watchBatch) {
            const { analytics = { channels: {}, dailyHistory: {} }, watchHistory } =
              await browser.storage.local.get(resetDate ? ['analytics', 'watchHistory'] : 'analytics');
            if (closePrior) IYT_Analytics.closeActivityDay(analytics, prior);
            const cleared = resetDate && typeof IYT_Analytics !== 'undefined' && IYT_Analytics.clearActivityDay(analytics, resetDate);
            if (watchBatch) IYT_Analytics.addPlayback(analytics, watchBatch);
            if (closePrior || cleared || watchBatch) updates.analytics = analytics;
            if (resetDate && watchHistory && Object.hasOwn(watchHistory, resetDate)) {
              delete watchHistory[resetDate];
              updates.watchHistory = watchHistory;
            }
          }
        }
        if (Object.keys(updates).length) await browser.storage.local.set(updates);
        if (stored.presetUndo !== undefined) await browser.storage.local.remove('presetUndo');
        if (updates.settings && (!settings.intentGate?.enabled || settings.intentGate?.scope !== 'site' || command.op === 'reset')) {
          browser?.storage?.local?.remove?.('intentSession')?.catch?.(() => {});
        }
        return settings;
      };
      if (command.op === 'videoStart') {
        if (!context.content || !Number.isInteger(context.tabId) || context.videoId !== command.videoId) throw new Error('Invalid video sender');
        const isPro = await getPro();
        if (!isPro) { const error = new Error('This feature requires Pro.'); error.code = 'PRO_REQUIRED'; throw error; }
        const unavailable = !IYT_Policy.active(settings) ? (settings.extensionEnabled === false ? 'off' : 'snooze')
          : settings.videoSession || settings.focusSessionUntil > Date.now() ? 'active_session'
          : IYT_Policy.schedules(settings, new Date(), isPro).some(r => r.mode === 'full') ? 'schedule'
          : settings.dailyLimit.enabled && (settings.stats.limitDismissedToday || settings.stats.todayWatchSeconds >= IYT_Policy.effectiveLimitMinutes(settings, isPro) * 60) ? 'budget' : null;
        if (unavailable) { const error = new Error(unavailable); error.code = unavailable; throw error; }
        if (typeof command.videoId !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(command.videoId) || typeof command.title !== 'string' || !Number.isFinite(command.duration) || command.duration <= 0 || !Number.isFinite(command.position) || command.position < 0 || command.position >= command.duration || command.live !== false) throw new Error('Invalid video metadata');
        const now = Date.now();
        settings.videoSession = { token: crypto.randomUUID(), phase: 'watching', videoId: command.videoId, title: command.title.replace(/[\u0000-\u001f]/g, '').slice(0, 200), ownerTabId: context.tabId, ownerEpoch: crypto.randomUUID(), startedAt: now, sessionDeadline: now + 86400000, completedAt: null, breakUntil: null };
        checkSettings = true;
        return commit();
      }
      if (['videoClaim','videoFinish','videoDepart'].includes(command.op)) {
        const v = settings.videoSession;
        if (!context.content || context.tabId !== v?.ownerTabId || command.token !== v?.token || v?.phase !== 'watching') {
          if (command.op === 'videoClaim') throw new Error('This is not the original video tab.');
          return commit();
        }
        if (command.op === 'videoClaim') {
          if (context.videoId !== v.videoId || command.videoId !== v.videoId) throw new Error('Invalid video claim');
          settings.videoSession = { ...v, ownerEpoch: crypto.randomUUID() };
          checkSettings = true;
        } else if (command.ownerEpoch === v.ownerEpoch) {
          if (command.op === 'videoDepart' && (context.videoId !== v.videoId || command.departed === true)) toBreak();
          else if (command.op === 'videoFinish' && command.videoId === v.videoId && command.ended === true) toBreak();
        }
        return commit();
      }
      if (command.op === 'videoFinishNow') {
        if (command.token === settings.videoSession?.token) toBreak();
        return commit();
      }
      if (command.op === 'videoAbandon') {
        if (!context.internal) throw new Error('Invalid lifecycle command');
        if (command.token === settings.videoSession?.token) toBreak();
        return commit();
      }
      if (command.op === 'read' || command.op === 'reconcile') {
        checkSettings = true;
        return commit();
      }
      if (command.op === 'claimLimitWarning') {
        const isPro = await getPro();
        const key = `${today}:${IYT_Policy.effectiveLimitMinutes(settings, isPro)}`;
        const minutes = IYT_Policy.limitWarning(settings, Date.now(), isPro);
        const claimed = minutes > 0 && warningKey !== key;
        if (claimed) { warningKey = key; checkUsage = true; }
        await commit();
        return { claimed, minutes };
      }
      if (command.op === 'watch') {
        if (!Number.isFinite(command.seconds) || command.seconds <= 0 || command.seconds > 3600 || typeof command.batchId !== 'string' || command.batchId.length > 100) throw new Error('Invalid watch batch');
        const playback = command.playback;
        const current = !playback || (playback.resetId ?? '') === (settings.stats.resetId ?? '');
        if (current && command.day === today && !batches.includes(command.batchId)) {
          if (playback && typeof IYT_Analytics !== 'undefined') {
            watchBatch = { ...playback, seconds: command.seconds, dateStr: today };
          }
          if (playback?.exempt !== true) settings.stats.todayWatchSeconds += command.seconds;
          batches = [...batches.slice(-99), command.batchId];
          checkUsage = true;
        }
        return commit();
      }
      if (command.op === 'cancelUnlock') { settings.focusLock.pendingUnlock = null; checkSettings = true; return commit(); }
      if (command.op === 'queueUnlock') {
        if (IYT_Policy.focusSessionLocked(settings)) throw sessionLockedError();
        const isPro = await getPro();
        const lock = settings.focusLock;
        if (!lock.enabled) throw new Error('Focus Lock is not active');
        if (lock.pendingUnlock && !command.replacePending) throw new Error('An unlock is already pending');

        const unlockType = IYT_Policy.effectiveUnlockType(settings, isPro);
        if (unlockType === 'strict') {
          const hasActiveRestriction = (settings.focusSessionUntil && settings.focusSessionUntil > Date.now()) ||
            IYT_Policy.schedules(settings, new Date(), isPro).length > 0 ||
            (settings.dailyLimit.enabled && settings.stats.todayWatchSeconds >= IYT_Policy.effectiveLimitMinutes(settings, isPro) * 60);

          if (hasActiveRestriction) {
            const error = new Error('Strict Commitment is active: Early unlocking is strictly forbidden until your active session or schedule ends.');
            error.code = 'STRICT_COMMITMENT';
            throw error;
          }
        }

        const requiresPin = unlockType !== 'phrase';
        const requiresPhrase = unlockType === 'phrase' || unlockType === 'both';

        if (requiresPin) {
          if (!lock.pin) throw new Error('Focus Lock PIN is not configured');
          if (typeof command.pin !== 'string' || !/^\d{4}$/.test(command.pin)) throw new Error('Invalid PIN');
          const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(command.pin));
          const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
          if (hex !== lock.pin) throw new Error('Incorrect PIN');
        }

        if (requiresPhrase) {
          const expectedPhrase = StorageManager.getFrictionPhrase(lock);
          if (typeof command.phrase !== 'string' || command.phrase.trim() !== expectedPhrase.trim()) {
            throw new Error('Friction commitment phrase does not match');
          }
        }

        let requested = command.command;
        // Older popups send a single empty-list update. Freeze its scope at authorization.
        if (requested.op === 'update' && Object.keys(requested.updates || {}).length === 1) {
          const [key] = Object.keys(requested.updates);
          if (['channelBlocklist','keywordBlocklist','channelAllowlist','keywordAllowlist'].includes(key)
              && Array.isArray(requested.updates[key]) && !requested.updates[key].length) {
            requested = { op: 'clearList', key, items: [...settings[key]] };
          }
        }
        const proposed = this._mutate(settings, requested);
        if (IYT_Policy.commitmentWeakens(settings, proposed, requested.op, isPro)) throw commitmentError();
        const now = Date.now();
        settings.focusLock.pendingUnlock = { command: requested, requestedAt: now, unlocksAt: now + lock.cooldownMinutes * 60000 };
        checkSettings = true;
        return commit();
      }
      if (command.op === 'update' && command.updates?.appearancePreset && command.updates.appearancePreset !== 'default') {
        if (!await getPro()) {
          const error = new Error('This feature requires Pro.'); error.code = 'PRO_REQUIRED'; throw error;
        }
      }
      try { await apply(command); }
      catch (error) { await commit(); throw error; }
      return commit();
    });
  }
  static extractShareableSettings(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Error('Invalid preset settings');
    const keys = [
      'blockHomeFeed', 'blockChannelHome', 'limitHomeFeed', 'homeRedirect', 'blockSidebar',
      'blockRecommended', 'blockLiveChat', 'blockPlaylist', 'blockEndScreens', 'blockComments',
      'blockMixPlaylists', 'blockMerch', 'blockVideoInfo', 'blockVideoButtons', 'blockChannelInfo',
      'blockVideoDescription', 'blockIrrelevantSearchResults', 'blockExploreAndTrending',
      'blockShorts', 'redirectShorts', 'blockSubscriptionsFeed', 'disableAutoplay',
      'disableHoverPreviews', 'fullWindowPlayer', 'hideThumbnails', 'neutralThumbnails',
      'grayscaleMode', 'filterMode', 'allowlistAction', 'channelBlocklist', 'keywordBlocklist',
      'channelAllowlist', 'keywordAllowlist'
    ];
    // A shared preset is a patch. Validate the supplied fields without importing
    // defaults for missing keys or exposing private settings in exported codes.
    const fields = keys.filter(key => Object.hasOwn(s, key));
    const legacy = this.legacyEndScreenKeys.filter(key => Object.hasOwn(s, key));
    if (!fields.length && !legacy.length) throw new Error('No shareable settings in preset');
    const validated = IYT_validate(Object.fromEntries([...fields, ...legacy].map(key => [key, s[key]])));
    if (legacy.length && !fields.includes('blockEndScreens')) fields.push('blockEndScreens');
    return Object.fromEntries(fields.map(key => [key, validated[key]]));
  }

  static async exportShareableSetup(name = 'My Intentional YT Setup') {
    const s = await this.getSettings();
    const payload = {
      v: 1,
      name: String(name || 'Custom Setup').slice(0, 50),
      created: Date.now(),
      settings: this.extractShareableSettings(s)
    };
    const jsonStr = JSON.stringify(payload);
    let code;
    if (typeof btoa === 'function') {
      code = btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode('0x' + p1)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } else {
      code = Buffer.from(jsonStr, 'utf8').toString('base64url');
    }
    const url = `https://www.intentionalyt.me/setup#s=${code}`;
    return { code, url, payload };
  }

  static decodeShareableSetup(codeOrUrl) {
    if (!codeOrUrl || typeof codeOrUrl !== 'string') {
      throw new Error('Please enter a share link or preset code');
    }
    let code = codeOrUrl.trim();
    if (code.includes('#s=')) code = code.split('#s=')[1];
    else if (code.includes('#p=')) code = code.split('#p=')[1];
    else if (code.includes('s=')) code = code.split('s=')[1];
    code = code.split('&')[0].trim();

    let jsonStr;
    try {
      if (typeof atob === 'function') {
        const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
        const padded = b64.padEnd(b64.length + (4 - (b64.length % 4)) % 4, '=');
        jsonStr = decodeURIComponent(Array.prototype.map.call(atob(padded), c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
      } else {
        jsonStr = Buffer.from(code, 'base64url').toString('utf8');
      }
    } catch (_) {
      throw new Error('Invalid or corrupted setup code');
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (_) {
      throw new Error('Unable to read setup data');
    }

    if (!parsed || parsed.v !== 1 || !parsed.settings || typeof parsed.settings !== 'object') {
      throw new Error('Unrecognized preset format');
    }
    return parsed;
  }

  static async importShareableSetup(codeOrUrl) {
    const parsed = this.decodeShareableSetup(codeOrUrl);
    const cleanSettings = this.extractShareableSettings(parsed.settings);
    const updated = await this.updateSettings(cleanSettings);
    return { name: parsed.name, settings: updated };
  }

}
globalThis.StorageManager = StorageManager;
