const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const source = file => fs.readFileSync(path.join(root, file), 'utf8');
const clone = value => structuredClone(value);

test('channel input accepts creator identifiers and rejects video, playlist and unrelated links', () => {
  const context = vm.createContext({ URL });
  const popup = source('ui/popup.js');
  vm.runInContext(popup.slice(popup.indexOf('function normalizeChannelEntry('), popup.indexOf('async function handleAddBlocklistEntry(')), context);
  const normalize = context.normalizeChannelEntry;
  for (const [input, expected] of [
    ['  Science Channel  ', 'science channel'], ['Science: Explained', 'science: explained'],
    ['@Creator.Name', '@creator.name'],
    ['@学習', '@学習'], ['UCAbCd123', 'ucabcd123'],
    ['https://www.youtube.com/@Creator/videos?view=0', '@creator'],
    ['youtube.com/@Creator/shorts', '@creator'],
    ['//m.youtube.com/@Creator', '@creator'],
    ['www.youtube.com/channel/UCAbCd123?si=share', 'ucabcd123'],
    ['https://youtube.com/c/Creator', 'creator'], ['https://youtube.com/user/Creator', 'creator'],
    ['https://youtube.com/@%C3%89cole', '@école'],
    ['https://youtube.com/@%E5%AD%A6%E7%BF%92', '@学習']
  ]) assert.equal(normalize(input), expected, input);
  for (const input of [
    'https://www.youtube.com/watch?v=123', 'youtube.com/shorts/123',
    'https://youtu.be/123?si=share', 'https://youtube.com/playlist?list=123',
    'https://youtube.com/live/123', 'https://youtube.com/embed/123',
    'https://youtube.com/results?search_query=channel', 'youtube.com',
    'https://example.com/@Creator', 'https://youtube.com.example.com/@Creator',
    'ftp://youtube.com/@Creator', 'https://user@youtube.com/@Creator',
    'https://youtube.com/channel/', 'https://youtube.com/@',
    'https://youtube.com/@bad%ZZ', 'https://youtube.com/@bad%2Fpath',
    'https://youtube.com/@bad%20name', 'https://[invalid', '@'
  ]) assert.equal(normalize(input), null, input);
});

function popupConnectionCheck(query, sendMessage) {
  const notice = { hidden: true };
  const context = vm.createContext({
    URL, setTimeout, clearTimeout, $: () => notice,
    browser: { tabs: { query, sendMessage } }
  });
  const popup = source('ui/popup.js');
  vm.runInContext(popup.slice(popup.indexOf('const YOUTUBE_CONTENT_URLS'), popup.indexOf('async function broadcastSettingsToTabs')), context);
  return { notice, check: () => context.checkYouTubeConnection() };
}

test('connection notice distinguishes supported YouTube tabs from unrelated pages', async () => {
  let tab = { id: 1, url: 'https://www.youtube.com/watch?v=lesson', status: 'complete' };
  let reachable = false;
  let requests = 0;
  const env = popupConnectionCheck(async () => [tab], async () => {
    requests++;
    if (!reachable) throw new Error('Receiving end does not exist');
    return { ready: true };
  });
  await env.check();
  assert.equal(env.notice.hidden, false);
  reachable = true;
  await env.check();
  assert.equal(env.notice.hidden, true, 'successful reconnect clears the warning');
  for (const url of ['https://music.youtube.com/', 'https://example.com/', 'https://www.youtube.com.example.com/', undefined]) {
    tab = { id: 2, url, status: 'complete' };
    await env.check();
    assert.equal(env.notice.hidden, true);
  }
  assert.equal(requests, 2, 'unsupported tabs are never messaged');
  tab = { id: 3, url: 'https://m.youtube.com/', status: 'loading' };
  await env.check();
  assert.equal(requests, 2, 'do not warn while a page is still loading');
  tab.status = 'complete';
  reachable = false;
  await env.check();
  assert.equal(env.notice.hidden, false, 'mobile YouTube uses the same connection check');
});

test('late connection failures cannot replace newer tab state', async () => {
  let tab = { id: 1, url: 'https://www.youtube.com/' };
  let fail;
  let started;
  const sending = new Promise(resolve => { started = resolve; });
  const env = popupConnectionCheck(async () => [tab], () => new Promise((_resolve, reject) => { fail = reject; started(); }));
  const oldCheck = env.check();
  await sending;
  tab = { id: 2, url: 'https://example.com/' };
  await env.check();
  fail(new Error('Tab navigated'));
  await oldCheck;
  assert.equal(env.notice.hidden, true);
});

test('failed tab queries do not produce a misleading reload warning', async () => {
  const env = popupConnectionCheck(async () => { throw new Error('Tab unavailable'); }, () => { throw new Error('Must not send'); });
  await env.check();
  assert.equal(env.notice.hidden, true);
});

test('a receiver that never responds produces a bounded reload notice', async () => {
  const env = popupConnectionCheck(async () => [{ id: 1, url: 'https://www.youtube.com/' }], () => new Promise(() => {}));
  await env.check();
  assert.equal(env.notice.hidden, false);
});

function store(initial = {}) {
  const state = clone(initial), writes = [];
  const browser = { storage: { local: {
    async get(keys) { return Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(k => [k, clone(state[k])])); },
    async set(values) { writes.push(clone(values)); Object.assign(state, clone(values)); },
    async remove(keys) { for (const key of Array.isArray(keys) ? keys : [keys]) delete state[key]; }
  } } };
  const context = vm.createContext({ browser, console, crypto: crypto.webcrypto, TextEncoder });
  for (const file of ['utils/storage.js','utils/policy.js','utils/schema.js']) vm.runInContext(source(file), context);
  context.StorageManager._background = true;
  return { state, writes, manager: context.StorageManager, policy: context.IYT_Policy, validate: context.IYT_validate, context };
}
const videoContext = (tabId = 1, isPro = true) => ({ content: true, tabId, videoId: 'abcdefghijk', isPro: async () => isPro });
const videoStartCommand = { op: 'videoStart', videoId: 'abcdefghijk', title: 'A useful video', duration: 120, position: 10, live: false };

