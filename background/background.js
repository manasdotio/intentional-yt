/** Central settings writer and durable deadline reconciliation. */
'use strict';
if (typeof importScripts === 'function') importScripts('/utils/storage.js', '/utils/policy.js', '/utils/schema.js', '/utils/analytics.js', '/utils/licensing.js');
var browser = globalThis.browser || globalThis.chrome;
StorageManager._background = true;
const RESET = 'iyt-daily-reset', DEADLINE = 'iyt-deadline', LICENSE_CHECK = 'iyt-license-check';
let alarmQueue = Promise.resolve();
const localeCatalogs = new Map();
async function loadLocaleCatalog(lang) {
  // Only locale names are accepted; callers cannot request arbitrary resources.
  if (typeof lang !== 'string' || !/^[a-z]{2,3}(?:_[A-Z]{2})?$/.test(lang)) {
    throw new Error('Invalid locale');
  }
  if (localeCatalogs.has(lang)) return localeCatalogs.get(lang);
  if (localeCatalogs.size >= 3) localeCatalogs.clear();
  const response = await fetch(browser.runtime.getURL(`_locales/${lang}/messages.json`));
  if (!response.ok) throw new Error('Locale catalog unavailable');
  const catalog = await response.json();
  localeCatalogs.set(lang, catalog);
  return catalog;
}
function getNextResetTime(resetHour = 4, now = new Date()) {
  const h = (Number.isFinite(resetHour) && resetHour >= 0 && resetHour <= 23) ? resetHour : 4;
  const target = new Date(now);
  target.setHours(h, 0, 0, 0);
  if (target.getTime() <= now.getTime()) {
    // A skipped hour today must not shift tomorrow's alarm.
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, h).getTime();
  }
  return target.getTime();
}
function scheduleDeadlines() {
  alarmQueue = alarmQueue.catch(() => {}).then(async () => {
    // Resolve state when this alarm write runs, never from a caller's snapshot.
    const settings = await StorageManager.execute({ op: 'reconcile' });
    const now = new Date();
    const resetHour = settings.dailyLimit?.resetHour ?? 4;
    const nextReset = getNextResetTime(resetHour, now);
    if ((await browser.alarms.get(RESET))?.scheduledTime !== nextReset) await browser.alarms.create(RESET, { when: nextReset });
    const deadlines = [settings.snoozeUntil, settings.focusSessionUntil, settings.focusLock.pendingUnlock?.unlocksAt, settings.videoSession?.phase === 'watching' ? settings.videoSession.sessionDeadline : settings.videoSession?.breakUntil].filter(t => t > Date.now());
    const next = Math.min(...deadlines);
    if (deadlines.length) {
      if ((await browser.alarms.get(DEADLINE))?.scheduledTime !== next) await browser.alarms.create(DEADLINE, { when: next });
    } else await browser.alarms.clear(DEADLINE);
  });
  return alarmQueue;
}
function videoIdentity(url) {
  try {
    const u = new URL(url);
    const id = u.searchParams.get('v');
    return /^https?:$/.test(u.protocol) && ['www.youtube.com','m.youtube.com'].includes(u.hostname) && u.pathname === '/watch' && /^[a-zA-Z0-9_-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}
async function reconcile(abandon = false) {
  const settings = await StorageManager.execute({ op: 'reconcile' });
  const v = settings.videoSession;
  if (v?.phase === 'watching') {
    let missing = abandon;
    try { const tab = await browser.tabs.get(v.ownerTabId); missing ||= videoIdentity(tab.url) !== v.videoId; }
    catch { missing = true; }
    if (missing) await StorageManager.execute({ op: 'videoAbandon', token: v.token }, { internal: true });
  }
  await scheduleDeadlines();
}
async function reconcileDeparture(tabId, url) {
  // Queue the read at event time: earlier starts are visible, later starts are
  // not abandoned by this departure. Keep the departed URL, even after return.
  const settings = await StorageManager.execute({ op: 'reconcile' });
  const v = settings.videoSession;
  if (v?.phase === 'watching' && v.ownerTabId === tabId && videoIdentity(url) !== v.videoId) {
    await StorageManager.execute({ op: 'videoAbandon', token: v.token }, { internal: true });
  }
  await scheduleDeadlines();
}
if (browser.tabs?.onRemoved) browser.tabs.onRemoved.addListener(() => { reconcile().catch(console.error); });
if (browser.tabs?.onUpdated) browser.tabs.onUpdated.addListener((id, change) => {
  if (change.url) return reconcileDeparture(id, change.url).catch(console.error);
});
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== browser.runtime.id) return;
  if (message?.type === 'IYT_REVIEW_PROMPT') {
    if (sender.url !== browser.runtime.getURL('ui/popup.html')) return;
    StorageManager.reviewPrompt(true)
      .then(show => sendResponse({ show }))
      .catch(() => sendResponse({ show: false }));
    return true;
  }
  if (message?.type === 'IYT_LOCALE') {
    loadLocaleCatalog(message.lang)
      .then(catalog => sendResponse({ ok: true, catalog }))
      .catch(error => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === 'IYT_CLOSE_TAB' && sender.tab?.id) {
    browser.tabs.remove(sender.tab.id).catch(console.error);
    return;
  }
  if (message?.type !== 'IYT_STORAGE') return;
  const op = message.command?.op;
  if (op === 'videoAbandon') { sendResponse({ ok: false, error: 'Invalid lifecycle command' }); return; }
  const context = { content: sender.frameId === 0 && Number.isInteger(sender.tab?.id) && /^https?:\/\/(www|m)\.youtube\.com\//.test(sender.url || ''), tabId: sender.tab?.id, videoId: videoIdentity(sender.url), isPro: () => IYT_Licensing.isPro() };
  StorageManager.execute(message.command, context).then(async settings => {
    if (!['watch', 'claimLimitWarning', 'analytics'].includes(message.command.op)) await scheduleDeadlines();
    sendResponse({ ok: true, settings });
  }).catch(error => sendResponse({ ok: false, error: error.message, code: error.code }));
  return true;
});
async function ensureLicenseAlarm() {
  try {
    if (!browser.alarms?.get || !browser.alarms?.create) return;
    if (typeof IYT_Licensing !== 'undefined' && typeof IYT_Licensing.isPreviewOpen === 'function' && IYT_Licensing.isPreviewOpen()) {
      await browser.alarms.clear?.(LICENSE_CHECK);
      return;
    }
    const existing = await browser.alarms.get(LICENSE_CHECK);
    if (!existing) await browser.alarms.create(LICENSE_CHECK, { periodInMinutes: 720 });
  } catch (_) {}
}
ensureLicenseAlarm();

browser.alarms.onAlarm.addListener(alarm => {
  if (alarm?.name === LICENSE_CHECK) {
    if (typeof IYT_Licensing !== 'undefined'
        && !(typeof IYT_Licensing.isPreviewOpen === 'function' && IYT_Licensing.isPreviewOpen())
        && typeof IYT_Licensing.validate === 'function') {
      IYT_Licensing.validate().catch(() => {});
    }
    return;
  }
  reconcile().catch(console.error);
});

function setupContextMenus() {
  if (!browser?.contextMenus?.create) return;
  try {
    const menus = [
      { id: 'iyt-block-channel', title: '🚫 Block this channel', contexts: ['page', 'link', 'action'] },
      { id: 'iyt-block-keyword', title: '🚫 Block "%s" in video titles', contexts: ['selection'] }
    ];
    browser.contextMenus.removeAll(() => {
      for (const m of menus) {
        browser.contextMenus.create({
          id: m.id,
          title: m.title,
          contexts: m.contexts,
          documentUrlPatterns: ['*://*.youtube.com/*', '*://youtube.com/*']
        }, () => {
          if (browser?.runtime?.lastError) { /* ignore duplicate errors */ }
        });
      }
    });
  } catch (err) {
    console.warn('[IYT] Context menu registration failed:', err);
  }
}

if (browser?.contextMenus?.onClicked) {
  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    try {
      if (info.menuItemId === 'iyt-block-channel') {
        let channel = null;
        if (info.linkUrl) {
          try {
            const u = new URL(info.linkUrl);
            const p = u.pathname.split('/').filter(Boolean);
            if (p[0]?.startsWith('@')) channel = p[0];
            else if (['channel', 'c', 'user'].includes(p[0]) && p[1]) channel = p[1];
          } catch (_) {}
        }
        if (!channel && tab?.url) {
          try {
            const u = new URL(tab.url);
            const p = u.pathname.split('/').filter(Boolean);
            if (p[0]?.startsWith('@')) channel = p[0];
            else if (['channel', 'c', 'user'].includes(p[0]) && p[1]) channel = p[1];
          } catch (_) {}
        }
        if (!channel && tab?.id) {
          try {
            const res = await browser.tabs.sendMessage(tab.id, { type: 'IYT_GET_CURRENT_CHANNEL' });
            if (res?.channel) channel = res.channel;
          } catch (_) {}
        }
        if (channel) {
          const current = await StorageManager.getSettings();
          const clean = channel.trim();
          const list = current.channelBlocklist || [];
          if (!list.some(c => c.toLowerCase() === clean.toLowerCase())) {
            await StorageManager.updateSettings({ channelBlocklist: [...list, clean] });
          }
        }
      } else if (info.menuItemId === 'iyt-block-keyword' && info.selectionText) {
        const cleanWord = info.selectionText.trim().toLowerCase().slice(0, 100);
        if (cleanWord) {
          const current = await StorageManager.getSettings();
          if (current.filterMode !== 'allowlist') {
            await StorageManager.changeList('keywordBlocklist', cleanWord);
          }
        }
      }
    } catch (err) {
      console.warn('[IYT ContextMenu] Click action error:', err);
    }
  });
}

