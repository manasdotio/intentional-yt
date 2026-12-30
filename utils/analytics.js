/**
 * analytics.js — Intentional YT Pro Analytics Engine
 * Per-channel watch tracking, 7-day rolling history, focus streaks.
 * Zero external dependencies. All data stays in chrome.storage.local.
 *
 * Storage layout (key: 'analytics'):
 * {
 *   channels: { [channelId]: { name: string, seconds: number, lastSeen: string } },
 *   dailyHistory: { [dateStr]: { totalSeconds: number, budgetSeconds?: number, channels: { [channelId]: number } } },
 *   streaks: { focusStreak: number, lastFocusDay: string, longestStreak: number }
 * }
 *
 * Streaks use completed local days with recorded usage under the limit (default 30 min).
 */

'use strict';

var browser = globalThis.browser || globalThis.chrome;

const IYT_Analytics = (() => {
  const STORAGE_KEY = 'analytics';
  const MAX_HISTORY_DAYS = 30;
  const MAX_CHANNELS = 500;
  // A focus day is any day where total watch was under this many minutes.
  const FOCUS_DAY_THRESHOLD_MIN = 30;
  let _localQueue = Promise.resolve();

  function _dateKeyDaysAgo(daysAgo = 0, resetHour = 4, now = Date.now()) {
    const d = StorageManager.getActivityDate(resetHour, now);
    d.setDate(d.getDate() - daysAgo);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      dayIndex: d.getDay()
    };
  }

  function pruneHistory(history) {
    // Keep room for today's unfinished entry and 30 completed days.
    const keys = Object.keys(history).sort();
    for (const key of keys.slice(0, Math.max(0, keys.length - MAX_HISTORY_DAYS - 1))) delete history[key];
  }

  // Called by the serialized daily reset so the finished day and fresh budget
  // are saved together, even if the Stats tab was never opened.
  function closeActivityDay(data, stats) {
    const { lastStatsReset: key, todayWatchSeconds: seconds } = stats;
    const history = data.dailyHistory ??= {};
    const day = history[key] ??= { totalSeconds: 0, channels: {}, hours: {} };
    day.totalSeconds = Math.max(day.totalSeconds || 0, seconds);
    day.budgetSeconds = seconds;
    pruneHistory(history);
  }

  function focusDayStatus(day, thresholdMinutes) {
    // A zero from opening Stats in older versions was only a placeholder.
    // A closed budget can legitimately be zero, including exempt study time.
    const seconds = day?.budgetSeconds ?? (day?.totalSeconds > 0 ? day.totalSeconds : null);
    if (!Number.isFinite(seconds) || seconds < 0) return null;
    return seconds < thresholdMinutes * 60;
  }

  function calculateStreaks(history, resetHour, focusThresholdMin) {
    const threshold = Number.isFinite(focusThresholdMin) && focusThresholdMin > 0
      ? focusThresholdMin : FOCUS_DAY_THRESHOLD_MIN;
    const now = Date.now();
    let focusStreak = 0, longestStreak = 0, lastFocusDay = '';
    // Rebuild both values so an inflated best from older versions is repaired.
    for (let i = MAX_HISTORY_DAYS; i >= 1; i--) {
      const { key } = _dateKeyDaysAgo(i, resetHour, now);
      if (focusDayStatus(history?.[key], threshold)) {
        focusStreak++;
        longestStreak = Math.max(longestStreak, focusStreak);
        lastFocusDay = key;
      } else {
        focusStreak = 0;
      }
    }
    return { focusStreak, longestStreak, lastFocusDay };
  }

  /** Read the analytics object from storage. Returns a safe default if missing. */
  async function _read() {
    try {
      const stored = await browser.storage.local.get(STORAGE_KEY);
      const a = stored?.[STORAGE_KEY];
      if (a && typeof a === 'object') return a;
    } catch (_) {}
    return { channels: {}, dailyHistory: {}, streaks: { focusStreak: 0, lastFocusDay: '', longestStreak: 0 } };
  }

  /** Persist the analytics object. */
  async function _write(data) {
    await browser.storage.local.set({ [STORAGE_KEY]: data });
  }

  function _enqueueLocal(fn) {
    const next = _localQueue.then(fn);
    _localQueue = next.catch(() => {});
    return next;
  }

  async function _executeLocal(action, payload = {}) {
    switch (action) {
      case 'recordChannelWatch': {
        const { seconds, channelId, channelName, dateStr, hour } = payload;
        if (!Number.isFinite(seconds) || seconds <= 0) return null;
        if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;

        const id = sanitiseChannelId(channelId);
        const name = sanitiseName(channelName);
        const data = await _read();

        if (!data.channels[id]) data.channels[id] = { name, seconds: 0, lastSeen: dateStr, tag: 'unassigned' };
        data.channels[id].seconds += seconds;
        data.channels[id].lastSeen = dateStr;
        if (name && name !== 'Unknown') data.channels[id].name = name;
        if (!data.channels[id].tag) data.channels[id].tag = 'unassigned';

        const channelEntries = Object.entries(data.channels);
        if (channelEntries.length > MAX_CHANNELS) {
          const sorted = channelEntries.sort((a, b) => {
            const aTagged = a[1].tag === 'study' || a[1].tag === 'leisure' ? 1 : 0;
            const bTagged = b[1].tag === 'study' || b[1].tag === 'leisure' ? 1 : 0;
            if (aTagged !== bTagged) return bTagged - aTagged;
            return b[1].seconds - a[1].seconds;
          });
          data.channels = Object.fromEntries(sorted.slice(0, MAX_CHANNELS));
        }

        if (!data.dailyHistory[dateStr]) data.dailyHistory[dateStr] = { totalSeconds: 0, channels: {}, hours: {} };
        if (!data.dailyHistory[dateStr].hours) data.dailyHistory[dateStr].hours = {};
        data.dailyHistory[dateStr].totalSeconds += seconds;
        if (!data.dailyHistory[dateStr].channels[id]) data.dailyHistory[dateStr].channels[id] = 0;
        data.dailyHistory[dateStr].channels[id] += seconds;

        const h = (Number.isInteger(hour) && hour >= 0 && hour <= 23) ? hour : new Date().getHours();
        data.dailyHistory[dateStr].hours[h] = (data.dailyHistory[dateStr].hours[h] || 0) + seconds;

        pruneHistory(data.dailyHistory);

        await _write(data);
        return true;
      }
      case 'updateStreaks': {
        const { resetHour = 4, focusThresholdMin = FOCUS_DAY_THRESHOLD_MIN } = payload;
        const data = await _read();
        const streaks = calculateStreaks(data.dailyHistory, resetHour, focusThresholdMin);
        if (Object.keys(streaks).some(key => data.streaks?.[key] !== streaks[key])) {
          data.streaks = streaks;
          await _write(data);
        }
        return streaks;
      }
      case 'setChannelTag': {
        const { channelId, tag, channelName } = payload;
        const id = sanitiseChannelId(channelId);
        const validTags = ['study', 'leisure', 'unassigned'];
        const safeTag = validTags.includes(tag) ? tag : 'unassigned';
        const displayName = (typeof channelName === 'string' && channelName.trim())
          ? sanitiseName(channelName)
          : id;
        const data = await _read();
        if (!data.channels[id]) {
          data.channels[id] = { name: displayName, seconds: 0, lastSeen: '', tag: safeTag };
        } else {
          data.channels[id].tag = safeTag;
          if (displayName && (!data.channels[id].name || data.channels[id].name === id || data.channels[id].name === 'Unknown')) {
            data.channels[id].name = displayName;
          }
        }
        await _write(data);
        return { id, name: data.channels[id].name, tag: safeTag };
      }
      case 'syncTodayTotal': {
        const { todaySeconds, dateStr } = payload;
        if (!Number.isFinite(todaySeconds) || todaySeconds <= 0) return null;
        if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
        const data = await _read();
        if (!data.dailyHistory[dateStr]) data.dailyHistory[dateStr] = { totalSeconds: 0, channels: {}, hours: {} };
        if (data.dailyHistory[dateStr].totalSeconds >= todaySeconds) return true;
        data.dailyHistory[dateStr].totalSeconds = todaySeconds;
        pruneHistory(data.dailyHistory);
        await _write(data);
        return true;
      }
      case 'reset':
        await browser.storage.local.remove(STORAGE_KEY);
        return true;
      default:
        throw new Error(`Unknown analytics action: ${action}`);
    }
  }

  async function _dispatchWrite(action, payload) {
    if (typeof StorageManager !== 'undefined' && !StorageManager._background && globalThis.browser?.runtime?.sendMessage) {
      try {
        return await StorageManager._request({ op: 'analytics', action, payload });
      } catch (err) {
        if (err?.code === 'CONTEXT_INVALIDATED') throw err;
      }
    }
    if (typeof StorageManager !== 'undefined' && typeof StorageManager._enqueue === 'function' && StorageManager._background) {
      return StorageManager._enqueue(() => _executeLocal(action, payload));
    }
    return _enqueueLocal(() => _executeLocal(action, payload));
  }

  /**
   * Record watch seconds for a channel on a given day.
   * Called by timerToast when flushing a batch.
   */
  async function recordChannelWatch(seconds, channelId, channelName, dateStr, hour = null) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
    return _dispatchWrite('recordChannelWatch', { seconds, channelId, channelName, dateStr, hour });
  }

  /**
   * Recompute and persist focus streaks based on the current daily history.
   */
  async function updateStreaks(resetHour = 4, focusThresholdMin = FOCUS_DAY_THRESHOLD_MIN) {
    return _dispatchWrite('updateStreaks', { resetHour, focusThresholdMin });
  }

  /**
   * Get the top N channels by total seconds over the last `days` days.
   * Returns [{ id, name, seconds, tag, pct }] sorted descending.
   */
  async function getTopChannels(days = 7, topN = 5, resetHour = 4) {
    const data = await _read();
    const cutoffStr = _dateKeyDaysAgo(days - 1, resetHour).key;

    // Accumulate channel seconds for the window
    const totals = {};
    let grandTotal = 0;
    for (const [dateStr, dayData] of Object.entries(data.dailyHistory)) {
      if (dateStr < cutoffStr) continue;
      for (const [chId, secs] of Object.entries(dayData.channels || {})) {
        totals[chId] = (totals[chId] || 0) + secs;
        grandTotal += secs;
      }
    }

    const sorted = Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([id, seconds]) => ({
        id,
        name: data.channels[id]?.name || id,
        seconds,
        tag: data.channels[id]?.tag || 'unassigned',
        pct: grandTotal > 0 ? Math.round((seconds / grandTotal) * 100) : 0
      }));

    return { channels: sorted, grandTotalSeconds: grandTotal };
  }

  /**
   * Assign a tag ('study' | 'leisure' | 'unassigned') to a channel.
   */
  async function setChannelTag(channelId, tag, channelName = null) {
    return _dispatchWrite('setChannelTag', { channelId, tag, channelName });
  }

  /**
   * Return all channels tagged as 'study' or 'leisure', sorted with Study first.
   */
  async function getTaggedChannels() {
    const data = await _read();
    return Object.entries(data.channels || {})
      .filter(([, ch]) => ch?.tag === 'study' || ch?.tag === 'leisure')
      .map(([id, ch]) => ({
        id,
        name: ch.name || id,
        seconds: ch.seconds || 0,
        tag: ch.tag
      }))
      .sort((a, b) => {
        if (a.tag !== b.tag) return a.tag === 'study' ? -1 : 1;
        return String(a.name).localeCompare(String(b.name));
      });
  }

  /**
   * Compute learning share (0-100%) and watch breakdown.
   * Study / (Study + Leisure); uncategorized time is separate.
   */
  async function getFocusScore(days = 1, targetDateStr = null, resetHour = 4) {
    const data = await _read();
    let studySeconds = 0;
    let leisureSeconds = 0;
    let unassignedSeconds = 0;

    let dateKeys = [];
    if (days === 1) {
      const today = targetDateStr || StorageManager.getTodayString(resetHour);
      dateKeys = [today];
    } else {
      const cutoffStr = _dateKeyDaysAgo(days - 1, resetHour).key;
      dateKeys = Object.keys(data.dailyHistory).filter(d => d >= cutoffStr);
    }

    for (const dKey of dateKeys) {
      const dayData = data.dailyHistory[dKey];
      if (!dayData || !dayData.channels) continue;
      for (const [chId, secs] of Object.entries(dayData.channels)) {
        const tag = data.channels[chId]?.tag || 'unassigned';
        if (tag === 'study') {
          studySeconds += secs;
        } else if (tag === 'leisure') {
          leisureSeconds += secs;
        } else {
          unassignedSeconds += secs;
        }
      }
    }

    const taggedTotal = studySeconds + leisureSeconds;
    const score = taggedTotal > 0 ? Math.round((studySeconds / taggedTotal) * 100) : null;
    const totalSeconds = studySeconds + leisureSeconds + unassignedSeconds;

    return {
      score,
      studySeconds,
      leisureSeconds,
      unassignedSeconds,
      totalSeconds,
      studyMinutes: Math.round(studySeconds / 60),
      leisureMinutes: Math.round(leisureSeconds / 60),
      totalMinutes: Math.round(totalSeconds / 60)
    };
  }

  /**
   * Get summed playback by hour of day over the last `days` days.
   * Identifies the busiest adjacent two-hour viewing window, not attention or vulnerability.
   */
  async function getHourlyDistribution(days = 7, resetHour = 4) {
    const data = await _read();
    const cutoffStr = _dateKeyDaysAgo(days - 1, resetHour).key;

    const hourlyTotals = new Array(24).fill(0);
    for (const [dKey, dayData] of Object.entries(data.dailyHistory)) {
      if (dKey < cutoffStr || !dayData.hours) continue;
      for (const [hStr, secs] of Object.entries(dayData.hours)) {
        const h = parseInt(hStr, 10);
        if (Number.isInteger(h) && h >= 0 && h < 24) {
          hourlyTotals[h] += secs;
        }
      }
    }

    // Find peak 2-hour window
    let maxSecs = 0;
    let peakStart = 23; // default late night
    for (let h = 0; h < 24; h++) {
      const windowSecs = hourlyTotals[h] + hourlyTotals[(h + 1) % 24];
      if (windowSecs > maxSecs) {
        maxSecs = windowSecs;
        peakStart = h;
      }
    }
    const peakEnd = (peakStart + 2) % 24;

    const fmtHour = (h) => {
      if (h === 0) return '12 AM';
      if (h === 12) return '12 PM';
      return h < 12 ? `${h} AM` : `${h - 12} PM`;
    };

    const hours = hourlyTotals.map((secs, h) => ({
      hour: h,
      label: fmtHour(h),
      seconds: secs,
      minutes: Math.round(secs / 60),
      isPeak: maxSecs > 0 && (h === peakStart || h === (peakStart + 1) % 24)
    }));

    return {
      hours,
      peakWindow: {
        startHour: peakStart,
        endHour: peakEnd,
        startStr: String(peakStart).padStart(2, '0') + ':00',
        endStr: String(peakEnd).padStart(2, '0') + ':00',
        label: `${fmtHour(peakStart)} – ${fmtHour(peakEnd)}`,
        totalMinutes: Math.round(maxSecs / 60),
        hasData: maxSecs > 0
      }
    };
  }

  /**
   * Export watch data to CSV or JSON format.
   */
  async function exportWatchData(format = 'csv') {
    const data = await _read();
    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    }

    const rows = ['Date,Total_Minutes,Study_Minutes,Leisure_Minutes,Unassigned_Minutes,Focus_Score_Pct'];
    const sortedDays = Object.keys(data.dailyHistory).sort();
    for (const dKey of sortedDays) {
      const day = data.dailyHistory[dKey];
      let studySec = 0;
      let leisureSec = 0;
      let unassignedSec = 0;
      for (const [chId, secs] of Object.entries(day.channels || {})) {
        const tag = data.channels[chId]?.tag || 'unassigned';
        if (tag === 'study') studySec += secs;
        else if (tag === 'leisure') leisureSec += secs;
        else unassignedSec += secs;
      }
      const tagged = studySec + leisureSec;
      const score = tagged > 0 ? Math.round((studySec / tagged) * 100) : '';
      rows.push(`${dKey},${Math.round((day.totalSeconds || 0)/60)},${Math.round(studySec/60)},${Math.round(leisureSec/60)},${Math.round(unassignedSec/60)},${score}`);
    }

    rows.push('');
    rows.push('Channel_ID,Channel_Name,Tag,Total_Minutes,Last_Seen');
    const sortedChannels = Object.entries(data.channels).sort((a, b) => b[1].seconds - a[1].seconds);
    for (const [id, ch] of sortedChannels) {
      const name = (ch.name || 'Unknown').replace(/"/g, '""');
      rows.push(`"${id}","${name}",${ch.tag || 'unassigned'},${Math.round((ch.seconds || 0)/60)},${ch.lastSeen || ''}`);
    }

    return rows.join('\n');
  }

  /**
   * Get the 7-day daily history array suitable for rendering a bar chart.
   * Returns [{ dateStr, dayName, minutes, isToday }] for the past 7 days.
   */
  async function getDailyHistory(days = 7, resetHour = 4) {
    const data = await _read();
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const { key, dayIndex } = _dateKeyDaysAgo(i, resetHour);
      const seconds = data.dailyHistory[key]?.totalSeconds || 0;
      result.push({
        dateStr: key,
        dayName: dayNames[dayIndex],
        minutes: Math.round(seconds / 60),
        isToday: i === 0
      });
    }
    return result;
  }

  /**
   * Compute 7-day vs previous 7-day comparison and 30-day rolling summary.
   * Strictly derived from local dailyHistory & channel tags.
   */
  async function getProgressReport(resetHour = 4) {
    const data = await _read();
    const thisWeekKeys = new Set();
    const lastWeekKeys = new Set();
    const monthKeys = new Set();
    for (let i = 0; i < 30; i++) {
      const k = _dateKeyDaysAgo(i, resetHour).key;
      monthKeys.add(k);
      if (i < 7) thisWeekKeys.add(k);
      else if (i < 14) lastWeekKeys.add(k);
    }

    let thisWeekSeconds = 0;
    let lastWeekSeconds = 0;
    let thisWeekStudySeconds = 0;
    let thisWeekLeisureSeconds = 0;
    let thisWeekUnassignedSeconds = 0;
    let monthTotalSeconds = 0;
    let monthDaysTracked = 0;
    let lastWeekDaysTracked = 0;

    for (const [dKey, dayData] of Object.entries(data.dailyHistory || {})) {
      if (!dayData || !monthKeys.has(dKey)) continue;
      const total = dayData.totalSeconds || 0;
      monthTotalSeconds += total;
      if (total > 0) monthDaysTracked++;

      if (thisWeekKeys.has(dKey)) {
        thisWeekSeconds += total;
        for (const [chId, secs] of Object.entries(dayData.channels || {})) {
          const tag = data.channels?.[chId]?.tag || 'unassigned';
          if (tag === 'study') thisWeekStudySeconds += secs;
          else if (tag === 'leisure') thisWeekLeisureSeconds += secs;
          else thisWeekUnassignedSeconds += secs;
        }
      } else if (lastWeekKeys.has(dKey)) {
        lastWeekSeconds += total;
        if (total > 0) lastWeekDaysTracked++;
      }
    }

    const weekDeltaPct = (lastWeekSeconds >= 60 && lastWeekDaysTracked > 0)
      ? Math.round(((thisWeekSeconds - lastWeekSeconds) / lastWeekSeconds) * 100)
      : null;

    return {
      thisWeekSeconds,
      lastWeekSeconds,
      weekDeltaPct,
      thisWeekStudySeconds,
      thisWeekLeisureSeconds,
      thisWeekUnassignedSeconds,
      monthTotalSeconds,
      monthDaysTracked,
      monthDailyAvgMinutes: Math.round(monthTotalSeconds / 60 / Math.max(1, monthDaysTracked))
    };
  }

  /** Get the stored tag ('study' | 'leisure' | 'unassigned') for a channel ID or name fallback. */
  async function getChannelTag(channelId, channelName = null) {
    const id = sanitiseChannelId(channelId);
    const data = await _read();
    const directTag = data.channels?.[id]?.tag;
    if (directTag && directTag !== 'unassigned') return directTag;
    const idLower = id.toLowerCase();
    const cleanName = typeof channelName === 'string' ? channelName.trim().toLowerCase() : '';
    for (const [storedId, ch] of Object.entries(data.channels || {})) {
      if (!ch?.tag || ch.tag === 'unassigned') continue;
      if (storedId.toLowerCase() === idLower) return ch.tag;
      if (cleanName && cleanName !== 'unknown'
        && ((typeof ch.name === 'string' && ch.name.trim().toLowerCase() === cleanName) || storedId.toLowerCase() === cleanName)) {
        return ch.tag;
      }
    }
    return directTag || 'unassigned';
  }

  /** Return unique channel IDs and display names tagged as 'study'. */
  async function getStudyChannels() {
    const data = await _read();
    const entries = [];
    const seen = new Set();
    for (const [id, ch] of Object.entries(data.channels || {})) {
      if (ch?.tag !== 'study') continue;
      if (id && id !== 'unknown' && !seen.has(id.toLowerCase())) {
        seen.add(id.toLowerCase());
        entries.push(id);
      }
      const name = typeof ch.name === 'string' ? ch.name.trim() : '';
      if (name && name !== 'Unknown' && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        entries.push(name);
      }
    }
    return entries;
  }

  /** Read current streaks without relying on a previous visit to Stats. */
  async function getStreaks(resetHour = 4, focusThresholdMin = FOCUS_DAY_THRESHOLD_MIN) {
    const data = await _read();
    return calculateStreaks(data.dailyHistory, resetHour, focusThresholdMin);
  }

  /** Sync today's total from the main stats engine into analytics history. */
  async function syncTodayTotal(todaySeconds, dateStr) {
    if (!Number.isFinite(todaySeconds) || todaySeconds <= 0) return;
    if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
    return _dispatchWrite('syncTodayTotal', { todaySeconds, dateStr });
  }

  /** Reset all analytics data (e.g. user requests full reset). */
  async function reset() {
    return _dispatchWrite('reset', {});
  }

  // ─── Sanitisation helpers ──────────────────────────────────────────────────

  function sanitiseChannelId(id) {
    if (typeof id !== 'string') return 'unknown';
    // Strip to safe chars: letters, digits, _, -, @
    return id.replace(/[^a-zA-Z0-9_\-@]/g, '').slice(0, 100) || 'unknown';
  }

  function sanitiseName(name) {
    if (typeof name !== 'string') return 'Unknown';
    return name.replace(/[\u0000-\u001F]/g, '').slice(0, 100).trim() || 'Unknown';
  }

  return {
    _executeLocal,
    closeActivityDay,
    focusDayStatus,
    recordChannelWatch,
    setChannelTag,
    getTaggedChannels,
    getChannelTag,
    getStudyChannels,
    getFocusScore,
    getHourlyDistribution,
    getProgressReport,
    exportWatchData,
    updateStreaks,
    getTopChannels,
    getDailyHistory,
    getStreaks,
    syncTodayTotal,
    reset
  };
})();

globalThis.IYT_Analytics = IYT_Analytics;