test('one-video start is centrally Pro gated and serialized across tabs', async () => {
  const env = store();
  await assert.rejects(env.manager.execute(videoStartCommand), /sender/);
  await assert.rejects(env.manager.execute(videoStartCommand, videoContext(1, false)), { code: 'PRO_REQUIRED' });
  const results = await Promise.allSettled([env.manager.execute(videoStartCommand, videoContext()), env.manager.execute(videoStartCommand, videoContext(2))]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  const s = await env.manager.getSettings();
  assert.equal(s.videoSession.ownerTabId, 1);
  assert.equal(s.videoSession.sessionDeadline - s.videoSession.startedAt, 86400000);
  const effective = env.policy.effective(s);
  assert.equal(effective.blockRecommended, true);
  assert.equal(effective.disableAutoplay, true);
  assert.equal(env.policy.videoPlaybackAllowed(s, true, 'abcdefghijk', true), true);
  assert.equal(env.policy.videoPlaybackAllowed(s, false, 'abcdefghijk', true), false);
  assert.equal(env.policy.videoPlaybackAllowed(s, true, 'other123456', true), false);
  assert.equal(env.policy.videoPlaybackAllowed(s, true, 'abcdefghijk', false), false);
});

test('one-video completion is owner-only, epoch-safe and creates one persisted five-minute break', async () => {
  const env = store();
  let s = await env.manager.execute(videoStartCommand, videoContext());
  const old = s.videoSession;
  await assert.rejects(env.manager.execute({ op: 'videoClaim', token: old.token, videoId: old.videoId }, videoContext(2)));
  s = await env.manager.execute({ op: 'videoClaim', token: old.token, videoId: old.videoId }, videoContext());
  assert.notEqual(s.videoSession.ownerEpoch, old.ownerEpoch);
  const finish = { op: 'videoFinish', token: old.token, videoId: old.videoId, ownerEpoch: old.ownerEpoch, ended: true };
  s = await env.manager.execute(finish, videoContext());
  assert.equal(s.videoSession.phase, 'watching', 'stale document cannot finish');
  finish.ownerEpoch = s.videoSession.ownerEpoch;
  s = await env.manager.execute(finish, videoContext(2));
  assert.equal(s.videoSession.phase, 'watching', 'other tab cannot finish');
  s = await env.manager.execute({ ...finish, ended: false }, videoContext());
  assert.equal(s.videoSession.phase, 'watching', 'unconfirmed completion is ignored');
  s = await env.manager.execute(finish, videoContext());
  const deadline = s.videoSession.breakUntil;
  assert.equal(s.videoSession.phase, 'break');
  assert.equal(deadline - s.videoSession.completedAt, 300000);
  s = await env.manager.execute(finish, videoContext());
  assert.equal(s.videoSession.breakUntil, deadline);
  const restarted = store(env.state);
  assert.equal((await restarted.manager.getSettings()).videoSession.breakUntil, deadline);
  assert.equal(restarted.policy.videoPlaybackAllowed(s, true, old.videoId, true), false);
});

test('one-video commitment blocks escape mutations even with PIN authorization and preserves stronger rules', async () => {
  const env = store();
  await locked(env);
  const settings = await env.manager.execute(videoStartCommand, videoContext());
  for (const cmd of [{ op:'snooze',minutes:1 }, { op:'reset' }, { op:'resetStats' }, { op:'import',settings:env.manager.getDefaultSettings() }, { op:'update',updates:{extensionEnabled:false} }, { op:'nested',parentKey:'stats',childKey:'limitDismissedToday',value:true }]) {
    await assert.rejects(env.manager.execute(cmd), { code:'COMMITMENT' });
    await assert.rejects(env.manager.execute({op:'queueUnlock',command:cmd,pin:'1234'}), { code:'COMMITMENT' });
  }
  await assert.rejects(env.manager.updateSetting('videoSession', null), /key/);
  const ended = await env.manager.finishVideoNow(settings.videoSession.token);
  assert.equal(ended.videoSession.phase, 'break', 'finish now needs no PIN');
  assert.equal(ended.focusLock.enabled, true);
  await assert.rejects(env.manager.startFocusSession(5), { code:'COMMITMENT' });
});

test('one-video state is strict and non-portable; timeout and expired break reconcile without extension', async () => {
  const env = store();
  const settings = await env.manager.execute(videoStartCommand, videoContext());
  assert.equal(env.validate(settings, true).videoSession, null);
  for (const patch of [{foo:true},{breakUntil:123},{ownerTabId:'1'},{videoId:'invalid'},{sessionDeadline:1}]) assert.throws(() => env.validate({...settings,videoSession:{...settings.videoSession,...patch}}), /videoSession/);
  const now = Date.now();
  const sessionDeadline = now - 60000;
  const expired = {...settings,videoSession:{...settings.videoSession,startedAt:sessionDeadline-86400000,sessionDeadline}};
  const h = store({settings:expired});
  let s = await h.manager.getSettings();
  assert.equal(s.videoSession.breakUntil, sessionDeadline + 300000);
  s.videoSession.completedAt = now - 400000; s.videoSession.breakUntil = now - 100000;
  h.state.settings = s;
  assert.equal((await h.manager.getSettings()).videoSession, null);
  expired.videoSession.startedAt = now - 86400000 - 400000;
  expired.videoSession.sessionDeadline = now - 400000;
  assert.equal((await store({settings:expired}).manager.getSettings()).videoSession, null);
});

test('one-video starts respect off, snooze, budget and full schedules while strict schedules remain allowed', async () => {
  for (const [patch, code] of [[{extensionEnabled:false},'off'],[{snoozeUntil:Date.now()+60000},'snooze'],[{dailyLimit:{enabled:true,limitMinutes:1,warningEnabled:true,resetHour:4},stats:{todayWatchSeconds:60,limitDismissedToday:false,lastStatsReset:StorageDay()}},'budget']]) {
    const env = store({ settings: { ...store().manager.getDefaultSettings(), ...patch } });
    await assert.rejects(env.manager.execute(videoStartCommand,videoContext()), {code});
  }
  function StorageDay() { return store().manager.getTodayString(); }
  const env = store(); const d = new Date();
  await env.manager.updateSetting('scheduledBlocking',{enabled:true,schedules:[{id:'full',label:'Full',enabled:true,days:[d.getDay()],startTime:'00:00',endTime:'00:00',mode:'full'}]});
  await assert.rejects(env.manager.execute(videoStartCommand,videoContext()),{code:'schedule'});
  await env.manager.updateSetting('scheduledBlocking',{enabled:true,schedules:[{id:'strict',label:'Strict',enabled:true,days:[d.getDay()],startTime:'00:00',endTime:'00:00',mode:'strict'}]});
  assert.equal((await env.manager.execute(videoStartCommand,videoContext())).videoSession.phase,'watching');
});

const locked = async env => {
  const pin = crypto.createHash('sha256').update('1234').digest('hex');
  await env.manager.updateSetting('focusLock', { ...env.manager.getDefaultSettings().focusLock, enabled: true, pin });
};

test('Focus Lock protects active filters while allowing narrower nonempty allowlists', async () => {
  const blocked = store();
  await blocked.manager.changeList('channelBlocklist', '@blocked');
  await locked(blocked);
  await assert.rejects(blocked.manager.updateSetting('filterMode', 'allowlist'), { code: 'LOCKED' });
  const allowed = store();
  const m = allowed.manager;
  await m.updateSettings({ filterMode: 'allowlist', channelAllowlist: ['@study'], keywordAllowlist: ['math'] });
  await locked(allowed);
  await assert.rejects(m.changeList('channelAllowlist', '@extra'), { code: 'LOCKED' });
  await assert.rejects(m.updateSetting('keywordAllowlist', ['math', 'games']), { code: 'LOCKED' });
  await m.changeList('channelAllowlist', '@study', true);
  await assert.rejects(m.changeList('keywordAllowlist', 'math', true), { code: 'LOCKED' });
  await assert.rejects(m.updateSetting('keywordAllowlist', []), { code: 'LOCKED' });
  assert.deepEqual(clone((await m.getSettings()).keywordAllowlist), ['math']);
  const study = store();
  await study.manager.updateSetting('scheduledBlocking', { enabled: true, schedules: [
    { id: 'study', label: 'Study', mode: 'study_allowlist', enabled: true, days: [1], startTime: '09:00', endTime: '17:00' }
  ] });
  await locked(study);
  await assert.rejects(study.manager.changeList('channelAllowlist', '@extra'), { code: 'LOCKED' });
});

test('daily dismissal and re-enabling persist across reads, watch batches and restarts', async () => {
  const env = store(), m = env.manager;
  await m.updateNestedSetting('dailyLimit', 'enabled', true);
  await m.recordWatch(3600, 'first', m.getTodayString());
  await m.updateNestedSetting('stats', 'limitDismissedToday', true);
  assert.equal(env.state.usage.stats.limitDismissedToday, true);
  const restarted = store(env.state);
  const next = await restarted.manager.recordWatch(5, 'second', m.getTodayString());
  assert.equal(next.stats.limitDismissedToday, true);
  await restarted.manager.updateNestedSetting('stats', 'limitDismissedToday', false);
  const saved = await restarted.manager.getSettings();
  assert.equal(saved.stats.limitDismissedToday, false);
  assert.equal(saved.stats.todayWatchSeconds, 3605);
});

test('every popup preset definition is accepted by the settings writer', async () => {
  const presets = vm.runInNewContext(source('ui/presets.js') + ';PRESET_DEFINITIONS');
  assert.deepEqual(Object.keys(presets), ['balanced', 'antiShorts', 'zen']);
  for (const file of ['ui/popup.html', 'ui/options.html']) {
    const picker = source(file).match(/<select id="select-preset"[^>]*>([\s\S]*?)<\/select>/)[1];
    assert.deepEqual(Array.from(picker.matchAll(/<option value="([^"]+)"/g), m => m[1]), Object.keys(presets));
  }
  assert.deepEqual(Array.from(source('ui/welcome.html').matchAll(/data-archetype="([^"]+)"/g), m => m[1]), Object.keys(presets));
  for (const [name, updates] of Object.entries(presets)) {
    const m = store().manager;
    await m.applyPreset(name, updates);
    const saved = await m.getSettings();
    for (const [key, value] of Object.entries(updates)) assert.equal(saved[key], value, name + '.' + key);
  }
  await assert.rejects(store().manager.applyPreset('unknown', presets.antiShorts), /Invalid preset/);
});

test('all presets preserve channel, video details and grayscale preferences', async () => {
  const m = store().manager;
  const preferences = {
    blockChannelHome: true, blockVideoInfo: true, blockVideoButtons: true,
    blockChannelInfo: true, blockVideoDescription: true, grayscaleMode: true
  };
  await m.updateSettings(preferences);
  const presets = vm.runInNewContext(source('ui/presets.js') + ';PRESET_DEFINITIONS');
  for (const [name, preset] of Object.entries(presets)) {
    const saved = await m.applyPreset(name, preset);
    for (const key of Object.keys(preferences)) assert.equal(saved[key], true, name + '.' + key);
  }
});

test('legacy Study and Video Only changes still finish after Focus Lock cooldown', async () => {
  for (const [name, key] of [['study', 'neutralThumbnails'], ['player', 'fullWindowPlayer']]) {
    const env = store();
    await env.manager.updateSetting('blockPlaylist', true);
    await locked(env);
    const command = { op: 'preset', name, updates: { blockPlaylist: false, [key]: true } };
    await assert.rejects(env.manager.applyPreset(name, command.updates), { code: 'LOCKED' });
    await env.manager.queueUnlock(command, '1234');
    env.state.settings.focusLock.pendingUnlock.unlocksAt = Date.now() - 1;
    const saved = await store(env.state).manager.getSettings();
    assert.equal(saved[key], true);
    assert.equal(saved.blockPlaylist, false);
    assert.equal(saved.focusLock.pendingUnlock, null);
  }
});

test('website JSON and setup codes apply only supplied settings for every curated pack', async () => {
  const { CURATED_PACKS } = await import('../src/data/curatedPacks.js');
  const { presetFile } = await import('../src/utils/presetDownload.js');
  for (const pack of CURATED_PACKS) {
    if (pack.settings.limitHomeFeed) assert.equal(pack.settings.blockHomeFeed, false, pack.id);
    if (pack.settings.blockHomeFeed) assert.equal(pack.settings.limitHomeFeed, false, pack.id);
    for (const format of ['code', 'json']) {
      const { manager: m, context } = store();
      context.atob = atob;
      await m.recordWatch(75, 'prior', m.getTodayString());
      const before = await m.updateSettings({
        channelBlocklist: ['@existing'], keywordBlocklist: ['spoiler'],
        channelAllowlist: ['@study'], keywordAllowlist: ['calculus'], themeMode: 'dark',
        dailyLimit: { enabled: true, limitMinutes: 25 }, blockChannelHome: true
      });
      if (format === 'code') await m.importShareableSetup(pack.setupUrl);
      else await m.importSettings(presetFile(pack.name, pack.settings));
      assert.deepEqual(clone(await m.getSettings()), clone({ ...before, ...pack.settings }), pack.id + ' ' + format);
    }
  }
});

test('website presets preserve explicit false and empty lists, validate fields, and respect locks', async () => {
  const { presetFile } = await import('../src/utils/presetDownload.js');
  const env = store(), m = env.manager;
  await m.changeList('channelBlocklist', '@existing');
  await m.recordWatch(60, 'prior', m.getTodayString());
  const result = await m.importSettings(presetFile('Custom', { blockShorts: false, channelBlocklist: [] }));
  assert.equal(result.blockShorts, false);
  assert.equal(result.channelBlocklist.length, 0);
  assert.equal(result.stats.todayWatchSeconds, 60);
  assert.throws(() => m.importSettings(presetFile('Invalid', { blockShorts: 'false' })), /Invalid setting/);
  assert.throws(() => m.importSettings({ ...presetFile('Invalid', {}), schemaVersion: 2 }), /Unsupported/);
  assert.throws(() => m.importSettings(presetFile('Private', { focusLock: { enabled: false } })), /No shareable/);
  const restored = await m.importSettings({ schemaVersion: 1, settings: { blockShorts: true } });
  assert.equal(restored.stats.todayWatchSeconds, 0);
  await locked(env);
  await assert.rejects(m.importSettings(presetFile('Weaker', { blockShorts: false })), { code: 'LOCKED' });
  await assert.rejects(m.importSettings(presetFile('Limit', { limitHomeFeed: true })), { code: 'LOCKED' });
  const legacy = store({ settings: { blockHomeFeed: true, limitHomeFeed: true } });
  await locked(legacy);
  await legacy.manager.updateSetting('themeMode', 'dark');
});

test('legacy standalone lists import into the correct filters', async () => {
  const m = store().manager;
  const legacy = { version: 1, generated: new Date().toISOString() };
  await m.importSettings({ ...legacy, name: 'Study Only YouTube Allowlist', channels: ['@study'] });
  await m.importSettings({ ...legacy, name: 'Brainrot and Drama Channel Blocklist', channels: ['@drama'] });
  const s = await m.importSettings({ ...legacy, name: 'YouTube Clickbait and Ragebait Keyword Filter', keywords: ['bait'] });
  assert.deepEqual(clone(s.channelAllowlist), ['@study']);
  assert.deepEqual(clone(s.channelBlocklist), ['@drama']);
  assert.deepEqual(clone(s.keywordBlocklist), ['bait']);
  assert.equal(s.filterMode, 'blocklist');
});

test('legacy end screen flags migrate before defaults and explicit modern settings take precedence', async () => {
  const legacy = { blockEndScreenVideowall: false, blockEndScreenCards: false, disableAnnotations: false };
  const env = store({ settings: legacy });
  assert.equal((await env.manager.getSettings()).blockEndScreens, false);
  assert.equal(env.validate({}).blockEndScreens, true);
  assert.equal(env.validate({ blockEndScreenCards: false }, true).blockEndScreens, false);
  assert.equal(env.validate({ ...legacy, disableAnnotations: true }).blockEndScreens, true);
  assert.equal(env.validate({ blockEndScreens: false, blockEndScreenCards: true }).blockEndScreens, false);
  assert.deepEqual(clone(env.manager.extractShareableSettings(legacy)), { blockEndScreens: false });
});

test('review prompt waits seven days, is claimed once, and survives resets and restarts', async () => {
  const env = store();
  const now = Date.now();
  assert.equal(await env.manager.reviewPrompt(), false);
  assert.ok(env.state.reviewEligibleAt >= now + 7 * 86400000);
  assert.ok(env.state.reviewEligibleAt <= Date.now() + 7 * 86400000);
  const deadline = env.state.reviewEligibleAt;
  assert.equal(await env.manager.reviewPrompt(true), false);
  assert.equal(env.state.reviewEligibleAt, deadline);
  assert.equal(env.state.reviewPromptShown, undefined);
  env.state.reviewEligibleAt = Date.now() - 1;
  assert.deepEqual(await Promise.all([env.manager.reviewPrompt(true), env.manager.reviewPrompt(true)]), [true, false]);
  assert.equal(env.state.reviewPromptShown, true);
  await env.manager.resetToDefaults();
  assert.equal(await store(env.state).manager.reviewPrompt(true), false);
});

test('review prompt fails closed when its one-time flag cannot be saved', async () => {
  const env = store({ reviewEligibleAt: Date.now() - 1 });
  env.context.browser.storage.local.set = async () => { throw new Error('Storage unavailable'); };
  await assert.rejects(env.manager.reviewPrompt(true), /Storage unavailable/);
});

test('channel Home blocking stops hidden trailers, including late autoplay, without affecting other pages or paused protection', () => {
  let channelHome = true;
  let pauses = 0;
  let scans = 0;
  let playHandler;
  const video = { paused: false, pause() { this.paused = true; pauses++; } };
  const settings = { extensionEnabled: true, blockChannelHome: true };
  const context = vm.createContext({
    _settings: settings,
    isEffectiveActive: s => s.extensionEnabled && !s.snoozeUntil,
    html: { hasAttribute: () => channelHome },
    document: {
      querySelectorAll: selector => { assert.equal(selector, 'ytd-browse video, ytm-browse video'); scans++; return [video]; },
      addEventListener: (event, handler, capture) => { assert.equal(event, 'play'); assert.equal(capture, true); playHandler = handler; }
    }
  });
  const code = source('content/blocker.js');
  vm.runInContext(code.slice(code.indexOf('function pauseBlockedChannelVideos()'), code.indexOf('// Initial home page state detection')), context);
  context.pauseBlockedChannelVideos();
  assert.equal(pauses, 1);
  context.pauseBlockedChannelVideos();
  assert.equal(pauses, 1, 'already-paused videos stay paused');
  video.paused = false;
  playHandler({ target: { matches: () => true } });
  assert.equal(pauses, 2, 'late autoplay is paused by the capturing listener');
  const scansBefore = scans;
  playHandler({ target: { matches: () => false } });
  assert.equal(scans, scansBefore, 'unrelated playback does not scan the channel');
  for (const state of ['other-tab', 'off', 'snoozed', 'toggle-off']) {
    channelHome = state !== 'other-tab';
    settings.extensionEnabled = state !== 'off';
    settings.snoozeUntil = state === 'snoozed' ? Date.now() + 60000 : null;
    settings.blockChannelHome = state !== 'toggle-off';
    video.paused = false;
    context.pauseBlockedChannelVideos();
    assert.equal(video.paused, false, state);
  }
});

test('channel Home blocking defaults off, persists independently and respects Focus Lock', async () => {
  const env = store();
  assert.equal(env.manager.getInitialSettings().blockChannelHome, false);
  assert.equal(env.manager.getDefaultSettings().blockChannelHome, false);
  await env.manager.updateSettings({ blockHomeFeed: true, blockChannelHome: true });
  const saved = await store(env.state).manager.getSettings();
  assert.equal(saved.blockChannelHome, true);
  assert.equal(saved.blockHomeFeed, true);
  await locked(env);
  await assert.rejects(env.manager.updateSetting('blockChannelHome', false), { code: 'LOCKED' });
});

test('end screen blocking defaults on, persists independently and respects Focus Lock', async () => {
  const env = store();
  assert.equal(env.manager.getInitialSettings().blockEndScreens, false);
  assert.equal(env.manager.getDefaultSettings().blockEndScreens, true);
  await env.manager.updateSettings({ blockHomeFeed: true, blockEndScreens: true });
  const saved = await store(env.state).manager.getSettings();
  assert.equal(saved.blockEndScreens, true);
  assert.equal(saved.blockHomeFeed, true);
  await locked(env);
  await assert.rejects(env.manager.updateSetting('blockEndScreens', false), { code: 'LOCKED' });
});

test('presets apply atomically without snapshots and preserve unrelated preferences', async () => {
  const env = store();
  await env.manager.updateSettings({ themeMode:'dark', dailyLimit:{enabled:true,limitMinutes:45} });
  await env.manager.recordWatch(20, 'preset-watch', env.manager.getTodayString());
  const writesBefore = env.writes.length;
  await env.manager.applyPreset('balanced', { blockShorts:true, blockComments:true });
  assert.equal(env.writes.length, writesBefore + 1);
  const result = await store(env.state).manager.getSettings();
  assert.equal(result.blockShorts, true);
  assert.equal(result.blockComments, true);
  assert.equal(result.themeMode, 'dark');
  assert.equal(result.dailyLimit.limitMinutes, 45);
  assert.equal(result.stats.todayWatchSeconds, 20);
  assert.equal(env.state.presetUndo, undefined);
  await assert.rejects(env.manager.applyPreset('zen', { extensionEnabled:false }), /Invalid preset/);
  await assert.rejects(env.manager.execute({op:'undoPreset',id:'obsolete'}), /Unknown settings command/);
});

test('presets still respect Focus Lock and apply after an authorized cooldown', async () => {
  const env = store();
  await env.manager.updateSetting('blockHomeFeed', true);
  await locked(env);
  const command = { op:'preset',name:'balanced',updates:{blockHomeFeed:false,blockShorts:true} };
  await assert.rejects(env.manager.applyPreset(command.name, command.updates), {code:'LOCKED'});
  await env.manager.queueUnlock(command, '1234');
  assert.equal(env.state.settings.blockHomeFeed, true);
  await env.manager.updateSetting('blockComments', true);
  env.state.settings.focusLock.pendingUnlock.unlocksAt = Date.now() - 1;
  const restarted=store(env.state);
  const result=await restarted.manager.getSettings();
  assert.equal(result.blockHomeFeed, false);
  assert.equal(result.blockShorts, true);
  assert.equal(result.blockComments, true);
  assert.equal(result.focusLock.pendingUnlock, null);
  assert.equal(restarted.state.presetUndo, undefined);
});

test('obsolete undo snapshots and pending undo are retired without changing preferences', async () => {
  for (const offset of [-1000, 60000]) {
    const env=store();
    await env.manager.updateSetting('blockShorts', true);
    await locked(env);
    env.state.presetUndo={id:'old',name:'balanced',before:{blockShorts:false},after:{blockShorts:true}};
    env.state.settings.focusLock.pendingUnlock={command:{op:'undoPreset',id:'old'},unlocksAt:Date.now()+offset};
    const restarted=store(env.state);
    const result=await restarted.manager.getSettings();
    assert.equal(result.blockShorts,true);
    assert.equal(result.focusLock.enabled,true);
    assert.equal(result.focusLock.pendingUnlock,null);
    assert.equal(restarted.state.presetUndo,undefined);
    await restarted.manager.queueUnlock({op:'update',updates:{blockShorts:false}},'1234');
    assert.ok(restarted.state.settings.focusLock.pendingUnlock,'obsolete undo cannot block future authorized changes');
  }
});

test('new installations hide core distractions and preserve subsequent choices', async () => {
  const env = store();
  const initial = await env.manager.getSettings();
  assert.equal(initial.extensionEnabled, true);
  assert.deepEqual(Object.entries(initial).filter(([key, value]) => value === true).map(([key]) => key), ['extensionEnabled', 'blockHomeFeed', 'blockRecommended', 'blockShorts', 'enableQuickBlock']);
  assert.equal(initial.dailyLimit.enabled, false);
  assert.equal(initial.softReminder.enabled, false);
  assert.equal(initial.scheduledBlocking.enabled, false);
  assert.equal(initial.focusLock.enabled, false);
  const chosen = await env.manager.updateSettings({ blockHomeFeed: false });
  assert.equal(chosen.blockShorts, true);
  assert.equal(chosen.blockRecommended, true);
  assert.equal(chosen.enableQuickBlock, true);
  for (const key of ['blockHomeFeed', 'blockSidebar', 'blockLiveChat', 'blockPlaylist', 'blockVideoDescription', 'redirectShorts', 'disableAutoplay']) {
    assert.equal(chosen[key], false, key);
  }
  const restarted = store(env.state);
  assert.deepEqual(clone(await restarted.manager.getSettings()), clone(chosen));
});

test('existing full and legacy partial settings keep their previous behavior', async () => {
  const env = store();
  const existing = env.manager.getDefaultSettings();
  existing.blockHomeFeed = false;
  existing.blockComments = true;
  existing.enableQuickBlock = false;
  existing.dailyLimit = { enabled: true, limitMinutes: 45, warningEnabled: false, resetHour: 4 };
  const upgraded = store({ settings: existing });
  assert.deepEqual(clone(await upgraded.manager.getSettings()), clone(existing));
  const partial = store({ settings: { blockHomeFeed: false, blockComments: true } });
  const migrated = await partial.manager.getSettings();
  assert.equal(migrated.blockHomeFeed, false);
  assert.equal(migrated.blockComments, true);
  assert.equal(migrated.blockSidebar, true);
  assert.equal(migrated.blockLiveChat, true);
  const legacyWithSync = store({ settings: { ...existing, syncEnabled: true } });
  const migratedSync = await legacyWithSync.manager.getSettings();
  assert.equal(migratedSync.blockHomeFeed, false);
  assert.equal(migratedSync.syncEnabled, undefined);
});

test('focus sessions persist, expire, and leave saved preferences and schedules intact', async () => {
  const env = store();
  await env.manager.updateSettings({ extensionEnabled: false, blockComments: false });
  await env.manager.snooze(15);
  const started = await env.manager.startFocusSession(25);
  assert.equal(started.extensionEnabled, true);
  assert.equal(started.snoozeUntil, null);
  assert.equal(started.blockComments, false);
  assert.equal(env.policy.effective(started).blockComments, false);
  const restarted = store(env.state);
  assert.equal((await restarted.manager.getSettings()).focusSessionUntil, started.focusSessionUntil);
  await assert.rejects(restarted.manager.startFocusSession(45), /already running/);
  const portable = restarted.validate(started, true);
  assert.equal(portable.focusSessionUntil, null);
  assert.equal(restarted.policy.focusSessionActive(started, started.focusSessionUntil), false);
  restarted.state.settings.focusSessionUntil = Date.now() - 1;
  const expired = await restarted.manager.getSettings();
  assert.equal(expired.focusSessionUntil, null);
  assert.equal(restarted.policy.effective(expired).blockComments, false);
  await assert.rejects(restarted.manager.startFocusSession(0), /Invalid focus duration/);
  await assert.rejects(restarted.manager.startFocusSession(1441), /Invalid focus duration/);
  const custom = await restarted.manager.startFocusSession(26);
  assert.equal(restarted.policy.focusSessionActive(custom), true);
  await restarted.manager.endFocusSession();
});

test('a timed session lock protects settings across restarts and expires without changing permanent Focus Lock', async () => {
  const env = store();
  await env.manager.updateSettings({ blockShorts: true, channelBlocklist: ['@noise'], neutralThumbnails: true });
  const start = await env.manager.startFocusSession(25, true);
  assert.equal(start.focusLock.enabled, false);
  assert.equal(start.focusSessionLocked, true);
  assert.equal(env.validate(start, true).focusSessionLocked, false);
  assert.equal(env.policy.focusSessionLocked(start, start.focusSessionUntil - 1), true);
  assert.equal(env.policy.focusSessionLocked(start, start.focusSessionUntil), false);
  const restarted = store(env.state), m = restarted.manager;
  assert.equal((await m.getSettings()).focusSessionLocked, true);
  for (const attempt of [
    () => m.endFocusSession(), () => m.snooze(5), () => m.resetToDefaults(), () => m.resetDailyStats(),
    () => m.importSettings({ blockShorts: false }), () => m.updateSetting('extensionEnabled', false),
    () => m.updateSetting('focusSessionUntil', null), () => m.updateSetting('focusSessionUntil', start.focusSessionUntil + 10),
    () => m.updateSetting('neutralThumbnails', false), () => m.applyPreset('balanced', { blockShorts: false }),
    () => m.changeList('channelBlocklist', '@noise', true), () => m.updateNestedSetting('stats', 'limitDismissedToday', true)
  ]) await assert.rejects(attempt(), { code: 'SESSION_LOCKED' });
  await assert.rejects(m.updateSetting('focusSessionLocked', false), /Invalid update key/);
  await assert.rejects(m.execute(videoStartCommand, videoContext()), { code: 'active_session' });
  await m.updateSetting('blockComments', true);
  await m.updateSetting('themeMode', 'dark');
  await m.recordWatch(20, 'locked-watch', m.getTodayString());
  assert.equal((await m.getSettings()).stats.todayWatchSeconds, 20);
  restarted.state.settings.focusSessionUntil = Date.now() - 1;
  const expired = await m.execute({ op: 'reconcile' });
  assert.equal(expired.focusSessionUntil, null);
  assert.equal(expired.focusSessionLocked, false);
  assert.equal(expired.blockComments, true);
  assert.equal(expired.themeMode, 'dark');
  assert.deepEqual(clone(expired.focusLock), clone(start.focusLock));
  await m.updateSetting('blockShorts', false);
  const flexible = await m.startFocusSession(7);
  assert.equal(flexible.focusSessionLocked, false);
  await m.endFocusSession();
  await assert.rejects(m.startFocusSession(30, 'false'), /Invalid session lock/);
});

test('locked sessions defer existing cooldowns and cannot be shortened with a valid PIN', async () => {
  const env = store(), m = env.manager;
  await locked(env);
  const change = { op: 'update', updates: { blockShorts: false } };
  await m.queueUnlock(change, '1234');
  const start = await m.startFocusSession(25, true);
  assert.equal(start.focusLock.pendingUnlock.unlocksAt, start.focusSessionUntil);
  await assert.rejects(m.queueUnlock({ op: 'focusEnd', until: start.focusSessionUntil }, '1234', null, true), { code: 'SESSION_LOCKED' });
  await assert.rejects(m.updateNestedSetting('focusLock', 'enabled', false), { code: 'SESSION_LOCKED' });
  env.state.settings.focusLock.pendingUnlock.unlocksAt = Date.now() - 1;
  const restarted = store(env.state);
  assert.equal((await restarted.manager.getSettings()).blockShorts, true);
  assert.equal(restarted.state.settings.focusLock.pendingUnlock.unlocksAt, start.focusSessionUntil);
  vm.runInContext('Date.now = () => ' + start.focusSessionUntil, restarted.context);
  const expired = await restarted.manager.getSettings();
  assert.equal(expired.focusSessionLocked, false);
  assert.equal(expired.focusLock.enabled, true);
  assert.equal(expired.focusLock.pendingUnlock, null);
  assert.equal(expired.blockShorts, false);
});

test('locked sessions prevent new study exemptions but keep ordinary analytics working', async () => {
  const { manager, analytics } = streakStore();
  await manager.updateSettings({ exemptStudyChannels: true, dailyLimit: { enabled: true, limitMinutes: 30 } });
  await manager.startFocusSession(10, true);
  await assert.rejects(analytics.setChannelTag('@games', 'study'), { code: 'SESSION_LOCKED' });
  await analytics.setChannelTag('@games', 'leisure');
  await analytics.recordChannelWatch(60, '@games', 'Games', manager.getTodayString());
  assert.equal((await analytics.getFocusScore()).leisureSeconds, 60);
});

test('timed focus preserves learning tools and honors explicitly selected restrictions', async () => {
  const env = store();
  await env.manager.updateSettings({ blockShorts: true, blockRecommended: true, blockComments: true });
  const started = await env.manager.startFocusSession(25);
  assert.deepEqual(clone(env.policy.effective(started)), clone(started));
  for (const key of ['blockSidebar','blockPlaylist','blockMixPlaylists','blockVideoDescription','blockVideoButtons','blockLiveChat','blockSubscriptionsFeed','hideThumbnails','grayscaleMode']) {
    assert.equal(env.policy.effective(started)[key], false, key);
  }
  const ended = await env.manager.endFocusSession();
  assert.equal(ended.blockShorts, true);
  assert.equal(ended.blockRecommended, true);
  assert.equal(ended.blockComments, true);

  const strict = await env.manager.updateSettings({ scheduledBlocking: { enabled: true, schedules: [{ id:'work',label:'Work',enabled:true,days:[new Date().getDay()],startTime:'00:00',endTime:'00:00',mode:'strict' }] } });
  await env.manager.startFocusSession(25);
  assert.equal(env.policy.effective(await env.manager.getSettings()).blockPlaylist, true, 'explicit strict schedules still apply during timed sessions');
  assert.equal(strict.blockPlaylist, false, 'strict schedules never rewrite saved choices');
});

test('Focus Lock protects early session endings and cooldown applies with popup closed', async () => {
  const env = store();
  await locked(env);
  await env.manager.startFocusSession(60);
  await assert.rejects(env.manager.endFocusSession(), { code: 'LOCKED' });
  await assert.rejects(env.manager.updateSetting('focusSessionUntil', null), { code: 'LOCKED' });
  await env.manager.queueUnlock({ op: 'focusEnd', until: env.state.settings.focusSessionUntil }, '1234');
  env.state.settings.focusLock.pendingUnlock.unlocksAt = Date.now() - 1;
  const restarted = store(env.state);
  assert.equal((await restarted.manager.getSettings()).focusSessionUntil, null);
});

test('daily warning is claimed once across tabs and restarts without repeated writes', async () => {
  const env = store();
  await env.manager.updateSetting('dailyLimit', { enabled: true, limitMinutes: 30, warningEnabled: true });
  const day = env.manager.getTodayString();
  await env.manager.recordWatch(1500, 'first', day);
  const results = await Promise.all([env.manager.claimLimitWarning(), env.manager.claimLimitWarning()]);
  assert.equal(results.filter(result => result.claimed).length, 1);
  assert.equal(results[0].minutes, 5);
  const count = env.writes.length;
  await env.manager.claimLimitWarning();
  assert.equal(env.writes.length, count);
  assert.equal((await store(env.state).manager.claimLimitWarning()).claimed, false);
  await env.manager.updateNestedSetting('dailyLimit', 'limitMinutes', 31);
  assert.equal((await env.manager.claimLimitWarning()).claimed, false);
  await env.manager.recordWatch(60, 'next', day);
  assert.equal((await env.manager.claimLimitWarning()).claimed, true);
});

test('a delayed end command cannot cancel a newer focus session', async () => {
  const env = store();
  const first = await env.manager.startFocusSession(25);
  await env.manager.endFocusSession();
  const second = await env.manager.startFocusSession(60);
  const result = await env.manager.execute({ op: 'focusEnd', until: first.focusSessionUntil });
  assert.equal(result.focusSessionUntil, second.focusSessionUntil);
});

test('warnings respect off, snooze, dismissed limits, opt-out and short budgets', () => {
  const env = store(), s = env.manager.getDefaultSettings();
  s.dailyLimit = { enabled: true, limitMinutes: 5, warningEnabled: true };
  s.stats.todayWatchSeconds = 239;
  assert.equal(env.policy.limitWarning(s), 0);
  s.stats.todayWatchSeconds = 240;
  assert.equal(env.policy.limitWarning(s), 1);
  for (const patch of [{ extensionEnabled: false }, { snoozeUntil: Date.now() + 60000 }, { dailyLimit: { ...s.dailyLimit, warningEnabled: false } }, { stats: { ...s.stats, limitDismissedToday: true } }, { stats: { ...s.stats, todayWatchSeconds: 300 } }]) {
    assert.equal(env.policy.limitWarning({ ...s, ...patch }), 0);
  }
});

test('all shipped scripts compile and manifest references exist', () => {
  const manifest = JSON.parse(source('manifest.json'));
  for (const dir of ['utils','content','background','ui']) for (const file of fs.readdirSync(path.join(root,dir))) {
    if (file.endsWith('.js')) new vm.Script(source(`${dir}/${file}`), { filename: file });
  }
  for (const file of [...manifest.background.scripts, ...manifest.content_scripts.flatMap(c => [...c.js,...c.css])]) assert.ok(fs.existsSync(path.join(root,file)), file);
  assert.ok(manifest.background.service_worker && manifest.background.scripts);
});

test('concurrent commands from independent clients preserve settings and usage', async () => {
  const env = store();
  function client() {
    const c = vm.createContext({ console, browser: { runtime: { sendMessage: async ({command}) => ({ok:true,settings:await env.manager.execute(command)}) } } });
    vm.runInContext(source('utils/storage.js'),c); return c.StorageManager;
  }
  const a=client(), b=client();
  await Promise.all([a.updateSetting('blockComments',true), b.updateSetting('blockPlaylist',true), a.recordWatch(5,'a',a.getTodayString()), b.recordWatch(7,'b',b.getTodayString())]);
  const result=await a.getSettings();
  assert.equal(result.blockComments,true); assert.equal(result.blockPlaylist,true); assert.equal(result.stats.todayWatchSeconds,12);
  assert.equal(env.state.settings.stats,undefined);
  env.writes.length=0;
  await a.recordWatch(5,'c',a.getTodayString());
  assert.ok(env.writes.every(write => !write.settings), 'watch batches must not wake preference listeners');
});

test('watch retries are idempotent and previous-day batches cannot reset new usage', async () => {
  const {manager:m}=store(); const day=m.getTodayString();
  await m.recordWatch(5,'same',day); await m.recordWatch(5,'same',day);
  await m.recordWatch(7,'old','2000-01-01');
  assert.equal((await m.getSettings()).stats.todayWatchSeconds,5);
});

function streakStore(initial = {}) {
  const env = store(initial);
  vm.runInContext(source('utils/analytics.js'), env.context);
  env.analytics = env.context.IYT_Analytics;
  env.at = (day, hour = 12, minute = 0) => {
    env.context.timestamp = new Date(2026, 10, day, hour, minute).getTime();
    vm.runInContext('Date.now = () => timestamp', env.context);
  };
  env.at(10);
  return env;
}

test('one playback write updates usage, hours and channels exactly once, including retries and exempt time', async () => {
  const { manager, state, writes, analytics } = streakStore();
  const day = manager.getTodayString();
  await manager.updateSetting('exemptStudyChannels', true);
  writes.length = 0;
  const batch = { channelId: '@one', channelName: 'One', hour: 10, resetId: '' };
  await Promise.all([manager.recordWatch(15, 'one', day, batch), manager.recordWatch(15, 'one', day, batch)]);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].usage.stats.todayWatchSeconds, 15);
  assert.equal(writes[0].analytics.dailyHistory[day].totalSeconds, 15);
  await analytics.getHourlyDistribution();
  await analytics.updateStreaks();
  await manager.recordWatch(12, 'study', day, { ...batch, channelId: '@study', exempt: true });
  await manager.recordWatch(3, 'other', day, { ...batch, channelId: 'unknown' });
  assert.equal(state.usage.stats.todayWatchSeconds, 18);
  assert.equal(state.analytics.dailyHistory[day].totalSeconds, 30);
  assert.equal(state.analytics.dailyHistory[day].hours[10], 30);
  assert.deepEqual(state.analytics.dailyHistory[day].channels, { '@one': 15, '@study': 12 });
});

test('Reset Today removes only the active day, preserving tags, previous totals and batch deduplication', async () => {
  const env = streakStore();
  const { manager, analytics, state } = env;
  const yesterday = '2026-11-09', today = '2026-11-10';
  await manager.updateNestedSetting('dailyLimit', 'resetHour', 6);
  await analytics.recordChannelWatch(180, '@games', 'Games', yesterday, 11);
  await analytics.recordChannelWatch(300, '@games', 'Games', today, 18);
  await analytics.recordChannelWatch(600, '@study', 'Lessons', today, 19);
  await analytics.setChannelTag('@study', 'study');
  await manager.recordWatch(300, 'original', today);
  state.watchHistory = { [yesterday]: 3, [today]: 5 };
  state.usage.warningKey = today + ':10';
  env.at(11, 5, 59);
  env.writes.length = 0;
  await manager.resetDailyStats();
  assert.equal(env.writes.length, 1);
  assert.equal(state.usage.stats.todayWatchSeconds, 0);
  assert.equal(state.usage.warningKey, null);
  assert.deepEqual(state.watchHistory, { [yesterday]: 3 });
  assert.equal(state.analytics.dailyHistory[today], undefined);
  assert.equal(state.analytics.channels['@games'].seconds, 180);
  assert.equal(state.analytics.channels['@games'].lastSeen, yesterday);
  assert.equal(state.analytics.channels['@study'].seconds, 0);
  assert.equal(await analytics.getChannelTag('@study'), 'study');
  assert.equal((await analytics.getHourlyDistribution(1, 6)).peakWindow.hasData, false);
  assert.equal((await analytics.getHourlyDistribution(7, 6)).hours[11].seconds, 180);
  const stale = { channelId: '@games', hour: 18, resetId: '' };
  await manager.recordWatch(300, 'late', today, stale);
  await manager.recordWatch(60, 'late-study', today, { ...stale, exempt: true });
  assert.equal(state.analytics.dailyHistory[today], undefined, 'late batches cannot restore old totals');
  await manager.recordWatch(300, 'original', today);
  await manager.recordWatch(20, 'new', today, { ...stale, resetId: state.usage.stats.resetId });
  assert.equal(state.usage.stats.todayWatchSeconds, 20);
  assert.equal(state.analytics.dailyHistory[today].totalSeconds, 20);
});

test('Focus Lock defers clearing exempt watch history until the authorized reset runs', async () => {
  const env = streakStore();
  const { manager, analytics, state } = env;
  const today = manager.getTodayString();
  await locked(env);
  await analytics.recordChannelWatch(90, '@lesson', 'Lesson', today, 10);
  await assert.rejects(manager.resetDailyStats(), { code: 'LOCKED' });
  await manager.queueUnlock({ op: 'resetStats' }, '1234');
  assert.equal(state.analytics.dailyHistory[today].totalSeconds, 90);
  state.settings.focusLock.pendingUnlock.unlocksAt = env.context.timestamp - 1;
  await manager.execute({ op: 'reconcile' });
  assert.equal(state.analytics.dailyHistory[today], undefined);
  assert.equal(state.analytics.channels['@lesson'], undefined);
});

test('opening Stats cannot create a streak or keep a fabricated best on a fresh profile', async () => {
  const env = streakStore();
  const { analytics, manager, state } = env;
  const empty = { focusStreak: 0, longestStreak: 0, lastFocusDay: '' };
  await manager.getSettings();
  await analytics.getDailyHistory();
  assert.deepEqual(clone(await analytics.updateStreaks()), empty);
  assert.equal(state.analytics, undefined);
  state.analytics = {
    channels: {}, dailyHistory: { '2026-11-09': { totalSeconds: 0 } },
    streaks: { focusStreak: 30, longestStreak: 30, lastFocusDay: '2026-11-10' }
  };
  assert.deepEqual(clone(await analytics.getStreaks()), empty);
  assert.deepEqual(clone(await analytics.updateStreaks()), empty);
  assert.deepEqual(state.analytics.streaks, empty);
  env.writes.length = 0;
  await analytics.updateStreaks();
  assert.equal(env.writes.length, 0);
});

test('streaks count only completed consecutive local days and repair the best across gaps', async () => {
  const { analytics } = streakStore({ analytics: {
    channels: {}, streaks: { focusStreak: 30, longestStreak: 30 },
    dailyHistory: {
      '2026-11-01': { totalSeconds: 1 }, '2026-11-02': { totalSeconds: 60 },
      '2026-11-03': { totalSeconds: 120 }, '2026-11-05': { totalSeconds: 30 },
      '2026-11-06': { totalSeconds: 1800 }, '2026-11-08': { totalSeconds: 1799.9 },
      '2026-11-09': { totalSeconds: 300 }, '2026-11-10': { totalSeconds: 120 }
    }
  } });
  assert.deepEqual(clone(await analytics.updateStreaks()), {
    focusStreak: 2, longestStreak: 3, lastFocusDay: '2026-11-09'
  });
  assert.deepEqual(clone(await analytics.getStreaks(4, 5)), {
    focusStreak: 0, longestStreak: 3, lastFocusDay: '2026-11-05'
  });
});

test('the configured reset closes the real budget even with no Stats visits or channel data', async () => {
  const env = streakStore();
  const { manager, analytics, state } = env;
  await manager.updateNestedSetting('dailyLimit', 'resetHour', 6);
  await manager.recordWatch(1799, 'first', '2026-11-10');
  env.at(11, 5, 59);
  await manager.execute({ op: 'reconcile' });
  assert.equal((await analytics.getStreaks(6)).focusStreak, 0);
  env.at(11, 6);
  await manager.execute({ op: 'reconcile' });
  assert.equal((await analytics.getStreaks(6)).focusStreak, 1);
  assert.equal(state.analytics.dailyHistory['2026-11-10'].budgetSeconds, 1799);
  await analytics.recordChannelWatch(2400, '@study', 'Study', '2026-11-11');
  env.at(12);
  await manager.getSettings();
  const study = state.analytics.dailyHistory['2026-11-11'];
  assert.equal(study.budgetSeconds, 0, 'exempt viewing does not use the daily budget');
  assert.equal(study.totalSeconds, 2400, 'total watch history stays intact');
  assert.equal((await analytics.getStreaks(6)).focusStreak, 2);
  env.at(13);
  await manager.getSettings();
  assert.equal((await analytics.getStreaks(6)).focusStreak, 3, 'a recorded quiet day counts');
  await manager.recordWatch(1800, 'limit', '2026-11-13');
  env.at(14);
  await manager.getSettings();
  assert.deepEqual(clone(await analytics.updateStreaks(6)), {
    focusStreak: 0, longestStreak: 3, lastFocusDay: '2026-11-12'
  });
  env.at(17);
  await manager.getSettings();
  assert.equal(state.analytics.dailyHistory['2026-11-16'], undefined);
  assert.equal((await analytics.getStreaks(6)).focusStreak, 0);
});

test('streaks retain the last 30 completed days alongside unfinished watch time', async () => {
  const env = streakStore();
  for (let day = 1; day <= 33; day++) {
    env.at(day);
    await env.manager.getSettings();
  }
  await env.analytics.recordChannelWatch(10, '@test', 'Test', env.manager.getTodayString());
  assert.equal(Object.keys(env.state.analytics.dailyHistory).length, 31);
  assert.equal((await env.analytics.getStreaks()).focusStreak, 30);
  await env.analytics.reset();
  assert.equal((await env.analytics.getStreaks()).focusStreak, 0);
});

test('date reconciliation migrates legacy stats and never unconditionally resets today', async () => {
  const env=store(); const defaults=env.manager.getDefaultSettings(); defaults.stats.todayWatchSeconds=35;
  env.state.settings=clone(defaults);
  assert.equal((await env.manager.getSettings()).stats.todayWatchSeconds,35);
  await env.manager.execute({op:'reconcile'});
  assert.equal((await env.manager.getSettings()).stats.todayWatchSeconds,35);
  env.state.usage.stats.lastStatsReset='2000-01-01';
  assert.equal((await env.manager.getSettings()).stats.todayWatchSeconds,0);
});

test('invalid imports are rejected atomically with field-specific errors', async () => {
  const env=store();await env.manager.getSettings();const before=JSON.stringify(env.state);
  for (const input of [{scheduledBlocking:{schedules:'bad'}},{channelBlocklist:[42]},{dailyLimit:{limitMinutes:-1}},{dailyLimit:{resetHour:-1}},{dailyLimit:{resetHour:24}},{blockComments:'yes'},{unknown:true},{scheduledBlocking:{schedules:[{id:'"<input>',label:'x',enabled:true,days:[1],startTime:'09:00',endTime:'17:00',mode:'full'}]}}]) {
    assert.throws(()=>env.manager.importSettings(input),/Invalid setting/);
  }
  assert.equal(JSON.stringify(env.state),before);
});

test('portable backups remove PIN, deadlines, snooze and usage', () => {
  const env=store(), s=env.manager.getDefaultSettings();
  s.focusLock.pin='a'.repeat(64);s.focusLock.enabled=true;s.focusLock.pendingUnlock={unlocksAt:1};s.snoozeUntil=123;s.stats.todayWatchSeconds=30;
  const result=env.validate(s,true);assert.equal(result.focusLock.pin,null);assert.equal(result.focusLock.enabled,false);assert.equal(result.snoozeUntil,null);assert.equal(result.stats.todayWatchSeconds,0);
});

test('import validation deduplicates and trims channel and keyword blocklists', () => {
  const env=store(), s=env.manager.getDefaultSettings();
  s.channelBlocklist = ['  @creator  ', '@creator', '@other'];
  s.keywordBlocklist = ['podcast', '  podcast  ', 'gaming'];
  const result = env.validate(s, true);
  assert.equal(JSON.stringify(result.channelBlocklist), JSON.stringify(['@creator', '@other']));
  assert.equal(JSON.stringify(result.keywordBlocklist), JSON.stringify(['podcast', 'gaming']));
});

test('Focus Lock rejects every audited weakening path centrally', async () => {
  const env=store(),m=env.manager;
  const schedule={id:'work',label:'Work',enabled:true,days:[1],startTime:'09:00',endTime:'17:00',mode:'full'};
  await m.updateSettings({dailyLimit:{enabled:true,limitMinutes:30},scheduledBlocking:{enabled:true,schedules:[schedule]},channelBlocklist:['science']});
  await locked(env);
  const commands=[
    {op:'nested',parentKey:'dailyLimit',childKey:'limitMinutes',value:60},
    {op:'nested',parentKey:'dailyLimit',childKey:'resetHour',value:0},
    {op:'nested',parentKey:'stats',childKey:'limitDismissedToday',value:true},
    {op:'nested',parentKey:'focusLock',childKey:'cooldownMinutes',value:1},
    {op:'resetStats'}, {op:'reset'}, {op:'import',settings:{}},
    {op:'update',updates:{snoozeUntil:Date.now()+60000}},
    {op:'update',updates:{extensionEnabled:false}},
    {op:'update',updates:{scheduledBlocking:{enabled:true,schedules:[{...schedule,mode:'strict'}]}}},
    {op:'list',key:'channelBlocklist',value:'science',remove:true}
  ];
  for(const command of commands) await assert.rejects(m.execute(command),e=>e.code==='LOCKED',JSON.stringify(command));
  await m.updateNestedSetting('dailyLimit','limitMinutes',15);
});

test('delayed Clear all keeps entries added after confirmation across worker restarts', async () => {
  for (const key of ['channelBlocklist', 'keywordBlocklist', 'channelAllowlist', 'keywordAllowlist']) {
    const env = store();
    const allow = key.endsWith('Allowlist');
    await env.manager.updateSettings({ filterMode: allow ? 'allowlist' : 'blocklist', [key]: ['first'] });
    await locked(env);
    await assert.rejects(env.manager.clearList(key, ['first']), { code: 'LOCKED' });
    const cmd = key === 'channelBlocklist' ? { op: 'update', updates: { [key]: [] } }
      : { op: 'clearList', key, items: ['first'] };
    await env.manager.queueUnlock(cmd, '1234');
    if (allow) env.state.settings[key].push('later');
    else await env.manager.changeList(key, 'later');
    env.state.settings.focusLock.pendingUnlock.unlocksAt = Date.now() - 1;
    const restarted = store(env.state);
    await restarted.manager.execute({ op: 'reconcile' });
    assert.deepEqual(restarted.state.settings[key], ['later']);
    assert.equal(restarted.state.settings.focusLock.pendingUnlock, null);
  }
});

test('a large pending Clear all snapshot does not invalidate stored preferences', async () => {
  const env = store();
  const items = Array.from({ length: 900 }, (_, i) => String(i).padStart(160, 'x'));
  await env.manager.updateSetting('keywordBlocklist', items);
  await locked(env);
  await env.manager.queueUnlock({ op: 'clearList', key: 'keywordBlocklist', items }, '1234');
  const restarted = store(env.state);
  await restarted.manager.changeList('keywordBlocklist', 'keep');
  assert.equal(restarted.state.settingsRecovery, undefined);
  assert.equal(restarted.state.settings.keywordBlocklist.length, 901);
  restarted.state.settings.focusLock.pendingUnlock.unlocksAt = Date.now() - 1;
  await restarted.manager.execute({ op: 'reconcile' });
  assert.deepEqual(restarted.state.settings.keywordBlocklist, ['keep']);
});

test('PIN deadlines survive context restart and apply once without a popup', async () => {
  const env=store();await env.manager.updateSetting('blockHomeFeed',true);await locked(env);
  const command={op:'update',updates:{blockHomeFeed:false}};
  await assert.rejects(env.manager.queueUnlock(command,'9999'),/Incorrect PIN/);
  await env.manager.queueUnlock(command,'1234');
  assert.equal(env.state.settings.blockHomeFeed,true);
  env.state.settings.focusLock.pendingUnlock.unlocksAt=Date.now()-1;
  const restarted=store(env.state);
  assert.equal((await restarted.manager.getSettings()).blockHomeFeed,false);
  assert.equal(restarted.state.settings.focusLock.pendingUnlock,null);
  await restarted.manager.execute({op:'reconcile'});
  assert.equal(restarted.state.settings.blockHomeFeed,false);
});

test('strict settings, snooze and overnight schedules use one policy', () => {
  const env=store(),s=env.manager.getDefaultSettings(),p=env.policy;
  s.scheduledBlocking={enabled:true,schedules:[{id:'x',label:'x',enabled:true,days:[1],startTime:'22:00',endTime:'06:00',mode:'strict'}]};
  const tuesday=new Date(2026,8,29,2,0);
  const effective=p.effective(s,tuesday);
  assert.equal(effective.blockComments,true);assert.equal(effective.disableAutoplay,true);assert.equal(s.blockComments,false);
  assert.equal(p.schedules(s,new Date(2026,8,29,6,0)).length,0);
  s.snoozeUntil=tuesday.getTime()+60000;
  assert.equal(p.effective(s,tuesday).blockComments,false);
  s.snoozeUntil=null;s.extensionEnabled=false;assert.equal(p.schedules(s,tuesday).length,0);
});

test('reopening boundary includes overlapping and all-day schedules', () => {
  const env=store(),s=env.manager.getDefaultSettings();
  s.scheduledBlocking={enabled:true,schedules:[
    {enabled:true,days:[1],startTime:'09:00',endTime:'12:00',mode:'full'},
    {enabled:true,days:[1],startTime:'11:00',endTime:'17:00',mode:'full'}
  ]};
  assert.equal(env.policy.fullBlockEnds(s,new Date(2026,8,28,10,0)).getHours(),17);
  s.scheduledBlocking.schedules=[{enabled:true,days:[1],startTime:'09:00',endTime:'09:00',mode:'full'}];
  const end=env.policy.fullBlockEnds(s,new Date(2026,8,28,10,0));assert.equal(end.getDay(),2);assert.equal(end.getHours(),0);
});

test('queued schedule edits preserve schedules added during cooldown', async () => {
  const env=store(),m=env.manager;
  const first={id:'first',label:'First',enabled:true,days:[1],startTime:'09:00',endTime:'17:00',mode:'full'};
  await m.saveSchedule(first);await locked(env);
  await m.queueUnlock({op:'scheduleSave',schedule:{...first,endTime:'12:00'}},'1234');
  await m.saveSchedule({...first,id:'second',label:'Second'});
  env.state.settings.focusLock.pendingUnlock.unlocksAt=Date.now()-1;
  const result=await m.getSettings();
  assert.equal(result.scheduledBlocking.schedules.length,2);
  assert.equal(result.scheduledBlocking.schedules.find(s=>s.id==='first').endTime,'12:00');
});

test('snooze starts its full duration after the cooldown, not before', async () => {
  const env=store(),m=env.manager;await locked(env);
  await m.queueUnlock({op:'snooze',minutes:5},'1234');
  env.state.settings.focusLock.pendingUnlock.unlocksAt=Date.now()-1;
  const result=await m.getSettings();
  assert.ok(result.snoozeUntil>Date.now()+299000);
});

test('manual localization follows declared placeholder indices and preserves dollar text', async () => {
  const catalog={message_test:{message:'$SECOND$ / $FIRST$ / $$',placeholders:{first:{content:'$1'},second:{content:'$2'}}}};
  const requests=[];
  const context=vm.createContext({console,browser:{runtime:{sendMessage:async message=>{requests.push(message);return {ok:true,catalog};}},i18n:{getMessage:()=>''}},fetch:()=>{throw new Error('Content scripts must not fetch locale files');}});
  vm.runInContext(source('utils/i18n.js'),context);
  await context.I18N.setLanguage('fr');
  assert.equal(context.I18N.getMessage('message_test',['$&','two']),'two / $& / $');
  assert.deepEqual(requests.map(message=>message.lang).sort(),['en','fr']);
  assert.ok(requests.every(message=>message.type==='IYT_LOCALE'));
});

test('background serves local catalogs and rejects invalid locale paths and foreign senders', async () => {
  let listener;
  const fetched=[];
  const event={addListener(){}};
  const context=vm.createContext({console,fetch:async url=>{
    fetched.push(url);
    return {ok:true,json:async()=>({hello:{message:'Hello'}})};
  },StorageManager:{execute:async()=>({focusLock:{}}),reviewPrompt:async()=>false},browser:{
    runtime:{id:'test-extension',getURL:p=>'chrome-extension://test-extension/'+p,
      onMessage:{addListener:fn=>{listener=fn;}},onStartup:event,onInstalled:event},
    alarms:{get:async()=>null,create:async()=>{},clear:async()=>{},onAlarm:event}
  }});
  vm.runInContext(source('background/background.js'),context);
  const request=lang=>new Promise(resolve=>{
    assert.equal(listener({type:'IYT_LOCALE',lang},{id:'test-extension'},resolve),true);
  });
  assert.equal((await request('en')).catalog.hello.message,'Hello');
  assert.equal((await request('en')).ok,true);
  assert.equal(fetched.length,1);
  assert.equal(fetched[0],'chrome-extension://test-extension/_locales/en/messages.json');
  assert.equal((await request('../../manifest')).ok,false);
  assert.equal(listener({type:'IYT_LOCALE',lang:'fr'},{id:'foreign'},()=>assert.fail('Foreign sender accepted')),undefined);
  assert.equal(fetched.length,1);
});

test('schedule evaluation stops retrying after extension context invalidation', async () => {
  let reads=0, timers=0;
  const handlers=[];
  const context=vm.createContext({
    console:{warn(){assert.fail('Invalidated contexts should stop quietly');}},
    document:{documentElement:{},readyState:'complete',addEventListener:(_,fn)=>handlers.push(fn)},
    window:{addEventListener:(_,fn)=>handlers.push(fn)},
    browser:{storage:{onChanged:{addListener:fn=>handlers.push(()=>fn({settings:{}}))}}},
    MutationObserver:class {disconnect(){}},
    StorageManager:{getSettings:async()=>{reads++;throw new Error('Extension context invalidated.');}},
    clearTimeout(){},setTimeout(){timers++;}
  });
  vm.runInContext(source('content/scheduledBlocker.js'),context);
  await new Promise(resolve=>setImmediate(resolve));
  for(const handler of handlers) await handler();
  assert.equal(reads,1);
  assert.equal(timers,0);
});

test('schedule evaluation handles TypeError reading sendMessage without logging warnings or retrying', async () => {
  let reads=0, timers=0;
  const handlers=[];
  const context=vm.createContext({
    console:{warn(){assert.fail('sendMessage TypeError in orphaned content script should stop quietly');}},
    document:{documentElement:{},readyState:'complete',addEventListener:(_,fn)=>handlers.push(fn)},
    window:{addEventListener:(_,fn)=>handlers.push(fn)},
    browser:{storage:{onChanged:{addListener:fn=>handlers.push(()=>fn({settings:{}}))}}},
    MutationObserver:class {disconnect(){}},
    StorageManager:{getSettings:async()=>{reads++;throw new TypeError("Cannot read properties of undefined (reading 'sendMessage')");}},
    clearTimeout(){},setTimeout(){timers++;}
  });
  vm.runInContext(source('content/scheduledBlocker.js'),context);
  await new Promise(resolve=>setImmediate(resolve));
  for(const handler of handlers) await handler();
  assert.equal(reads,1);
  assert.equal(timers,0);
});

test('every release archive has fonts, all selectable languages and correct backgrounds', () => {
  const archives={}, fakeFs=Object.create(fs);
  fakeFs.writeFileSync=(file,data)=>archives[file]=data;
  fakeFs.statSync=file=>archives[file]?{size:archives[file].length}:fs.statSync(file);
  const module={exports:{}};
  const context=vm.createContext({require:name=>name==='fs'?fakeFs:require(name),module,__dirname:path.join(root,'scripts'),Buffer,process:{argv:[]},console:{log(){}}});
  vm.runInContext(source('scripts/package.cjs'),context);context.module.exports.packageExtension();
  assert.equal(Object.keys(archives).length,3);
  for(const [file,buffer] of Object.entries(archives)) {
    let offset=0;const entries=new Map();
    while(buffer.readUInt32LE(offset)===0x04034b50) {
      const size=buffer.readUInt32LE(offset+18),nameLength=buffer.readUInt16LE(offset+26),extra=buffer.readUInt16LE(offset+28);
      const name=buffer.subarray(offset+30,offset+30+nameLength).toString();const start=offset+30+nameLength+extra;
      const data=zlib.inflateRawSync(buffer.subarray(start,start+size));
      assert.equal(zlib.crc32(data),buffer.readUInt32LE(offset+14));entries.set(name,data);offset=start+size;
    }
    assert.equal([...entries.keys()].filter(k=>k.startsWith('fonts/')).length,4);
    const expectedLocales = fs.readdirSync(path.join(root, '_locales')).sort();
    const catalogs = [...entries.keys()].filter(k => k.startsWith('_locales/')).sort();
    assert.deepEqual(catalogs, expectedLocales.map(code => `_locales/${code}/messages.json`), file);
    for (const page of ['ui/popup.html', 'ui/options.html']) {
      const picker = entries.get(page).toString().match(/<select id="select-userLanguage"[^>]*>([\s\S]*?)<\/select>/)[1];
      const options = [...picker.matchAll(/<option value="([^"]+)"/g)].map(match => match[1]);
      assert.deepEqual(options.sort(), ['auto', ...expectedLocales].sort(), file + ' ' + page);
    }
    const manifest=JSON.parse(entries.get('manifest.json'));
    assert.ok(expectedLocales.includes(manifest.default_locale));
    for (const name of entries.keys()) {
      assert.ok(!/\.(?:md|map)$/.test(name), `Development file shipped: ${name}`);
      assert.ok(!['styles/ui.css','icons/icon-512.png'].includes(name), `Unused asset shipped: ${name}`);
    }
    const runtimePaths = [manifest.action.default_popup, ...Object.values(manifest.icons),
      ...(manifest.background.scripts || []), ...(manifest.background.service_worker ? [manifest.background.service_worker] : []),
      ...manifest.content_scripts.flatMap(script => [...(script.js || []), ...(script.css || [])])];
    for (const name of runtimePaths) assert.ok(entries.has(name), `Missing runtime file: ${name}`);
    for (const name of ['LICENSE', 'licenses/MIT-legacy.txt']) {
      assert.equal(entries.get(name)?.toString(), source(name), `Missing or stale license: ${name}`);
    }
    if(file.includes('firefox')) { assert.ok(manifest.background.scripts); assert.equal(manifest.background.service_worker,undefined); }
    else assert.equal(manifest.background.scripts,undefined);
    for(const match of entries.get('styles/popup.css').toString().matchAll(/url\(['"]?(\.\.\/[^)'"\s]+)/g)) assert.ok(entries.has(path.posix.normalize('styles/'+match[1])),match[1]);
  }
});

test('locale catalogs contain new labels without encoding corruption', () => {
  const english=JSON.parse(source('_locales/en/messages.json'));
  for(const lang of fs.readdirSync(path.join(root,'_locales'))) {
    const catalog=JSON.parse(source(`_locales/${lang}/messages.json`));
    for(const key of Object.keys(english)) {
      assert.ok(catalog[key],`${lang}: ${key}`);
      assert.ok(/^[a-zA-Z0-9_]+$/.test(key), `${lang}: ${key} must only contain [a-zA-Z0-9_] for Chrome manifest i18n compatibility`);
    }
    for(const key of ['scheduled_close_tab','scheduled_blank_screen','action_undo','channel_blocked']) assert.ok(!/^\?+[\s?$1]*$/.test(catalog[key].message),lang);
    for(const key of ['stats_callout_info','stats_tooltip_info','desc_block_shorts']) {
      assert.ok(!/\?/.test(catalog[key].message), `${lang}: ${key} contains damaged text`);
    }
    assert.ok(catalog.extensionName?.message?.length <= 75, `${lang} extensionName exceeds 75 chars: ${catalog.extensionName?.message?.length}`);
    const summary = catalog.extensionDescription.message;
    assert.ok(summary.trim() && summary.length <= 132, `${lang} extensionDescription must be 1–132 characters, got ${summary.length}`);
    assert.ok(!/[ØÙ]|à[¦¤]|\u00c3[\u00a0-\u00ff]|\u00d0[\u00b0-\u00bf]|\u00ce[\u0090-\u00bf]/.test(catalog.extensionName?.message), `${lang} extensionName has mojibake`);
  }
});

test('new focus messages are translated and retain their time placeholder', () => {
  const english = JSON.parse(source('_locales/en/messages.json'));
  const keys = ['focus_session_title','focus_session_description','focus_session_end','limit_warning_option','limit_warning_title','limit_warning_message','clear_status_off','clear_status_snoozed','clear_status_full','clear_status_strict','clear_status_until','clear_status_session','clear_status_session_paused','clear_status_remaining','clear_status_limit_reached','clear_status_dismissed','popup_chat','popup_comments','popup_home_limited','popup_autoplay','popup_description','popup_filtered','popup_reminders','desc_sidebar_navigation'];
  for (const lang of fs.readdirSync(path.join(root, '_locales'))) {
    const catalog = JSON.parse(source(`_locales/${lang}/messages.json`));
    for (const key of [...keys, 'focus_session_lock', 'focus_session_lock_hint', 'focus_session_locked_until']) {
      assert.ok(catalog[key]?.message?.trim(), `${lang}: ${key} is empty`);
      assert.ok(!/@@@\d{2}@@@|IYTSEP|__IYT_VALUE__/.test(catalog[key].message), `${lang}: ${key} leaked a translation marker`);
      if (lang !== 'en') assert.notEqual(catalog[key].message, english[key].message, `${lang}: ${key} was not translated`);
    }
    for (const key of ['focus_session_locked_until','limit_warning_message','clear_status_snoozed','clear_status_full','clear_status_strict','clear_status_until','clear_status_session','clear_status_session_paused','clear_status_remaining']) {
      assert.ok(catalog[key].message.includes('$value$'), `${lang}: ${key} lost the value placeholder`);
    }
  }
});

function timerHarness(overrides = {}, sessionFixture = false) {
  const env=store(); let settings=Object.assign(env.manager.getDefaultSettings(),overrides);
  let now=0, selectedVideo, timerId=0; const intervals=new Map(), timeouts=new Map(), nodes=new Map(), changes=[];
  const metadata={live:'False',clock:'2:00',liveBadge:null,ad:false,routeId:'abcdefghijk'};
  function element() {
    return { children:[], style:{}, classList:{add(){},remove(){}}, listeners:{},
      setAttribute(){}, getAttribute(){return null;}, querySelector(selector){return this.children.find(c=>c.tagName===selector)||null;}, closest(){return null;},
      append(...children){for(const child of children)this.appendChild(child);},
      appendChild(child){this.children.push(child);child.parentElement=this;if(child.id)nodes.set(child.id,child);},
      addEventListener(name,fn){(this.listeners[name] ||= new Set()).add(fn);},
      removeEventListener(name,fn){this.listeners[name]?.delete(fn);},
      remove(){if(this.id)nodes.delete(this.id);},
      emit(name){for(const fn of this.listeners[name]||[])fn({stopPropagation(){}});}
    };
  }
  const player=element(),video=Object.assign(element(),{isConnected:true,paused:false,seeking:false,readyState:4,currentTime:0,duration:120,playbackRate:1,ended:false,muted:false,volume:0.7});
  video.closest=selector=>sessionFixture && selector.includes('.ad')?(metadata.ad?player:null):player;video.pause=()=>{if(!video.paused){video.paused=true;video.emit('pause');}};video.play=async()=>{video.paused=false;video.emit('playing');};selectedVideo=video;
  const documentEvents={}, messages=[];
  const doc={body:element(),addEventListener(name,fn){(documentEvents[name] ||= []).push(fn);},getElementById:id=>nodes.get(id),createElement:tag=>Object.assign(element(),{tagName:tag}),
    querySelectorAll:()=>[video],
    querySelector:selector=>sessionFixture && selector.includes('miniplayer')?null
      :sessionFixture && selector==='.ad-showing, .ad-interrupting'?(metadata.ad?player:null)
      :sessionFixture && selector==='ytd-watch-flexy[video-id]'?{getAttribute:()=>metadata.routeId}
      :sessionFixture && selector==='meta[itemprop="isLiveBroadcast"]'?(metadata.live===null?null:{content:metadata.live})
      :sessionFixture && selector==='.ytp-live-badge'?metadata.liveBadge
      :sessionFixture && selector==='.ytp-time-duration'?{textContent:metadata.clock}
      :selector==='#movie_player'?player:selector.includes('video')&&!selector.includes('.ad')?selectedVideo:null};
  const location={pathname:'/watch',search:sessionFixture?'?v=abcdefghijk':'?v=one',href:sessionFixture?'https://www.youtube.com/watch?v=abcdefghijk':'https://www.youtube.com/watch?v=one'};
  const context=vm.createContext({document:doc,location,window:{location,addEventListener(){}},console,crypto:crypto.webcrypto,URLSearchParams,
    IYT_Policy:env.policy,I18N:{async setLanguage(){},getMessage:(key,subs,fallback)=>fallback,getDirection:()=> 'ltr'},
    StorageManager:{getTodayString:()=>env.manager.getTodayString(),getSettings:async()=>clone(settings),recordWatch:async seconds=>{settings.stats.todayWatchSeconds+=seconds;return clone(settings);},
      _request:async command=>{if(!env.state.settings)env.state.settings=clone(settings);settings=await env.manager.execute(command,videoContext());return clone(settings);},
      finishVideoNow:async token=>{settings=await env.manager.finishVideoNow(token);return clone(settings);}},
    performance:{now:()=>now},getComputedStyle:()=>({position:'relative'}),requestAnimationFrame:fn=>fn(),
    setInterval:fn=>{const id=++timerId;intervals.set(id,fn);return id;},clearInterval:id=>intervals.delete(id),
    setTimeout:fn=>{const id=++timerId;timeouts.set(id,fn);return id;},clearTimeout:id=>timeouts.delete(id),
    browser:{storage:{onChanged:{addListener:fn=>changes.push(fn)}},runtime:{id:'fixture',sendMessage(){},onMessage:{addListener:fn=>messages.push(fn)}}}
  });
  vm.runInContext(source('content/timerToast.js'),context);
  return {video,player,nodes,intervals,timeouts,context,location,changes,documentEvents,messages,metadata,
    message:msg=>new Promise(resolve=>{for(const fn of messages)fn(msg,{id:'fixture'},resolve);}),
    timer:context.window.__iytTimer, settings:()=>settings,
    select(value){selectedVideo=value;},async tick(seconds,mediaSeconds=seconds){now+=seconds*1000;video.currentTime+=mediaSeconds;for(const fn of [...intervals.values()])fn();await Promise.resolve();await Promise.resolve();},
    async change(patch){settings={...settings,...patch};for(const fn of changes)await fn({settings:{newValue:settings}});}
  };
}

test('Reset Today discards unflushed playback and restarts timing on the playing video', async () => {
  const h = timerHarness();
  const sent = [];
  h.context.StorageManager.recordWatch = async (seconds, id, day, playback) => {
    sent.push([seconds, playback.resetId]);
    return clone(h.settings());
  };
  await h.timer.attach();
  await h.tick(12);
  await h.change({ stats: { ...h.settings().stats, resetId: 'fresh' } });
  await h.tick(4);
  assert.deepEqual(sent, []);
  await h.tick(11);
  assert.deepEqual(sent, [[15, 'fresh']]);
});

test('one-video UI presents restrictions and unavailable states without changing settings', async () => {
  const env=store(), settings=env.manager.getDefaultSettings(), nodes=new Map();
  for(const id of ['btn-video-session-start','btn-video-session-finish','video-session-title','video-session-status','ext-badge'])
    nodes.set(id,{hidden:false,disabled:false,textContent:'',classList:{add(){},remove(){}}});
  const popup=source('ui/popup.js');
  const context=vm.createContext({IYT_Policy:env.policy,$:id=>nodes.get(id),t:(key,subs)=>key+(subs?':'+subs.join(','):''),
    setTimeout,clearTimeout,location:{pathname:'/ui/options.html'},
    isSupportedYouTubeTab:tab=>tab?.url?.startsWith('https://www.youtube.com/'),browser:{tabs:{query:async()=>[],sendMessage:async()=>null}}});
  vm.runInContext('let _s='+JSON.stringify(settings)+';'+popup.slice(popup.indexOf('let _videoInfo = null;'),popup.indexOf('async function startVideoSession()')),context);
  const baseline=JSON.stringify(settings);
  context.renderVideoSession();assert.equal(nodes.get('btn-video-session-start').hidden,false);
  await context.refreshVideoInfo();assert.equal(nodes.get('video-session-status').textContent,'video_session_reason_options');
  for(const [reason,patch] of [['off',{extensionEnabled:false}],['snooze',{snoozeUntil:Date.now()+60000}],
    ['budget',{dailyLimit:{enabled:true,limitMinutes:1},stats:{...settings.stats,todayWatchSeconds:60}}],
    ['schedule',{scheduledBlocking:{enabled:true,schedules:[{id:'test',label:'Test',enabled:true,days:[new Date().getDay()],startTime:'00:00',endTime:'00:00',mode:'full'}]}}]]) {
    context.patch=patch;vm.runInContext('_s={...'+baseline+',...patch};',context);
    assert.equal(context.localVideoSessionReason(),reason);context.renderVideoSession();
    assert.equal(nodes.get('video-session-status').textContent,'video_session_reason_'+reason);
  }
  const startedAt=Date.now(),session={token:'fixture',phase:'watching',videoId:'abcdefghijk',title:'A lesson',ownerTabId:1,ownerEpoch:'epoch',startedAt,sessionDeadline:startedAt+86400000,completedAt:null,breakUntil:null};
  context.session=session;vm.runInContext('_s={...'+baseline+',videoSession:session};',context);context.renderVideoSession();
  assert.equal(nodes.get('video-session-title').textContent,'A lesson');assert.equal(nodes.get('btn-video-session-start').hidden,true);
  assert.equal(nodes.get('btn-video-session-finish').hidden,false);
  session.phase='break';session.completedAt=startedAt;session.breakUntil=startedAt+300000;context.renderVideoSession();
  assert.equal(nodes.get('btn-video-session-finish').hidden,true,'break has no finish/skip action');
  assert.match(nodes.get('video-session-status').textContent,/video_session_break:5/);
  assert.equal(JSON.stringify(settings),baseline,'rendering does not mutate settings');
  for(const file of ['ui/popup.html','ui/options.html']) {
    const html=source(file);assert.ok(html.includes('id="btn-video-session-start"'));assert.ok(html.includes('data-i18n="stats_learning_share"'));
    assert.ok(html.includes('data-i18n="stats_busiest_hours"'));assert.ok(html.includes('id="video-session-status"'));
  }
});

test('one-video playback validates metadata, ignores ads, and latches completion before asynchronous break', async () => {
  const h=timerHarness({},true);await h.timer.attach();
  assert.equal((await h.message({type:'IYT_VIDEO_INFO'})).eligible,true);
  const started=await h.message({type:'IYT_VIDEO_START'});
  assert.equal(started.ok,true);
  assert.equal(h.video.paused,true,'start never automatically plays');
  await h.video.play();assert.equal(h.video.paused,false,'owner may resume chosen video');
  h.metadata.ad=true;h.video.currentTime=120;h.video.ended=true;h.video.emit('ended');
  await new Promise(setImmediate);
  assert.equal(h.settings().videoSession.phase,'watching','detected ad ending does not complete selected content');
  h.metadata.ad=false;
  h.video.currentTime=120;h.video.ended=true;h.video.emit('ended');
  await h.video.play();assert.equal(h.video.paused,true,'completion latch blocks immediate replay');
  await new Promise(setImmediate);
  assert.equal(h.settings().videoSession.phase,'break');
  const until=h.settings().videoSession.breakUntil;
  h.video.emit('ended');await new Promise(setImmediate);
  assert.equal(h.settings().videoSession.breakUntil,until);
  assert.ok(h.nodes.has('iyt-video-session-overlay'));
});

test('one-video metadata rejects unknown duration, live or unresolved identity and guard covers new audio', async () => {
  const h=timerHarness({},true);await h.timer.attach();
  h.video.duration=Infinity;assert.equal((await h.message({type:'IYT_VIDEO_INFO'})).eligible,false);
  h.video.duration=120;h.metadata.live='True';
  assert.equal((await h.message({type:'IYT_VIDEO_INFO'})).eligible,false,'finite DVR duration is still live');
  h.metadata.live=null;h.metadata.liveBadge={hidden:false};
  assert.equal((await h.message({type:'IYT_VIDEO_INFO'})).eligible,false,'visible live badge overrides duration clock');
  h.metadata.liveBadge=null;h.metadata.clock='';
  assert.equal((await h.message({type:'IYT_VIDEO_INFO'})).eligible,false,'missing non-live evidence fails safely');
  h.metadata.live='False';h.location.search='?v=other123456';assert.equal((await h.message({type:'IYT_VIDEO_INFO'})).eligible,false);
  h.location.search='?v=abcdefghijk';
  await h.message({type:'IYT_VIDEO_START'});
  const audio={paused:false,pause(){this.paused=true;}};
  for(const fn of h.documentEvents.play)fn({target:audio});
  assert.equal(audio.paused,true,'document guard stops unrelated inserted media');
});

test('timer counts elapsed playback when callbacks are delayed, not callback count', async () => {
  const h=timerHarness();await h.timer.attach();await h.tick(12);
  assert.equal(h.settings().stats.todayWatchSeconds,0);
  h.video.pause();assert.equal(h.intervals.size,0);
  assert.equal(h.settings().stats.todayWatchSeconds,12);
  await h.tick(20,0);assert.equal(h.settings().stats.todayWatchSeconds,12);
});

test('watch time syncs every fifteen seconds and every five near the daily limit', async () => {
  const h=timerHarness({dailyLimit:{enabled:true,limitMinutes:60}});
  await h.timer.attach();await h.tick(14);
  assert.equal(h.settings().stats.todayWatchSeconds,0);
  await h.tick(1);assert.equal(h.settings().stats.todayWatchSeconds,15);
  await h.tick(14);assert.equal(h.settings().stats.todayWatchSeconds,15);
  await h.tick(1);assert.equal(h.settings().stats.todayWatchSeconds,30);
  h.timer.detach();
  const near=timerHarness({dailyLimit:{enabled:true,limitMinutes:60,warningEnabled:false}});
  near.settings().stats.todayWatchSeconds=3295;
  await near.timer.attach();await near.tick(4);
  assert.equal(near.settings().stats.todayWatchSeconds,3295);
  await near.tick(1);assert.equal(near.settings().stats.todayWatchSeconds,3300);
  await near.tick(5);assert.equal(near.settings().stats.todayWatchSeconds,3305);
  await near.tick(2);near.timer.detach();
  assert.equal(near.settings().stats.todayWatchSeconds,3307);
});

test('buffering and seeking do not count as playback', async () => {
  const h=timerHarness();await h.timer.attach();h.video.readyState=2;h.video.emit('waiting');
  await h.tick(10,0);assert.equal(h.settings().stats.todayWatchSeconds,0);
  h.video.readyState=4;h.video.emit('playing');await h.tick(5);assert.equal(h.settings().stats.todayWatchSeconds,0);
  h.video.seeking=true;h.video.emit('seeking');await h.tick(10,90);h.video.seeking=false;h.video.emit('seeked');
  await h.tick(5);h.video.pause();assert.equal(h.settings().stats.todayWatchSeconds,10);
});

test('disabled and snoozed timers never pause playback or mount a limit overlay', async () => {
  for(const overrides of [{extensionEnabled:false},{snoozeUntil:Date.now()+60000}]) {
    const h=timerHarness({...overrides,dailyLimit:{enabled:true,limitMinutes:1}});h.settings().stats.todayWatchSeconds=60;
    await h.timer.attach();await h.tick(2);
    assert.equal(h.video.paused,false);assert.equal(h.nodes.has('iyt-limit-overlay'),false);
  }
});

test('finish-video grace survives paused same-player attachment; route change revokes it', async () => {
  const h=timerHarness({dailyLimit:{enabled:true,limitMinutes:1}});await h.timer.attach();await h.tick(61);
  assert.equal(h.video.paused,true);let overlay=h.nodes.get('iyt-limit-overlay');assert.ok(overlay);
  const actions=overlay.children.at(-1);actions.children[0].emit('click');
  assert.equal(h.video.paused,false);h.video.pause();await h.timer.attach();await h.video.play();
  assert.equal(h.video.paused,false);assert.equal(h.nodes.has('iyt-limit-overlay'),false);
  h.location.search='?v=two';await h.timer.attach();assert.equal(h.video.paused,true);assert.ok(h.nodes.has('iyt-limit-overlay'));
});

test('navigation cancels a pending video poll and home cannot acquire a limit overlay', async () => {
  const h=timerHarness({dailyLimit:{enabled:true,limitMinutes:1}});h.select(null);
  const pending=h.timer.attach();h.location.pathname='/';h.timer.detach();h.select(h.video);
  for(const fn of h.timeouts.values())fn();await pending;
  h.settings().stats.todayWatchSeconds=60;await h.change({extensionEnabled:true});
  assert.equal(h.intervals.size,0);assert.equal(h.nodes.has('iyt-limit-overlay'),false);
});

test('unrelated player mutations do not schedule document scans; card changes still filter', () => {
  const s=source('content/blocker.js');
  let observe, filters=0, autoplay=0;
  const context=vm.createContext({
    document:{body:{},addEventListener(){}},
    MutationObserver:class {constructor(fn){observe=fn;}observe(){}},
    _settings:{blockShorts:true,limitHomeFeed:false},isEffectiveActive:()=>true,
    needsCardObservation:()=>true,configureDomObserver(){},
    getCardContainer:node=>node.card || null,
    scheduleHomeFeedLimit(){},
    scheduleFilterScanForNodes:()=>filters++,scheduleAutoplay:()=>autoplay++,scanAllCards(){}
  });
  vm.runInContext(s.slice(s.indexOf('function initDomObserver()'),s.indexOf("if (document.readyState === 'loading')",s.indexOf('function initDomObserver()'))),context);
  context.initDomObserver();
  const player={nodeType:1,closest:()=>null,matches:()=>false};
  for(let i=0;i<1000;i++) observe([{type:'attributes',attributeName:'aria-label',target:player,addedNodes:[]}]);
  assert.equal(filters,0);assert.equal(autoplay,0);
  const card={...player,card:{}};
  observe([{type:'characterData',target:{nodeType:3,parentElement:card},addedNodes:[]}]);
  assert.equal(filters,1);assert.equal(autoplay,0);
  observe([{type:'childList',target:player,addedNodes:[card]}]);
  assert.equal(filters,2);assert.equal(autoplay,1);
});

test('continuous mutations cannot postpone card filtering indefinitely', () => {
  const s=source('content/blocker.js');
  let callback, timers=0;
  const context=vm.createContext({_settings:{enableQuickBlock:true},isEffectiveActive:()=>true,
    setTimeout:fn=>{callback=fn;return ++timers;},clearTimeout:()=>assert.fail('Pending batch must not restart')});
  vm.runInContext(s.slice(s.indexOf('let _filterDebounceTimer'),s.indexOf('function flushPendingFilterNodes')),context);
  let flushed=0;context.flushPendingFilterNodes=()=>flushed++;
  for(let i=0;i<1000;i++) context.scheduleFilterScanForNodes([{nodeType:1,isConnected:true}]);
  assert.equal(timers,1);callback();assert.equal(flushed,1);
});

test('feed nudges stop without progress, retry new cards, and ignore detached grids', () => {
  const s=source('content/blocker.js');
  const pending=[];let resizes=0;
  const grid={isConnected:true};
  const context=vm.createContext({WeakMap,Event,location:{pathname:'/',search:''},
    _settings:{limitHomeFeed:true},isEffectiveActive:()=>true,isHomePage:()=>true,
    setTimeout:fn=>{pending.push(fn);return pending.length;},
    window:{dispatchEvent:()=>resizes++,scrollY:1},document:{querySelector:()=>null}});
  vm.runInContext(s.slice(s.indexOf('let _nudgeTimer'),s.indexOf('function limitHomeFeedEnforce')),context);
  for(let i=0;i<100;i++) {context.triggerScrollerNudge(grid,1);pending.shift()?.();}
  assert.equal(resizes,4,'Only two nudges, each dispatching resize and scroll');
  context.triggerScrollerNudge(grid,2);pending.shift()();assert.equal(resizes,6);
  grid.isConnected=false;
  context.triggerScrollerNudge(grid,2);pending.shift()();assert.equal(resizes,6);
});

test('overlapping navigation scans share bounded deadlines without starvation', () => {
  const s=source('content/blocker.js');let scans=0;
  const callbacks=[];
  const context=vm.createContext({document:{},scanAllCards:()=>scans++,setTimeout:(fn,ms)=>{callbacks.push({fn,ms});return callbacks.length;}});
  vm.runInContext(s.slice(s.indexOf('const _routeFilterTimers'),s.indexOf('let _isApplyingClasses')),context);
  for(let i=0;i<100;i++) {context.scheduleFullFilterScan(80);context.scheduleFullFilterScan(1000);}
  assert.equal(callbacks.length,2);
  callbacks.forEach(({fn})=>fn());assert.equal(scans,2);
  context.scheduleFullFilterScan(80);assert.equal(callbacks.length,3);
});

test('observer follows filtering, autoplay, feed limiting, off and snooze settings', () => {
  const s=source('content/blocker.js');const options=[];let disconnects=0;
  const settings={extensionEnabled:true,enableQuickBlock:false,channelBlocklist:[],keywordBlocklist:[]};
  const context=vm.createContext({_settings:settings,document:{body:{}},
    isEffectiveActive:s=>s.extensionEnabled && !s.snoozeUntil,
    clearTimeout(){},_filterDebounceTimer:1,_pendingFilterNodes:new Set([{}]),_pendingFullFilterScan:true});
  vm.runInContext(s.slice(s.indexOf('let _domObserver'),s.indexOf('function initDomObserver')),context);
  context.observer={disconnect:()=>disconnects++,observe:(_,value)=>options.push(value)};
  vm.runInContext('_domObserver = observer',context);
  context.configureDomObserver();assert.equal(options.length,0);assert.equal(disconnects,1);
  assert.equal(context._pendingFilterNodes.size,0);
  settings.disableAutoplay=true;context.configureDomObserver();
  assert.equal(options.at(-1).attributes,undefined);assert.equal(options.at(-1).childList,true);
  settings.enableQuickBlock=true;context.configureDomObserver();assert.equal(options.at(-1).characterData,true);
  settings.enableQuickBlock=false;settings.keywordBlocklist=['test'];context.configureDomObserver();
  assert.equal(options.length,2,'Same observation mode must not reconnect and discard queued records');
  settings.extensionEnabled=false;context.configureDomObserver();assert.equal(disconnects,4);
  settings.extensionEnabled=true;context.configureDomObserver();assert.equal(options.length,3);
  settings.snoozeUntil=123;context.configureDomObserver();assert.equal(disconnects,6);
  settings.snoozeUntil=null;settings.keywordBlocklist=[];settings.disableAutoplay=false;settings.limitHomeFeed=true;
  context.configureDomObserver();assert.equal(options.at(-1).attributes,undefined);
});

test('large mutation bursts release queued DOM references and still run filtering', () => {
  const s=source('content/blocker.js');
  let callback, scans=0;
  const context=vm.createContext({_settings:{enableQuickBlock:true},isEffectiveActive:()=>true,document:{},
    setTimeout:fn=>{callback=fn;return 1;},scanAllCards:()=>scans++});
  vm.runInContext(s.slice(s.indexOf('let _filterDebounceTimer'),s.indexOf('const _routeFilterTimers')),context);
  for(let i=0;i<10000;i++) context.scheduleFilterScanForNodes([{nodeType:1,isConnected:true}]);
  assert.equal(vm.runInContext('_pendingFilterNodes.size',context),0);
  callback();assert.equal(scans,1);
  assert.equal(vm.runInContext('_pendingFullFilterScan',context),false);
  context.scheduleFilterScanForNodes([{nodeType:1,isConnected:false}]);
  callback();assert.equal(scans,1);
});

test('dialog releases removed page sections and cleans up if its overlay disappears', () => {
  let notify, disconnected=0;
  const previous={isConnected:true,getClientRects:()=>[],focus(){}};
  const sibling={isConnected:true,inert:false};
  const body={children:[]};
  const overlay={isConnected:true,parentElement:body,setAttribute(){},hasAttribute:()=>true,
    querySelectorAll:()=>[],focus(){}};
  body.children=[overlay,sibling];
  const context=vm.createContext({document:{body,documentElement:{},activeElement:previous,addEventListener(){}},
    MutationObserver:class {constructor(fn){notify=fn;}observe(){}disconnect(){disconnected++;}}});
  vm.runInContext(source('utils/dialog.js'),context);
  context.IYT_Dialog.open(overlay);assert.equal(sibling.inert,true);
  sibling.isConnected=false;body.children=[overlay];notify();
  assert.equal(sibling.inert,false);
  // Once released, closing the dialog must no longer mutate this old node.
  sibling.inert=true;
  const before=disconnected;overlay.isConnected=false;notify();
  assert.equal(disconnected,before+1);assert.equal(sibling.inert,true);
});

test('navigation handles invalidated storage and timer promises and stops retrying', async () => {
  for (const failure of ['storage','timer']) {
    let reads=0,detaches=0,timers=0;
    const events=[];
    const context=vm.createContext({
      console:{warn(){assert.fail('Expected invalidation should stop quietly');}},
      location:{pathname:failure==='storage'?'/feed/subscriptions':'/watch',search:''},
      document:{readyState:'complete',addEventListener:(_,fn)=>events.push(fn)},
      window:{addEventListener:(_,fn)=>events.push(fn),
        __iytBlocker:{applyAllSettings:async()=>{reads++;if(failure==='storage')throw new Error('Extension context invalidated.');}},
        __iytTimer:{detach:()=>detaches++,attach:async()=>{throw new Error('Extension context invalidated.');}}},
      setTimeout:()=>++timers,clearTimeout(){}
    });
    vm.runInContext(source('content/youtubeObserver.js'),context);
    await new Promise(resolve=>setImmediate(resolve));
    for(const event of events) event();
    assert.equal(reads,1);assert.ok(detaches>=1);assert.equal(timers,0);
  }
});

test('watch tracking stops after invalidation without retrying or restarting playback timers', async () => {
  const h=timerHarness();
  let requests=0;
  h.context.StorageManager.recordWatch=()=>{requests++;throw new Error('Extension context invalidated.');};
  await h.timer.attach();await h.tick(15);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests,1);assert.equal(h.intervals.size,0);assert.equal(h.timeouts.size,0);
  await h.timer.attach();h.video.emit('playing');await h.tick(10);
  assert.equal(requests,1);assert.equal(h.intervals.size,0);
});

test('invalidated locale messaging stops further requests for both sync and async failures', async () => {
  for(const asynchronous of [false,true]) {
    let requests=0;
    const context=vm.createContext({console:{warn(){assert.fail('Expected invalidation should stop quietly');}},
      browser:{runtime:{sendMessage(){requests++;const error=new Error('Extension context invalidated.');
        if(asynchronous)return Promise.reject(error);throw error;}},i18n:{getMessage:()=>''}}});
    vm.runInContext(source('utils/i18n.js'),context);
    await context.I18N.setLanguage('auto');await context.I18N.setLanguage('fr');
    assert.equal(requests,1);
    assert.equal(context.I18N.getMessage('missing',null,'Fallback'),'Fallback');
  }
});

test('StorageManager._request rejects with CONTEXT_INVALIDATED when runtime.sendMessage is missing', async () => {
  const context = vm.createContext({ console, browser: {} });
  vm.runInContext(source('utils/storage.js'), context);
  await assert.rejects(
    () => context.StorageManager.getSettings(),
    err => err.code === 'CONTEXT_INVALIDATED' && /Extension context invalidated/i.test(err.message)
  );
});

test('missing runtime sendMessage is treated as context invalidation without console warnings', async () => {
  const context = vm.createContext({
    console: { warn() { assert.fail('TypeError on missing sendMessage should stop quietly'); } },
    browser: { storage: { onChanged: { addListener: () => {} } } },
    MutationObserver: class { disconnect() {} },
    StorageManager: {
      getSettings: async () => {
        throw new TypeError("Cannot read properties of undefined (reading 'sendMessage')");
      }
    },
    document: { documentElement: {}, readyState: 'complete', addEventListener: () => {} },
    window: { addEventListener: () => {} },
    clearTimeout() {}, setTimeout() {}
  });
  vm.runInContext(source('content/scheduledBlocker.js'), context);
  await new Promise(resolve => setImmediate(resolve));
});

test('popup invalidation recovery tells the user to reopen without retrying storage', () => {
  let handler, message, prevented=false;
  const s=source('ui/popup.js');
  const context=vm.createContext({window:{addEventListener:(_,fn)=>handler=fn},
    showToast:text=>message=text,StorageManager:{getSettings:()=>assert.fail('Must not retry a dead context')}});
  vm.runInContext(s.slice(s.indexOf("window.addEventListener('unhandledrejection'"),s.indexOf('function renderPendingUnlockBanner')),context);
  handler({reason:new Error('Extension context invalidated.'),preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.match(message,/reopen/);
});

test('channel matches are exact and do not inherit page ownership', () => {
  const s=source('content/blocker.js');
  const code=s.slice(s.indexOf('function cleanChannelText'),s.indexOf('function getCardTitle'))+s.slice(s.indexOf('function matchesChannel'),s.indexOf('function matchesKeyword'));
  const context=vm.createContext({});vm.runInContext(code,context);
  assert.equal(context.matchesChannel({names:['ScienceDaily'],handles:[]},['Science'],null),false);
  assert.equal(context.matchesChannel({names:['Science'],handles:[]},['Science'],null),true);
  assert.equal(context.matchesChannel({names:['Other'],handles:[]},['Science'],{name:'Science'}),false);
});


test('mix playlist blocking suppresses radio cards, shelves, lockups and dynamic feeds via zero-flash CSS', () => {
  const css = source('styles/blocker.css');
  const js = source('content/blocker.js');

  // Verify CSS contains comprehensive high-specificity rules for iyt-no-mix-playlists
  const mixSection = css.slice(css.indexOf('MIX / RADIO PLAYLISTS'), css.indexOf('MERCH / TICKETS / OFFERS'));
  assert.ok(mixSection.includes('display: none !important;'));

  // Dedicated radio elements
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-radio-renderer'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-compact-radio-renderer'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-grid-radio-renderer'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytm-radio-renderer'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytm-compact-radio-renderer'));

  // Feed items & lockups with list=RD or start_radio=1
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-rich-item-renderer:has(a[href*="list=RD"])'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-rich-item-renderer:has(a[href*="start_radio=1"])'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-compact-video-renderer:has(a[href*="list=RD"])'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists yt-lockup-view-model:has(a[href*="list=RD"])'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-video-renderer:has(a[href*="list=RD"])'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-playlist-renderer:has(a[href*="list=RD"])'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists ytd-rich-section-renderer:has(a[href*="list=RD"])'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists .ytp-videowall-still[data-is-mix="true"]'));
  assert.ok(mixSection.includes('html.iyt-no-mix-playlists .ytp-ce-element:has(a[href*="list=RD"])'));

  // Blocker.js card container registration
  assert.ok(js.includes("'ytd-compact-radio-renderer'"));
  assert.ok(js.includes("'ytd-grid-radio-renderer'"));
});

test('end screen card blocking suppresses recommendation cards without blurring video player', () => {
  const css = source('styles/blocker.css');

  // Verify CSS contains targeted selectors for iyt-no-endscreen-cards without dangerous generic wildcards
  assert.ok(!css.includes('html.iyt-no-endscreen-cards [class*="ytp-ce-"]'));
  assert.ok(css.includes('html.iyt-no-endscreen-cards .ytp-ce-element'));
  assert.ok(css.includes('html.iyt-no-endscreen-cards .ytp-ce-video'));
  assert.ok(css.includes('html.iyt-no-endscreen-cards .ytp-ce-playlist'));

  // Verify blur prevention and backdrop-filter reset rules are present
  assert.ok(css.includes('backdrop-filter: blur(0px) !important;'));
  assert.ok(css.includes('html.iyt-no-endscreen-cards video'));
  assert.ok(css.includes('html.iyt-no-endscreen-cards .ytp-player-content'));
});


test('multi-creator collab cards extract all anchor hrefs matching /@ and /channel/ across metadata and avatars and filter correctly', () => {
  const s = source('content/blocker.js');
  const code = s.slice(s.indexOf('function cleanChannelText'), s.indexOf('function getCurrentPageChannelInfo')) +
    s.slice(s.indexOf('function matchesChannel'), s.indexOf('function matchesKeyword'));
  const context = vm.createContext({ decodeURIComponent });
  vm.runInContext(code, context);

  // 1. Multi-creator collab card with avatar links, metadata byline links, and a video title link
  const avatarLink1 = {
    getAttribute: attr => attr === 'href' ? '/@CreatorA' : (attr === 'title' ? 'Creator A' : null),
    textContent: '',
    closest: sel => sel.includes('#avatar-link')
  };
  const avatarLink2 = {
    getAttribute: attr => attr === 'href' ? '/channel/UCCollaborator2' : (attr === 'aria-label' ? "Go to Creator B's channel" : null),
    textContent: '',
    closest: sel => sel.includes('#avatar-link')
  };
  const bylineTextContainer = {
    getAttribute: () => null,
    textContent: 'Creator A and Creator B',
    closest: () => null
  };
  const bylineLink1 = {
    getAttribute: attr => attr === 'href' ? 'https://www.youtube.com/@CreatorA' : null,
    textContent: 'Creator A',
    closest: sel => sel.includes('#channel-name')
  };
  const bylineLink2 = {
    getAttribute: attr => attr === 'href' ? '/@CreatorB' : null,
    textContent: 'Creator B',
    closest: sel => sel.includes('#channel-name')
  };
  const videoTitleLink = {
    getAttribute: attr => attr === 'href' ? '/watch?v=12345' : (attr === 'title' ? 'Mega Collab Video' : null),
    textContent: 'Mega Collab Video',
    closest: () => null
  };

  const card = {
    nodeType: 1,
    querySelectorAll: selector => {
      if (selector.includes('media-item-byline')) {
        return [bylineTextContainer, bylineLink1, bylineLink2];
      }
      return [avatarLink1, avatarLink2, bylineLink1, bylineLink2, videoTitleLink];
    }
  };

  const info = context.getCardChannelInfo(card);

  // Assert all handles and channel IDs are extracted across metadata and avatar links
  assert.ok(info.handles.includes('@creatora'), 'Must include @creatora');
  assert.ok(info.handles.includes('creatora'), 'Must include creatora');
  assert.ok(info.handles.includes('@creatorb'), 'Must include @creatorb');
  assert.ok(info.handles.includes('creatorb'), 'Must include creatorb');
  assert.ok(info.ids.includes('uccollaborator2'), 'Must include uccollaborator2');

  // Assert display names are captured without leaking video titles
  assert.ok(info.names.includes('Creator A and Creator B'));
  assert.ok(info.names.includes('Creator A'));
  assert.ok(info.names.includes('Creator B'));
  assert.ok(!info.names.includes('Mega Collab Video'), 'Video title must not leak into channel names');

  // Assert matchesChannel blocks when any creator is in channelBlocklist
  assert.equal(context.matchesChannel(info, ['@creatorb'], null), true, 'Block by collaborator handle');
  assert.equal(context.matchesChannel(info, ['creatora'], null), true, 'Block by uploader handle without @');
  assert.equal(context.matchesChannel(info, ['UCCollaborator2'], null), true, 'Block by collaborator channel ID');
  assert.equal(context.matchesChannel(info, ['/channel/UCCollaborator2'], null), true, 'Block by collaborator channel URL');
  assert.equal(context.matchesChannel(info, ['Creator B'], null), true, 'Block by collaborator display name');
  assert.equal(context.matchesChannel(info, ['@othercreator'], null), false, 'Unrelated channel must not match');

  // 2. Collab popover card where visible text string is "Creator A and 1 other"
  const popoverCard = {
    nodeType: 1,
    querySelectorAll: selector => {
      if (selector.includes('media-item-byline')) {
        return [{ getAttribute: () => null, textContent: 'Creator A and 1 other', closest: () => null }];
      }
      return [
        { getAttribute: attr => attr === 'href' ? '/@CreatorA' : null, textContent: 'Creator A', closest: sel => sel.includes('#byline') },
        { getAttribute: attr => attr === 'href' ? '/@HiddenCollab' : null, textContent: '', closest: sel => sel.includes('ytd-collaborations-badge-renderer') }
      ];
    }
  };

  const popoverInfo = context.getCardChannelInfo(popoverCard);
  assert.ok(popoverInfo.handles.includes('@hiddencollab'), 'Collab popover link handle must be extracted');
  assert.equal(context.matchesChannel(popoverInfo, ['@hiddencollab'], null), true, 'Popover collaborator must trigger block');
});


test('local activity days, analytics and alarms agree through both DST changes', async () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = 'America/New_York';
    const { manager, context } = store();
    const bg = source('background/background.js');
    vm.runInContext(bg.slice(bg.indexOf('function getNextResetTime'), bg.indexOf('function scheduleDeadlines')), context);
    vm.runInContext(source('utils/analytics.js'), context);
    for (const [day, previous] of [['2026-03-08', '2026-03-07'], ['2026-11-01', '2026-10-31']]) {
      const boundary = new Date(day + 'T04:00:00').getTime();
      assert.equal(context.getNextResetTime(4, new Date(boundary - 1)), boundary);
      for (const [now, key] of [[boundary - 1, previous], [boundary, day]]) {
        assert.equal(manager.getTodayString(4, now), key);
        vm.runInContext('Date.now = () => ' + now, context);
        const history = await context.IYT_Analytics.getDailyHistory(2, 4);
        assert.equal(history[1].dateStr, key);
        if (now === boundary) assert.equal(history[0].dateStr, previous);
      }
    }
    assert.equal(context.getNextResetTime(2, new Date('2026-03-08T04:00:00')), new Date('2026-03-09T02:00:00').getTime());
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test('daily reset hour shifts activity day boundary so late-night sessions belong to previous day quota', () => {
  const getToday = store().manager.getTodayString;

  // With 4:00 AM reset (Night Owl default):
  const lateNight1145PM = new Date(2026, 9, 31, 23, 45, 0).getTime();
  const pastMidnight130AM = new Date(2026, 10, 1, 1, 30, 0).getTime();
  const earlyMorning359AM = new Date(2026, 10, 1, 3, 59, 59).getTime();
  const resetMorning400AM = new Date(2026, 10, 1, 4, 0, 0).getTime();
  const morning800AM = new Date(2026, 10, 1, 8, 0, 0).getTime();

  assert.equal(getToday(4, lateNight1145PM), '2026-10-31', '11:45 PM is Oct 31');
  assert.equal(getToday(4, pastMidnight130AM), '2026-10-31', '1:30 AM is still Oct 31 quota (no midnight refill)');
  assert.equal(getToday(4, earlyMorning359AM), '2026-10-31', '3:59:59 AM is still Oct 31 quota');
  assert.equal(getToday(4, resetMorning400AM), '2026-11-01', '4:00:00 AM flips to Nov 01 fresh budget');
  assert.equal(getToday(4, morning800AM), '2026-11-01', '8:00 AM is Nov 01');

  // With 0:00 (Midnight reset):
  assert.equal(getToday(0, lateNight1145PM), '2026-10-31', 'Midnight mode: 11:45 PM is Oct 31');
  assert.equal(getToday(0, pastMidnight130AM), '2026-11-01', 'Midnight mode: 1:30 AM is Nov 01');

  // Background alarm next-reset calculation:
  const bg = source('background/background.js');
  const context = vm.createContext({});
  vm.runInContext(bg.slice(bg.indexOf('function getNextResetTime'), bg.indexOf('function scheduleDeadlines')), context);
  const getNextReset = context.getNextResetTime;

  // At 11:45 PM on Oct 31, next 4:00 AM is tomorrow morning (Nov 1 4:00 AM)
  const nextFromNight = getNextReset(4, new Date(2026, 9, 31, 23, 45, 0));
  assert.equal(nextFromNight, new Date(2026, 10, 1, 4, 0, 0).getTime());

  // At 1:30 AM on Nov 1, next 4:00 AM is same day morning (Nov 1 4:00 AM)
  const nextFromEarlyMorning = getNextReset(4, new Date(2026, 10, 1, 1, 30, 0));
  assert.equal(nextFromEarlyMorning, new Date(2026, 10, 1, 4, 0, 0).getTime());

  // At 4:00:01 AM on Nov 1, next 4:00 AM is next morning (Nov 2 4:00 AM)
  const nextFromPastReset = getNextReset(4, new Date(2026, 10, 1, 4, 0, 1));
  assert.equal(nextFromPastReset, new Date(2026, 10, 2, 4, 0, 0).getTime());

  // At 11:45 PM on Oct 31 in midnight mode (resetHour = 0), next reset is midnight Nov 1
  const nextMidnight = getNextReset(0, new Date(2026, 9, 31, 23, 45, 0));
  assert.equal(nextMidnight, new Date(2026, 10, 1, 0, 0, 0).getTime());
});


test('miniplayer keeps timer attached and accumulating time when browsing away from /watch', async () => {
  const env = store();
  let settings = env.manager.getDefaultSettings();
  let now = 0, timerId = 0;
  const intervals = new Map(), nodes = new Map();

  function element() {
    return {
      children: [], style: {}, classList: { add() {}, remove() {} }, listeners: {},
      setAttribute() {}, getAttribute() { return null; }, querySelector() { return null; }, closest() { return null; },
      appendChild(child) { this.children.push(child); child.parentElement = this; if (child.id) nodes.set(child.id, child); },
      addEventListener(name, fn) { (this.listeners[name] ||= new Set()).add(fn); },
      removeEventListener(name, fn) { this.listeners[name]?.delete(fn); },
      remove() { if (this.id) nodes.delete(this.id); },
      emit(name) { for (const fn of this.listeners[name] || []) fn({ stopPropagation() {} }); }
    };
  }

  const player = element(), video = Object.assign(element(), {
    isConnected: true, paused: false, seeking: false, readyState: 4, currentTime: 0, duration: 120, playbackRate: 1, ended: false, muted: false, volume: 0.7
  });
  video.closest = () => player;
  video.pause = () => { if (!video.paused) { video.paused = true; video.emit('pause'); } };
  video.play = async () => { video.paused = false; video.emit('play'); video.emit('playing'); };

  let miniplayerActive = true;
  const doc = {
    body: element(), addEventListener() {}, getElementById: id => nodes.get(id), createElement: element,
    querySelector: selector => {
      if (selector === '#movie_player') return player;
      if (selector.includes('ytd-miniplayer[active] video')) return miniplayerActive ? video : null;
      if (selector.includes('video') && !selector.includes('.ad')) return video;
      return null;
    }
  };

  const location = { pathname: '/', search: '', href: 'https://www.youtube.com/' };
  const context = vm.createContext({
    document: doc, location, window: { location, addEventListener() {} }, navigator: {}, console, crypto: crypto.webcrypto, URLSearchParams,
    IYT_Policy: env.policy, I18N: { async setLanguage() {}, getMessage: (k, s, f) => f, getDirection: () => 'ltr' },
    StorageManager: { getTodayString: () => env.manager.getTodayString(), getSettings: async () => clone(settings), recordWatch: async seconds => { settings.stats.todayWatchSeconds += seconds; return clone(settings); }, updateNestedSetting: async () => {} },
    performance: { now: () => now }, getComputedStyle: () => ({ position: 'relative' }), requestAnimationFrame: fn => fn(),
    setInterval: fn => { const id = ++timerId; intervals.set(id, fn); return id; }, clearInterval: id => intervals.delete(id),
    setTimeout: fn => { const id = ++timerId; return id; }, clearTimeout() {},
    browser: { storage: { onChanged: { addListener() {} } }, runtime: { onMessage: { addListener() {} } } }
  });

  vm.runInContext(source('content/timerToast.js'), context);
  const timer = context.window.__iytTimer;

  // Even though pathname is '/', active miniplayer allows attachment
  await timer.attach();
  now += 15000; video.currentTime += 15;
  for (const fn of [...intervals.values()]) fn();
  await Promise.resolve(); await Promise.resolve();

  video.pause();
  assert.equal(settings.stats.todayWatchSeconds, 15, 'Miniplayer video on home page accurately accumulated 15 seconds');

  // When miniplayer closes, next tick cleanly detaches
  miniplayerActive = false;
  video.paused = false;
  video.emit('play');
  now += 1000;
  for (const fn of [...intervals.values()]) fn();
  assert.equal(intervals.size, 0, 'Closing miniplayer on non-watch page cleanly detached playback timer');
});

test('limit overlay exits picture-in-picture, hijacks mediaSession play, and forces immediate pause on media keys', async () => {
  const env = store();
  let settings = Object.assign(env.manager.getDefaultSettings(), { dailyLimit: { enabled: true, limitMinutes: 1 } });
  let now = 0, timerId = 0, inPip = false;
  const intervals = new Map(), nodes = new Map(), docListeners = {};

  function element() {
    return {
      children: [], style: {}, classList: { add() {}, remove() {} }, listeners: {},
      setAttribute() {}, getAttribute() { return null; }, querySelector() { return null; }, closest() { return null; },
      appendChild(child) { this.children.push(child); child.parentElement = this; if (child.id) nodes.set(child.id, child); },
      addEventListener(name, fn) { (this.listeners[name] ||= new Set()).add(fn); },
      removeEventListener(name, fn) { this.listeners[name]?.delete(fn); },
      remove() { if (this.id) nodes.delete(this.id); },
      emit(name) { for (const fn of this.listeners[name] || []) fn({ stopPropagation() {} }); }
    };
  }

  const player = element(), video = Object.assign(element(), {
    isConnected: true, paused: false, seeking: false, readyState: 4, currentTime: 0, duration: 120, playbackRate: 1, ended: false, muted: false, volume: 0.7
  });
  video.closest = () => player;
  video.pause = () => { if (!video.paused) { video.paused = true; video.emit('pause'); } };
  video.play = async () => { video.paused = false; video.emit('play'); video.emit('playing'); };

  const doc = {
    body: element(),
    addEventListener(name, fn) { (docListeners[name] ||= new Set()).add(fn); },
    removeEventListener(name, fn) { docListeners[name]?.delete(fn); },
    getElementById: id => nodes.get(id), createElement: element,
    querySelector: selector => selector === '#movie_player' ? player : selector.includes('video') ? video : null,
    get pictureInPictureElement() { return inPip ? video : null; },
    exitPictureInPicture: async () => { inPip = false; },
    emit(name) { for (const fn of docListeners[name] || []) fn({ stopPropagation() {} }); }
  };

  const mediaSession = {
    handlers: {}, playbackState: 'none',
    setActionHandler(action, handler) { this.handlers[action] = handler; }
  };

  const location = { pathname: '/watch', search: '?v=test', href: 'https://www.youtube.com/watch?v=test' };
  const context = vm.createContext({
    document: doc, location, window: { location, addEventListener() {} }, navigator: { mediaSession }, console, crypto: crypto.webcrypto, URLSearchParams,
    IYT_Policy: env.policy, I18N: { async setLanguage() {}, getMessage: (k, s, f) => f, getDirection: () => 'ltr' },
    StorageManager: { getTodayString: () => env.manager.getTodayString(), getSettings: async () => clone(settings), recordWatch: async seconds => { settings.stats.todayWatchSeconds += seconds; return clone(settings); }, updateNestedSetting: async () => {} },
    performance: { now: () => now }, getComputedStyle: () => ({ position: 'relative' }), requestAnimationFrame: fn => fn(),
    setInterval: fn => { const id = ++timerId; intervals.set(id, fn); return id; }, clearInterval: id => intervals.delete(id),
    setTimeout: fn => { const id = ++timerId; return id; }, clearTimeout() {},
    browser: { storage: { onChanged: { addListener() {} } }, runtime: { onMessage: { addListener() {} } } }
  });

  vm.runInContext(source('content/timerToast.js'), context);
  const timer = context.window.__iytTimer;

  // Set 55 seconds elapsed, attach and watch 6s to hit 1-minute daily limit
  settings.stats.todayWatchSeconds = 55;
  await timer.attach();
  inPip = true;
  assert.equal(doc.pictureInPictureElement, video, 'PiP was active before limit triggered');

  now += 6000; video.currentTime += 6;
  for (const fn of [...intervals.values()]) fn();
  await Promise.resolve(); await Promise.resolve();

  // 1. Overlay mounted and PiP automatically exited
  assert.ok(nodes.has('iyt-limit-overlay'), 'Limit overlay is mounted');
  assert.equal(doc.pictureInPictureElement, null, 'Picture-in-picture was forced to exit');

  // 2. MediaSession play action hijacked and set to paused
  assert.equal(mediaSession.playbackState, 'paused', 'MediaSession playback state set to paused');
  assert.equal(typeof mediaSession.handlers['play'], 'function', 'MediaSession play handler hijacked');

  // 3. Hardware media keys pressing Play are trapped and pause video
  video.paused = false;
  mediaSession.handlers['play']();
  assert.equal(video.paused, true, 'Hardware media key play handler immediately paused playback');

  // 4. Video play event while limit overlay is active immediately pauses
  video.paused = false;
  video.emit('play');
  assert.equal(video.paused, true, 'Video play event listener immediately paused playback while limit overlay is active');

  // 5. Subsequent attempts to re-enter PiP while overlay is active are trapped
  inPip = true;
  doc.emit('enterpictureinpicture');
  assert.equal(doc.pictureInPictureElement, null, 'enterpictureinpicture listener forced immediate exit');

  // 6. Finishing the video clears mediaSession hijacking
  const overlay = nodes.get('iyt-limit-overlay');
  const finishBtn = overlay.children[3].children[0];
  finishBtn.emit('click');
  assert.equal(mediaSession.handlers['play'], null, 'MediaSession handler restored after finish video selected');
});

test('disableHoverPreviews suppresses video previews via zero-flash CSS and prevents preview playback', () => {
  const css = source('styles/blocker.css');
  assert.ok(css.includes('html.iyt-no-hover-previews ytd-video-preview'), 'CSS contains high-specificity iyt-no-hover-previews selector');
  assert.ok(css.includes('display: none !important'), 'CSS contains display: none !important');
  assert.ok(css.includes('pointer-events: none !important'), 'CSS contains pointer-events: none !important');

  const env = store();
  assert.equal(env.manager.getDefaultSettings().disableHoverPreviews, false, 'disableHoverPreviews defaults to false');
  assert.equal(env.manager.getInitialSettings().disableHoverPreviews, false, 'disableHoverPreviews is false on fresh install');

  // Blocker CLASS_MAP check
  const blockerSource = source('content/blocker.js');
  const context = vm.createContext({
    browser: { storage: { onChanged: { addListener() {} } }, runtime: { onMessage: { addListener() {} } } },
    document: { documentElement: { toggleAttribute() {}, setAttribute() {}, removeAttribute() {}, classList: { toggle() {} } }, addEventListener() {} },
    window: { location: { pathname: '/' } },
    IYT_Policy: env.policy
  });
  vm.runInContext(blockerSource.slice(0, blockerSource.indexOf('const html =')), context);
  assert.equal(vm.runInContext('CLASS_MAP', context).disableHoverPreviews, 'iyt-no-hover-previews');
});

test('custom homeRedirect navigates / to Subscriptions, Watch Later, or History when home feed is blocked', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  assert.equal(defaults.homeRedirect, 'none', 'defaults to none');

  const valid = env.validate({ ...defaults, homeRedirect: 'subscriptions' });
  assert.equal(valid.homeRedirect, 'subscriptions');

  assert.throws(() => {
    env.validate({ ...defaults, homeRedirect: 'invalid_destination' });
  }, /Invalid setting: homeRedirect/);

  for (const { pathname, search, blockHomeFeed, homeRedirect, snoozeUntil, expectedRedirect, desc } of [
    { pathname: '/', search: '', blockHomeFeed: true, homeRedirect: 'subscriptions', expectedRedirect: '/feed/subscriptions', desc: 'redirects / to subscriptions when blockHomeFeed is true' },
    { pathname: '/', search: '', blockHomeFeed: true, homeRedirect: 'watchLater', expectedRedirect: '/playlist?list=WL', desc: 'redirects / to watchLater when blockHomeFeed is true' },
    { pathname: '/', search: '', blockHomeFeed: true, homeRedirect: 'history', expectedRedirect: '/feed/history', desc: 'redirects / to history when blockHomeFeed is true' },
    { pathname: '/', search: '', blockHomeFeed: true, homeRedirect: 'none', expectedRedirect: null, desc: 'does not redirect when homeRedirect is none' },
    { pathname: '/', search: '', blockHomeFeed: false, homeRedirect: 'subscriptions', expectedRedirect: null, desc: 'does not redirect when blockHomeFeed is false' },
    { pathname: '/feed/subscriptions', search: '', blockHomeFeed: true, homeRedirect: 'subscriptions', expectedRedirect: null, desc: 'does not redirect when already on destination' },
    { pathname: '/', search: '', blockHomeFeed: true, homeRedirect: 'subscriptions', snoozeUntil: Date.now() + 60000, expectedRedirect: null, desc: 'does not redirect when snoozed' }
  ]) {
    let replacedWith = null;
    const location = { pathname, search, replace(url) { replacedWith = url; } };
    const events = [];
    const context = vm.createContext({
      location,
      document: { readyState: 'complete', addEventListener: (_, fn) => events.push(fn), querySelector: () => null },
      window: { addEventListener: (_, fn) => events.push(fn), __iytBlocker: { applyAllSettings: async () => {} }, __iytTimer: { detach() {}, attach: async () => {} } },
      StorageManager: {
        getSettings: async () => ({
          extensionEnabled: true,
          blockHomeFeed,
          homeRedirect,
          snoozeUntil: snoozeUntil || null
        })
      },
      IYT_Policy: env.policy,
      setTimeout: () => 1,
      clearTimeout() {},
      console
    });

    vm.runInContext(source('content/youtubeObserver.js'), context);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(replacedWith, expectedRedirect, desc);
  }

  // SPA navigation via yt-navigate-start
  let spaReplaced = null;
  const spaEvents = {};
  const spaContext = vm.createContext({
    location: { pathname: '/feed/subscriptions', search: '', replace(url) { spaReplaced = url; } },
    document: { readyState: 'complete', addEventListener: (name, fn) => { spaEvents[name] = fn; }, querySelector: () => null },
    window: { addEventListener: () => {}, __iytBlocker: { applyAllSettings: async () => {} }, __iytTimer: { detach() {}, attach: async () => {} } },
    StorageManager: {
      getSettings: async () => ({
        extensionEnabled: true,
        blockHomeFeed: true,
        homeRedirect: 'watchLater'
      })
    },
    IYT_Policy: env.policy,
    setTimeout: () => 1,
    clearTimeout() {},
    console
  });
  vm.runInContext(source('content/youtubeObserver.js'), spaContext);
  await new Promise(resolve => setImmediate(resolve));

  spaContext.location.pathname = '/';
  spaEvents['yt-navigate-start']({ detail: { url: '/' } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(spaReplaced, '/playlist?list=WL', 'SPA navigation to / triggers redirect to watchLater');
});

test('allowlist hide-only validation, legacy dim migration, policies and card evaluation', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  assert.equal(defaults.filterMode, 'blocklist');
  assert.equal(defaults.allowlistAction, 'hide');
  assert.equal(JSON.stringify(defaults.channelAllowlist), JSON.stringify([]));
  assert.equal(JSON.stringify(defaults.keywordAllowlist), JSON.stringify([]));

  // Validation & legacy 'dim' migration
  defaults.channelAllowlist = [' @veritasium ', '@veritasium', '@3blue1brown'];
  defaults.keywordAllowlist = [' calculus ', 'physics'];
  defaults.filterMode = 'allowlist';
  defaults.allowlistAction = 'dim';
  const validated = env.validate(defaults);
  assert.equal(JSON.stringify(validated.channelAllowlist), JSON.stringify(['@veritasium', '@3blue1brown']));
  assert.equal(JSON.stringify(validated.keywordAllowlist), JSON.stringify(['calculus', 'physics']));
  assert.equal(validated.filterMode, 'allowlist');
  assert.equal(validated.allowlistAction, 'hide', 'legacy dim migrates cleanly to hide');

  assert.throws(() => env.validate({ ...defaults, filterMode: 'invalid' }), /Invalid setting: filterMode/);
  assert.throws(() => env.validate({ ...defaults, allowlistAction: 'invalid' }), /Invalid setting: allowlistAction/);

  // Focus Lock weakening protection
  const lockedState = {
    ...defaults,
    allowlistAction: 'hide',
    focusLock: { enabled: true, pin: 'a'.repeat(64), cooldownMinutes: 10, lockedSettings: [], pendingUnlock: null }
  };
  assert.equal(env.policy.weakens(lockedState, { ...lockedState, filterMode: 'blocklist' }, 'update'), true);

  // Blocker CSS & popup/options UI omit dimming completely
  const css = source('styles/blocker.css');
  assert.equal(css.includes('[data-iyt-dimmed="true"]'), false);
  assert.ok(css.includes('[data-iyt-filtered="true"]'));
  assert.ok(css.includes('.iyt-quick-allow-btn'));
  for (const file of ['ui/popup.html', 'ui/options.html']) {
    const html = source(file);
    assert.equal(html.includes('btn-action-dim'), false, `${file} removes dim button`);
    assert.equal(html.includes('allowlist-action-container'), false, `${file} removes dim/hide switcher`);
  }
});

test('card channel info caches extraction and avoids querying arbitrary non-channel a[href]', () => {
  const s = source('content/blocker.js');
  const code = s.slice(s.indexOf('function cleanChannelText'), s.indexOf('function getCurrentPageChannelInfo'));
  const context = vm.createContext({ decodeURIComponent, WeakMap });
  vm.runInContext(code, context);

  let querySelectorAllCalls = 0;
  const channelLink = {
    getAttribute: attr => attr === 'href' ? '/@TestChannel' : (attr === 'title' ? 'Test Channel' : null),
    textContent: 'Test Channel',
    closest: () => false
  };

  const card = {
    nodeType: 1,
    querySelectorAll: selector => {
      querySelectorAllCalls++;
      assert.ok(!selector.includes('a[href]'), 'Must not query generic a[href]');
      if (selector.includes('media-item-byline')) return [channelLink];
      return [channelLink];
    }
  };

  const firstResult = context.getCardChannelInfo(card);
  assert.ok(firstResult.handles.includes('@testchannel'));
  const initialCallCount = querySelectorAllCalls;
  assert.ok(initialCallCount > 0);

  // Subsequent call must return from cache without re-running querySelectorAll
  const secondResult = context.getCardChannelInfo(card);
  assert.equal(secondResult, firstResult);
  assert.equal(querySelectorAllCalls, initialCallCount, 'Cache hit must not call querySelectorAll again');
});

test('channel Home navigation updates blocking attributes synchronously without 1-2s flash of videos', () => {
  const blockerSrc = source('content/blocker.js');
  const css = source('styles/blocker.css');

  // 1. Verify CSS rules cover all channel home surfaces including shelves and section renderers
  assert.ok(css.includes('html[data-iyt-is-channel-home].iyt-no-channel-home ytd-browse ytd-section-list-renderer'));
  assert.ok(css.includes('html[data-iyt-is-channel-home].iyt-no-channel-home ytd-browse ytd-rich-grid-renderer'));
  assert.ok(css.includes('html[data-iyt-is-channel-home].iyt-no-channel-home ytd-browse ytd-channel-video-player-renderer'));
  assert.ok(css.includes('html[data-iyt-is-channel-home].iyt-no-channel-home ytd-browse ytd-item-section-renderer'));
  assert.ok(css.includes('html[data-iyt-is-channel-home].iyt-no-channel-home ytd-browse ytd-shelf-renderer'));
  assert.ok(css.includes('html[data-iyt-is-channel-home].iyt-no-channel-home ytd-browse ytd-rich-section-renderer'));

  // Verify home feed stays hidden during initial SPA channel navigation (zero flash) while releasing once channel header DOM mounts
  assert.ok(css.includes('html.iyt-no-home-feed:not([data-iyt-is-channel]) ytd-browse[page-subtype="home"] ytd-rich-grid-renderer'));
  assert.ok(css.includes('html.iyt-no-home-feed[data-iyt-is-channel] ytd-browse[page-subtype="home"]:not(:has('));

  // 2. Verify JS updates data-iyt-is-channel-home synchronously on target path
  const attrs = new Map();
  const html = {
    toggleAttribute(name, force) {
      if (force) attrs.set(name, true);
      else attrs.delete(name);
      return !!force;
    },
    setAttribute(name, val) { attrs.set(name, val); },
    removeAttribute(name) { attrs.delete(name); },
    hasAttribute(name) { return attrs.has(name); }
  };

  const context = vm.createContext({
    html,
    window: { location: { pathname: '/', origin: 'https://www.youtube.com' } },
    document: {
      documentElement: html,
      querySelectorAll: () => []
    },
    isEffectiveActive: s => Boolean(s),
    _settings: { blockChannelHome: true, extensionEnabled: true },
    pauseBlockedChannelVideos() {}
  });

  const code = blockerSrc.slice(
    blockerSrc.indexOf('function normalizePathname'),
    blockerSrc.indexOf('// CSS hides channel Home content')
  );
  vm.runInContext(code, context);

  // Initial state on homepage
  context.updateHomePageState('/');
  assert.equal(attrs.get('data-iyt-is-home'), 'true');
  assert.equal(attrs.has('data-iyt-is-channel'), false);
  assert.equal(attrs.has('data-iyt-is-channel-home'), false);

  // SPA navigation begins to channel Home: https://www.youtube.com/@ruriohama
  // Must synchronously set channel-home attributes BEFORE DOM renders
  context.updateHomePageState('https://www.youtube.com/@ruriohama');
  assert.equal(attrs.has('data-iyt-is-home'), false, 'data-iyt-is-home removed');
  assert.equal(attrs.has('data-iyt-is-channel'), true, 'data-iyt-is-channel set');
  assert.equal(attrs.has('data-iyt-is-channel-home'), true, 'data-iyt-is-channel-home set instantly for zero flash');

  // Navigation to channel subtab (/videos) must release channel-home blocking so user can see videos
  context.updateHomePageState('/@ruriohama/videos');
  assert.equal(attrs.has('data-iyt-is-channel'), true);
  assert.equal(attrs.has('data-iyt-is-channel-home'), false, 'channel-home released on videos tab');

  // Navigation back to channel Home (/featured or root handle) re-engages zero-flash blocking
  context.updateHomePageState('/@ruriohama/featured');
  assert.equal(attrs.has('data-iyt-is-channel-home'), true, 'channel-home re-engaged for featured tab');

  // Navigation back to YouTube Home sets home and clears channel
  context.updateHomePageState('/');
  assert.equal(attrs.get('data-iyt-is-home'), 'true');
  assert.equal(attrs.has('data-iyt-is-channel'), false);
  assert.equal(attrs.has('data-iyt-is-channel-home'), false);
});

test('fullWindowPlayer toggle expands and centers player into empty sidebar space via zero-flash CSS', async () => {
  const css = source('styles/blocker.css');
  assert.ok(css.includes('html.iyt-full-window-player ytd-watch-flexy:not([theater]):not([fullscreen]) #primary'), 'CSS expands primary column in standard view when toggle active');
  assert.ok(!css.includes('html.iyt-no-recommended ytd-watch-flexy:not([theater]):not([fullscreen]) #primary'), 'CSS strictly ties expansion to toggle so disabling toggle restores standard width');
  assert.ok(css.includes('html.iyt-full-window-player') && css.includes('#secondary'), 'CSS collapses secondary recommendations column while preserving visible playlists/chat');
  assert.ok(css.includes('calc((100vh - var(--ytd-toolbar-height, 56px) - 36px) * 16 / 9)'), 'CSS calculates primary max-width based on 16:9 viewport fit');
  assert.ok(css.includes('aspect-ratio: 16 / 9 !important'), 'CSS preserves 16:9 player container ratio');
  assert.ok(css.includes('border-radius: 12px !important'), 'CSS keeps signature 12px YouTube rounded corners');
  assert.ok(css.includes('padding-left: clamp(16px, 2.5vw, 48px) !important'), 'CSS keeps balanced breathing padding');
  assert.ok(css.includes('justify-content: center !important'), 'CSS centers player column horizontally');
  assert.ok(css.includes('html.iyt-full-window-player ytd-watch-flexy:not([theater]):not([fullscreen]) #below'), 'CSS aligns title and description metadata below player');
  assert.ok(css.includes('video.html5-main-video'), 'CSS forces HTML5 video element scaling');
  assert.ok(css.includes('object-fit: contain !important'), 'CSS scales video with object-fit: contain');
  assert.ok(css.includes('.html5-video-container'), 'CSS scales video container');

  const env = store();
  assert.equal(env.manager.getDefaultSettings().fullWindowPlayer, false, 'fullWindowPlayer defaults to false');
  assert.equal(env.manager.getInitialSettings().fullWindowPlayer, false, 'fullWindowPlayer is false on fresh install');

  const valid = env.validate({ ...env.manager.getDefaultSettings(), fullWindowPlayer: true });
  assert.equal(valid.fullWindowPlayer, true, 'validates fullWindowPlayer boolean');

  // Blocker CLASS_MAP check
  const blockerSource = source('content/blocker.js');
  const context = vm.createContext({
    document: { documentElement: { classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} }, setAttribute() {}, removeAttribute() {}, toggleAttribute() {} } },
    window: { location: { pathname: '/watch' }, addEventListener() {} },
    globalThis: {}
  });
  vm.runInContext(blockerSource.slice(0, blockerSource.indexOf('const html = document.documentElement;')), context);
  assert.equal(vm.runInContext('CLASS_MAP', context).fullWindowPlayer, 'iyt-full-window-player');

  const popupSource = source('ui/popup.js');
  assert.ok(popupSource.includes("'fullWindowPlayer'"), 'popup includes fullWindowPlayer toggle');
  assert.ok(popupSource.includes("toggle_full_window_player"), 'popup binds i18n label');

  // Verify blocker only applies fullWindowPlayer class if blockRecommended is also true
  assert.ok(blockerSource.includes("key === 'fullWindowPlayer' && !settings.blockRecommended"), 'blocker skips fullWindowPlayer when blockRecommended is false');
  assert.ok(blockerSource.includes("key === 'fullWindowPlayer' && !_settings.blockRecommended"), 'observer skips fullWindowPlayer when blockRecommended is false');

  // Verify blocker does not hijack theater mode or fight native 'T' shortcut
  assert.ok(!blockerSource.includes('ensureTheaterMode'), 'blocker does not synthetically force theater mode');
  assert.ok(!blockerSource.includes("button.ytp-size-button"), 'blocker does not synthetically click theater mode buttons');
});

test('thumbnail modes are exclusive across legacy setups, partial updates and strict schedules', async () => {
  const env = store();
  const m = env.manager;
  const legacy = env.validate({ hideThumbnails: true, neutralThumbnails: true });
  assert.equal(legacy.hideThumbnails, true);
  assert.equal(legacy.neutralThumbnails, false);
  await m.updateSetting('hideThumbnails', true);
  const neutral = await m.updateSetting('neutralThumbnails', true);
  assert.equal(neutral.hideThumbnails, false);
  assert.equal(neutral.neutralThumbnails, true);
  const scheduled = { ...neutral, scheduledBlocking: { enabled: true, schedules: [
    { days: [1], startTime: '09:00', endTime: '17:00', mode: 'strict', enabled: true }
  ] } };
  const strict = env.policy.effective(scheduled, new Date(2026, 0, 5, 12));
  assert.equal(strict.hideThumbnails, true);
  assert.equal(strict.neutralThumbnails, false);
  assert.equal(env.policy.effective(scheduled, new Date(2026, 0, 5, 18)).neutralThumbnails, true);
  await locked(env);
  await assert.rejects(m.updateSetting('neutralThumbnails', false), { code: 'LOCKED' });
  const hidden = await m.updateSetting('hideThumbnails', true);
  assert.equal(hidden.neutralThumbnails, false);
  await assert.rejects(m.updateSetting('neutralThumbnails', true), { code: 'LOCKED' });
});

test('neutralThumbnails replaces custom thumbnails with clean auto-generated hq2.jpg mid-video frame', async () => {
  const css = source('styles/blocker.css');
  assert.ok(css.includes('html.iyt-neutral-thumbnails ytd-thumbnail img'), 'CSS applies to thumbnail images');
  assert.ok(css.includes('object-fit: cover !important'), 'CSS sets object-fit: cover on thumbnail images');
  assert.ok(css.includes('html.iyt-neutral-thumbnails ytd-moving-thumbnail-renderer'), 'CSS suppresses moving hover previews');

  const env = store();
  assert.equal(env.manager.getDefaultSettings().neutralThumbnails, false, 'neutralThumbnails defaults to false');
  assert.equal(env.manager.getInitialSettings().neutralThumbnails, false, 'neutralThumbnails is false on fresh install');

  const valid = env.validate({ ...env.manager.getDefaultSettings(), neutralThumbnails: true });
  assert.equal(valid.neutralThumbnails, true, 'validates neutralThumbnails boolean');

  // Blocker CLASS_MAP check
  const blockerSource = source('content/blocker.js');
  const context = vm.createContext({
    document: { documentElement: { classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} }, setAttribute() {}, removeAttribute() {}, toggleAttribute() {} } },
    window: { location: { pathname: '/' }, addEventListener() {} },
    globalThis: {}
  });
  vm.runInContext(blockerSource.slice(0, blockerSource.indexOf('const html = document.documentElement;')), context);
  assert.equal(vm.runInContext('CLASS_MAP', context).neutralThumbnails, 'iyt-neutral-thumbnails');

  // Regex and swap logic verification
  const regexMatch = blockerSource.match(/const YOUTUBE_THUMB_URL_REGEX = (\/.*?\/);/);
  assert.ok(regexMatch, 'blocker defines YOUTUBE_THUMB_URL_REGEX');
  const regex = new RegExp(regexMatch[1].slice(1, regexMatch[1].lastIndexOf('/')));

  // Test various thumbnail URL formats
  assert.equal('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'.match(regex)?.[1], 'dQw4w9WgXcQ');
  assert.equal('https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg'.match(regex)?.[1], 'dQw4w9WgXcQ');
  assert.equal('https://i.ytimg.com/vi/dQw4w9WgXcQ/hq720.jpg?sqp=-oaymwEcCNAFEJQDSFXyq4qpAw4IARUAAIhCGAFwAcABBg=='.match(regex)?.[1], 'dQw4w9WgXcQ');
  assert.equal('https://i.ytimg.com/vi_webp/dQw4w9WgXcQ/hq720.webp'.match(regex)?.[1], 'dQw4w9WgXcQ');
  assert.equal('https://i3.ytimg.com/vi/dQw4w9WgXcQ/sddefault.jpg'.match(regex)?.[1], 'dQw4w9WgXcQ');
  assert.equal('https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg'.match(regex)?.[1], 'dQw4w9WgXcQ');
  // hq2.jpg must not match (already neutral frame)
  assert.equal('https://i.ytimg.com/vi/dQw4w9WgXcQ/hq2.jpg'.match(regex)?.[1], undefined);

  // Verify dynamic toggle without reload: replace & restore calls in applyAllClasses
  assert.ok(blockerSource.includes('replaceThumbnailsWithNeutralFrames(document)'), 'dynamic swap on toggle on');
  assert.ok(blockerSource.includes('restoreOriginalThumbnails(document)'), 'dynamic restore on toggle off');
  assert.ok(blockerSource.includes('cards:${neutral}'), 'observer reconfigures attributeFilter for src and srcset when neutralThumbnails changes');

  // Popup & UI check
  const popupSource = source('ui/popup.js');
  assert.ok(popupSource.includes("toggle_neutral_thumbnails"), 'popup binds i18n label');

  for (const file of ['ui/popup.html', 'ui/options.html']) {
    const html = source(file);
    assert.equal(html.match(/id="select-thumbnails"/g)?.length, 1);
    assert.doesNotMatch(html, /id="toggle-(hide|neutral)Thumbnails"/);
  }

  // Verify all 26 locale files have toggle_neutral_thumbnails and desc_neutral_thumbnails
  for (const lang of fs.readdirSync(path.join(root, '_locales'))) {
    const catalog = JSON.parse(source(`_locales/${lang}/messages.json`));
    assert.ok(catalog.toggle_neutral_thumbnails?.message, `${lang} missing toggle_neutral_thumbnails`);
    assert.ok(catalog.desc_neutral_thumbnails?.message, `${lang} missing desc_neutral_thumbnails`);
  }
});

test('distraction-free focus core keeps clean manifest and avoids arbitrary player tools', async () => {
  const css = source('styles/blocker.css');
  assert.ok(!css.includes('.ytp-button.iyt-screenshot-btn'), 'CSS does not include player screenshot button');

  // Verify no screenshot overhead in storage or popup
  const env = store();
  assert.equal(env.manager.getDefaultSettings().screenshotButton, undefined, 'screenshotButton is not in settings schema');
  const popupHtml = source('ui/popup.html');
  assert.ok(!popupHtml.includes('id="toggle-screenshotButton"'), 'popup.html has no screenshotButton toggle');
  const optionsHtml = source('ui/options.html');
  assert.ok(!optionsHtml.includes('id="toggle-screenshotButton"'), 'options.html has no screenshotButton toggle');
  const popupSource = source('ui/popup.js');
  assert.ok(!popupSource.includes("'screenshotButton'"), 'popup.js has no screenshotButton toggle');

  // Verify manifest does not inject content/screenshot.js
  const manifest = JSON.parse(source('manifest.json'));
  assert.ok(!manifest.content_scripts[0].js.includes('content/screenshot.js'), 'manifest does not register content/screenshot.js');
  assert.equal(fs.existsSync(path.join(root, 'content', 'screenshot.js')), false, 'screenshot.js is removed from codebase');
});

test('hideThumbnails enforces 16:9 aspect ratio and prevents search cards from stretching thumbnail placeholders vertically', async () => {
  const css = source('styles/blocker.css');
  assert.ok(css.includes('html.iyt-no-thumbnails ytd-thumbnail,'), 'CSS targets ytd-thumbnail placeholder');
  assert.ok(css.includes('aspect-ratio: 16 / 9 !important'), 'CSS locks placeholders to 16:9 ratio');
  assert.ok(css.includes('html.iyt-no-thumbnails ytd-video-renderer #dismissible'), 'CSS targets search row flex container');
  assert.ok(css.includes('align-items: flex-start !important'), 'CSS prevents search rows from stretching flex items');
  assert.ok(css.includes('html.iyt-no-thumbnails ytd-video-renderer ytd-thumbnail'), 'CSS targets search video renderer thumbnails');
  assert.ok(css.includes('align-self: flex-start !important'), 'CSS sets align-self: flex-start on search thumbnails');
  assert.ok(css.includes('html.iyt-no-thumbnails .yt-lockup-view-model-wiz--horizontal'), 'CSS targets modern horizontal lockup views');
  assert.ok(css.includes('html.iyt-no-thumbnails .yt-lockup-view-model--horizontal'), 'CSS targets current horizontal lockup views');
  assert.ok(css.includes('html.iyt-no-thumbnails .ytLockupViewModelHorizontal'), 'CSS targets camelCase horizontal lockup views');
  assert.ok(css.includes('html.iyt-no-thumbnails yt-collections-stack'), 'CSS normalizes playlist stack containers');
  assert.ok(css.includes('a.yt-lockup-view-model__content-image:not(:has(yt-thumbnail-view-model))'), 'CSS avoids double placeholder backgrounds on lockups wrapping yt-thumbnail-view-model');
  assert.ok(!/html\.iyt-no-thumbnails ytd-video-renderer ytd-thumbnail[\s\S]*?max-width:\s*360px/i.test(css.slice(css.indexOf('HIDE THUMBNAILS'), css.indexOf('NEUTRAL FRAME THUMBNAILS'))), 'CSS does not shrink search video cards below playlist cards with max-width: 360px');
  assert.ok(css.includes('aspect-ratio: 9 / 16 !important'), 'CSS preserves vertical 9:16 ratio for Shorts');

  const env = store();
  assert.equal(env.manager.getDefaultSettings().hideThumbnails, false, 'hideThumbnails defaults to false');
  const valid = env.validate({ ...env.manager.getDefaultSettings(), hideThumbnails: true });
  assert.equal(valid.hideThumbnails, true, 'validates hideThumbnails boolean');

  const blockerSource = source('content/blocker.js');
  const context = vm.createContext({
    document: { documentElement: { classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} }, setAttribute() {}, removeAttribute() {}, toggleAttribute() {} } },
    window: { location: { pathname: '/' }, addEventListener() {} },
    globalThis: {}
  });
  vm.runInContext(blockerSource.slice(0, blockerSource.indexOf('const html = document.documentElement;')), context);
  assert.equal(vm.runInContext('CLASS_MAP', context).hideThumbnails, 'iyt-no-thumbnails');
});