setupContextMenus();

browser.runtime.onStartup.addListener(() => {
  browser.storage?.local?.remove?.('intentSession')?.catch?.(() => {});
  if (typeof IYT_Licensing !== 'undefined' && typeof IYT_Licensing.validate === 'function') {
    IYT_Licensing.validate().catch(() => {});
  }
  reconcile(true).catch(console.error);
});
// Starts the seven-day wait on install, or on first run of this version for
// existing users whose original installation date is unknown.
StorageManager.reviewPrompt().catch(console.error);
browser.runtime.onInstalled.addListener(async details => {
  try {
    const settings = await StorageManager.execute({ op: 'reconcile' });
    if (browser.tabs?.query) {
      const tabs = await browser.tabs.query({ url: ['*://www.youtube.com/*', '*://m.youtube.com/*'] }).catch(() => []);
      for (const tab of tabs) {
        if (tab?.id) {
          browser.tabs.sendMessage(tab.id, { type: 'IYT_APPLY_SETTINGS', settings }).catch(() => {});
        }
      }
    }
  } catch (err) {
    console.error(err);
  }
  browser.runtime.setUninstallURL('https://www.intentionalyt.me/uninstall').catch(() => {});
  if (details?.reason === 'install' && browser?.tabs?.create) {
    browser.tabs.create({ url: browser.runtime.getURL('ui/welcome.html') }).catch(console.error);
  }
});
reconcile().catch(console.error);