test('pro analytics computes intentional focus score, channel tagging, hourly heatmap and export', async () => {
  const analyticsSource = source('utils/analytics.js');
  const mockStorage = { store: {} };
  const mockBrowser = {
    storage: {
      local: {
        get: async (key) => ({ [key]: mockStorage.store[key] }),
        set: async (obj) => { Object.assign(mockStorage.store, obj); },
        remove: async (key) => { delete mockStorage.store[key]; }
      }
    }
  };

  const context = vm.createContext({
    browser: mockBrowser,
    Date
  });
  context.globalThis = context;

  vm.runInContext(source('utils/storage.js'), context);
  vm.runInContext(analyticsSource, context);
  const analytics = context.IYT_Analytics;
  assert.ok(analytics, 'IYT_Analytics loaded');

  const now = context.StorageManager.getActivityDate();
  const testDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // 1. Record channel watch with specific hours
  await analytics.recordChannelWatch(1800, 'UC_study_1', 'Khan Academy', testDay, 10); // 30m at 10 AM
  await analytics.recordChannelWatch(1200, 'UC_study_1', 'Khan Academy', testDay, 11); // 20m at 11 AM
  await analytics.recordChannelWatch(600, 'UC_leisure_1', 'Gaming Highlights', testDay, 23); // 10m at 11 PM
  await analytics.recordChannelWatch(600, 'UC_leisure_1', 'Gaming Highlights', testDay, 0); // 10m at 12 AM

  // 2. Initial focus score without tags -> null score
  let fs = await analytics.getFocusScore(1, testDay);
  assert.equal(fs.score, null, 'score is null before channels are tagged');
  assert.equal(fs.totalMinutes, 70, 'total minutes is 70m');

  // 3. Tag channels
  await analytics.setChannelTag('UC_study_1', 'study');
  await analytics.setChannelTag('UC_leisure_1', 'leisure');

  // 4. Focus score with tags -> 50m study / 70m total tagged = 71%
  fs = await analytics.getFocusScore(1, testDay);
  assert.equal(fs.studyMinutes, 50, 'study minutes 50m');
  assert.equal(fs.leisureMinutes, 20, 'leisure minutes 20m');
  assert.equal(fs.score, 71, 'intentional focus score is 71%');

  // 5. Hourly distribution & peak window
  const hourly = await analytics.getHourlyDistribution(7);
  assert.equal(hourly.hours.length, 24, '24 hours in distribution');
  assert.equal(hourly.hours[10].minutes, 30, '10 AM has 30m');
  assert.equal(hourly.hours[11].minutes, 20, '11 AM has 20m');
  assert.equal(hourly.hours[23].minutes, 10, '11 PM has 10m');
  assert.equal(hourly.peakWindow.startHour, 10, 'peak window starts at 10 AM');

  // 6. Top channels with tags
  const top = await analytics.getTopChannels(7, 5);
  assert.equal(top.channels.length, 2, '2 top channels returned');
  assert.equal(top.channels[0].name, 'Khan Academy');
  assert.equal(top.channels[0].tag, 'study');
  assert.equal(top.channels[1].name, 'Gaming Highlights');
  assert.equal(top.channels[1].tag, 'leisure');

  // 7. Data export
  const csv = await analytics.exportWatchData('csv');
  assert.ok(csv.includes('Date,Total_Minutes,Study_Minutes,Leisure_Minutes'), 'CSV header present');
  assert.ok(csv.includes('Khan Academy'), 'Channel included in CSV export');
  assert.ok(csv.includes('71'), 'Focus score in CSV export');

  const jsonStr = await analytics.exportWatchData('json');
  const parsed = JSON.parse(jsonStr);
  assert.ok(parsed.dailyHistory[testDay], 'JSON export has daily history');
  assert.ok(parsed.channels.UC_study_1, 'JSON export has channels');
});

test('pro schedule profiles satisfy schema validation and policy evaluation', () => {
  const env = store();
  const profiles = [
    {
      id: 'profile_deep_work',
      label: '💼 Deep Work',
      days: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '17:00',
      mode: 'strict',
      enabled: true
    },
    {
      id: 'profile_evening',
      label: '🌅 Evening Wind-Down',
      days: [0, 1, 2, 3, 4, 5, 6],
      startTime: '19:00',
      endTime: '22:00',
      mode: 'strict',
      enabled: true
    },
    {
      id: 'profile_night',
      label: '🌙 Night Lockdown',
      days: [0, 1, 2, 3, 4, 5, 6],
      startTime: '23:00',
      endTime: '07:00',
      mode: 'full',
      enabled: true
    }
  ];

  // Verify all pass IYT_validate
  const current = env.manager.getDefaultSettings();
  const next = {
    ...current,
    scheduledBlocking: {
      enabled: true,
      schedules: profiles
    }
  };

  const valid = env.validate(next);
  assert.equal(valid.scheduledBlocking.schedules.length, 3, 'validates 3 schedule profiles');

  // Verify policy evaluation
  // Monday 10:00 AM -> Deep Work active (strict)
  const mondayWork = new Date(2026, 10, 16, 10, 0); // Monday Nov 16 2026 10:00
  const activeWork = env.policy.schedules(valid, mondayWork);
  assert.equal(activeWork.length, 1, '1 active schedule during work hours');
  assert.equal(activeWork[0].id, 'profile_deep_work');
  const effWork = env.policy.effective(valid, mondayWork);
  assert.equal(effWork.blockHomeFeed, true, 'strict mode enforces home feed block');
  assert.equal(effWork.blockShorts, true, 'strict mode enforces shorts block');

  // Night 01:00 AM -> Night Lockdown active (full)
  const nightTime = new Date(2026, 10, 17, 1, 0); // Tuesday Nov 17 2026 01:00
  const activeNight = env.policy.schedules(valid, nightTime);
  assert.equal(activeNight.length, 1, '1 active schedule during night');
  assert.equal(activeNight[0].mode, 'full');
});

test('stats dashboard layout has 3-section hierarchy and segmented switcher', () => {
  const popupHtml = source('ui/popup.html');
  const optionsHtml = source('ui/options.html');
  const popupJs = source('ui/popup.js');

  for (const [name, html] of [['popup.html', popupHtml], ['options.html', optionsHtml]]) {
    // 1. KPI grid includes streak, daily avg, and focus score
    assert.ok(html.includes('id="kpi-streak-card"'), `${name} has kpi-streak-card`);
    assert.ok(html.includes('id="kpi-avg-card"'), `${name} has kpi-avg-card`);
    assert.ok(html.includes('id="kpi-focus-card"'), `${name} has kpi-focus-card`);
    assert.ok(html.includes('id="stats-kpi-focus-score"'), `${name} has stats-kpi-focus-score`);

    // 2. Unified Activity card with segmented switcher
    assert.ok(html.includes('id="stats-activity-card"'), `${name} has stats-activity-card`);
    assert.ok(html.includes('id="btn-chart-tab-days"'), `${name} has btn-chart-tab-days`);
    assert.ok(html.includes('id="btn-chart-tab-hours"'), `${name} has btn-chart-tab-hours`);
    assert.ok(html.includes('id="stats-view-days"'), `${name} has stats-view-days`);
    assert.ok(html.includes('id="stats-view-hours"'), `${name} has stats-view-hours`);

    // 3. Channels card with integrated focus meter
    assert.ok(html.includes('id="stats-channels-card"'), `${name} has stats-channels-card`);
    assert.ok(html.includes('id="stats-fs-meter-box"'), `${name} has stats-fs-meter-box`);
    assert.ok(html.includes('id="stats-channels-list"'), `${name} has stats-channels-list`);

    // 4. Footer actions
    assert.ok(html.includes('id="btn-export-csv"'), `${name} has btn-export-csv`);
    assert.ok(html.includes('id="btn-export-json"'), `${name} has btn-export-json`);

    // 5. Help info hover buttons in stats dashboard
    for (const helpId of ['help-stats-playback', 'help-stats-streak', 'help-stats-avg', 'help-stats-focus', 'help-stats-activity', 'help-stats-channels']) {
      assert.ok(html.includes(`data-help="${helpId}"`), `${name} has info button for ${helpId}`);
      assert.ok(html.includes(`id="${helpId}"`), `${name} has help text container for ${helpId}`);
    }
  }

  // Verify popup.js binds segmented control handlers and updates KPI focus score
  assert.ok(popupJs.includes('btn-chart-tab-days'), 'popup.js handles btn-chart-tab-days');
  assert.ok(popupJs.includes('btn-chart-tab-hours'), 'popup.js handles btn-chart-tab-hours');
  assert.ok(popupJs.includes('kpi-focus-card'), 'popup.js handles kpi-focus-card click');
  assert.ok(popupJs.includes('stats-kpi-focus-score'), 'popup.js updates stats-kpi-focus-score');
});

test('mindful intent gate defaults off, validates schema, respects Focus Lock and provides UI', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  assert.equal(defaults.intentGate.enabled, false, 'intentGate defaults to disabled');
  assert.equal(defaults.intentGate.durationSeconds, 5, 'intentGate defaults to 5s pause');
  assert.equal(defaults.intentGate.recheckMinutes, 0, 'intentGate defaults to recheckMinutes 0 (off)');

  // Schema validation
  const validOn = env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: 10, recheckMinutes: 20 } });
  assert.equal(validOn.intentGate.enabled, true);
  assert.equal(validOn.intentGate.durationSeconds, 10);
  assert.equal(validOn.intentGate.recheckMinutes, 20);

  const validZero = env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: 0, recheckMinutes: 0 } });
  assert.equal(validZero.intentGate.durationSeconds, 0);
  assert.equal(validZero.intentGate.recheckMinutes, 0);

  assert.throws(() => env.validate({ ...defaults, intentGate: { enabled: 'yes', durationSeconds: 5, recheckMinutes: 0 } }), /Invalid setting/);
  assert.throws(() => env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: -1, recheckMinutes: 0 } }), /Invalid setting/);
  assert.throws(() => env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: 61, recheckMinutes: 0 } }), /Invalid setting/);
  assert.throws(() => env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: -1 } }), /Invalid setting/);
  assert.throws(() => env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 1441 } }), /Invalid setting/);

  // StorageManager nested update support
  const updatedEnabled = await env.manager.updateNestedSetting('intentGate', 'enabled', true);
  assert.equal(updatedEnabled.intentGate.enabled, true, 'nested update sets intentGate.enabled to true');
  const updatedSeconds = await env.manager.updateNestedSetting('intentGate', 'durationSeconds', 10);
  assert.equal(updatedSeconds.intentGate.durationSeconds, 10, 'nested update sets intentGate.durationSeconds to 10');
  const updatedRecheck = await env.manager.updateNestedSetting('intentGate', 'recheckMinutes', 20);
  assert.equal(updatedRecheck.intentGate.recheckMinutes, 20, 'nested update sets intentGate.recheckMinutes to 20');

  // Focus Lock protection check
  const lockedOld = {
    ...defaults,
    focusLock: { enabled: true, pin: 'a'.repeat(64), cooldownMinutes: 10, lockedSettings: [], pendingUnlock: null },
    intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 20 }
  };
  const weakeningNext = {
    ...lockedOld,
    intentGate: { enabled: false, durationSeconds: 5, recheckMinutes: 20 }
  };
  assert.ok(env.policy.weakens(lockedOld, weakeningNext, 'update'), 'disabling intentGate weakens focusLock');

  const weakeningRecheck = {
    ...lockedOld,
    intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 0 }
  };
  assert.ok(env.policy.weakens(lockedOld, weakeningRecheck, 'update'), 'turning off recheck weakens focusLock');

  // UI elements in popup.html and options.html
  const popupHtml = source('ui/popup.html');
  const optionsHtml = source('ui/options.html');
  for (const [name, html] of [['popup.html', popupHtml], ['options.html', optionsHtml]]) {
    assert.ok(html.includes('id="card-focus-intent"'), `${name} has card-focus-intent`);
    assert.ok(html.includes('id="toggle-intentGateEnabled"'), `${name} has toggle-intentGateEnabled`);
    assert.ok(html.includes('id="intent-gate-expand"'), `${name} has intent-gate-expand`);
    assert.ok(html.includes('id="select-intentGateDuration"'), `${name} has select-intentGateDuration`);
    assert.ok(html.includes('id="select-intentGateRecheck"'), `${name} has select-intentGateRecheck`);
    assert.ok(html.includes('data-i18n="pro_intent_title"'), `${name} has pro_intent_title in pro modal`);
  }

  // Script compiles cleanly and includes media lock protection
  const scriptContent = source('content/intentGate.js');
  assert.ok(scriptContent.includes('startMediaLock'), 'intentGate implements startMediaLock');
  assert.ok(scriptContent.includes('stopMediaLock'), 'intentGate implements stopMediaLock');
  assert.ok(scriptContent.includes('mediaObserver'), 'intentGate implements mediaObserver');
  assert.ok(scriptContent.includes('pauseYouTubePlayer'), 'intentGate implements pauseYouTubePlayer');
  new vm.Script(scriptContent, { filename: 'content/intentGate.js' });
});

test('hardcore commitment friction phrase unlocks schema, policy, storage and UI', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  assert.equal(defaults.focusLock.unlockType, 'pin');
  assert.equal(defaults.focusLock.phraseType, 'reflective');
  assert.equal(defaults.focusLock.customPhrase, '');

  // Schema validation
  const validPhrase = env.validate({
    ...defaults,
    focusLock: {
      ...defaults.focusLock,
      unlockType: 'phrase',
      phraseType: 'stoic',
      customPhrase: 'Custom test phrase for focus commitment'
    }
  });
  assert.equal(validPhrase.focusLock.unlockType, 'phrase');
  assert.equal(validPhrase.focusLock.phraseType, 'stoic');
  assert.equal(validPhrase.focusLock.customPhrase, 'Custom test phrase for focus commitment');

  assert.throws(() => env.validate({
    ...defaults,
    focusLock: { ...defaults.focusLock, unlockType: 'magic' }
  }), /Invalid setting/);

  assert.throws(() => env.validate({
    ...defaults,
    focusLock: { ...defaults.focusLock, phraseType: 'random' }
  }), /Invalid setting/);

  assert.throws(() => env.validate({
    ...defaults,
    focusLock: { ...defaults.focusLock, customPhrase: 'x'.repeat(201) }
  }), /Invalid setting/);

  // getFrictionPhrase helper
  const reflectivePhrase = env.manager.getFrictionPhrase({ phraseType: 'reflective' });
  assert.ok(reflectivePhrase.includes('consciously choosing'));

  const stoicPhrase = env.manager.getFrictionPhrase({ phraseType: 'stoic' });
  assert.ok(stoicPhrase.includes('power over your mind'));

  const customPhrase = env.manager.getFrictionPhrase({ phraseType: 'custom', customPhrase: 'My custom goal' });
  assert.equal(customPhrase, 'My custom goal');

  // Nested updates
  await env.manager.updateNestedSetting('focusLock', 'unlockType', 'phrase');
  await env.manager.updateNestedSetting('focusLock', 'phraseType', 'stoic');
  await env.manager.updateNestedSetting('focusLock', 'customPhrase', 'Deep work only');

  // Policy weakening protection
  const lockedBoth = {
    ...defaults,
    focusLock: { enabled: true, pin: 'a'.repeat(64), cooldownMinutes: 10, unlockType: 'both', phraseType: 'reflective', customPhrase: '', lockedSettings: [], pendingUnlock: null }
  };
  const weakenToPin = {
    ...lockedBoth,
    focusLock: { ...lockedBoth.focusLock, unlockType: 'pin' }
  };
  assert.ok(env.policy.weakens(lockedBoth, weakenToPin, 'update'), 'downgrading both to pin weakens lock');

  // Phrase-only queueUnlock
  const phraseEnv = store();
  await phraseEnv.manager.updateSetting('focusLock', {
    ...defaults.focusLock,
    enabled: true,
    unlockType: 'phrase',
    phraseType: 'reflective',
    cooldownMinutes: 10
  });
  const unblockCmd = { op: 'update', updates: { blockHomeFeed: false } };

  await assert.rejects(
    phraseEnv.manager.queueUnlock(unblockCmd, null, 'wrong phrase'),
    /Friction commitment phrase does not match/
  );

  await phraseEnv.manager.queueUnlock(unblockCmd, null, reflectivePhrase);
  assert.ok(phraseEnv.state.settings.focusLock.pendingUnlock, 'correct friction phrase queues unlock');

  // Double vault (both) queueUnlock
  const doubleEnv = store();
  const pin = '1234';
  const hashedPin = (await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin)));
  const hexPin = Array.from(new Uint8Array(hashedPin), b => b.toString(16).padStart(2,'0')).join('');
  await doubleEnv.manager.updateSetting('focusLock', {
    ...defaults.focusLock,
    enabled: true,
    pin: hexPin,
    unlockType: 'both',
    phraseType: 'stoic',
    cooldownMinutes: 10
  });

  // Rejects with wrong PIN
  await assert.rejects(
    doubleEnv.manager.queueUnlock(unblockCmd, '0000', stoicPhrase),
    /Incorrect PIN/
  );

  // Rejects with wrong phrase
  await assert.rejects(
    doubleEnv.manager.queueUnlock(unblockCmd, '1234', 'wrong stoic phrase'),
    /Friction commitment phrase does not match/
  );

  // Accepts with both correct
  await doubleEnv.manager.queueUnlock(unblockCmd, '1234', stoicPhrase);
  assert.ok(doubleEnv.state.settings.focusLock.pendingUnlock, 'double vault accepts valid pin + phrase');

  // Strict commitment (irreversible) tests
  const strictValid = env.validate({
    ...defaults,
    focusLock: { ...defaults.focusLock, unlockType: 'strict' }
  });
  assert.equal(strictValid.focusLock.unlockType, 'strict');

  const lockedStrict = {
    ...defaults,
    focusLock: { enabled: true, pin: 'a'.repeat(64), cooldownMinutes: 10, unlockType: 'strict', phraseType: 'reflective', customPhrase: '', lockedSettings: [], pendingUnlock: null }
  };
  const weakenStrictToPin = {
    ...lockedStrict,
    focusLock: { ...lockedStrict.focusLock, unlockType: 'pin' }
  };
  assert.ok(env.policy.weakens(lockedStrict, weakenStrictToPin, 'update'), 'downgrading strict to pin weakens lock');

  // Strict rejects queueUnlock during an active focus session
  const strictEnv = store();
  await strictEnv.manager.updateSetting('focusLock', {
    ...defaults.focusLock,
    enabled: true,
    unlockType: 'strict',
    cooldownMinutes: 10
  });
  strictEnv.state.settings.focusSessionUntil = Date.now() + 1800000; // 30 min focus session
  await assert.rejects(
    strictEnv.manager.queueUnlock(unblockCmd),
    e => e.code === 'STRICT_COMMITMENT',
    'strict rejects queueUnlock during active focus session'
  );

  // UI verification
  const popupHtml = source('ui/popup.html');
  const optionsHtml = source('ui/options.html');
  for (const [name, html] of [['popup.html', popupHtml], ['options.html', optionsHtml]]) {
    assert.ok(html.includes('id="select-focusLockUnlockType"'), `${name} has select-focusLockUnlockType`);
    assert.ok(html.includes('id="row-focusLockStrictNotice"'), `${name} has row-focusLockStrictNotice`);
    assert.ok(html.includes('value="strict"'), `${name} has strict option`);
    assert.ok(html.includes('id="select-focusLockPhraseType"'), `${name} has select-focusLockPhraseType`);
    assert.ok(html.includes('id="input-focusLockCustomPhrase"'), `${name} has input-focusLockCustomPhrase`);
    assert.ok(html.includes('id="input-verify-phrase"'), `${name} has input-verify-phrase in modal`);
    assert.ok(html.includes('id="verify-phrase-target"'), `${name} has verify-phrase-target in modal`);
  }
});

test('first-run zero setup blocking and 3-bullet pro paywall UX', async () => {
  const env = store();

  // 1. First-Run Instant Protection Invariants
  const initial = env.manager.getInitialSettings();
  assert.equal(initial.blockHomeFeed, true, 'home feed is blocked immediately on second #1');
  assert.equal(initial.blockShorts, true, 'shorts are blocked immediately on second #1');
  assert.equal(initial.blockRecommended, true, 'recommended suggestions blocked on install');
  assert.equal(initial.extensionEnabled, true, 'extension is active on fresh install');

  // Cold start shield in blocker.css covers home feed, shorts, and recommendations
  const blockerCss = source('styles/blocker.css');
  assert.ok(blockerCss.includes('html:not([data-iyt-ready]) ytd-browse[page-subtype="home"]'), 'cold-start shield guards home feed');
  assert.ok(blockerCss.includes('html:not([data-iyt-ready]) ytd-shorts'), 'cold-start shield guards ytd-shorts');
  assert.ok(blockerCss.includes('html:not([data-iyt-ready]) #shorts-container'), 'cold-start shield guards shorts container');
  assert.ok(blockerCss.includes('html:not([data-iyt-ready]) ytd-reel-shelf-renderer'), 'cold-start shield guards reel shelves');

  // 2. Pro Paywall Modal 3-Bullet Value Pitch & 1-Click Buy Invariants
  const popupHtml = source('ui/popup.html');
  const optionsHtml = source('ui/options.html');

  for (const [name, html] of [['popup.html', popupHtml], ['options.html', optionsHtml]]) {
    assert.ok(html.includes('class="pro-pitch-bullets"'), `${name} has Pro pillar pitch list`);
    assert.ok(html.includes('data-i18n="pro_intent_title"'), `${name} has Pillar 1: Mindful Intent Gate`);
    assert.ok(html.includes('data-i18n="pro_video_title"'), `${name} has Pillar 2: One-Video Sessions & Breaks`);
    assert.ok(html.includes('Study Mode Suite'), `${name} has Pillar 3: Study Mode Suite`);
    assert.ok(html.includes('Deep Insights &amp; Calm Themes'), `${name} has Pillar 4: Deep Insights & Calm Themes`);
    assert.ok(html.includes('data-i18n="pro_free_features"'), `${name} has reassuring free-tier reminder`);
    assert.ok(html.includes('id="link-buy-pro"'), `${name} has 1-click buy button`);
    assert.ok(html.includes('href="https://www.intentionalyt.me/pro"'), `${name} links to pro page`);
  }

  // 3. Popup JS handles 1-click buy navigation and delegated pro badge triggers
  const popupJs = source('ui/popup.js');
  assert.ok(popupJs.includes('link-buy-pro'), 'popup.js binds 1-click buy handler');
  assert.ok(popupJs.includes('.badge-pro-micro'), 'popup.js handles delegated clicks on pro badges');
});

test('open Pro preview unlocks Pro without starting proTrial or calling external APIs', async () => {
  let networkCalls = 0;
  const env = store();
  env.context.fetch = async () => {
    networkCalls++;
    throw new Error('Must not make network requests during Open Preview');
  };
  vm.runInContext(source('utils/licensing.js'), env.context);
  const licensing = env.context.IYT_Licensing;

  assert.equal(licensing.isPreviewOpen(), true, 'PRO_PREVIEW_OPEN is enabled');
  const lic = await licensing.getLicense();
  assert.equal(lic.isPro, true, 'Pro features are unlocked in preview');
  assert.equal(lic.isTrial, false, 'preview does not start a countdown trial');
  assert.equal(lic.isPreview, true, 'license marks isPreview=true');
  assert.equal(lic.provider, 'preview', 'provider is preview');
  assert.equal(env.state.proTrial, undefined, 'does not persist or consume proTrial');
  assert.equal(await licensing.isPro(), true, 'isPro() returns true');

  const valRes = await licensing.validate({ force: true });
  assert.equal(valRes.valid, true);
  assert.equal(valRes.skipped, true);
  assert.equal(valRes.preview, true);

  await assert.rejects(() => licensing.activate('550e8400-e29b-41d4-a716-446655440000'), /Open Preview/);
  assert.equal(networkCalls, 0, 'zero external fetch calls during Open Preview');

  const manifest = JSON.parse(source('manifest.json'));
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions.required, ['none']);

  for (const file of ['ui/popup.html', 'ui/options.html', 'ui/welcome.html']) {
    const html = source(file);
    assert.ok(html.includes('Open Preview'), `${file} communicates Open Preview`);
  }
});

test('automatic 7-day pro trial (reverse trial) and lifetime licensing engine', async () => {
  const env = store();
  const paidModeSrc = source('utils/licensing.js').replace('const PRO_PREVIEW_OPEN = true;', 'const PRO_PREVIEW_OPEN = false;');
  vm.runInContext(paidModeSrc, env.context);
  const licensing = env.context.IYT_Licensing;

  // 1. Fresh Install: Automatic 7-day Pro trial is initialized
  const initialLic = await licensing.getLicense();
  assert.equal(initialLic.isPro, true, 'fresh install is Pro out of the box');
  assert.equal(initialLic.isTrial, true, 'fresh install is on 7-day trial');
  assert.equal(initialLic.trialExpired, false, 'trial is not expired');
  assert.equal(initialLic.daysLeft, 7, 'starts with 7 days remaining');
  assert.equal(initialLic.plan, 'trial', 'plan is trial');
  assert.ok(env.state.proTrial, 'proTrial object persisted in storage');
  assert.equal(await licensing.isPro(), true, 'isPro() helper returns true');

  // Pro features work centrally during trial
  const videoCmd = { op: 'videoStart', videoId: 'abcdefghijk', title: 'Great Video', duration: 300, position: 0, live: false };
  const trialCtx = { content: true, tabId: 1, videoId: 'abcdefghijk', isPro: () => licensing.isPro() };
  await env.manager.execute(videoCmd, trialCtx);
  const settings = await env.manager.getSettings();
  assert.equal(settings.videoSession.videoId, 'abcdefghijk', 'videoStart succeeds during trial');

  // 2. Trial Expiration: When now >= expiresAt, gracefully falls back to free
  env.state.proTrial.expiresAt = Date.now() - 1000; // expired in past
  const expiredLic = await licensing.getLicense();
  assert.equal(expiredLic.isPro, false, 'isPro is false once trial expires');
  assert.equal(expiredLic.isTrial, false, 'isTrial is false once trial expires');
  assert.equal(expiredLic.trialExpired, true, 'trialExpired is true');
  assert.equal(expiredLic.daysLeft, 0, '0 days left');
  assert.equal(expiredLic.plan, null, 'plan is null');
  assert.equal(await licensing.isPro(), false, 'isPro() helper returns false');

  // Pro features throw PRO_REQUIRED after trial expiry
  const expiredCtx = { content: true, tabId: 2, videoId: 'bcdefghijkl', isPro: () => licensing.isPro() };
  await assert.rejects(
    env.manager.execute({ op: 'videoStart', videoId: 'bcdefghijkl', title: 'V2', duration: 100, position: 0, live: false }, expiredCtx),
    e => e.code === 'PRO_REQUIRED',
    'one-video start throws PRO_REQUIRED after trial expires'
  );

  // 3. Lifetime License Activation: Overrides trial
  const activation = await licensing.activate('DEV-LIFETIME-PRO');
  assert.equal(activation.success, true, 'activation succeeded');
  assert.equal(activation.plan, 'lifetime', 'lifetime plan activated');

  const lifetimeLic = await licensing.getLicense();
  assert.equal(lifetimeLic.isPro, true, 'isPro is true');
  assert.equal(lifetimeLic.isTrial, false, 'isTrial is false (permanent)');
  assert.equal(lifetimeLic.plan, 'lifetime', 'plan is lifetime');
  assert.equal(lifetimeLic.licenseKey, 'DEV-LIFETIME-PRO', 'license key is stored');

  // 4. Deactivation
  await licensing.deactivate();
  const postDeactivateLic = await licensing.getLicense();
  assert.equal(postDeactivateLic.isPro, false, 'returns to expired free tier');

  // 5. Trust strip and UI validation
  const popupHtml = source('ui/popup.html');
  const optionsHtml = source('ui/options.html');
  for (const [name, html] of [['popup.html', popupHtml], ['options.html', optionsHtml]]) {
    assert.ok(html.includes('7-Day Free Trial Included'), `${name} displays 7-Day Free Trial Included trust badge`);
    assert.ok(!html.includes('14-Day Money-Back Guarantee'), `${name} replaced money-back guarantee`);
    assert.ok(html.includes('id="pro-modal-status-pill"'), `${name} has pro-modal-status-pill`);
  }

  // 6. CSS trial styling
  const popupCss = source('styles/popup.css');
  assert.ok(popupCss.includes('.hd-pro-pill.is-trial'), 'popup.css has trial header pill styles');
  assert.ok(popupCss.includes('.tab-pro-btn.is-trial'), 'popup.css has trial sidebar button styles');
  assert.ok(popupCss.includes('.settings-pro-status-badge.is-trial'), 'popup.css has trial settings badge styles');
  assert.ok(popupCss.includes('.pro-active-card.is-trial'), 'popup.css has trial active banner styles');
});

test('shorts blocking pauses hidden shorts players, normalizes full-URL redirects, and covers mobile/desktop selectors', () => {
  const s = source('content/blocker.js');
  const css = source('styles/blocker.css');

  // 1. CSS covers desktop & mobile Shorts without unscoped global video backdrop-filter
  assert.ok(css.includes('html.iyt-no-shorts ytm-rich-section-renderer:has('), 'CSS hides mobile Shorts shelves');
  assert.ok(css.includes('html.iyt-no-shorts ytm-video-with-context-renderer:has('), 'CSS hides mobile Shorts search/feed cards');
  assert.ok(css.includes('html.iyt-no-shorts ytm-shorts-page'), 'CSS hides mobile Shorts page');
  assert.ok(css.includes('html.iyt-no-shorts ytd-reel-video-renderer'), 'CSS hides desktop reel video renderer');
  assert.ok(!/\nvideo\.html5-main-video,\s*\nvideo\s*\{/.test(css), 'No unscoped global video backdrop-filter rule');

  // 2. pauseBlockedShortsVideos & handleNavStart full-URL redirect
  let shortsPaused = false;
  let watchPaused = false;
  let replacedWith = null;
  const shortsVideo = { paused: false, pause() { this.paused = true; shortsPaused = true; } };
  const watchVideo = { paused: false, pause() { this.paused = true; watchPaused = true; } };
  const settings = { extensionEnabled: true, snoozeUntil: null, blockShorts: true, redirectShorts: true };

  const context = vm.createContext({
    document: {
      documentElement: { toggleAttribute() {}, setAttribute() {}, removeAttribute() {}, hasAttribute: () => false, classList: { add() {}, remove() {}, contains: () => false, toggle() {} } },
      addEventListener() {},
      querySelectorAll: (sel) => sel.includes('#shorts-player') ? [shortsVideo] : [shortsVideo]
    },
    window: {
      location: { pathname: '/watch', search: '?v=abc12345678', replace(u) { replacedWith = u; } },
      addEventListener() {}
    },
    browser: { storage: { onChanged: { addListener() {} } }, runtime: { onMessage: { addListener() {} } } },
    IYT_Policy: { active: sObj => Boolean(sObj?.extensionEnabled && !sObj?.snoozeUntil), effective: sObj => sObj, schedules: () => [] },
    WeakMap, Event, CustomEvent: class {}, URLSearchParams, console
  });
  vm.runInContext(s.slice(0, s.indexOf('const _classObserver')), context);
  context.__testSettings = settings;
  vm.runInContext('_settings = __testSettings;', context);

  context.pauseBlockedShortsVideos();
  assert.equal(shortsPaused, true, 'Shorts player video is paused when blockShorts is active');
  assert.equal(watchPaused, false, 'Watch video is untouched on /watch');

  context.handleNavStart({ detail: { url: 'https://www.youtube.com/shorts/dQw4w9WgXcQ?feature=share' } });
  assert.equal(replacedWith, '/watch?v=dQw4w9WgXcQ&feature=share', 'Full-URL Shorts navigation redirects immediately');
});

test('allowlist incremental filtering, reused card cache invalidation, and noisy player/chat subtree skip', () => {
  const s = source('content/blocker.js');
  const evaluatedCards = [];
  const card = { nodeType: 1, isConnected: true };
  const cache = new Map([[card, { names: ['Old'], handles: ['@old'], ids: [] }]]);

  const context = vm.createContext({
    _settings: { extensionEnabled: true, filterMode: 'allowlist', channelAllowlist: ['@allowed'], keywordAllowlist: [], channelBlocklist: [], keywordBlocklist: [], enableQuickBlock: false },
    isEffectiveActive: () => true,
    CARD_CONTAINER_SELECTORS: 'ytd-rich-item-renderer',
    getCardContainer: n => n === card ? card : null,
    getCurrentPageChannelInfo: () => ({ name: '', handle: '' }),
    _cardChannelCache: { delete: k => cache.delete(k) },
    evaluateCard: (c, ch, kw) => evaluatedCards.push({ c, ch, kw }),
    scanAllCards() {},
    setTimeout: fn => { fn(); return 1; },
    clearTimeout() {}
  });
  vm.runInContext(s.slice(s.indexOf('let _filterDebounceTimer'), s.indexOf('const _routeFilterTimers')), context);
  context.scheduleFilterScanForNodes([card]);

  assert.equal(evaluatedCards.length, 1, 'Allowlist mode triggers incremental scan even when blocklists and quickBlock are empty');
  assert.deepEqual(evaluatedCards[0].ch, ['@allowed'], 'flushPendingFilterNodes passes channelAllowlist in allowlist mode');
  assert.equal(cache.has(card), false, 'Mutated card clears stale _cardChannelCache before re-evaluation');

  // Observer ignores noisy #movie_player, #chat, and #comments mutations
  let observe, filters = 0;
  const obsCtx = vm.createContext({
    document: { body: {}, addEventListener() {} },
    MutationObserver: class { constructor(fn) { observe = fn; } observe() {} },
    _settings: { blockShorts: true, disableAutoplay: false, limitHomeFeed: false },
    isEffectiveActive: () => true,
    needsCardObservation: () => true,
    configureDomObserver() {},
    getCardContainer: () => null,
    scheduleHomeFeedLimit() {},
    scheduleFilterScanForNodes: () => filters++,
    scheduleAutoplay() {},
    scanAllCards() {}
  });
  vm.runInContext(s.slice(s.indexOf('function initDomObserver()'), s.indexOf("if (document.readyState === 'loading')", s.indexOf('function initDomObserver()'))), obsCtx);
  obsCtx.initDomObserver();
  const chatNode = { nodeType: 1, closest: sel => sel.includes('#chat') ? {} : null, matches: () => false };
  const playerNode = { nodeType: 1, closest: sel => sel.includes('#movie_player') ? {} : null, matches: () => false };
  observe([
    { type: 'childList', target: chatNode, addedNodes: [{ nodeType: 1, matches: () => false }] },
    { type: 'childList', target: playerNode, addedNodes: [{ nodeType: 1, matches: () => false }] }
  ]);
  assert.equal(filters, 0, 'Live chat and player child mutations do not trigger card filter scans');
});

test('filters tab (keyword & channel blocking) is visible in Simple mode', () => {
  for (const file of ['ui/popup.html', 'ui/options.html']) {
    const html = source(file);
    const match = html.match(/<button[^>]*id="tab-btn-blocklists"[^>]*>/);
    assert.ok(match, `${file} contains #tab-btn-blocklists`);
    assert.ok(!match[0].includes('advanced-only'), `${file} does not hide Filters tab in Simple mode`);
  }

  const popupJs = source('ui/popup.js');
  const applyFn = popupJs.slice(popupJs.indexOf('function applyUIMode('), popupJs.indexOf('/* ── Tab Management'));
  assert.ok(!applyFn.includes("switchTab('block')"), 'applyUIMode does not force users away from Filters tab in Simple mode');
});

function makeIntentGateDom(onMount) {
  let doc;
  function makeNode(tag) {
    const classSet = new Set();
    let _className = '';
    const syncClasses = val => {
      _className = String(val || '');
      classSet.clear();
      for (const token of _className.split(/\s+/).filter(Boolean)) classSet.add(token);
    };
    const node = {
      tagName: String(tag || 'div').toUpperCase(),
      id: '',
      value: '',
      placeholder: '',
      disabled: false,
      textContent: '',
      dataset: {},
      style: {},
      attrs: {},
      children: [],
      listeners: {},
      parentElement: null,
      get firstChild() { return this.children[0] || null; },
      get className() { return _className; },
      set className(val) { syncClasses(val); },
      classList: {
        add(...cs) { cs.forEach(c => classSet.add(c)); _className = [...classSet].join(' '); },
        remove(...cs) { cs.forEach(c => classSet.delete(c)); _className = [...classSet].join(' '); },
        toggle(c, f) { const on = f === undefined ? !classSet.has(c) : Boolean(f); if (on) classSet.add(c); else classSet.delete(c); _className = [...classSet].join(' '); return on; },
        contains(c) { return classSet.has(c); }
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === 'class') syncClasses(v);
        if (k === 'id') this.id = String(v);
      },
      getAttribute(k) {
        if (k === 'class') return _className;
        if (k === 'id') return this.id || null;
        return k in this.attrs ? this.attrs[k] : null;
      },
      appendChild(c) {
        if (!c) return c;
        c.parentElement = this;
        this.children.push(c);
        return c;
      },
      removeChild(c) {
        const idx = this.children.indexOf(c);
        if (idx >= 0) { this.children.splice(idx, 1); c.parentElement = null; }
        return c;
      },
      replaceChildren(...nodes) {
        this.children.forEach(c => { c.parentElement = null; });
        this.children = [];
        nodes.forEach(n => this.appendChild(n));
      },
      remove() {
        if (this.parentElement?.removeChild) this.parentElement.removeChild(this);
        else this.parentElement = null;
      },
      addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); },
      removeEventListener(ev, fn) { if (this.listeners[ev]) this.listeners[ev] = this.listeners[ev].filter(f => f !== fn); },
      focus() { doc.activeElement = this; this.focused = true; },
      querySelectorAll(sel) {
        const out = [];
        const walk = cur => {
          for (const ch of cur.children) {
            if (matchesAny(ch, sel)) out.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return out;
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      closest: () => null
    };
    return node;
  }
  function matchesSimple(el, part) {
    part = part.trim();
    if (!part) return false;
    return part.split(/(?=[.#\[])/).every(tok => {
      if (tok.startsWith('#')) return el.id === tok.slice(1);
      if (tok.startsWith('.')) {
        if (tok.includes(':not(:disabled)')) return el.classList.contains(tok.slice(1).split(':')[0]) && !el.disabled;
        return el.classList.contains(tok.slice(1));
      }
      if (tok.startsWith('[')) {
        const m = /^\[([^\]=:]+)(?:="([^"]*)")?\]/.exec(tok);
        if (!m) return true;
        const attr = m[1];
        if (attr === 'tabindex' && tok.includes(':not([tabindex="-1"])')) {
          return el.attrs.tabindex !== undefined && el.attrs.tabindex !== '-1';
        }
        if (attr.startsWith('data-')) {
          const dk = attr.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          return dk in el.dataset && (m[2] === undefined || el.dataset[dk] === m[2]);
        }
        return attr in el.attrs && (m[2] === undefined || el.attrs[attr] === m[2]);
      }
      if (tok.startsWith('button')) return el.tagName === 'BUTTON' && (!tok.includes(':not(:disabled)') || !el.disabled);
      if (['input', 'select', 'textarea'].includes(tok)) return el.tagName === tok.toUpperCase();
      return el.tagName === tok.toUpperCase();
    });
  }
  function matchesAny(el, sel) {
    return sel.split(',').some(s => matchesSimple(el, s));
  }
  const docListeners = {};
  const htmlEl = makeNode('html');
  const bodyEl = makeNode('body');
  const origAppend = bodyEl.appendChild.bind(bodyEl);
  bodyEl.appendChild = c => {
    const res = origAppend(c);
    if (c?.id === 'iyt-intent-gate-screen' && onMount) onMount(c);
    return res;
  };
  bodyEl.inert = false;
  doc = {
    documentElement: htmlEl,
    body: bodyEl,
    visibilityState: 'visible',
    activeElement: null,
    createElement: tag => makeNode(tag),
    createElementNS: (_ns, tag) => makeNode(tag),
    getElementById(id) {
      return htmlEl.querySelector(`#${id}`) || bodyEl.querySelector(`#${id}`);
    },
    querySelector: sel => bodyEl.querySelector(sel),
    querySelectorAll: sel => bodyEl.querySelectorAll(sel),
    addEventListener(ev, fn) { (docListeners[ev] ||= []).push(fn); },
    _listeners: docListeners
  };
  return doc;
}

test('intent gate asks how long on entry, schedules chosen duration, honors 10m check, and respects Focus Lock', async () => {
  const intentSrc = source('content/intentGate.js');
  const ss = new Map();
  const timeouts = [];
  const winListeners = {};
  const mediaVideo = { tagName: 'VIDEO', paused: false, pause() { this.paused = true; } };
  const doc = makeIntentGateDom();
  const baseBodyQsa = doc.body.querySelectorAll.bind(doc.body);
  doc.querySelectorAll = sel => sel.includes('video') ? [mediaVideo] : baseBodyQsa(sel);
  const classListSet = doc.documentElement.classList;
  let currentSettings = {
    extensionEnabled: true,
    intentGate: { enabled: true, durationSeconds: 0, recheckMinutes: 0 },
    focusLock: { enabled: false },
    scheduledBlocking: { enabled: false, schedules: [] }
  };

  const storageChangeListeners = [];
  const ctx = vm.createContext({
    document: doc,
    window: { location: { pathname: '/', replace() {} }, addEventListener(ev, fn) { (winListeners[ev] ||= []).push(fn); }, removeEventListener() {} },
    browser: { storage: { onChanged: { addListener(fn) { storageChangeListeners.push(fn); } } }, runtime: { onMessage: { addListener() {} } } },
    sessionStorage: {
      getItem: k => ss.has(k) ? ss.get(k) : null,
      setItem: (k, v) => ss.set(k, String(v)),
      removeItem: k => ss.delete(k)
    },
    StorageManager: { getSettings: async () => currentSettings },
    IYT_Licensing: { isPro: async () => true },
    IYT_Policy: store().policy,
    IYT_I18nFallback: true,
    I18N: { getMessage: (_k, _s, fb) => fb, getDirection: () => 'ltr' },
    MutationObserver: class { observe() {} disconnect() {} },
    setTimeout: (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; },
    clearTimeout() {},
    setInterval: () => 1,
    clearInterval() {},
    Date
  });
  ctx.globalThis = ctx;

  vm.runInContext(intentSrc, ctx);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  const overlay = doc.getElementById('iyt-intent-gate-screen');
  assert.ok(overlay, 'Entry gate overlay mounted');
  assert.ok(overlay.querySelector('.iyt-intent-duration-label').textContent.includes('How long do you want to be here?'), 'Entry gate asks how long the user wants to stay');
  const durationNodes = overlay.querySelectorAll('.iyt-intent-duration-chip');
  assert.ok(durationNodes.some(b => b.dataset.minutes === '10'), 'Entry gate includes 10m duration pill');
  assert.ok(durationNodes.some(b => b.dataset.minutes === '0'), 'Entry gate includes No timer pill when unlocked');

  // Clicking "10m check" goal chip selects 10m duration and schedules 10-minute check-in
  const quickChip = overlay.querySelectorAll('.iyt-intent-chip').find(b => b.dataset.intent === 'quick');
  quickChip.listeners.click[0]({ preventDefault() {} });
  const chip10m = durationNodes.find(b => b.dataset.minutes === '10');
  assert.equal(chip10m.classList.contains('active'), true, '10m check goal chip automatically selects 10m duration');

  overlay.querySelector('#iyt-btn-intent-proceed').listeners.click[0]({ preventDefault() {} });
  assert.equal(ss.get('iyt_intent_cleared'), 'true');
  assert.equal(ss.get('iyt_intent_duration_min'), '10', 'Chosen duration is persisted in sessionStorage');
  const recheckTimer = timeouts.find(t => t.ms === 10 * 60000);
  assert.ok(recheckTimer, 'Schedules check-in timer for 10 minutes even when recheckMinutes is 0');

  // Firing check-in timer opens check-in overlay with extend pills
  recheckTimer.fn();
  assert.ok(overlay.querySelector('.iyt-intent-duration-label').textContent.includes('How much more time?'), 'Check-in overlay asks how much more time');
  const extendNodes = overlay.querySelectorAll('.iyt-intent-duration-chip[data-extend]');
  assert.ok(extendNodes.some(b => b.dataset.extend === '5'), 'Check-in offers +5m extend option');
  const extend5 = extendNodes.find(b => b.dataset.extend === '5');
  extend5.listeners.click[0]({ preventDefault() {} });
  overlay.querySelector('#iyt-btn-checkin-continue').listeners.click[0]({ preventDefault() {} });
  assert.equal(ss.get('iyt_intent_duration_min'), '5', 'Continuing updates session duration to chosen +5m extension');

  // Focus Lock with configured recheckMinutes=15 removes No timer and caps durations to 15m
  ss.clear();
  overlay.remove();
  const oldSettings = currentSettings;
  currentSettings = {
    extensionEnabled: true,
    intentGate: { enabled: true, durationSeconds: 0, recheckMinutes: 15 },
    focusLock: { enabled: true },
    scheduledBlocking: { enabled: false, schedules: [] }
  };
  for (const fn of storageChangeListeners) fn({ settings: { oldValue: oldSettings, newValue: currentSettings } });
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  const lockedOverlay = doc.getElementById('iyt-intent-gate-screen');
  const lockedDurations = lockedOverlay.querySelectorAll('.iyt-intent-duration-chip');
  assert.equal(lockedDurations.some(b => b.dataset.minutes === '0'), false, 'Focus Lock removes No timer option');
  assert.equal(lockedDurations.some(b => b.dataset.minutes === '30'), false, 'Focus Lock omits preset longer than locked recheckMinutes');
  assert.equal(classListSet.contains('iyt-intent-gate-active'), true);
});

test('analytics mutations serialize through StorageManager and respect local date & resetHour boundaries', async () => {
  const localState = {};
  let storageRequests = 0;
  const ctx = vm.createContext({
    console, Date, Math, JSON, Object, Array, Number, String, Boolean, Promise, Map, Set,
    setTimeout, clearTimeout,
    browser: {
      runtime: {
        async sendMessage(msg) {
          if (msg?.type === 'IYT_STORAGE') {
            storageRequests++;
            return { ok: true, settings: await ctx.StorageManager.execute(msg.command) };
          }
          return { ok: false };
        }
      },
      storage: {
        local: {
          async get(keys) {
            if (typeof keys === 'string') return { [keys]: localState[keys] === undefined ? undefined : clone(localState[keys]) };
            const out = {};
            for (const k of Array.isArray(keys) ? keys : Object.keys(keys || {})) {
              if (localState[k] !== undefined) out[k] = clone(localState[k]);
            }
            return out;
          },
          async set(entries) {
            for (const [k, v] of Object.entries(entries)) {
              localState[k] = clone(v);
            }
          }
        }
      }
    }
  });
  ctx.globalThis = ctx;
  vm.runInContext(source('utils/policy.js'), ctx);
  vm.runInContext(source('utils/schema.js'), ctx);
  vm.runInContext(source('utils/storage.js'), ctx);
  vm.runInContext(source('utils/analytics.js'), ctx);

  const localNow = new Date();
  localNow.setHours(1, 30, 0, 0); // 01:30 AM belongs to previous activity day when resetHour = 4
  const expectedDay = ctx.StorageManager.getTodayString(4, localNow.getTime());
  const dShift = new Date(localNow);
  dShift.setDate(dShift.getDate() - 1);
  const expectedLocalStr = `${dShift.getFullYear()}-${String(dShift.getMonth() + 1).padStart(2, '0')}-${String(dShift.getDate()).padStart(2, '0')}`;
  assert.equal(expectedDay, expectedLocalStr);

  const actualToday = ctx.StorageManager.getTodayString(4);

  // Concurrent writes to the same channel (watch batch + user channel tag) must preserve both updates
  await Promise.all([
    ctx.IYT_Analytics.recordChannelWatch(120, 'UC_SERIAL_1', 'Focus Lab', actualToday, 15),
    ctx.IYT_Analytics.setChannelTag('UC_SERIAL_1', 'study'),
    ctx.IYT_Analytics.recordChannelWatch(60, 'UC_SERIAL_1', 'Focus Lab', actualToday, 15)
  ]);

  assert.equal(storageRequests, 3, 'All analytics writes routed through serialized StorageManager IPC');
  const savedAnalytics = localState.analytics;
  assert.equal(savedAnalytics.channels.UC_SERIAL_1.seconds, 180, 'Concurrent watch seconds preserved');
  assert.equal(savedAnalytics.channels.UC_SERIAL_1.tag, 'study', 'Concurrent channel tag preserved');

  // Verify focus score & 7-day history use consistent local dates with resetHour
  const score = await ctx.IYT_Analytics.getFocusScore(1, null, 4);
  assert.equal(score.studyMinutes, 3);
  assert.equal(score.totalMinutes, 3);
  assert.equal(score.score, 100);

  const history = await ctx.IYT_Analytics.getDailyHistory(7, 4);
  assert.equal(history.length, 7);
  assert.equal(history[6].dateStr, actualToday);
});

test('IYT_ContentHub deduplicates startup getSettings IPC calls and fans out updates', async () => {
  let getSettingsCalls = 0;
  const storageListeners = [];
  const runtimeListeners = [];
  const initial = { extensionEnabled: true, blockShorts: true };

  const ctx = vm.createContext({
    console, Promise, Set, Error, TypeError,
    StorageManager: {
      async getSettings() {
        getSettingsCalls++;
        await new Promise(resolve => setTimeout(resolve, 10));
        return clone(initial);
      }
    },
    browser: {
      storage: { onChanged: { addListener: fn => storageListeners.push(fn) } },
      runtime: { onMessage: { addListener: fn => runtimeListeners.push(fn) } }
    }
  });
  ctx.globalThis = ctx;
  vm.runInContext(source('utils/contentHub.js'), ctx);

  // Four simultaneous content scripts request settings during page startup
  const results = await Promise.all([
    ctx.IYT_ContentHub.getSettings(),
    ctx.IYT_ContentHub.getSettings(),
    ctx.IYT_ContentHub.getSettings(),
    ctx.IYT_ContentHub.getSettings()
  ]);
  assert.equal(getSettingsCalls, 1, 'Multiple concurrent getSettings calls coalesce into one IPC request');
  assert.equal(results[0].blockShorts, true);

  // Subsequent non-forced call uses cached value without another IPC call
  await ctx.IYT_ContentHub.getSettings();
  assert.equal(getSettingsCalls, 1, 'Cached settings returned without extra IPC');

  // Updates propagate to all subscribed listeners
  const seen = [];
  const off = ctx.IYT_ContentHub.onUpdate(ev => seen.push(ev));
  storageListeners[0]({ settings: { oldValue: initial, newValue: { extensionEnabled: true, blockShorts: false } } });
  runtimeListeners[0]({ type: 'IYT_APPLY_SETTINGS', settings: { extensionEnabled: true, blockShorts: true } });
  assert.equal(seen.length, 2);
  assert.equal(seen[0].source, 'storage');
  assert.equal(seen[0].settings.blockShorts, false);
  assert.equal(seen[1].source, 'message');
  assert.equal(seen[1].settings.blockShorts, true);
  off();
});

test('options.html stays in sync with popup.html and popup lazy tab rendering defers inactive tabs', async () => {
  const { buildOptionsHtml } = require('../scripts/sync-options.cjs');
  assert.equal(buildOptionsHtml(source('ui/popup.html')), source('ui/options.html'), 'ui/options.html matches canonical ui/popup.html template');

  // Verify popup-onboarding.js + popup-schedules.js + popup.js initialize lazily for inactive tabs
  const storageGets = [];
  const elements = new Map();
  function stubNode(id) {
    if (elements.has(id)) return elements.get(id);
    const node = {
      id,
      value: '',
      checked: false,
      disabled: false,
      hidden: false,
      title: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      options: [],
      children: [],
      attributes: {},
      classList: {
        _set: new Set(),
        add(...c) { c.forEach(x => this._set.add(x)); },
        remove(...c) { c.forEach(x => this._set.delete(x)); },
        toggle(c, f) { const on = f === undefined ? !this._set.has(c) : Boolean(f); if (on) this._set.add(c); else this._set.delete(c); return on; },
        contains(c) { return this._set.has(c); }
      },
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] || null; },
      removeAttribute(k) { delete this.attributes[k]; },
      querySelector() { return stubNode(`${id}__child`); },
      querySelectorAll() { return []; },
      appendChild(c) { this.children.push(c); },
      append(c) { this.children.push(c); },
      closest() { return stubNode(`${id}__row`); },
      addEventListener() {},
      focus() {}
    };
    elements.set(id, node);
    return node;
  }

  for (const id of [
    'toggle-extensionEnabled', 'ext-badge', 'protection-status', 'protection-status-main',
    'protection-status-session', 'protection-status-budget', 'btn-end-focus-session',
    'hd-shield-pill', 'hd-shield-count', 'stats-time', 'stats-panel-time', 'stats-panel-status',
    'channel-filter-title', 'panel-block', 'panel-blocklists', 'panel-focus', 'panel-stats', 'panel-settings'
  ]) stubNode(id);

  const tabs = ['block', 'blocklists', 'focus', 'stats', 'settings'].map(t => {
    const btn = stubNode(`tab-btn-${t}`);
    btn.attributes['data-tab'] = t;
    const panel = stubNode(`panel-${t}`);
    return { btn, panel };
  });

  const ctx = vm.createContext({
    console, Promise, Set, Map, Array, Object, Number, String, Boolean, JSON, Math, Date, URL,
    setTimeout, clearTimeout, setInterval: () => 1, clearInterval() {},
    window: { addEventListener() {} },
    navigator: { language: 'en' },
    crypto: { subtle: { digest: async () => new Uint8Array(32).buffer } },
    location: { pathname: '/ui/popup.html' },
    document: {
      documentElement: stubNode('__docEl'),
      body: stubNode('__body'),
      activeElement: null,
      getElementById: id => elements.get(id) || stubNode(id),
      createElement: tag => stubNode(`__created_${tag}_${elements.size}`),
      querySelectorAll: sel => sel === '#tab-bar .tab-btn' ? tabs.map(x => x.btn) : sel === '#scroll .tab-panel' ? tabs.map(x => x.panel) : [],
      querySelector: () => null,
      addEventListener() {}
    },
    browser: {
      storage: {
        local: {
          async get(key) {
            if (Array.isArray(key)) storageGets.push(...key);
            else storageGets.push(key);
            return {};
          },
          async set() {}
        },
        onChanged: { addListener() {} }
      },
      tabs: { query: async () => [], sendMessage: async () => ({}) },
      runtime: { sendMessage: async () => ({ ok: true }) }
    },
    I18N: { getMessage: (_k, _s, fb) => fb || '', getDirection: () => 'ltr' },
    IYT_Licensing: { isPro: async () => true, getStatus: async () => ({ tier: 'pro', isPro: true }) }
  });
  ctx.globalThis = ctx;
  vm.runInContext(source('utils/policy.js'), ctx);
  vm.runInContext(source('utils/schema.js'), ctx);
  vm.runInContext(source('utils/storage.js'), ctx);
  vm.runInContext(source('utils/analytics.js'), ctx);
  vm.runInContext(source('ui/popup-onboarding.js'), ctx);
  vm.runInContext(source('ui/popup-schedules.js'), ctx);
  vm.runInContext(source('ui/presets.js'), ctx);
  vm.runInContext(source('ui/popup.js'), ctx);

  const settings = ctx.StorageManager.getDefaultSettings();
  settings.stats = { todayWatchSeconds: 125 };
  ctx.applyActiveTabDOM('block');
  ctx.renderAll(settings);

  // Persistent footer updates immediately while hidden Stats panel stays unrendered & skips analytics IPC read
  assert.equal(elements.get('stats-time').textContent, '2 min', 'Persistent watch-bar footer renders immediately');
  assert.equal(elements.get('stats-panel-time').textContent, '', 'Inactive Stats panel defers DOM update');
  assert.equal(storageGets.includes('analytics'), false, 'Inactive Stats tab skips analytics storage read during initial render');

  // Switching to Blocklists and Stats flushes deferred tab renders cleanly
  await ctx.switchTab('blocklists', { persist: false });
  assert.equal(elements.get('channel-filter-title').textContent, 'Channel Blocklist', 'Switching to Blocklists flushes deferred render');

  await ctx.switchTab('stats', { persist: false });
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get('stats-panel-time').textContent, '2 min', 'Switching to Stats flushes deferred panel time');
  assert.equal(storageGets.includes('analytics'), true, 'Switching to Stats reads analytics storage on demand');

  // Regression guard: toggleScheduleProfile must not throw ReferenceError on removed renderScheduleCards
  ctx.StorageManager.getSettings = async () => settings;
  ctx.StorageManager.updateSettings = async patch => ({ ...settings, ...patch });
  await ctx.toggleScheduleProfile('work');
});

test('intentGate check-in overlay traps Tab focus and wraps between first and last focusable controls', async () => {
  const intentSrc = source('content/intentGate.js');
  const ss = new Map();
  const timeouts = [];
  const doc = makeIntentGateDom();

  const ctx = vm.createContext({
    console, Promise, Map, Set, Number, String, Boolean, Math, Date,
    document: doc,
    window: { location: { pathname: '/watch', replace() {} }, addEventListener() {}, removeEventListener() {} },
    sessionStorage: { getItem: k => ss.get(k) || null, setItem: (k, v) => ss.set(k, String(v)), removeItem: k => ss.delete(k) },
    StorageManager: { getSettings: async () => ({ extensionEnabled: true, intentGate: { enabled: true, durationSeconds: 0, recheckMinutes: 10 }, focusLock: { enabled: false }, scheduledBlocking: { enabled: false, schedules: [] } }) },
    IYT_Licensing: { isPro: async () => true },
    IYT_Policy: store().policy,
    I18N: { getMessage: (_k, _s, fb) => fb, getDirection: () => 'ltr' },
    MutationObserver: class { observe() {} disconnect() {} },
    browser: { storage: { onChanged: { addListener() {} } } },
    setTimeout: (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; },
    clearTimeout() {}, setInterval: () => 1, clearInterval() {}
  });
  ctx.globalThis = ctx;
  vm.runInContext(intentSrc, ctx);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  const overlay = doc.getElementById('iyt-intent-gate-screen');
  overlay.querySelector('#iyt-btn-intent-proceed').listeners.click[0]({ preventDefault() {} });
  const checkInTimer = timeouts.find(t => t.ms === 10 * 60000);
  assert.ok(checkInTimer);
  checkInTimer.fn();

  assert.equal(doc.activeElement.id, 'iyt-btn-checkin-continue', 'Check-in overlay initially focuses continue button');
  assert.ok((overlay.listeners.keydown || []).length >= 1, 'Check-in overlay attaches keydown focus trap');

  const focusables = overlay.querySelectorAll('button:not(:disabled), input, select, textarea, [tabindex]:not([tabindex="-1"])');
  assert.ok(focusables.length >= 3);
  const keyHandler = overlay.listeners.keydown[overlay.listeners.keydown.length - 1];
  // Tab from last element wraps to first
  doc.activeElement = focusables[focusables.length - 1];
  let preventedForward = false;
  keyHandler({ key: 'Tab', shiftKey: false, preventDefault() { preventedForward = true; } });
  assert.equal(preventedForward, true);
  assert.equal(doc.activeElement, focusables[0], 'Tab on last focusable wraps to first element');

  // Shift+Tab from first element wraps to last
  doc.activeElement = focusables[0];
  let preventedBackward = false;
  keyHandler({ key: 'Tab', shiftKey: true, preventDefault() { preventedBackward = true; } });
  assert.equal(preventedBackward, true);
  assert.equal(doc.activeElement, focusables[focusables.length - 1], 'Shift+Tab on first focusable wraps to last element');
});

test('intentGate site scope validates Focus Lock, shares session across tabs, and clears on browser startup', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  assert.equal(defaults.intentGate.scope, 'tab');
  assert.equal(env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 15, scope: 'site' } }).intentGate.scope, 'site');
  assert.throws(() => env.validate({ ...defaults, intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 0, scope: 'global' } }), /Invalid setting/);

  const lockedSite = {
    ...defaults,
    focusLock: { ...defaults.focusLock, enabled: true, pin: 'a'.repeat(64) },
    intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 15, scope: 'site' }
  };
  assert.equal(
    env.policy.weakens(lockedSite, { ...lockedSite, intentGate: { ...lockedSite.intentGate, scope: 'tab' } }, 'update'),
    true,
    'Focus Lock prevents relaxing intentGate scope from site-wide to per-tab'
  );

  // Verify background onStartup clears stale intentSession
  const removedKeys = [];
  let startupCb = null;
  const bgCtx = vm.createContext({
    console, Promise, Map, Set, Date, URL, fetch: async () => ({ ok: false }),
    importScripts() {},
    IYT_validate: env.validate,
    IYT_Policy: env.policy,
    IYT_Analytics: {},
    IYT_Licensing: { isPro: async () => true },
    StorageManager: env.manager,
    browser: {
      runtime: {
        id: 'test-ext',
        getURL: p => `chrome-extension://test-ext/${p}`,
        onStartup: { addListener(fn) { startupCb = fn; } },
        onInstalled: { addListener() {} },
        onMessage: { addListener() {} },
        setUninstallURL: async () => {}
      },
      storage: { local: { remove: async k => { removedKeys.push(k); } } },
      alarms: { get: async () => null, create: async () => {}, clear: async () => {}, onAlarm: { addListener() {} } },
      tabs: { query: async () => [], onRemoved: { addListener() {} }, onUpdated: { addListener() {} } },
      contextMenus: { create() {}, removeAll(cb) { cb(); }, onClicked: { addListener() {} } }
    }
  });
  bgCtx.globalThis = bgCtx;
  vm.runInContext(source('background/background.js'), bgCtx);
  startupCb();
  assert.ok(removedKeys.includes('intentSession'), 'onStartup clears cross-tab intentSession');

  // Verify site-wide session propagates from Tab 1 to Tab 2
  const sharedLocal = {};
  const sharedChanges = [];
  function mountTab(path = '/') {
    const ss = new Map();
    const timeouts = [];
    const doc = makeIntentGateDom();
    const tabCtx = vm.createContext({
      console, Promise, Map, Set, Number, String, Boolean, Math, Date,
      document: doc,
      window: { location: { pathname: path, replace() {} }, addEventListener() {}, removeEventListener() {} },
      sessionStorage: { getItem: k => ss.has(k) ? ss.get(k) : null, setItem: (k, v) => ss.set(k, String(v)), removeItem: k => ss.delete(k) },
      StorageManager: { getSettings: async () => ({ extensionEnabled: true, intentGate: { enabled: true, durationSeconds: 0, recheckMinutes: 10, scope: 'site' }, focusLock: { enabled: false }, scheduledBlocking: { enabled: false, schedules: [] } }) },
      IYT_Licensing: { isPro: async () => true },
      IYT_Policy: store().policy,
      I18N: { getMessage: (_k, _s, fb) => fb, getDirection: () => 'ltr' },
      MutationObserver: class { observe() {} disconnect() {} },
      browser: {
        storage: {
          local: {
            async get(k) { return { [k]: sharedLocal[k] }; },
            async set(obj) {
              for (const [k, v] of Object.entries(obj)) {
                const oldValue = sharedLocal[k];
                sharedLocal[k] = clone(v);
                for (const fn of sharedChanges) fn({ [k]: { oldValue, newValue: clone(v) } });
              }
            },
            async remove(k) { delete sharedLocal[k]; }
          },
          onChanged: { addListener(fn) { sharedChanges.push(fn); } }
        }
      },
      setTimeout: (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; },
      clearTimeout() {}, setInterval: () => 1, clearInterval() {}
    });
    tabCtx.globalThis = tabCtx;
    vm.runInContext(source('content/intentGate.js'), tabCtx);
    return { tabCtx, ss, timeouts, getMounted: () => doc.getElementById('iyt-intent-gate-screen'), doc };
  }

  const tab1 = mountTab('/');
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(tab1.getMounted(), 'Tab 1 shows entry gate');

  tab1.getMounted().querySelector('#iyt-btn-intent-proceed').listeners.click[0]({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(sharedLocal.intentSession?.cleared, true, 'Completing Tab 1 writes shared site-wide intentSession');

  const tab2 = mountTab('/watch');
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tab2.getMounted(), null, 'Tab 2 skips entry gate when site-wide session is already cleared');
  assert.ok(tab2.timeouts.some(t => t.ms > 0), 'Tab 2 arms check-in timer from shared session');
});

test('keyword starter packs and right-click keyword menu add unique keywords safely', async () => {
  const menus = [];
  let onClickHandler = null;
  const listCalls = [];
  const bgCtx = vm.createContext({
    console, Promise, Map, Set, Date, URL, fetch: async () => ({ ok: false }),
    importScripts() {},
    StorageManager: {
      getSettings: async () => ({ filterMode: 'blocklist', keywordBlocklist: ['existing'], channelBlocklist: [] }),
      changeList: async (key, value) => { listCalls.push({ key, value }); return { [key]: ['existing', value] }; },
      execute: async () => ({ dailyLimit: { resetHour: 4 }, scheduledBlocking: { schedules: [] }, focusLock: {} }),
      reviewPrompt: async () => false
    },
    browser: {
      runtime: { id: 'ext', getURL: p => p, onStartup: { addListener() {} }, onInstalled: { addListener() {} }, onMessage: { addListener() {} }, setUninstallURL: async () => {} },
      storage: { local: { remove: async () => {} } },
      alarms: { get: async () => null, create: async () => {}, clear: async () => {}, onAlarm: { addListener() {} } },
      tabs: { query: async () => [], onRemoved: { addListener() {} }, onUpdated: { addListener() {} } },
      contextMenus: {
        create(def) { menus.push(def); },
        removeAll(cb) { cb(); },
        onClicked: { addListener(fn) { onClickHandler = fn; } }
      }
    }
  });
  bgCtx.globalThis = bgCtx;
  vm.runInContext(source('background/background.js'), bgCtx);
  assert.ok(menus.some(m => m.id === 'iyt-block-channel'));
  assert.ok(menus.some(m => m.id === 'iyt-block-keyword' && m.contexts.includes('selection')));
  await onClickHandler({ menuItemId: 'iyt-block-keyword', selectionText: '  Spoiler Alert  ' }, {});
  assert.deepEqual(listCalls, [{ key: 'keywordBlocklist', value: 'spoiler alert' }]);
});

test('blocker displays calm empty-state indicator on hidden Home and all-filtered Search views', () => {
  const blockerSrc = source('content/blocker.js');
  const slice = blockerSrc.slice(
    blockerSrc.indexOf('function updateCalmEmptyNotice()'),
    blockerSrc.indexOf('function scanAllCards(')
  );

  let noticeEl = null;
  let attrs = {};
  let path = '/';
  let filteredCount = 0;
  let visibleCardCount = 0;

  const ctx = vm.createContext({
    _settings: { extensionEnabled: true, blockHomeFeed: true, limitHomeFeed: false, homeRedirect: 'none' },
    isEffectiveActive: s => Boolean(s?.extensionEnabled),
    isHomePage: () => path === '/',
    isShortsRoute: p => p.startsWith('/shorts'),
    CARD_CONTAINER_SELECTORS: 'ytd-video-renderer',
    getCardContainer: el => el,
    html: { classList: { contains: cls => cls ? Boolean(attrs[cls]) : false } },
    window: { get location() { return { pathname: path }; } },
    document: {
      body: {
        appendChild(el) { noticeEl = el; el.parentElement = this; }
      },
      getElementById: id => id === 'iyt-calm-empty-notice' ? noticeEl : null,
      createElement: () => ({ id: '', textContent: '', setAttribute() {}, remove() { noticeEl = null; } }),
      querySelectorAll(sel) {
        if (sel === '[data-iyt-filtered="true"]') return Array.from({ length: filteredCount }, () => ({ getAttribute: () => 'true' }));
        if (sel === 'ytd-video-renderer') {
          return [
            ...Array.from({ length: filteredCount }, () => ({ getAttribute: () => 'true' })),
            ...Array.from({ length: visibleCardCount }, () => ({ getAttribute: () => null }))
          ];
        }
        return [];
      }
    }
  });

  vm.runInContext(slice, ctx);
  ctx.updateCalmEmptyNotice();
  assert.ok(noticeEl?.textContent.includes('Home feed is hidden by Intentional YT'), 'Shows calm banner on hidden Home page');

  // Switch to Search where 3 cards are filtered and 0 visible cards remain
  path = '/results';
  filteredCount = 3;
  visibleCardCount = 0;
  ctx.updateCalmEmptyNotice();
  assert.ok(noticeEl?.textContent.includes('All 3 videos on this view were hidden'), 'Shows calm filter count when Search is emptied by filters');

  // When a visible card remains, banner disappears
  visibleCardCount = 1;
  ctx.updateCalmEmptyNotice();
  assert.equal(noticeEl, null, 'Removes notice when visible results remain');
});

test('Simple mode supports settings search, preserves main Hide Shorts switch, and syncs Welcome onboarding', async () => {
  const popupHtml = source('ui/popup.html');
  const optionsHtml = source('ui/options.html');
  for (const [name, html] of [['popup.html', popupHtml], ['options.html', optionsHtml]]) {
    assert.ok(html.includes('<div class="toggle-search-wrap">'), `${name} search wrapper is visible in Simple mode`);
    assert.ok(html.includes('id="toggle-blockShorts"'), `${name} keeps main toggle-blockShorts switch`);
    assert.ok(html.includes('id="toggle-redirectShorts"'), `${name} retains redirectShorts sub-toggle`);
    assert.ok(html.includes('id="keyword-starter-packs"'), `${name} includes quick keyword packs`);
    assert.ok(html.includes('id="select-intentGateScope"'), `${name} includes Intent Gate scope selector`);
  }

  // Test welcome.js listener closes on welcomeDismissed storage change & popup-onboarding closes welcome tabs
  let closedTabIds = [];
  let welcomeWindowClosed = false;
  const storageListeners = [];
  const welcomeCtx = vm.createContext({
    console, Promise, JSON,
    document: {
      documentElement: { setAttribute() {}, removeAttribute() {} },
      querySelectorAll: () => [],
      addEventListener() {},
      getElementById: () => null
    },
    window: { close() { welcomeWindowClosed = true; } },
    browser: {
      storage: { onChanged: { addListener(fn) { storageListeners.push(fn); } } },
      runtime: { sendMessage: async () => ({}) }
    },
    StorageManager: { getSettings: async () => ({ themeMode: 'auto' }) }
  });
  welcomeCtx.globalThis = welcomeCtx;
  vm.runInContext(source('ui/presets.js'), welcomeCtx);
  vm.runInContext(source('ui/welcome.js'), welcomeCtx);
  assert.equal(vm.runInContext('Object.keys(PRESET_DEFINITIONS).every(name => ARCHETYPE_CONFIGS[name].settings === PRESET_DEFINITIONS[name])', welcomeCtx), true);
  await welcomeCtx.initWelcome();
  for (const fn of storageListeners) fn({ welcomeDismissed: { newValue: true } });
  assert.equal(welcomeWindowClosed, true, 'welcome.js closes open welcome tab when dismissed from popup');

  const elements = new Map();
  const card = { style: { display: 'flex' } };
  elements.set('welcome-card', card);
  const onboardingCtx = vm.createContext({
    console, Promise, Set, setTimeout: fn => { fn(); return 1; },
    $: id => elements.get(id) || null,
    _s: null, SECTION_TOGGLES: { feed: [], video: [], interface: [] }, PRESET_DEFINITIONS: {},
    getMsg: (_k, _s, fb) => fb, t: (_k, _s, fb) => fb,
    browser: {
      storage: { local: { set: async () => {} } },
      runtime: { getURL: p => `chrome-extension://ext/${p}` },
      tabs: { query: async () => [{ id: 42 }], remove: async ids => { closedTabIds = ids; } }
    }
  });
  onboardingCtx.globalThis = onboardingCtx;
  vm.runInContext(source('ui/popup-onboarding.js'), onboardingCtx);
  await onboardingCtx.dismissWelcomeCard();
  assert.deepEqual(closedTabIds, [42], 'dismissWelcomeCard closes open welcome.html tabs');

  // Test filterToggles in Simple mode exposes search-match & applyKeywordPack adds unique terms
  const popupSlice = source('ui/popup.js');
  function mkClassList(init = []) {
    const s = new Set(init);
    return {
      add(...c) { c.forEach(x => s.add(x)); },
      remove(...c) { c.forEach(x => s.delete(x)); },
      toggle(c, f) { const on = f === undefined ? !s.has(c) : Boolean(f); if (on) s.add(c); else s.delete(c); return on; },
      contains(c) { return s.has(c); }
    };
  }
  const commentsRow = {
    textContent: 'Hide comments', dataset: {}, style: {}, classList: mkClassList(['row', 'advanced-only']),
    querySelector: sel => sel === 'input.chk' ? { id: 'toggle-blockComments' } : null,
    closest: () => null
  };
  const videoSecBody = { querySelectorAll: () => [commentsRow], querySelector: () => null };
  const videoSec = {
    id: 'sec-video', style: {}, classList: mkClassList(['accordion-section', 'collapsed']),
    querySelector: () => ({ setAttribute() {} })
  };
  const bodyNode = { classList: mkClassList(['mode-simple']) };
  let storedKeywords = [];
  const filterCtx = vm.createContext({
    console, Promise, Set, Array, Object, Boolean, String, JSON,
    ACCORDION_SECTIONS: ['feed', 'video', 'interface'],
    _s: { filterMode: 'blocklist', keywordBlocklist: [] },
    t: (_k, _s, fb) => fb || '',
    $: id => id === 'sec-video' ? videoSec : id === 'sec-video-body' ? videoSecBody : null,
    renderSubRows() {},
    updateAccordionBadges() {},
    broadcastSettingsToTabs() {},
    renderBlocklist(_t, items) { storedKeywords = items; },
    showToast() {},
    StorageManager: {
      updateSetting: async (k, val) => ({ filterMode: 'blocklist', [k]: val })
    },
    document: {
      body: bodyNode, activeElement: null,
      querySelector: () => null,
      querySelectorAll: () => []
    }
  });
  filterCtx.globalThis = filterCtx;
  vm.runInContext(
    popupSlice.slice(
      popupSlice.indexOf('const SEARCH_ALIASES ='),
      popupSlice.indexOf('/* ── Simple vs Advanced Mode')
    ) + '\n' + popupSlice.slice(
      popupSlice.indexOf('const KEYWORD_PACKS ='),
      popupSlice.indexOf('function getListSettingKey(')
    ),
    filterCtx
  );

  filterCtx.filterToggles('comments');
  assert.equal(bodyNode.classList.contains('is-searching'), true, 'Search sets is-searching in Simple mode');
  assert.equal(commentsRow.classList.contains('search-match'), true, 'Search reveals matched advanced-only row in Simple mode');
  assert.equal(videoSec.classList.contains('search-match'), true, 'Search expands matched accordion section');
  filterCtx.filterToggles('');
  assert.equal(bodyNode.classList.contains('is-searching'), false, 'Clearing search removes is-searching');

  await filterCtx.applyKeywordPack('spoilers');
  assert.ok(storedKeywords.includes('spoiler') && storedKeywords.includes('plot twist'), 'Keyword starter pack adds spoiler filters cleanly');
});

test('licensing rejects trivial fake keys, validates Dodo API + grace + legacy IYT tokens, and hides reviewer key from UI', async () => {
  for (const file of ['ui/popup.html', 'ui/options.html']) {
    const html = source(file);
    assert.ok(!html.includes('DEV-LIFETIME-PRO'), `${file} does not leak reviewer test key`);
    assert.ok(!html.includes('pro-dev-hint'), `${file} does not render reviewer test key hint`);
  }

  const env = store();
  const paidModeSrc = source('utils/licensing.js').replace('const PRO_PREVIEW_OPEN = true;', 'const PRO_PREVIEW_OPEN = false;');
  vm.runInContext(paidModeSrc, env.context);
  const lic = env.context.IYT_Licensing;

  for (const fakeKey of ['12345678', 'aaaaaaaa', 'free-pro', 'IYT-ABCD-EFGH-0000', 'short']) {
    await assert.rejects(() => lic.activate(fakeKey), /Invalid license key|too short/, `Rejects trivial key: ${fakeKey}`);
  }

  // Signed IYT-* token succeeds offline
  const checksum = lic._checksumTag('IYT-ABCD-EFGH');
  const signedRes = await lic.activate(`IYT-ABCD-EFGH-${checksum}`);
  assert.equal(signedRes.success, true);
  assert.equal((await lic.getLicense()).isPro, true);
  await lic.deactivate();

  // Dodo Payments online activate -> 24h validate cache -> 30-day grace -> revocation -> deactivate
  const requests = [];
  let validateResult = { ok: true, status: 200, data: { valid: true } };
  let activateResult = {
    ok: true,
    status: 201,
    data: {
      id: 'lki_test_123',
      license_key_id: 'lk_test_123',
      product: { product_id: 'pdt_test_123', name: 'Intentional YT Lifetime Pro' }
    }
  };
  let deactivateResult = { ok: true, status: 200, data: {} };

  const dodoEnv = store();
  dodoEnv.context.fetch = async (url, init) => {
    requests.push({ url, body: JSON.parse(init.body) });
    const handler = url.endsWith('/licenses/activate')
      ? activateResult
      : url.endsWith('/licenses/validate')
        ? validateResult
        : deactivateResult;
    if (handler instanceof Error) throw handler;
    return { ok: handler.ok, status: handler.status, async json() { return handler.data; } };
  };
  vm.runInContext(paidModeSrc, dodoEnv.context);
  const dodoLic = dodoEnv.context.IYT_Licensing;

  await dodoLic.setEnvironment('test_mode');
  const actRes = await dodoLic.activate('550e8400-e29b-41d4-a716-446655440000');
  assert.equal(actRes.success, true);
  assert.equal(actRes.provider, 'dodopayments');
  assert.equal(actRes.instanceId, 'lki_test_123');
  assert.equal(requests[0].url, 'https://test.dodopayments.com/licenses/activate');
  assert.equal(requests[0].body.license_key, '550e8400-e29b-41d4-a716-446655440000');
  assert.equal((await dodoLic.getLicense()).isPro, true);

  // Within 24h, validate() uses cache without making a network request
  const cachedVal = await dodoLic.validate();
  assert.equal(cachedVal.valid, true);
  assert.equal(cachedVal.cached, true);
  assert.equal(requests.length, 1);

  // Past 24h, network outage preserves 30-day offline grace
  dodoEnv.state.proLicense.lastValidatedAt = Date.now() - (25 * 60 * 60 * 1000);
  validateResult = new Error('Offline');
  const graceVal = await dodoLic.validate();
  assert.equal(graceVal.valid, true);
  assert.equal(graceVal.offlineGrace, true);
  assert.equal((await dodoLic.getLicense()).isPro, true);

  // Past 30-day offline grace, getLicense() fails closed
  dodoEnv.state.proLicense.lastValidatedAt = Date.now() - (31 * 24 * 60 * 60 * 1000);
  const expiredGraceLic = await dodoLic.getLicense();
  assert.equal(expiredGraceLic.isPro, false);
  assert.equal(expiredGraceLic.graceExpired, true);

  // Explicit valid: false revokes stored license immediately
  dodoEnv.state.proLicense.lastValidatedAt = Date.now() - (25 * 60 * 60 * 1000);
  validateResult = { ok: true, status: 200, data: { valid: false } };
  const revokedVal = await dodoLic.validate({ force: true });
  assert.equal(revokedVal.valid, false);
  assert.equal(revokedVal.revoked, true);
  assert.equal(dodoEnv.state.proLicense, undefined);

  // Re-activate then handle 422 activation limit and clean deactivation
  await dodoLic.setEnvironment('live_mode');
  await dodoLic.activate('550e8400-e29b-41d4-a716-446655440000');
  assert.equal(requests.at(-1).url, 'https://live.dodopayments.com/licenses/activate');
  await dodoLic.deactivate();
  assert.equal(requests.at(-1).url, 'https://live.dodopayments.com/licenses/deactivate');
  assert.equal(requests.at(-1).body.license_key_instance_id, 'lki_test_123');
  assert.equal(dodoEnv.state.proLicense, undefined);

  activateResult = { ok: false, status: 422, data: { message: 'Activation limit reached' } };
  await assert.rejects(() => dodoLic.activate('550e8400-e29b-41d4-a716-446655440000'), /Activation limit reached/);
});

test('Pro UI updates UPGRADE pill cleanly, locks free stats affordances, and ships /pro site page', async () => {
  for (const file of ['ui/popup.html', 'ui/options.html']) {
    const html = source(file);
    assert.ok(html.includes('data-i18n="video_session_start"'));
    assert.match(JSON.parse(source('_locales/en/messages.json')).video_session_start.message, /Pro/);
    assert.ok(html.includes('id="toggle-limitExemptStudy"'), `${file} includes Study-exempt daily limit control`);
    assert.ok(html.includes('id="pro-trial-trust-text"'), `${file} includes dynamic trial trust pill`);
  }
  assert.ok(fs.existsSync(path.join(root, 'app/(site)/pro/page.jsx')), '/pro Next.js route exists');
  assert.ok(fs.existsSync(path.join(root, 'app/(site)/pro/success/page.jsx')), '/pro/success Next.js route exists');
  assert.ok(fs.existsSync(path.join(root, 'src/components/ProPage.jsx')), 'ProPage component exists');
  assert.ok(fs.existsSync(path.join(root, 'src/components/ProSuccessPage.jsx')), 'ProSuccessPage component exists');

  let currentLicense = { isPro: true, isTrial: true, trialExpired: false, daysLeft: 5, licenseKey: null };
  const nodes = new Map();
  function mkEl(id) {
    const s = new Set();
    const el = {
      id, textContent: '', title: '', style: {},
      classList: {
        add: c => s.add(c),
        remove: c => s.delete(c),
        toggle: (c, f) => { const on = f === undefined ? !s.has(c) : Boolean(f); if (on) s.add(c); else s.delete(c); return on; },
        contains: c => s.has(c)
      }
    };
    nodes.set(id, el);
    return el;
  }
  for (const id of [
    'btn-header-pro', 'hd-pro-text', 'btn-sidebar-pro', 'sidebar-pro-text',
    'settings-pro-badge', 'settings-pro-sub', 'modal-pro-license',
    'pro-member-workspace', 'pro-upgrade-section', 'pro-modal-subtitle',
    'pro-member-state-label', 'pro-member-provider', 'pro-member-protections', 'pro-member-today',
    'pro-member-streak', 'pro-status-intent', 'pro-status-study',
    'pro-status-appearance', 'pro-status-analytics', 'pro-member-key-meta',
    'pro-member-device-meta', 'pro-preview-feedback-sep', 'pro-preview-feedback-link',
    'btn-dismiss-pro-modal',
    'pro-active-banner', 'pro-active-title', 'pro-personal-proof',
    'pro-active-masked-key', 'pro-license-entry-wrap', 'btn-deactivate-license',
    'pro-modal-status-pill', 'pro-buy-btn-title', 'pro-buy-btn-sub',
    'pro-trial-trust-text', 'pro-anchor-heading', 'pro-anchor-sub',
    'btn-chart-tab-days', 'btn-chart-tab-hours', 'btn-chart-tab-progress',
    'stats-view-days', 'stats-view-hours', 'stats-view-progress',
    'stats-kpi-focus-score', 'stats-kpi-focus-sub',
    'btn-export-csv', 'btn-export-json', 'kpi-focus-card'
  ]) mkEl(id);

  const bodyEl = mkEl('__body');
  const popupSrc = source('ui/popup.js');
  const ctx = vm.createContext({
    console, Promise, Number, String, Boolean, Math, Set,
    document: { body: bodyEl },
    _s: {
      blockShorts: true,
      appearancePreset: 'paper',
      intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 20 },
      exemptStudyChannels: true,
      leisureLimitMinutes: 20,
      dailyLimit: { enabled: true, limitMinutes: 45 },
      focusLock: { enabled: true, unlockType: 'phrase' },
      stats: { todayWatchSeconds: 180 }
    },
    resolveEffectiveAppearance: (p, pro = true) => (pro && ['paper', 'graphite', 'zen'].includes(p) ? p : 'default'),
    _SHIELD_BOOL_KEYS: ['blockShorts'],
    fmtTime: s => `${Math.round(s / 60)} min`,
    t: k => k,
    $: id => nodes.get(id) || null,
    IYT_Licensing: { getLicense: async () => currentLicense }
  });
  ctx.globalThis = ctx;
  vm.runInContext(
    popupSrc.slice(popupSrc.indexOf('async function renderProState()'), popupSrc.indexOf('function openProModal()')),
    ctx
  );

  // 1. Active trial state
  await ctx.renderProState();
  assert.equal(nodes.get('hd-pro-text').textContent, 'TRIAL · 5D');
  assert.equal(nodes.get('pro-trial-trust-text').textContent, '5d Left in Free Trial');
  assert.equal(bodyEl.classList.contains('is-pro-user'), true);
  assert.equal(bodyEl.classList.contains('is-trial-user'), true);
  assert.equal(nodes.get('pro-member-workspace').style.display, 'none');
  assert.equal(nodes.get('pro-upgrade-section').style.display, 'flex');
  assert.equal(nodes.get('pro-personal-proof').style.display, 'none');
  assert.equal(nodes.get('btn-chart-tab-hours').classList.contains('is-pro-locked'), false);

  // 2. Paid Lifetime Pro state (Apple member workspace, clean tabs without upgrade badges)
  currentLicense = {
    isPro: true,
    isTrial: false,
    trialExpired: false,
    provider: 'dodopayments',
    licenseKey: 'DODO-84A9-99F1-428C',
    activatedAt: Date.now()
  };
  await ctx.renderProState();
  assert.equal(nodes.get('hd-pro-text').textContent, 'PRO');
  assert.equal(nodes.get('sidebar-pro-text').textContent, 'Pro');
  assert.equal(nodes.get('settings-pro-badge').textContent, 'Lifetime');
  assert.equal(bodyEl.classList.contains('is-pro-user'), true);
  assert.equal(bodyEl.classList.contains('is-trial-user'), false);
  assert.equal(nodes.get('modal-pro-license').classList.contains('is-member-view'), true);
  assert.equal(nodes.get('pro-member-workspace').style.display, 'flex');
  assert.equal(nodes.get('pro-upgrade-section').style.display, 'none');
  assert.equal(nodes.get('pro-status-intent').textContent, '5s · 20m');
  assert.equal(nodes.get('pro-status-study').textContent, '20m leisure');
  assert.equal(nodes.get('pro-status-appearance').textContent, 'Warm Paper');
  assert.equal(nodes.get('pro-member-key-meta').textContent, 'Key ••••-••••-428C');
  assert.equal(nodes.get('btn-dismiss-pro-modal').textContent, 'Done');

  // 3. Trial expired state
  currentLicense = { isPro: false, isTrial: false, trialExpired: true, daysLeft: 0, licenseKey: null };
  await ctx.renderProState();
  assert.equal(nodes.get('hd-pro-text').textContent, 'UPGRADE');
  assert.equal(nodes.get('pro-trial-trust-text').textContent, '7-Day Free Trial Ended');
  assert.equal(bodyEl.classList.contains('is-pro-user'), false);
  assert.equal(bodyEl.classList.contains('is-trial-user'), false);
  assert.equal(nodes.get('modal-pro-license').classList.contains('is-member-view'), false);
  assert.equal(nodes.get('pro-member-workspace').style.display, 'none');
  assert.equal(nodes.get('pro-upgrade-section').style.display, 'flex');
  assert.equal(nodes.get('pro-personal-proof').style.display, 'flex');
  assert.equal(nodes.get('btn-chart-tab-hours').classList.contains('is-pro-locked'), true);
  assert.equal(nodes.get('btn-chart-tab-progress').classList.contains('is-pro-locked'), true);
  assert.equal(nodes.get('btn-export-csv').classList.contains('is-pro-locked'), true);
  assert.equal(nodes.get('stats-kpi-focus-score').textContent, 'Pro');
  assert.ok(source('ui/popup.html').includes('id="stats-channels-pro-gate"'));
  assert.ok(source('styles/popup.css').includes('body:not(.is-pro-user) #stats-fs-meter-box'));

  // 4. Open Pro Preview keeps membership information in Settings.
  currentLicense = {
    isPro: true,
    isTrial: false,
    isPreview: true,
    trialExpired: false,
    provider: 'preview',
    plan: 'preview',
    licenseKey: null
  };
  await ctx.renderProState();
  assert.equal(nodes.get('btn-header-pro').hidden, true);
  assert.equal(nodes.get('settings-pro-badge').textContent, 'Free Beta');
  assert.equal(nodes.get('pro-modal-status-pill').textContent, 'BETA PREVIEW');
  assert.equal(nodes.get('pro-member-state-label').textContent, 'Open Pro Preview Active');
  assert.equal(nodes.get('pro-member-provider').textContent, 'Free Beta');
  assert.equal(nodes.get('pro-member-key-meta').textContent, 'Open Preview (No key needed)');
  assert.equal(bodyEl.classList.contains('is-pro-user'), true);
  assert.equal(bodyEl.classList.contains('is-preview-user'), true);
  assert.equal(bodyEl.classList.contains('is-trial-user'), false);
  assert.equal(nodes.get('modal-pro-license').classList.contains('is-member-view'), true);
  assert.equal(nodes.get('modal-pro-license').classList.contains('is-preview-view'), true);
  assert.equal(nodes.get('pro-member-workspace').style.display, 'flex');
  assert.equal(nodes.get('pro-upgrade-section').style.display, 'none');
  assert.equal(nodes.get('btn-deactivate-license').style.display, 'none');
  assert.equal(nodes.get('pro-preview-feedback-link').style.display, 'inline');
  assert.ok(source('styles/popup.css').includes('body.is-pro-user:not(.is-trial-user):not(.is-preview-user) .badge-pro-micro'));
});

test('exemptStudyChannels lets Pro Study-tagged channels bypass daily limit without counting leisure time & respects Focus Lock', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  assert.equal(defaults.exemptStudyChannels, false, 'exemptStudyChannels defaults to false');

  // Focus Lock blocks enabling exemptStudyChannels while dailyLimit is active
  const locked = {
    ...defaults,
    focusLock: { ...defaults.focusLock, enabled: true, pin: 'b'.repeat(64) },
    dailyLimit: { enabled: true, limitMinutes: 30, warningEnabled: true, resetHour: 4 },
    exemptStudyChannels: false
  };
  assert.equal(
    env.policy.weakens(locked, { ...locked, exemptStudyChannels: true }, 'update'),
    true,
    'Enabling Study exemption while dailyLimit + Focus Lock are active is guarded'
  );

  // Timer test: Study-tagged channel bypasses 1-minute limit and logs analytics without burning todayWatchSeconds
  let currentChannel = { id: '@3blue1brown', name: '3Blue1Brown', tag: 'study' };
  const analyticsLogs = [];
  let settings = Object.assign(env.manager.getDefaultSettings(), {
    dailyLimit: { enabled: true, limitMinutes: 1, warningEnabled: false, resetHour: 4 },
    exemptStudyChannels: true
  });
  let now = 0, timerId = 0;
  const intervals = new Map(), timeouts = new Map(), nodes = new Map(), changes = [];
  function element() {
    return {
      children: [], style: {}, classList: { add() {}, remove() {} }, listeners: {},
      setAttribute() {}, getAttribute() { return null; }, querySelector() { return null; }, closest() { return null; },
      append(...c) { c.forEach(x => this.appendChild(x)); },
      appendChild(c) { this.children.push(c); c.parentElement = this; if (c.id) nodes.set(c.id, c); },
      addEventListener(n, fn) { (this.listeners[n] ||= new Set()).add(fn); },
      removeEventListener(n, fn) { this.listeners[n]?.delete(fn); },
      remove() { if (this.id) nodes.delete(this.id); },
      emit(n) { for (const fn of this.listeners[n] || []) fn({ stopPropagation() {} }); }
    };
  }
  const player = element();
  const video = Object.assign(element(), {
    isConnected: true, paused: false, seeking: false, readyState: 4,
    currentTime: 0, duration: 600, playbackRate: 1, ended: false
  });
  video.closest = () => player;
  video.pause = () => { if (!video.paused) { video.paused = true; video.emit('pause'); } };
  video.play = async () => { video.paused = false; video.emit('playing'); };

  const location = { pathname: '/watch', search: '?v=studyvideo11', href: 'https://www.youtube.com/watch?v=studyvideo11' };
  const ctx = vm.createContext({
    document: {
      body: element(), addEventListener() {},
      getElementById: id => nodes.get(id),
      createElement: tag => Object.assign(element(), { tagName: tag }),
      querySelectorAll: () => [video],
      querySelector: sel => sel.includes('video-owner-renderer')
        ? { textContent: currentChannel.name, href: `https://www.youtube.com/${currentChannel.id}`, closest: () => ({ href: `https://www.youtube.com/${currentChannel.id}` }) }
        : sel === '#movie_player' ? player : sel.includes('video') && !sel.includes('.ad') ? video : null
    },
    window: { location, addEventListener() {}, removeEventListener() {} },
    location, console, crypto: crypto.webcrypto, URLSearchParams, URL,
    IYT_Policy: env.policy,
    IYT_Licensing: { isPro: async () => true },
    IYT_Analytics: {
      getChannelTag: async chId => chId === currentChannel.id ? currentChannel.tag : 'unassigned',
    },
    I18N: { async setLanguage() {}, getMessage: (_k, _s, fb) => fb, getDirection: () => 'ltr' },
    StorageManager: {
      getTodayString: () => env.manager.getTodayString(),
      getSettings: async () => clone(settings),
      recordWatch: async (secs, id, day, playback) => {
        analyticsLogs.push({ secs, id: playback.channelId });
        if (!playback.exempt) settings.stats.todayWatchSeconds += secs;
        return clone(settings);
      }
    },
    performance: { now: () => now },
    getComputedStyle: () => ({ position: 'relative' }),
    requestAnimationFrame: fn => fn(),
    setInterval: fn => { const id = ++timerId; intervals.set(id, fn); return id; },
    clearInterval: id => intervals.delete(id),
    setTimeout: fn => { const id = ++timerId; timeouts.set(id, fn); return id; },
    clearTimeout: id => timeouts.delete(id),
    browser: { storage: { onChanged: { addListener: fn => changes.push(fn) } }, runtime: { id: 'ext', sendMessage() {}, onMessage: { addListener() {} } } }
  });
  vm.runInContext(source('content/timerToast.js'), ctx);

  await ctx.window.__iytTimer.attach();
  for (let i = 0; i < 5; i++) {
    now += 15000;
    video.currentTime += 15;
    for (const fn of [...intervals.values()]) fn();
    await Promise.resolve();
    await Promise.resolve();
  }
  assert.equal(video.paused, false, 'Study channel video keeps playing past 1-minute limit');
  assert.equal(nodes.has('iyt-limit-overlay'), false, 'Study channel does not show limit overlay');
  assert.equal(settings.stats.todayWatchSeconds, 0, 'Study channel does not consume daily entertainment budget');
  assert.ok(analyticsLogs.some(x => x.id === '@3blue1brown' && x.secs === 15), 'Study watch time still logs to Analytics');

  // Switching to an untagged entertainment video resumes normal counting & limit enforcement
  currentChannel = { id: '@gaming', name: 'Random Gaming', tag: 'leisure' };
  video.emit('loadedmetadata');
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  now += 61000;
  video.currentTime += 61;
  for (const fn of [...intervals.values()]) fn();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(video.paused, true, 'Leisure channel pauses when daily limit is reached');
  assert.ok(nodes.has('iyt-limit-overlay'), 'Leisure channel triggers daily limit overlay');
});

test('leisureLimitMinutes split cap keeps Study unlimited while enforcing strict Leisure cap & Focus Lock', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  assert.equal(defaults.leisureLimitMinutes, 0, 'leisureLimitMinutes defaults to 0 (inherit daily limit)');

  const valid = env.validate({ ...defaults, exemptStudyChannels: true, leisureLimitMinutes: 20 });
  assert.equal(valid.leisureLimitMinutes, 20);
  assert.throws(() => env.validate({ ...defaults, leisureLimitMinutes: -1 }), /Invalid setting: leisureLimitMinutes/);
  assert.throws(() => env.validate({ ...defaults, leisureLimitMinutes: 1441 }), /Invalid setting: leisureLimitMinutes/);

  // Effective limit only uses leisureLimitMinutes when exemptStudyChannels is active and > 0
  assert.equal(env.policy.effectiveLimitMinutes({ ...defaults, dailyLimit: { enabled: true, limitMinutes: 60 }, exemptStudyChannels: false, leisureLimitMinutes: 20 }), 60);
  assert.equal(env.policy.effectiveLimitMinutes({ ...defaults, dailyLimit: { enabled: true, limitMinutes: 60 }, exemptStudyChannels: true, leisureLimitMinutes: 20 }), 20);
  assert.equal(env.policy.effectiveLimitMinutes({ ...defaults, dailyLimit: { enabled: true, limitMinutes: 60 }, exemptStudyChannels: true, leisureLimitMinutes: 0 }), 60);

  // Warning threshold follows effective leisure cap (20m - 16m = 4m left <= 5m)
  const warnSettings = {
    ...defaults,
    dailyLimit: { enabled: true, limitMinutes: 60, warningEnabled: true, resetHour: 4 },
    exemptStudyChannels: true,
    leisureLimitMinutes: 20,
    stats: { ...defaults.stats, todayWatchSeconds: 16 * 60 }
  };
  assert.equal(env.policy.limitWarning(warnSettings), 4, 'Limit warning triggers relative to 20m leisure cap');

  // Focus Lock blocks widening leisure cap, allows tightening
  const locked20 = {
    ...warnSettings,
    focusLock: { ...defaults.focusLock, enabled: true, pin: 'a'.repeat(64) }
  };
  assert.equal(env.policy.weakens(locked20, { ...locked20, leisureLimitMinutes: 45 }, 'update'), true, 'Cannot raise leisure cap under Focus Lock');
  assert.equal(env.policy.weakens(locked20, { ...locked20, leisureLimitMinutes: 0 }, 'update'), true, 'Cannot reset 20m leisure cap back to 60m under Focus Lock');
  assert.equal(env.policy.weakens(locked20, { ...locked20, leisureLimitMinutes: 10 }, 'update'), false, 'Tightening leisure cap 20m -> 10m is allowed');

  // timerToast enforces leisureLimitMinutes (1m) even when dailyLimit.limitMinutes is 60m, and keeps Study unlimited
  let currentChannel = { id: '@mitocw', name: 'MIT OpenCourseWare', tag: 'study' };
  let settings = Object.assign(env.manager.getDefaultSettings(), {
    dailyLimit: { enabled: true, limitMinutes: 60, warningEnabled: false, resetHour: 4 },
    exemptStudyChannels: true,
    leisureLimitMinutes: 1
  });
  let now = 0, timerId = 0;
  const intervals = new Map(), nodes = new Map();
  function element() {
    return {
      children: [], style: {}, classList: { add() {}, remove() {} }, listeners: {},
      setAttribute() {}, getAttribute() { return null; }, querySelector() { return null; }, closest() { return null; },
      append(...c) { c.forEach(x => this.appendChild(x)); },
      appendChild(c) { this.children.push(c); c.parentElement = this; if (c.id) nodes.set(c.id, c); },
      addEventListener(n, fn) { (this.listeners[n] ||= new Set()).add(fn); },
      removeEventListener(n, fn) { this.listeners[n]?.delete(fn); },
      remove() { if (this.id) nodes.delete(this.id); },
      emit(n) { for (const fn of this.listeners[n] || []) fn({ stopPropagation() {} }); }
    };
  }
  const player = element();
  const video = Object.assign(element(), {
    isConnected: true, paused: false, seeking: false, readyState: 4,
    currentTime: 0, duration: 600, playbackRate: 1, ended: false
  });
  video.closest = () => player;
  video.pause = () => { if (!video.paused) { video.paused = true; video.emit('pause'); } };
  video.play = async () => { video.paused = false; video.emit('playing'); };
  const location = { pathname: '/watch', search: '?v=splitcap111', href: 'https://www.youtube.com/watch?v=splitcap111' };
  const ctx = vm.createContext({
    document: {
      body: element(), addEventListener() {},
      getElementById: id => nodes.get(id),
      createElement: tag => Object.assign(element(), { tagName: tag }),
      querySelectorAll: () => [video],
      querySelector: sel => sel.includes('video-owner-renderer')
        ? { textContent: currentChannel.name, href: `https://www.youtube.com/${currentChannel.id}`, closest: () => ({ href: `https://www.youtube.com/${currentChannel.id}` }) }
        : sel === '#movie_player' ? player : sel.includes('video') && !sel.includes('.ad') ? video : null
    },
    window: { location, addEventListener() {}, removeEventListener() {} },
    location, console, crypto: crypto.webcrypto, URLSearchParams, URL,
    IYT_Policy: env.policy,
    IYT_Licensing: { isPro: async () => true },
    IYT_Analytics: {
      getChannelTag: async chId => chId === currentChannel.id ? currentChannel.tag : 'unassigned',
    },
    I18N: { async setLanguage() {}, getMessage: (_k, _s, fb) => fb, getDirection: () => 'ltr' },
    StorageManager: {
      getTodayString: () => env.manager.getTodayString(),
      getSettings: async () => clone(settings),
      recordWatch: async (secs, id, day, playback) => {
        if (!playback.exempt) settings.stats.todayWatchSeconds += secs;
        return clone(settings);
      }
    },
    performance: { now: () => now },
    getComputedStyle: () => ({ position: 'relative' }),
    requestAnimationFrame: fn => fn(),
    setInterval: fn => { const id = ++timerId; intervals.set(id, fn); return id; },
    clearInterval: id => intervals.delete(id),
    setTimeout: fn => ++timerId,
    clearTimeout() {},
    browser: { storage: { onChanged: { addListener() {} } }, runtime: { id: 'ext', sendMessage() {}, onMessage: { addListener() {} } } }
  });
  vm.runInContext(source('content/timerToast.js'), ctx);

  await ctx.window.__iytTimer.attach();
  for (let i = 0; i < 5; i++) {
    now += 15000;
    video.currentTime += 15;
    for (const fn of [...intervals.values()]) fn();
    await Promise.resolve();
    await Promise.resolve();
  }
  assert.equal(video.paused, false, 'Study channel runs unlimited even with 1m leisure cap');

  currentChannel = { id: '@entertainment', name: 'Fun Clips', tag: 'leisure' };
  video.emit('loadedmetadata');
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  now += 61000;
  video.currentTime += 61;
  for (const fn of [...intervals.values()]) fn();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(video.paused, true, 'Leisure channel pauses at 1m leisure cap');
  const overlay = nodes.get('iyt-limit-overlay');
  assert.ok(overlay, 'Overlay mounts for Leisure cap');
  const overlayText = overlay.children.map(c => c.textContent || '').join(' | ');
  assert.ok(overlayText.includes('Leisure Limit Reached') && overlayText.includes('Study channels remain unlimited'), 'Explains split Study/Leisure limit cleanly');
});

test('study_allowlist schedule enforces allowlist+hide with Study channels during window and relaxes afterwards', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();
  const schedule = {
    id: 'sched-study',
    label: 'Study Hours',
    days: [1], // Monday
    startTime: '09:00',
    endTime: '17:00',
    mode: 'study_allowlist',
    enabled: true
  };
  const valid = env.validate({
    ...defaults,
    filterMode: 'blocklist',
    allowlistAction: 'hide',
    scheduledBlocking: { enabled: true, schedules: [schedule] }
  });
  assert.equal(valid.scheduledBlocking.schedules[0].mode, 'study_allowlist');

  // Mon 2026-11-30 10:00 vs Mon 2026-11-30 18:00
  const inside = new Date(2026, 10, 30, 10, 0, 0);
  const outside = new Date(2026, 10, 30, 18, 0, 0);
  assert.equal(env.policy.studyAllowlistActive(valid, inside), true);
  assert.equal(env.policy.studyAllowlistActive(valid, outside), false);

  const effInside = env.policy.effective(valid, inside);
  const effOutside = env.policy.effective(valid, outside);
  assert.equal(effInside.filterMode, 'allowlist', 'Switches to allowlist during study_allowlist window');
  assert.equal(effInside.allowlistAction, 'hide', 'Hides non-study videos during study_allowlist window');
  assert.equal(effOutside.filterMode, 'blocklist', 'Relaxes back to user filterMode outside window');
  assert.equal(effOutside.allowlistAction, 'hide', 'Keeps hide allowlistAction outside window');

  // Focus Lock protects enabled study_allowlist schedule
  const lockedSched = {
    ...valid,
    focusLock: { ...defaults.focusLock, enabled: true, pin: 'a'.repeat(64) }
  };
  assert.equal(
    env.policy.weakens(lockedSched, { ...lockedSched, scheduledBlocking: { enabled: true, schedules: [{ ...schedule, enabled: false }] } }, 'update'),
    true,
    'Focus Lock blocks disabling study_allowlist schedule'
  );

  // Analytics getStudyChannels + blocker evaluateCard merges Study channels during active study_allowlist
  const analyticsState = {
    analytics: {
      channels: {
        '@mitocw': { name: 'MIT OpenCourseWare', tag: 'study', seconds: 300 },
        '@gaming': { name: 'Random Gaming', tag: 'leisure', seconds: 200 },
        '@untagged': { name: 'Misc', tag: 'unassigned', seconds: 100 }
      },
      dailyHistory: {},
      streaks: { focusStreak: 0, lastFocusDay: '', longestStreak: 0 }
    }
  };
  const aCtx = vm.createContext({
    console, Promise,
    browser: { storage: { local: { get: async k => ({ [k]: analyticsState[k] }), set: async () => {} } }, runtime: { id: 'ext' } },
    StorageManager: {}
  });
  vm.runInContext(source('utils/analytics.js'), aCtx);
  const studyEntries = await aCtx.IYT_Analytics.getStudyChannels();
  assert.ok(studyEntries.includes('@mitocw') && studyEntries.includes('MIT OpenCourseWare'));
  assert.ok(!studyEntries.includes('@gaming') && !studyEntries.includes('@untagged'));

  // Test blocker evaluateCard logic with merged Study channels
  const blockerSrc = source('content/blocker.js');
  const helperCode = [
    blockerSrc.slice(blockerSrc.indexOf('let _studyChannels = [];'), blockerSrc.indexOf('function normalizePathname(')),
    blockerSrc.slice(blockerSrc.indexOf('function cleanChannelText'), blockerSrc.indexOf('function getCurrentPageChannelInfo')),
    blockerSrc.slice(blockerSrc.indexOf('function matchesChannel('), blockerSrc.indexOf('function matchesKeyword(')),
    blockerSrc.slice(blockerSrc.indexOf('function evaluateCard('), blockerSrc.indexOf('function updateCalmEmptyNotice('))
  ].join('\n');

  const hidden = new WeakMap();
  const makeCard = (channelHandle, title) => ({
    nodeType: 1,
    closest: () => null,
    querySelectorAll: sel => sel.includes('video-title')
      ? [{ textContent: title, getAttribute: () => title }]
      : [{ getAttribute: attr => attr === 'href' ? `/${channelHandle}` : null, textContent: channelHandle, closest: () => false }]
  });
  const studyCard = makeCard('@mitocw', 'Linear Algebra');
  const leisureCard = makeCard('@gaming', 'Highlight Reel');

  const bCtx = vm.createContext({
    decodeURIComponent, WeakMap, Set, Array, Object, JSON,
    _settings: { ...effInside, enableQuickBlock: false },
    IYT_Policy: { studyAllowlistActive: () => true },
    IYT_Analytics: aCtx.IYT_Analytics,
    isEffectiveActive: () => true,
    isHomePage: () => false,
    getCardDescriptions: () => [],
    getCardTitle: c => c.querySelectorAll('video-title')[0].textContent,
    matchesKeyword: () => false,
    hideCard: c => hidden.set(c, 'hide'),
    unhideCard: c => hidden.delete(c),
    injectQuickBlockButton() {}
  });
  vm.runInContext(helperCode, bCtx);
  await bCtx.refreshStudyChannels(false);

  bCtx.evaluateCard(studyCard, [], [], null);
  bCtx.evaluateCard(leisureCard, [], [], null);
  assert.equal(hidden.get(studyCard), undefined, 'Study-tagged channel stays visible during study_allowlist schedule');
  assert.equal(hidden.get(leisureCard), 'hide', 'Leisure channel is hidden even when manual allowlist is empty');

  // Outside study_allowlist with manual allowlist and empty lists preserves unhidden state
  bCtx.IYT_Policy.studyAllowlistActive = () => false;
  bCtx._settings = { ...defaults, filterMode: 'allowlist', channelAllowlist: [], keywordAllowlist: [], enableQuickBlock: false };
  bCtx.evaluateCard(leisureCard, [], [], null);
  assert.equal(hidden.get(leisureCard), undefined, 'Normal manual empty allowlist leaves cards unhidden');

  // Check synced UI markup across popup.html and options.html
  for (const name of ['ui/popup.html', 'ui/options.html']) {
    const html = source(name);
    assert.ok(html.includes('id="select-leisureLimitMinutes"'), `${name} has Leisure cap select`);
    assert.ok(html.includes('value="study_allowlist"'), `${name} has Study Allowlist schedule radio`);
  }
});

test('UX simplification clarifies modes, unlocks Focus Lock in Simple mode, and switches filter/schedule hints cleanly', () => {
  for (const name of ['ui/popup.html', 'ui/options.html']) {
    const html = source(name);
    assert.ok(html.includes('<div class="focus-section-card" id="card-focus-lock">'), `${name} exposes Focus Lock in Simple mode`);
    assert.match(html, /id="btn-focus-custom-start"[\s\S]*?class="video-session-controls"/, `${name} shows timed focus before the one-video controls`);
    assert.ok(html.includes('id="filter-mode-explanation"') && html.includes('id="study-allowlist-schedule-note"'), `${name} includes context-aware filter explanation and Study Allowlist note`);
    assert.ok(html.includes('id="schedules-paused-hint"'), `${name} includes paused schedules helper hint`);
    assert.ok(html.includes('Guided Setup'), `${name} avoids technical wizard wording`);
    assert.ok(html.includes('0m Study · 0m Leisure · 0m untagged'), `${name} uses consistent untagged wording`);
    assert.ok(html.includes('class="time-expand daily-limit-expand" id="daily-limit-expand"'), `${name} applies stacked daily-limit-expand layout`);
    assert.ok(html.includes('class="time-sel" id="select-leisureLimitMinutes"'), `${name} styles leisure cap selector with time-sel`);
  }
  const popupCss = source('styles/popup.css');
  assert.ok(popupCss.includes('.daily-limit-expand.open') && popupCss.includes('flex-direction: column'), 'Daily limit expand drawer stacks vertically instead of squishing horizontally');

  const en = JSON.parse(source('_locales/en/messages.json'));
  assert.equal(en.toggle_redirect_shorts.message, 'Open Shorts as Normal Videos');
  assert.ok(!en.focus_lock_method_strict.message.includes('Irreversible'));
  assert.ok(!en.allowlist_explanation.message.includes('cards'));

  // Test renderFilterMode swaps Blocklist vs Allowlist copy and toggles Study Allowlist schedule note
  const nodes = new Map();
  const el = id => {
    if (!nodes.has(id)) {
      nodes.set(id, {
        id, textContent: '', placeholder: '', style: {}, attrs: {},
        classList: { toggle() {}, add() {}, remove() {} },
        setAttribute(k, v) { this.attrs[k] = v; },
        appendChild() {}
      });
    }
    return nodes.get(id);
  };
  const popupSrc = source('ui/popup.js');
  const filterFn = popupSrc.slice(
    popupSrc.indexOf('function renderFilterMode()'),
    popupSrc.indexOf('/* ── Master Render')
  );
  let studySchedActive = false;
  const fCtx = vm.createContext({
    $: el,
    t: k => en[k]?.message || '',
    _dirtyTabs: new Set(['blocklists']),
    IYT_Policy: { studyAllowlistActive: () => studySchedActive },
    getListSettingKey: k => `channel${k}`,
    renderBlocklist() {},
    _s: { filterMode: 'blocklist', allowlistAction: 'hide', channelBlocklist: [], keywordBlocklist: [] }
  });
  vm.runInContext(filterFn, fCtx);

  fCtx.renderFilterMode();
  assert.ok(el('filter-mode-explanation').textContent.includes('hidden from feeds and search'), 'Blocklist mode explains blocklist behavior instead of allowlist');
  assert.equal(el('study-allowlist-schedule-note').style.display, 'none');

  studySchedActive = true;
  fCtx._s = { filterMode: 'allowlist', allowlistAction: 'hide', channelAllowlist: [], keywordAllowlist: [] };
  fCtx.renderFilterMode();
  assert.ok(el('filter-mode-explanation').textContent.includes('Only videos matching'), 'Allowlist mode explains allowlist behavior in plain English');
  assert.equal(el('study-allowlist-schedule-note').style.display, 'block', 'Shows Study Allowlist note when schedule is active');

  // Test renderSchedulesList reveals paused hint only when schedules exist while master toggle is off
  const schedSrc = source('ui/popup-schedules.js');
  const schedCtx = vm.createContext({
    $: el,
    t: k => en[k]?.message || '',
    document: { createElement: () => ({ className: '', innerHTML: '', querySelector: () => ({ textContent: '', classList: { add() {} }, addEventListener() {}, setAttribute() {} }) }), querySelectorAll: () => [] },
    renderScheduleProfiles() {},
    isFocusLockActive: () => false
  });
  vm.runInContext(schedSrc, schedCtx);
  schedCtx.renderSchedulesList({
    scheduledBlocking: {
      enabled: false,
      schedules: [{ id: 's1', label: 'Work', days: [1], startTime: '09:00', endTime: '17:00', mode: 'strict', enabled: true }]
    }
  });
  assert.equal(el('schedules-paused-hint').style.display, 'block', 'Shows paused hint when schedules exist with toggle off');

  schedCtx.renderSchedulesList({
    scheduledBlocking: {
      enabled: true,
      schedules: [{ id: 's1', label: 'Work', days: [1], startTime: '09:00', endTime: '17:00', mode: 'strict', enabled: true }]
    }
  });
  assert.equal(el('schedules-paused-hint').style.display, 'none', 'Hides paused hint when Scheduled Blocking is on');
});

test('edge cases: scheduledBlocker ignores Event args, checkHomeRedirect handles cold start, timerToast handles delayed channel & day rollover, blocker & intentSession stay resilient', async () => {
  const env = store();
  const fullSched = {
    id: 'all-day-full', label: 'Lockdown', days: [0, 1, 2, 3, 4, 5, 6],
    startTime: '00:00', endTime: '00:00', mode: 'full', enabled: true
  };
  const schedSettings = Object.assign(env.manager.getDefaultSettings(), {
    scheduledBlocking: { enabled: true, schedules: [fullSched] }
  });

  // 1. ContentHub rejects non-settings objects (like Event)
  const hubCtx = vm.createContext({
    StorageManager: { getSettings: async () => clone(schedSettings) },
    browser: { storage: { onChanged: { addListener() {} } }, runtime: { onMessage: { addListener() {} } } }
  });
  vm.runInContext(source('utils/contentHub.js'), hubCtx);
  assert.equal(await hubCtx.IYT_ContentHub.getSettings(), await hubCtx.IYT_ContentHub.getSettings());
  hubCtx.IYT_ContentHub.setCachedSettings({ type: 'focus', isTrusted: true });
  assert.equal((await hubCtx.IYT_ContentHub.getSettings()).extensionEnabled, true, 'ContentHub rejects Event objects passed to setCachedSettings');

  // 2. scheduledBlocker ignores Event passed by focus / popstate / yt-navigate-finish listeners
  const docEvents = {};
  const winEvents = {};
  const appliedToBlocker = [];
  const htmlClasses = new Set();
  const sbOverlay = {
    id: 'iyt-scheduled-block-screen', dataset: {}, style: {},
    setAttribute() {}, querySelector: () => ({ textContent: '', hidden: false, addEventListener() {} }),
    remove() {}
  };
  const sbBody = { appendChild() {}, children: [] };
  const sbCtx = vm.createContext({
    document: {
      readyState: 'complete',
      documentElement: {
        classList: {
          add: c => htmlClasses.add(c),
          remove: c => htmlClasses.delete(c),
          contains: c => htmlClasses.has(c)
        },
        appendChild() {}
      },
      body: sbBody,
      getElementById: id => id === 'iyt-scheduled-block-screen' ? sbOverlay : null,
      createElement: () => sbOverlay,
      querySelectorAll: () => [],
      addEventListener: (ev, fn) => { (docEvents[ev] ||= []).push(fn); },
      fullscreenElement: null,
      pictureInPictureElement: null
    },
    window: {
      __iytBlocker: { applyAllSettings: async s => { appliedToBlocker.push(s); } },
      addEventListener: (ev, fn) => { (winEvents[ev] ||= []).push(fn); },
      removeEventListener() {},
      location: { replace() {} }
    },
    MutationObserver: class { observe() {} disconnect() {} },
    I18N: { async setLanguage() {}, getMessage: (_k, _s, fb) => fb, getDirection: () => 'ltr' },
    IYT_Dialog: { open() {}, close() {} },
    IYT_Policy: env.policy,
    IYT_ContentHub: { getSettings: async () => clone(schedSettings), onUpdate() {} },
    StorageManager: { getSettings: async () => clone(schedSettings) },
    browser: { runtime: { id: 'ext', sendMessage: async () => {} }, storage: { onChanged: { addListener() {} } } },
    setTimeout: () => 1, clearTimeout() {}, console
  });
  sbCtx.window.window = sbCtx.window;
  vm.runInContext(source('content/scheduledBlocker.js'), sbCtx);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(htmlClasses.has('iyt-scheduled-full-block'), 'Full block active on initial load');

  // Fire focus, popstate, and yt-navigate-finish WITH DOM Event objects (this previously wiped out all blocking!)
  for (const fn of winEvents.focus || []) await fn({ type: 'focus' });
  for (const fn of winEvents.popstate || []) await fn({ type: 'popstate' });
  for (const fn of docEvents['yt-navigate-finish'] || []) await fn({ type: 'yt-navigate-finish' });
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(htmlClasses.has('iyt-scheduled-full-block'), 'focus/popstate/nav Event args do NOT drop active full block');
  assert.ok(appliedToBlocker.every(s => s && s.extensionEnabled === true), 'Never passes DOM Event to blocker applyAllSettings');

  // 3. youtubeObserver checkHomeRedirect handles cold start when __iytBlocker.getSettings() is null & respects limitHomeFeed
  const redirects = [];
  let blockerCachedSettings = null;
  const yoCtx = vm.createContext({
    location: { pathname: '/', search: '', replace: url => redirects.push(url) },
    document: {
      readyState: 'loading',
      addEventListener() {},
      querySelector: () => null
    },
    window: {
      __iytBlocker: { getSettings: () => blockerCachedSettings, applyAllSettings: async () => {} },
      addEventListener() {}
    },
    IYT_Policy: env.policy,
    IYT_ContentHub: { getSettings: async () => ({ ...env.manager.getDefaultSettings(), blockHomeFeed: true, limitHomeFeed: false, homeRedirect: 'subscriptions' }) },
    setTimeout: () => 1, clearTimeout() {}, console
  });
  yoCtx.window.window = yoCtx.window;
  const yoSrc = source('content/youtubeObserver.js');
  const checkHomeFn = yoSrc.slice(yoSrc.indexOf('const HOME_REDIRECTS'), yoSrc.indexOf('function waitFor('));
  vm.runInContext(checkHomeFn, yoCtx);
  assert.equal(await yoCtx.checkHomeRedirect(), true, 'Redirects cold-start Home even when __iytBlocker.getSettings() is null');
  assert.deepEqual(redirects, ['/feed/subscriptions']);

  blockerCachedSettings = { ...env.manager.getDefaultSettings(), blockHomeFeed: true, limitHomeFeed: true, homeRedirect: 'subscriptions' };
  assert.equal(await yoCtx.checkHomeRedirect(), false, 'Does not redirect Home away when limitHomeFeed is enabled');

  // 4. Analytics getChannelTag matches mobile display name & timerToast updates exemption on late yt-page-data-updated + day rollover
  const analyticsState = {
    analytics: {
      channels: {
        '@mitocw': { name: 'MIT OpenCourseWare', tag: 'study', seconds: 500 }
      },
      dailyHistory: {},
      streaks: { focusStreak: 0, lastFocusDay: '', longestStreak: 0 }
    }
  };
  const aCtx = vm.createContext({
    console, Promise,
    browser: { storage: { local: { get: async k => ({ [k]: analyticsState[k] }), set: async () => {} } }, runtime: { id: 'ext' } },
    StorageManager: {}
  });
  vm.runInContext(source('utils/analytics.js'), aCtx);
  assert.equal(await aCtx.IYT_Analytics.getChannelTag('MIT OpenCourseWare', 'MIT OpenCourseWare'), 'study', 'Falls back to channel display name for mobile m.youtube.com');

  let domChannel = { id: '@random', name: 'Random Clips' };
  let dayStr = '2026-11-29';
  let timerSettings = Object.assign(env.manager.getDefaultSettings(), {
    dailyLimit: { enabled: true, limitMinutes: 1, warningEnabled: false, resetHour: 4 },
    exemptStudyChannels: true,
    stats: { todayWatchSeconds: 120, lastStatsReset: '2026-11-29', limitDismissedToday: false }
  });
  let now = 0, intervalSeq = 0;
  const tIntervals = new Map(), tNodes = new Map(), tDocEvents = {};
  function mkEl() {
    return {
      children: [], style: {}, classList: { add() {}, remove() {} }, listeners: {},
      setAttribute() {}, getAttribute() { return null; }, querySelector() { return null; }, closest() { return null; },
      append(...c) { c.forEach(x => this.appendChild(x)); },
      appendChild(c) { this.children.push(c); c.parentElement = this; if (c.id) tNodes.set(c.id, c); },
      addEventListener(n, fn) { (this.listeners[n] ||= new Set()).add(fn); },
      removeEventListener(n, fn) { this.listeners[n]?.delete(fn); },
      remove() { if (this.id) tNodes.delete(this.id); }
    };
  }
  const tPlayer = mkEl();
  const tVideo = Object.assign(mkEl(), {
    isConnected: true, paused: false, seeking: false, readyState: 4,
    currentTime: 0, duration: 600, playbackRate: 1, ended: false
  });
  tVideo.closest = () => tPlayer;
  tVideo.pause = () => { tVideo.paused = true; };
  tVideo.play = async () => { tVideo.paused = false; };
  const tLoc = { pathname: '/watch', search: '?v=delayed1234', href: 'https://www.youtube.com/watch?v=delayed1234' };
  const tCtx = vm.createContext({
    document: {
      visibilityState: 'visible',
      body: mkEl(),
      addEventListener: (n, fn) => { (tDocEvents[n] ||= []).push(fn); },
      getElementById: id => tNodes.get(id),
      createElement: tag => Object.assign(mkEl(), { tagName: tag }),
      querySelectorAll: () => [tVideo],
      querySelector: sel => sel.includes('video-owner-renderer')
        ? { textContent: domChannel.name, href: `https://www.youtube.com/${domChannel.id}`, closest: () => ({ href: `https://www.youtube.com/${domChannel.id}` }) }
        : sel === '#movie_player' ? tPlayer : sel.includes('video') && !sel.includes('.ad') ? tVideo : null
    },
    window: { location: tLoc, addEventListener() {}, removeEventListener() {} },
    location: tLoc, console, crypto: crypto.webcrypto, URLSearchParams, URL,
    IYT_Policy: env.policy,
    IYT_Licensing: { isPro: async () => true },
    IYT_Analytics: aCtx.IYT_Analytics,
    I18N: { async setLanguage() {}, getMessage: (_k, _s, fb) => fb, getDirection: () => 'ltr' },
    StorageManager: {
      getTodayString: () => dayStr,
      getSettings: async () => clone({ ...timerSettings, stats: { ...timerSettings.stats, lastStatsReset: dayStr } })
    },
    performance: { now: () => now },
    getComputedStyle: () => ({ position: 'relative' }),
    requestAnimationFrame: fn => fn(),
    setInterval: fn => { const id = ++intervalSeq; tIntervals.set(id, fn); return id; },
    clearInterval: id => tIntervals.delete(id),
    setTimeout: fn => ++intervalSeq,
    clearTimeout() {},
    browser: { storage: { onChanged: { addListener() {} } }, runtime: { id: 'ext', sendMessage() {}, onMessage: { addListener() {} } } }
  });
  vm.runInContext(source('content/timerToast.js'), tCtx);
  await tCtx.window.__iytTimer.attach();
  assert.equal(tVideo.paused, true, 'Initially pauses with exhausted budget while owner DOM is still stale non-Study channel');
  assert.ok(tNodes.has('iyt-limit-overlay'));

  // Polymer finishes rendering real Study owner DOM & fires yt-page-data-updated
  domChannel = { id: '@mitocw', name: 'MIT OpenCourseWare' };
  for (const fn of tDocEvents['yt-page-data-updated'] || []) fn();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tNodes.has('iyt-limit-overlay'), false, 'Removes limit overlay once late yt-page-data-updated resolves Study channel');

  // Switch back to Leisure so overlay shows again, then cross resetHour while paused & wake tab
  domChannel = { id: '@random', name: 'Random Clips' };
  for (const fn of tDocEvents['yt-page-data-updated'] || []) fn();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(tNodes.has('iyt-limit-overlay'), 'Restores limit overlay on non-Study channel');

  dayStr = '2026-11-30';
  timerSettings.stats.todayWatchSeconds = 0;
  for (const fn of tDocEvents.visibilitychange || []) fn();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tNodes.has('iyt-limit-overlay'), false, 'Clears yesterday limit overlay on visibility wake after resetHour rollover');

  // 5. Blocker needsCardObservation stays enabled for active study_allowlist even when enableQuickBlock is false
  const bSrc = source('content/blocker.js');
  const needsObsCode = bSrc.slice(bSrc.indexOf('function needsCardObservation()'), bSrc.indexOf('function configureDomObserver()'));
  const obsCtx = vm.createContext({
    _settings: { extensionEnabled: true, enableQuickBlock: false, neutralThumbnails: false, filterMode: 'allowlist', channelAllowlist: [], keywordAllowlist: [] },
    isEffectiveActive: () => true,
    isStudyAllowlistScheduleActive: () => true
  });
  vm.runInContext(needsObsCode, obsCtx);
  assert.equal(obsCtx.needsCardObservation(), true, 'Keeps DOM card observer active for study_allowlist even without quick-block or manual allowlists');

  // 6. Disabling intentGate or changing scope to tab clears stale storage.local intentSession
  const removedKeys = [];
  const stateWithSiteIntent = {
    settings: { ...env.manager.getDefaultSettings(), intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 0, scope: 'site' } },
    intentSession: { cleared: true, goal: 'Old goal' }
  };
  const intentStore = {
    async get(keys) {
      if (typeof keys === 'string') return { [keys]: clone(stateWithSiteIntent[keys]) };
      if (Array.isArray(keys)) return Object.fromEntries(keys.map(k => [k, clone(stateWithSiteIntent[k])]));
      return clone(stateWithSiteIntent);
    },
    async set(patch) { Object.assign(stateWithSiteIntent, clone(patch)); },
    async remove(keys) {
      for (const k of (Array.isArray(keys) ? keys : [keys])) {
        removedKeys.push(k);
        delete stateWithSiteIntent[k];
      }
    }
  };
  const intentEnvCtx = vm.createContext({
    console, crypto, Promise,
    browser: { storage: { local: intentStore } }
  });
  vm.runInContext(source('utils/policy.js') + source('utils/schema.js') + source('utils/storage.js'), intentEnvCtx);
  await intentEnvCtx.StorageManager.execute({ op: 'nested', parentKey: 'intentGate', childKey: 'enabled', value: false });
  assert.ok(removedKeys.includes('intentSession'), 'Clearing intentGate removes stale cross-tab intentSession so re-enabling does not fail open');
});

test('appearancePreset validates schema, gates Pro updates, syncs DOM attributes cleanly, and falls back visually for free users', async () => {
  // 1. Schema validation & defaults
  const state = { settings: null, usage: null };
  const store = {
    async get(keys) {
      if (typeof keys === 'string') return keys in state && state[keys] !== null ? { [keys]: clone(state[keys]) } : {};
      return { settings: state.settings ? clone(state.settings) : undefined, usage: state.usage ? clone(state.usage) : undefined };
    },
    async set(patch) { Object.assign(state, clone(patch)); },
    async remove() {}
  };
  const ctx = vm.createContext({
    console, crypto, Promise,
    browser: { storage: { local: store } }
  });
  vm.runInContext(source('utils/policy.js') + source('utils/schema.js') + source('utils/storage.js'), ctx);
  ctx.StorageManager._background = true;

  assert.equal(ctx.StorageManager.getDefaultSettings().appearancePreset, 'default');
  assert.equal(ctx.IYT_validate({}, true).appearancePreset, 'default');
  assert.equal(ctx.IYT_validate({ appearancePreset: 'paper' }, true).appearancePreset, 'paper');
  assert.throws(() => ctx.IYT_validate({ appearancePreset: 'gold' }, true), /appearancePreset/);

  // 2. Central StorageManager Pro gate + persistence
  await assert.rejects(
    () => ctx.StorageManager.execute({ op: 'update', updates: { appearancePreset: 'graphite' } }, { isPro: async () => false }),
    err => err.code === 'PRO_REQUIRED'
  );
  let current = await ctx.StorageManager.getSettings();
  assert.equal(current.appearancePreset, 'default');

  await assert.rejects(
    () => ctx.StorageManager.execute({ op: 'update', updates: { appearancePreset: 'neon' } }, { isPro: async () => true }),
    /Invalid appearance preset/
  );

  current = await ctx.StorageManager.execute({ op: 'update', updates: { appearancePreset: 'zen' } }, { isPro: async () => true });
  assert.equal(current.appearancePreset, 'zen');

  current = await ctx.StorageManager.execute({ op: 'update', updates: { appearancePreset: 'default' } }, { isPro: async () => false });
  assert.equal(current.appearancePreset, 'default');

  // 3. UI DOM attribute toggling, Pro visual fallback, and chip state
  const popupHtml = source('ui/popup.html');
  const optionsHtml = source('ui/options.html');
  for (const preset of ['default', 'paper', 'graphite', 'zen']) {
    assert.ok(popupHtml.includes(`data-preset="${preset}"`), `popup.html has ${preset} finish chip`);
    assert.ok(optionsHtml.includes(`data-preset="${preset}"`), `options.html has ${preset} finish chip`);
  }

  const popupSrc = source('ui/popup.js');
  const themeFnSlice = popupSrc.slice(
    popupSrc.indexOf('const VALID_APPEARANCE_PRESETS'),
    popupSrc.indexOf('function localizeDOM()')
  );
  const settingsTabSlice = popupSrc.slice(
    popupSrc.indexOf('function renderSettingsTab(s)'),
    popupSrc.indexOf('function renderAll(s)')
  );

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      toggle: (name, force) => {
        if (force === undefined) {
          if (set.has(name)) { set.delete(name); return false; }
          set.add(name); return true;
        }
        if (force) set.add(name); else set.delete(name);
        return Boolean(force);
      },
      contains: (name) => set.has(name)
    };
  }
  function makeChip(preset) {
    const attrs = { 'data-preset': preset, 'aria-checked': 'false', 'aria-disabled': 'false' };
    return {
      classList: makeClassList(),
      getAttribute: (k) => (k in attrs ? attrs[k] : null),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      _attrs: attrs
    };
  }
  const rootAttrs = {};
  const chips = ['default', 'paper', 'graphite', 'zen'].map(makeChip);
  const descEl = { textContent: '' };
  const langEl = { value: 'auto' };
  const themeEl = { value: 'auto' };
  const groupEl = { querySelectorAll: () => chips };
  const elements = {
    'appearance-presets-group': groupEl,
    'appearance-preset-desc': descEl,
    'select-userLanguage': langEl,
    'select-themeMode': themeEl
  };

  const uiCtx = vm.createContext({
    _s: { userLanguage: 'en', themeMode: 'dark', appearancePreset: 'paper' },
    $: (id) => elements[id] || null,
    document: {
      documentElement: {
        setAttribute: (k, v) => { rootAttrs[k] = String(v); },
        removeAttribute: (k) => { delete rootAttrs[k]; },
        getAttribute: (k) => rootAttrs[k] ?? null
      }
    }
  });
  vm.runInContext(themeFnSlice + '\n' + settingsTabSlice, uiCtx);

  // Free state falls back visually to default while preserving _s.appearancePreset
  uiCtx.syncProAppearance(false);
  assert.equal(rootAttrs['data-theme'], 'dark');
  assert.equal(rootAttrs['data-appearance'], undefined, 'Free users do not receive non-default data-appearance attribute');
  assert.equal(chips[0].classList.contains('is-selected'), true);
  assert.equal(chips[1].classList.contains('is-locked'), true);
  assert.equal(chips[0].classList.contains('is-locked'), false);
  assert.equal(uiCtx._s.appearancePreset, 'paper', 'Saved preset is preserved cleanly during Free fallback');

  // Pro state restores saved preset immediately
  uiCtx.syncProAppearance(true);
  assert.equal(rootAttrs['data-theme'], 'dark');
  assert.equal(rootAttrs['data-appearance'], 'paper');
  assert.equal(chips[1].classList.contains('is-selected'), true);
  assert.equal(chips[1]._attrs['aria-checked'], 'true');
  assert.equal(chips.every(c => !c.classList.contains('is-locked')), true);
  assert.match(descEl.textContent, /stationery|archival/i);

  // Auto mode removes data-theme while preserving Pro appearance
  uiCtx._s.themeMode = 'auto';
  uiCtx._s.appearancePreset = 'zen';
  uiCtx.renderSettingsTab(uiCtx._s);
  uiCtx.applyTheme('auto', 'zen');
  assert.equal(rootAttrs['data-theme'], undefined);
  assert.equal(rootAttrs['data-appearance'], 'zen');
  assert.equal(chips[3].classList.contains('is-selected'), true);
});

test('expired trial cleanly downgrades leisure cap, study_allowlist, and strict/phrase Focus Lock without locking users out', async () => {
  const env = store();
  const defaults = env.manager.getDefaultSettings();

  // 1. Policy methods respect isPro=false for leisure cap, study_allowlist, and Focus Lock unlockType
  const proConfigured = {
    ...defaults,
    dailyLimit: { enabled: true, limitMinutes: 60, warningEnabled: true, resetHour: 4 },
    exemptStudyChannels: true,
    leisureLimitMinutes: 15,
    intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 20, scope: 'site' },
    focusLock: { ...defaults.focusLock, enabled: true, pin: 'a'.repeat(64), unlockType: 'strict', cooldownMinutes: 10 },
    scheduledBlocking: {
      enabled: true,
      schedules: [{
        id: 'study-1',
        label: 'Study Block',
        enabled: true,
        days: [1],
        startTime: '09:00',
        endTime: '17:00',
        mode: 'study_allowlist'
      }]
    }
  };
  const insideWindow = new Date(2026, 10, 30, 10, 0, 0);

  assert.equal(env.policy.effectiveLimitMinutes(proConfigured, true), 15);
  assert.equal(env.policy.effectiveLimitMinutes(proConfigured, false), 60, 'Expired trial uses full Daily Limit instead of leisure cap');
  assert.equal(env.policy.studyAllowlistActive(proConfigured, insideWindow, true), true);
  assert.equal(env.policy.studyAllowlistActive(proConfigured, insideWindow, false), false, 'Expired trial disables study_allowlist schedule');
  assert.equal(env.policy.effective(proConfigured, insideWindow, false).filterMode, 'blocklist', 'Expired trial preserves user filterMode');
  assert.equal(env.policy.effectiveUnlockType(proConfigured, true), 'strict');
  assert.equal(env.policy.effectiveUnlockType(proConfigured, false), 'strict', 'Focus Lock unlock methods remain Free Forever after trial ends');

  // Weakening checks allow cleaning up inactive Pro controls cleanly
  assert.equal(env.policy.weakens(proConfigured, { ...proConfigured, intentGate: { ...proConfigured.intentGate, enabled: false } }, 'nested', false), false);

  // 2. StorageManager.execute honors strict Focus Lock for free users too, and allows phrase unlock without Pro
  const pinHash = crypto.createHash('sha256').update('1234').digest('hex');
  const strictState = {
    settings: {
      ...defaults,
      dailyLimit: { enabled: true, limitMinutes: 60, warningEnabled: true, resetHour: 4 },
      exemptStudyChannels: true,
      leisureLimitMinutes: 15,
      focusSessionUntil: Date.now() + 600000,
      focusLock: { ...defaults.focusLock, enabled: true, pin: pinHash, unlockType: 'strict', cooldownMinutes: 5 }
    }
  };
  const strictStore = store(strictState);
  await assert.rejects(
    () => strictStore.manager.execute(
      { op: 'queueUnlock', command: { op: 'nested', parentKey: 'focusLock', childKey: 'enabled', value: false }, pin: '1234' },
      { isPro: async () => false }
    ),
    err => err.code === 'STRICT_COMMITMENT'
  );

  const phraseStore = store({
    settings: {
      ...defaults,
      focusLock: { ...defaults.focusLock, enabled: true, pin: null, unlockType: 'phrase', phraseType: 'reflective', cooldownMinutes: 5 }
    }
  });
  const queued = await phraseStore.manager.execute(
    { op: 'queueUnlock', command: { op: 'nested', parentKey: 'focusLock', childKey: 'enabled', value: false }, phrase: phraseStore.manager.getFrictionPhrase(defaults.focusLock) },
    { isPro: async () => false }
  );
  assert.ok(queued.focusLock.pendingUnlock, 'Free users can unlock using Friction Phrase without Pro');

  // 3. Popup/options HTML hygiene, single Pro pill, privacy URL, resetHour UI, and removed dead modal
  const en = JSON.parse(source('_locales/en/messages.json'));
  assert.ok(en.setting_surface_finish?.message, 'en catalog includes setting_surface_finish');
  assert.ok(en.daily_limit_reset_hour_label?.message, 'en catalog includes daily_limit_reset_hour_label');
  const popupJs = source('ui/popup.js');
  assert.equal(popupJs.includes('openFocusLockModal'), false, 'popup.js does not call missing openFocusLockModal');

  for (const file of ['ui/popup.html', 'ui/options.html']) {
    const html = source(file);
    assert.ok(html.includes('id="select-dailyLimitResetHour"'), `${file} exposes daily reset hour selector`);
    assert.ok(html.includes('id="btn-header-pro"'), `${file} keeps single topbar Pro pill`);
    assert.equal(html.includes('id="btn-sidebar-pro"'), false, `${file} avoids duplicate sidebar Pro button`);
    assert.equal(html.includes('intentionalyt.com'), false, `${file} uses canonical intentionalyt.me domain`);
    assert.ok(html.includes('https://www.intentionalyt.me/privacy'), `${file} links valid Privacy URL`);
  }
});

test('manual Study channel tagging, cooldown replacement, and Free Schedule Profiles work cleanly', async () => {
  const { createHash } = require('node:crypto');
  const env = store();
  vm.runInContext(source('utils/analytics.js'), env.context);
  const analytics = env.context.IYT_Analytics;

  // 1. Manual upfront channel tagging works without watch history & preserves display names
  await analytics.setChannelTag('mitopencourseware', 'study', 'MIT OpenCourseWare');
  await analytics.setChannelTag('@entertainment', 'leisure', '@entertainment');
  const tagged = await analytics.getTaggedChannels();
  assert.deepEqual(
    JSON.parse(JSON.stringify(tagged.map(t => ({ id: t.id, name: t.name, tag: t.tag })))),
    [
      { id: 'mitopencourseware', name: 'MIT OpenCourseWare', tag: 'study' },
      { id: '@entertainment', name: '@entertainment', tag: 'leisure' }
    ]
  );
  assert.equal(await analytics.getChannelTag('@mitocw', 'MIT OpenCourseWare'), 'study');

  // 2. Cooldown replacement requires PIN and restarts full cooldown rather than failing
  const pinHash = createHash('sha256').update('1234').digest('hex');
  await env.manager.updateSettings({
    blockShorts: true,
    blockRecommended: true,
    focusLock: {
      enabled: true,
      pin: pinHash,
      cooldownMinutes: 10,
      unlockType: 'pin',
      phraseType: 'reflective',
      customPhrase: '',
      lockedSettings: [],
      pendingUnlock: null
    }
  });
  await env.manager.queueUnlock({ op: 'update', updates: { blockShorts: false } }, '1234');
  await assert.rejects(
    () => env.manager.queueUnlock({ op: 'update', updates: { blockRecommended: false } }, '1234'),
    /already pending/
  );
  const replaced = await env.manager.queueUnlock(
    { op: 'update', updates: { blockRecommended: false } },
    { pin: '1234', replacePending: true }
  );
  assert.equal(replaced.focusLock.pendingUnlock.command.updates.blockRecommended, false);
  assert.ok(replaced.focusLock.pendingUnlock.unlocksAt > Date.now() + 9 * 60000);

  // 3. Free schedule profiles work even when Pro license is inactive
  const schedElements = new Map();
  const schedCtx = vm.createContext({
    Promise,
    Set,
    Array,
    Boolean,
    document: { createElement: () => ({ className: '', innerHTML: '', querySelector: () => ({ textContent: '', setAttribute() {}, addEventListener() {}, classList: { add() {} } }) }) },
    $: id => schedElements.get(id) || null,
    t: k => k,
    IYT_Licensing: { isPro: async () => false },
    openProModal: () => { throw new Error('Free schedule presets should not open Pro modal'); },
    showToast: () => {},
    StorageManager: {
      getSettings: async () => ({ scheduledBlocking: { enabled: false, schedules: [] } }),
      updateSettings: async patch => patch
    },
    _s: null,
    _dirtyTabs: new Set()
  });
  vm.runInContext(source('ui/popup-schedules.js'), schedCtx);
  await schedCtx.toggleScheduleProfile('work');
  assert.equal(schedCtx._s.scheduledBlocking.enabled, true);
  assert.equal(schedCtx._s.scheduledBlocking.schedules[0].id, 'profile_deep_work');
});

test('Pro progress report computes weekly delta & 30-day totals, and YouTube calm appearance syncs on html', async () => {
  // 1. Analytics progress report
  const today = store().manager.getActivityDate();
  const dDaysAgo = n => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const analyticsData = {
    channels: {
      '@study': { name: 'Study', tag: 'study', seconds: 1200 },
      '@chill': { name: 'Chill', tag: 'leisure', seconds: 600 }
    },
    dailyHistory: {
      [dDaysAgo(0)]: { totalSeconds: 900, channels: { '@study': 600, '@chill': 300 } },
      [dDaysAgo(2)]: { totalSeconds: 900, channels: { '@study': 600, '@chill': 300 } },
      [dDaysAgo(8)]: { totalSeconds: 3600, channels: { '@chill': 3600 } }
    },
    streaks: { focusStreak: 2, lastFocusDay: dDaysAgo(0), longestStreak: 2 }
  };
  const aCtx = vm.createContext({
    console, Promise,
    browser: { storage: { local: { get: async k => ({ [k]: analyticsData }), set: async () => {} } }, runtime: { id: 'ext' } },
    StorageManager: {}
  });
  vm.runInContext(source('utils/storage.js'), aCtx);
  vm.runInContext(source('utils/analytics.js'), aCtx);
  const report = await aCtx.IYT_Analytics.getProgressReport(4);
  assert.equal(report.thisWeekSeconds, 1800);
  assert.equal(report.lastWeekSeconds, 3600);
  assert.equal(report.weekDeltaPct, -50);
  assert.equal(report.thisWeekStudySeconds, 1200);
  assert.equal(report.thisWeekLeisureSeconds, 600);
  assert.equal(report.monthTotalSeconds, 5400);
  assert.equal(report.monthDaysTracked, 3);

  // 2. YouTube calm theme attribute on html via blocker.js applyAllClasses
  const blockerSrc = source('content/blocker.js');
  const attrs = new Map();
  const classes = new Set();
  const htmlEl = {
    classList: {
      add: c => classes.add(c),
      remove: c => classes.delete(c),
      contains: c => classes.has(c),
      toggle: (c, f) => (f ? classes.add(c) : classes.delete(c))
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    removeAttribute: k => attrs.delete(k)
  };
  const bCtx = vm.createContext({
    console, Date, JSON, WeakMap, Set, Array, Object,
    CLASS_MAP: { blockShorts: 'iyt-no-shorts' },
    html: htmlEl,
    _settings: null,
    _isPro: true,
    _isApplyingClasses: false,
    _pendingClassSettings: null,
    _lastAppliedPreferences: null,
    _feedNudges: new WeakMap(),
    IYT_Policy: { effective: s => s, schedules: () => [], studyAllowlistActive: () => false },
    isEffectiveActive: s => s.extensionEnabled !== false,
    isStudyAllowlistScheduleActive: () => false,
    updateHomePageState() {},
    pauseBlockedShortsVideos() {},
    unlimitHomeFeed() {},
    scheduleHomeFeedLimit() {},
    updateCalmEmptyNotice() {},
    scanAllCards() {},
    scheduleFullFilterScan() {},
    configureDomObserver() {},
    restoreOriginalThumbnails() {},
    document: { getElementById: () => null, querySelectorAll: () => [] }
  });
  vm.runInContext(blockerSrc.slice(blockerSrc.indexOf('function applyAllClasses('), blockerSrc.indexOf('// Ensure YouTube\'s internal SPA router')), bCtx);

  bCtx.applyAllClasses({ extensionEnabled: true, appearancePreset: 'paper', stats: {} });
  assert.equal(attrs.get('data-iyt-appearance'), 'paper', 'Sets data-iyt-appearance for Pro user');
  bCtx._isPro = false;
  bCtx.applyAllClasses({ extensionEnabled: true, appearancePreset: 'paper', stats: {} });
  assert.equal(attrs.has('data-iyt-appearance'), false, 'Removes data-iyt-appearance for Free user');
  bCtx._isPro = true;
  bCtx.applyAllClasses({ extensionEnabled: false, appearancePreset: 'zen', stats: {} });
  assert.equal(attrs.has('data-iyt-appearance'), false, 'Removes data-iyt-appearance when extension is paused');
});

test('RAM optimizations: I18N skips auto catalog fetches, ContentHub shares storage listener, and watch batches stay bounded', async () => {
  // 1. I18N skips fetching en in auto mode, coalesces concurrent fetches, and clears cache on auto
  const localeRequests = [];
  let resolveFetch;
  const i18nCtx = vm.createContext({
    console,
    Promise,
    Map,
    browser: {
      runtime: {
        sendMessage: msg => {
          localeRequests.push(msg.lang);
          return new Promise(r => { resolveFetch = r; });
        }
      },
      i18n: { getMessage: key => (key === 'native_only' ? 'Native Value' : '') }
    }
  });
  vm.runInContext(source('utils/i18n.js'), i18nCtx);
  await i18nCtx.I18N.setLanguage('auto');
  assert.deepEqual(localeRequests, [], 'auto mode does not fetch _locales/en/messages.json');
  assert.equal(i18nCtx.I18N.getMessage('native_only'), 'Native Value');

  const p1 = i18nCtx.I18N.setLanguage('en');
  const p2 = i18nCtx.I18N.setLanguage('en');
  resolveFetch({ ok: true, catalog: { custom_key: { message: 'English Loaded' } } });
  await Promise.all([p1, p2]);
  assert.deepEqual(localeRequests, ['en'], 'concurrent explicit language loads coalesce into one request');
  assert.equal(i18nCtx.I18N.getMessage('custom_key'), 'English Loaded');

  await i18nCtx.I18N.setLanguage('auto');
  assert.equal(i18nCtx.I18N.getMessage('custom_key', null, 'Cleared'), 'Cleared', 'switching back to auto drops cached catalogs');

  // 2. ContentHub forwards proLicense/analytics/intentSession updates to subscribers
  const storageListeners = [];
  const hubCtx = vm.createContext({
    console,
    Promise,
    Set,
    Error,
    TypeError,
    StorageManager: { async getSettings() { return { extensionEnabled: true }; } },
    browser: {
      storage: { onChanged: { addListener: fn => storageListeners.push(fn) } },
      runtime: { onMessage: { addListener() {} } }
    }
  });
  hubCtx.globalThis = hubCtx;
  vm.runInContext(source('utils/contentHub.js'), hubCtx);
  const events = [];
  hubCtx.IYT_ContentHub.onUpdate(ev => events.push(ev));
  storageListeners[0]({ analytics: { newValue: { channels: {} } } });
  assert.equal(events.length, 1);
  assert.equal(events[0].hasSettingsChange, false);
  assert.ok(events[0].changes.analytics);

  // 3. StorageManager caps usage.batches at 100 entries
  const env = store();
  const day = env.manager.getTodayString();
  for (let i = 0; i < 120; i++) {
    await env.manager.recordWatch(1, `batch-${i}`, day);
  }
  assert.equal(env.state.usage.batches.length, 100, 'usage.batches retains only the latest 100 batch IDs');
  assert.equal(env.state.usage.batches[0], 'batch-20');
  assert.equal(env.state.usage.batches[99], 'batch-119');

  // 4. Blocker removes 1s snooze interval and shares one neutral thumbnail error handler
  const blockerSrc = source('content/blocker.js');
  assert.equal(blockerSrc.includes('_snoozeInterval'), false, 'blocker does not poll snooze every second');
  assert.ok(blockerSrc.includes('function onNeutralThumbnailError('), 'blocker shares one error handler across neutral thumbnails');
});




