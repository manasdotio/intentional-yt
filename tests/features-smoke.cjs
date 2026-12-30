// Real Chromium integration checks for Study/Leisure caps, study_allowlist schedule, UX simplification & runtime edge cases.
const { chromium } = require(process.env.IYT_PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'iyt-features-'));
const extension = path.join(temp, 'extension');
fs.mkdirSync(extension);
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
delete manifest.background.scripts;
for (const dir of ['content', 'utils', 'background', 'ui', 'styles', 'fonts', 'icons', '_locales']) {
  fs.cpSync(path.join(root, dir), path.join(extension, dir), { recursive: true });
}
fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));

(async () => {
  const context = await chromium.launchPersistentContext(path.join(temp, 'profile'), {
    channel: 'chromium',
    headless: true,
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  context.setDefaultTimeout(10000);
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));

  try {
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    const id = worker.url().split('/')[2];
    const expireTimedSession = () => worker.evaluate(async () => {
      const { settings } = await browser.storage.local.get('settings');
      await browser.storage.local.set({ settings: { ...settings, focusSessionUntil: Date.now() - 1 } });
      await reconcile();
    });
    const popup = await context.newPage();
    await popup.setViewportSize({ width: 540, height: 680 });
    await popup.goto(`chrome-extension://${id}/ui/popup.html`);
    await popup.waitForFunction(() => document.getElementById('toggle-extensionEnabled')?.checked);

    for (const width of [540, 320]) {
      await popup.setViewportSize({ width, height: 680 });
      const home = await popup.locator('#select-homeFeed').boundingBox();
      const redirect = await popup.locator('#select-homeRedirect').boundingBox();
      assert.ok(home && redirect && home.x === redirect.x && home.width === redirect.width,
        'Home and redirect menus align at ' + width);
      const switches = await popup.locator('#common-controls .chk:visible').evaluateAll(nodes =>
        nodes.map(node => [node.offsetWidth, node.offsetHeight, node.getBoundingClientRect().right]));
      assert.ok(switches.length >= 2);
      for (const dimensions of switches) assert.deepEqual(dimensions, switches[0]);
    }
    const search = popup.locator('#input-toggle-search');
    await search.fill('video frame');
    const thumbnails = popup.locator('#select-thumbnails');
    await thumbnails.waitFor({ state: 'visible' });
    const bounds = await thumbnails.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320);
    for (const mode of ['neutral', 'hidden', 'original']) {
      await thumbnails.selectOption(mode);
      await popup.waitForFunction(async mode => {
        const settings = await StorageManager.getSettings();
        return settings.hideThumbnails === (mode === 'hidden') &&
          settings.neutralThumbnails === (mode === 'neutral');
      }, mode);
      assert.equal(await thumbnails.inputValue(), mode);
    }
    await search.fill('');
    await popup.setViewportSize({ width: 540, height: 680 });
    console.log('PASS: thumbnail selector fits at 320px and saves all three modes');

    // 1. Simple mode, clutter-free Hide Shorts row, Focus Lock accessible, simplified Learning share tooltip
    assert.equal(await popup.evaluate(() => document.body.classList.contains('mode-simple')), true, 'defaults to Simple Mode');
    assert.equal(await popup.locator('#row-blockShorts .row-subtext').count(), 0, 'Hide Shorts does not carry bloated subtitle clutter');
    await popup.locator('#tab-btn-stats').click();
    await popup.waitForFunction(() => document.querySelector('#stats-trend-insight-text')?.textContent.includes('Clean slate'));
    assert.equal(await popup.locator('#stats-trend-chart').isVisible(), false);
    assert.equal(await popup.locator('#stats-panel-status').isVisible(), false);
    assert.equal(await popup.locator('#stats-streak-current').innerText(), '0d');
    assert.equal(await popup.locator('#stats-streak-best').innerText(), 'Best: 0d');
    await worker.evaluate(async () => {
      const yesterday = StorageManager.getActivityDate();
      yesterday.setDate(yesterday.getDate() - 1);
      const key = StorageManager.getTodayString(0, yesterday.getTime());
      await browser.storage.local.set({ analytics: {
        channels: {}, dailyHistory: { [key]: { totalSeconds: 60, channels: {}, hours: {} } },
        streaks: { focusStreak: 30, longestStreak: 30, lastFocusDay: key }
      } });
    });
    await popup.reload();
    // The restored Stats tab must render immediately without another click.
    await popup.waitForFunction(() => document.querySelector('#stats-streak-current')?.textContent === '1d');
    assert.equal(await popup.locator('#stats-streak-best').innerText(), 'Best: 1d');
    assert.match(await popup.locator('#stats-trend-insight-text').innerText(), /1 of 1 completed day on target/);
    assert.equal(await popup.locator('#pro-member-streak').textContent(), '1d');
    assert.equal(await popup.locator('#stats-trend-total').textContent(), '1 min');
    const dayBars = popup.locator('#stats-trend-chart button');
    assert.equal(await dayBars.count(), 7);
    await dayBars.nth(5).focus();
    assert.match(await popup.locator('#stats-trend-insight-text').innerText(), /1 min/);
    await popup.locator('#btn-chart-tab-days').press('ArrowRight');
    assert.equal(await popup.evaluate(() => document.activeElement.id), 'btn-chart-tab-hours');
    assert.equal(await popup.locator('#stats-view-days').isVisible(), true);
    await popup.setViewportSize({ width: 320, height: 530 });
    await dayBars.nth(5).click();
    assert.match(await popup.locator('#stats-trend-insight-text').innerText(), /1 min/);
    const firstBar = await dayBars.first().boundingBox();
    const lastBar = await dayBars.last().boundingBox();
    assert.ok(firstBar.x === lastBar.x && lastBar.y > firstBar.y && lastBar.x + lastBar.width <= 320);
    await popup.setViewportSize({ width: 540, height: 680 });
    console.log('PASS: fresh and previously inflated streaks agree across Stats, weekly summary and Pro');
    await popup.locator('[data-help="help-stats-focus"]').hover();
    await popup.locator('#setting-help-tooltip').waitFor({ state: 'visible' });
    const learningHelp = await popup.locator('#setting-help-tooltip .tooltip-text-content').textContent();
    assert.ok(!learningHelp.includes('/ (Study + Leisure)'), 'Learning share tooltip avoids formula jargon');
    assert.match(learningHelp, /Study channels instead of Leisure channels/);
    await popup.keyboard.press('Escape');
    console.log('PASS: Simple mode defaults, clean Hide Shorts row, and plain Stats tooltip');

    // 2. Daily Limit vertical layout (desktop 540px & mobile 320px) + Study Exemption + Leisure Cap
    await popup.locator('#tab-btn-focus').click();
    assert.equal(await popup.locator('#card-focus-lock').isVisible(), true, 'Focus Lock is accessible in Simple Mode');
    const lock = popup.locator('#toggle-focus-session-lock');
    assert.equal(await lock.isChecked(), false);
    const minutes = popup.locator('#input-focus-custom');
    assert.equal(await minutes.inputValue(), '25');
    await popup.locator('[data-focus-minutes="15"]').click();
    assert.equal(await minutes.inputValue(), '15');
    assert.equal(await popup.locator('[data-focus-minutes="15"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await popup.locator('#focus-active-pill').isVisible(), false);
    await popup.locator('#btn-focus-custom-start').click();
    await popup.locator('#focus-active-pill').waitFor({ state: 'visible' });
    assert.match(await popup.locator('#focus-active-countdown').textContent(), /15 min remaining/);
    await popup.locator('#btn-end-focus-session').click();
    await lock.waitFor({ state: 'visible' });
    await popup.setViewportSize({ width: 320, height: 680 });
    await lock.focus();
    await popup.keyboard.press('Space');
    await popup.locator('#focus-session-lock-hint').waitFor({ state: 'visible' });
    assert.equal(await popup.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await minutes.fill('1441');
    await popup.locator('#btn-focus-custom-start').click();
    assert.equal(await minutes.evaluate(input => input.validity.rangeOverflow), true);
    assert.equal(await popup.locator('#focus-active-pill').isVisible(), false);
    await minutes.fill('17');
    assert.equal(await popup.locator('[data-focus-minutes][aria-pressed="true"]').count(), 0);
    await popup.locator('#btn-focus-custom-start').click();
    await popup.waitForFunction(() => document.querySelector('#protection-status-session').textContent.includes('Focus locked until'));
    await popup.reload();
    await popup.locator('#focus-active-pill').waitFor({ state: 'visible' });
    assert.match(await popup.locator('#focus-active-countdown').textContent(), /17 min remaining/);
    assert.equal(await popup.locator('#focus-session-lock-hint').isVisible(), true);
    assert.equal(await popup.locator('#btn-end-focus-session').isVisible(), false);
    assert.equal(await popup.locator('#toggle-extensionEnabled').isDisabled(), true);
    await popup.locator('#tab-btn-block').click();
    await popup.locator('#input-toggle-search').fill('focus session');
    await popup.locator('[data-target="focus-session-card"]').click();
    await popup.waitForFunction(() => document.activeElement.id === 'focus-session-card');
    assert.equal(await popup.locator('#focus-active-pill').isVisible(), true);
    const session = await worker.evaluate(async () => {
      const s = await StorageManager.getSettings();
      return { locked: s.focusSessionLocked, until: s.focusSessionUntil, alarm: (await browser.alarms.get('iyt-deadline')).scheduledTime };
    });
    assert.equal(session.locked, true);
    assert.equal(session.until, session.alarm);
    assert.equal(Math.ceil((session.until - Date.now()) / 60000), 17);
    await popup.locator('#tab-btn-block').click();
    await popup.locator('#toggle-blockShorts').click();
    await popup.waitForFunction(() => document.querySelector('#toggle-blockShorts').checked);
    assert.equal((await worker.evaluate(() => StorageManager.getSettings())).blockShorts, true);
    await expireTimedSession();
    await popup.locator('#tab-btn-focus').click();
    await lock.waitFor({ state: 'visible' });
    assert.equal(await lock.isChecked(), false);
    assert.equal(await popup.locator('#toggle-extensionEnabled').isEnabled(), true);
    await popup.setViewportSize({ width: 540, height: 680 });
    console.log('PASS: timed session lock, popup reload, rejected weakening and automatic release');
    const toggleDaily = popup.locator('#toggle-dailyLimit');
    const configureLimit = async (target, fromFooter = false) => {
      await popup.locator('#card-focus-time .focus-card-header').click();
      await popup.locator('#card-focus-time.collapsed').waitFor();
      if (fromFooter) {
        await popup.locator('#tab-btn-block').click();
        await popup.locator('button#stats-limit-label').click();
      } else {
        await popup.locator('#tab-btn-stats').click();
        await popup.locator('#btn-stats-goto-focus').click();
      }
      await popup.waitForFunction(id => document.activeElement.id === id, target);
      assert.equal(await popup.locator('#card-focus-time .focus-card-header').getAttribute('aria-expanded'), 'true');
      assert.ok(await popup.evaluate(() => {
        const viewport = document.querySelector('#scroll').getBoundingClientRect();
        const row = document.querySelector('#row-daily-limit').getBoundingClientRect();
        return row.top >= viewport.top && row.top <= viewport.top + 16 &&
          document.activeElement.getBoundingClientRect().bottom <= viewport.bottom;
      }), 'Daily limit and its focused control are in view');
    };
    await configureLimit('toggle-dailyLimit');
    await popup.setViewportSize({ width: 320, height: 530 });
    await configureLimit('toggle-dailyLimit', true);
    await popup.locator('#tab-btn-block').click();
    await popup.locator('#stats-limit-label').press('Enter');
    await popup.waitForFunction(() => document.activeElement.id === 'toggle-dailyLimit');
    console.log('PASS: No limit opens Daily Limit by mouse and keyboard without enabling it');
    const openStudyLimit = async expectedId => {
      await popup.locator('#card-focus-time .focus-card-header').click();
      await popup.locator('#card-focus-time.collapsed').waitFor();
      await popup.locator('#tab-btn-settings').click();
      await popup.locator('#row-open-pro-modal').click();
      await popup.locator('[data-pro-jump="study-limit"]').click();
      await popup.waitForFunction(id => {
        const control = document.activeElement;
        const viewport = document.querySelector('#scroll').getBoundingClientRect();
        const box = control.getBoundingClientRect();
        return control.id === id && box.height > 0 && box.top >= viewport.top && box.bottom <= viewport.bottom;
      }, expectedId, { timeout: 5000 });
      assert.equal(await popup.locator('#modal-pro-license').isVisible(), false);
    };
    await openStudyLimit('toggle-dailyLimit');
    assert.match(await popup.locator('#toast-message').textContent(), /Turn on Daily Limit.*Study/);
    assert.equal(await toggleDaily.isChecked(), false, 'navigation does not enable the limit');
    if (!(await toggleDaily.isChecked())) await toggleDaily.check();
    await popup.locator('#daily-limit-expand.open').waitFor({ state: 'visible' });
    await openStudyLimit('toggle-limitExemptStudy');
    assert.equal(await popup.locator('#toggle-limitExemptStudy').isChecked(), false);
    console.log('PASS: Study Mode Suite targets the visible prerequisite or exemption at 320px');
    await popup.setViewportSize({ width: 320, height: 530 });
    await configureLimit('select-dailyLimitMinutes');
    await configureLimit('select-dailyLimitMinutes', true);
    await popup.locator('#select-dailyLimitMinutes').selectOption('custom');
    await popup.locator('#input-dailyLimitCustom').fill('37');
    await popup.waitForFunction(async () => (await StorageManager.getSettings()).dailyLimit.limitMinutes === 37);
    await configureLimit('input-dailyLimitCustom');
    await configureLimit('input-dailyLimitCustom', true);
    assert.equal(await popup.locator('#input-dailyLimitCustom').inputValue(), '37');
    await popup.locator('#select-dailyLimitMinutes').selectOption('60');
    await popup.setViewportSize({ width: 540, height: 680 });
    console.log('PASS: Configure Limit opens the exact control for disabled, preset and custom limits');
    const toggleExempt = popup.locator('#toggle-limitExemptStudy');
    if (!(await toggleExempt.isChecked())) await toggleExempt.check();
    await popup.locator('#row-leisure-cap').waitFor({ state: 'visible' });
    await popup.locator('#select-dailyLimitMinutes').selectOption('60');
    await popup.locator('#select-leisureLimitMinutes').selectOption('15');
    await popup.locator('#select-dailyLimitResetHour').selectOption('0');
    await popup.waitForFunction(() => document.getElementById('badge-focus-time').textContent.includes('15'));
    await popup.locator('#stats-time').click();
    await popup.locator('#panel-stats.active').waitFor({ timeout: 5000 });
    await popup.locator('#stats-limit-label').press('Enter');
    await popup.waitForFunction(() => document.activeElement.id === 'select-leisureLimitMinutes', null, { timeout: 5000 });
    await popup.locator('button#watch-capsule').press('Space');
    await popup.locator('#panel-stats.active').waitFor({ timeout: 5000 });
    await popup.locator('#stats-limit-label').click();
    await popup.waitForFunction(() => document.activeElement.id === 'select-leisureLimitMinutes', null, { timeout: 5000 });
    console.log('PASS: footer opens the displayed limit and the watch counter opens Stats by mouse and keyboard');
    const savedSplit = await popup.evaluate(() => StorageManager.getSettings());
    assert.equal(savedSplit.exemptStudyChannels, true);
    assert.equal(savedSplit.dailyLimit.limitMinutes, 60);
    assert.equal(savedSplit.leisureLimitMinutes, 15);
    assert.equal(savedSplit.dailyLimit.resetHour, 0);
    for (const width of [540, 320]) {
      await popup.setViewportSize({ width, height: 680 });
      const overflow = await popup.evaluate(() => ({
        docOverflow: document.documentElement.scrollWidth > window.innerWidth,
        expandStacked: getComputedStyle(document.getElementById('daily-limit-expand')).flexDirection === 'column',
        capFits: document.getElementById('select-leisureLimitMinutes').getBoundingClientRect().right <= window.innerWidth,
        resetFits: document.getElementById('select-dailyLimitResetHour').getBoundingClientRect().right <= window.innerWidth
      }));
      assert.deepEqual(overflow, { docOverflow: false, expandStacked: true, capFits: true, resetFits: true }, `Daily limit fits cleanly at ${width}px`);
    }
    await popup.setViewportSize({ width: 540, height: 680 });
    console.log('PASS: Daily Limit vertical stacking, resetHour selector, and Pro Study/Leisure split cap at 540px and 320px');

    // 3. Tag @StudyChannel -> active study_allowlist schedule -> filters feeds live & auto-relaxes
    await worker.evaluate(async () => {
      await IYT_Analytics.setChannelTag('@StudyChannel', 'study', 'Study Channel');
      await StorageManager.updateSettings({
        blockHomeFeed: false,
        limitHomeFeed: false,
        enableQuickBlock: false,
        filterMode: 'blocklist',
        dailyLimit: { enabled: false, limitMinutes: 60, warningEnabled: true, resetHour: 4 },
        exemptStudyChannels: false,
        leisureLimitMinutes: 0,
        scheduledBlocking: {
          enabled: true,
          schedules: [{
            id: 'study-window',
            label: 'Study Block',
            enabled: true,
            days: [new Date().getDay()],
            startTime: '00:00',
            endTime: '00:00',
            mode: 'study_allowlist'
          }]
        }
      });
    });
    await popup.reload();
    await popup.waitForFunction(() => document.getElementById('toggle-extensionEnabled')?.checked);
    await popup.locator('#tab-btn-blocklists').click();
    await popup.locator('#study-allowlist-schedule-note').waitFor({ state: 'visible' });

    await context.route('https://www.youtube.com/**', route => {
      const url = route.request().url();
      if (url.includes('/results')) {
        return route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html><body><ytd-app>
            <ytd-video-renderer id="card-study">
              <h3><a id="video-title" href="/watch?v=studyvideo11">Linear Algebra Lecture</a></h3>
              <ytd-channel-name><a href="/@StudyChannel">Study Channel</a></ytd-channel-name>
            </ytd-video-renderer>
            <ytd-video-renderer id="card-leisure">
              <h3><a id="video-title" href="/watch?v=gamingvid22">Top 10 Plays</a></h3>
              <ytd-channel-name><a href="/@GamingChannel">Gaming Channel</a></ytd-channel-name>
            </ytd-video-renderer>
          </ytd-app></body></html>`
        });
      }
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><body><ytd-app>
          <ytd-browse page-subtype="home"><ytd-rich-grid-renderer><div id="contents">Home</div></ytd-rich-grid-renderer></ytd-browse>
          <ytd-watch-flexy video-id="abcdefghijk"><div id="movie_player"><video class="html5-main-video"></video></div></ytd-watch-flexy>
        </ytd-app></body></html>`
      });
    });

    const yt = await context.newPage();
    await yt.goto('https://www.youtube.com/results?search_query=linear+algebra');
    await yt.waitForFunction(() => document.getElementById('card-leisure')?.getAttribute('data-iyt-filtered') === 'true');
    assert.equal(await yt.locator('#card-study').isVisible(), true, 'Study-tagged channel remains visible during study_allowlist');
    assert.equal(await yt.locator('#card-leisure').isVisible(), false, 'Untagged leisure channel is hidden during study_allowlist');

    await worker.evaluate(() => StorageManager.updateSetting('scheduledBlocking', { enabled: false, schedules: [] }));
    await yt.waitForFunction(() => !document.getElementById('card-leisure')?.hasAttribute('data-iyt-filtered'));
    assert.equal(await yt.locator('#card-leisure').isVisible(), true, 'Cards restore automatically once study_allowlist schedule ends');
    console.log('PASS: study_allowlist schedule hides non-Study videos live and restores on relaxation');

    // 4. scheduledBlocker survives DOM Event dispatch on yt-navigate-finish/popstate/focus
    await worker.evaluate(() => StorageManager.updateSetting('scheduledBlocking', {
      enabled: true,
      schedules: [{
        id: 'full-lock',
        label: 'Focus Lockout',
        enabled: true,
        days: [new Date().getDay()],
        startTime: '00:00',
        endTime: '00:00',
        mode: 'full'
      }]
    }));
    await yt.waitForSelector('#iyt-scheduled-block-screen');
    assert.equal(await yt.evaluate(() => document.querySelector('ytd-app').inert), true);
    await yt.evaluate(() => {
      document.dispatchEvent(new Event('yt-navigate-finish'));
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.dispatchEvent(new FocusEvent('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await yt.waitForTimeout(200);
    assert.equal(await yt.locator('#iyt-scheduled-block-screen').isVisible(), true, 'Full blackout survives focus/navigation Event dispatches');
    assert.equal(await yt.evaluate(() => document.querySelector('ytd-app').inert), true);
    await worker.evaluate(() => StorageManager.updateSetting('scheduledBlocking', { enabled: false, schedules: [] }));
    await yt.waitForSelector('#iyt-scheduled-block-screen', { state: 'detached' });
    console.log('PASS: scheduledBlocker full lockout resists focus/popstate/nav Event poisoning');

    // 5. Cold-start Home Redirect navigates / -> /feed/subscriptions
    await worker.evaluate(() => StorageManager.updateSettings({
      blockHomeFeed: true,
      limitHomeFeed: false,
      homeRedirect: 'subscriptions'
    }));
    await yt.goto('https://www.youtube.com/');
    await yt.waitForURL('https://www.youtube.com/feed/subscriptions');
    console.log('PASS: cold-start homeRedirect navigates Home cleanly to /feed/subscriptions');

    // 6. Late Study channel reveal via yt-page-data-updated removes daily-limit overlay cleanly
    await worker.evaluate(async () => {
      await StorageManager.updateSettings({
        blockHomeFeed: false,
        homeRedirect: 'none',
        dailyLimit: { enabled: true, limitMinutes: 1, warningEnabled: true, resetHour: 4 },
        exemptStudyChannels: true,
        leisureLimitMinutes: 0
      });
      await StorageManager.recordWatch(60, 'late-study-batch', StorageManager.getTodayString(4));
    });
    await yt.goto('https://www.youtube.com/watch?v=abcdefghijk');
    await yt.evaluate(async () => {
      const meta = document.createElement('meta');
      meta.setAttribute('itemprop', 'isLiveBroadcast');
      meta.content = 'False';
      document.head.append(meta);
      const video = document.querySelector('video');
      const sampleRate = 8000, seconds = 10, dataSize = sampleRate * seconds;
      const buf = new ArrayBuffer(44 + dataSize), dv = new DataView(buf);
      const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); dv.setUint32(4, 36 + dataSize, true); w(8, 'WAVE');
      w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
      dv.setUint32(24, sampleRate, true); dv.setUint32(28, sampleRate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
      w(36, 'data'); dv.setUint32(40, dataSize, true);
      new Uint8Array(buf, 44).fill(128);
      video.muted = true;
      video.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
      await new Promise(resolve => video.addEventListener('loadedmetadata', resolve, { once: true }));
      video.currentTime = 1;
      document.dispatchEvent(new Event('yt-player-updated'));
    });
    await yt.waitForSelector('#iyt-limit-overlay');
    await worker.evaluate(() => StorageManager.startFocusSession(15, true));
    await yt.getByRole('button', { name: 'Dismiss for today' }).waitFor({ state: 'detached' });
    assert.equal(await yt.locator('#iyt-limit-overlay').isVisible(), true);
    await expireTimedSession();
    await yt.getByRole('button', { name: 'Dismiss for today' }).click();
    await yt.waitForSelector('#iyt-limit-overlay', { state: 'detached' });
    assert.equal(await worker.evaluate(async () => (await StorageManager.getSettings()).stats.limitDismissedToday), true);
    await worker.evaluate(() => StorageManager.updateNestedSetting('stats', 'limitDismissedToday', false));
    await yt.waitForSelector('#iyt-limit-overlay');
    console.log('PASS: daily dismissal persists in the background and re-enabling restores the overlay');
    // Now delayed channel owner metadata resolves to the Study-tagged creator
    await yt.evaluate(() => {
      const flexy = document.querySelector('ytd-watch-flexy');
      flexy.insertAdjacentHTML('beforeend',
        '<ytd-video-owner-renderer><div id="channel-name"><yt-formatted-string><a href="/@StudyChannel">Study Channel</a></yt-formatted-string></div></ytd-video-owner-renderer>');
      document.dispatchEvent(new Event('yt-page-data-updated'));
    });
    await yt.waitForSelector('#iyt-limit-overlay', { state: 'detached' });
    console.log('PASS: late Study channel identification via yt-page-data-updated lifts daily-limit block automatically');

    // 7. Open Preview stays unlocked cleanly OR post-trial expiration downgrades cleanly
    const isPreviewOpen = await worker.evaluate(async () => typeof IYT_Licensing?.isPreviewOpen === 'function' && IYT_Licensing.isPreviewOpen());
    await worker.evaluate(async () => {
      await browser.storage.local.remove('proLicense');
      await browser.storage.local.set({ proTrial: { startedAt: 1, expiresAt: 2 } });
      await StorageManager.updateSettings({
        dailyLimit: { enabled: true, limitMinutes: 60, warningEnabled: true, resetHour: 4 },
        exemptStudyChannels: true,
        leisureLimitMinutes: 15,
        intentGate: { enabled: true, durationSeconds: 5, recheckMinutes: 0, scope: 'tab' },
        focusLock: {
          enabled: true,
          pin: '0'.repeat(64),
          cooldownMinutes: 10,
          unlockType: 'strict',
          phraseType: 'reflective',
          customPhrase: '',
          lockedSettings: [],
          pendingUnlock: null
        },
        scheduledBlocking: {
          enabled: true,
          schedules: [{
            id: 'study-window',
            label: 'Study Block',
            enabled: true,
            days: [new Date().getDay()],
            startTime: '00:00',
            endTime: '00:00',
            mode: 'study_allowlist'
          }]
        }
      });
    });
    await popup.reload();
    if (isPreviewOpen) {
      await popup.waitForFunction(() => document.body.classList.contains('is-preview-user'));
      assert.equal(await popup.locator('#btn-header-pro').isVisible(), false);
      await popup.locator('#tab-btn-focus').click();
      assert.equal(await popup.locator('#toggle-limitExemptStudy').isChecked(), true, 'Open Preview keeps Study exemption active');
      assert.equal(await popup.locator('#row-leisure-cap').isVisible(), true, 'Open Preview keeps leisure cap row visible');
      assert.equal(await popup.locator('#toggle-intentGateEnabled').isChecked(), true, 'Open Preview keeps Intent Gate active');
      assert.match(await popup.locator('#stats-limit-label').textContent(), /15m/, 'Open Preview keeps 15m leisure limit');
      console.log('PASS: Open Pro Preview keeps Pro tools unlocked regardless of proTrial storage');
    } else {
      await popup.waitForFunction(() => document.getElementById('hd-pro-text')?.textContent === 'UPGRADE');
      await popup.locator('#tab-btn-focus').click();
      assert.equal(await popup.locator('#toggle-limitExemptStudy').isChecked(), false, 'Expired trial unchecks Study exemption UI');
      assert.equal(await popup.locator('#row-leisure-cap').isVisible(), false, 'Expired trial hides leisure cap row');
      assert.equal(await popup.locator('#toggle-intentGateEnabled').isChecked(), false, 'Expired trial unchecks Intent Gate toggle');
      assert.equal(await popup.locator('#select-focusLockUnlockType').inputValue(), 'strict', 'Expired trial preserves Free Forever Strict Focus Lock unlock method');
      assert.equal(await popup.locator('#row-focusLockStrictNotice').isVisible(), true, 'Expired trial continues showing Strict Lock info notice');
      assert.match(await popup.locator('.schedule-mode-badge').first().textContent(), /Paused/i, 'Expired trial marks study_allowlist schedule as paused');
      assert.match(await popup.locator('#stats-limit-label').textContent(), /60m/, 'Watch bar falls back to 60m Daily Limit after trial expiry');
      console.log('PASS: post-trial downgrade falls back UI & enforcement to Free Forever cleanly');
    }

    // 8. Always-enabled Reset Hour, Free Schedule Presets & Stats Manual Tagger at 320px/540px
    await worker.evaluate(async () => {
      const { settings } = await browser.storage.local.get('settings');
      await browser.storage.local.set({
        settings: {
          ...settings,
          focusLock: { ...settings.focusLock, enabled: false, pendingUnlock: null },
          dailyLimit: { enabled: false, limitMinutes: 60, warningEnabled: true, resetHour: 4 }
        }
      });
    });
    await popup.reload();
    await popup.locator('#tab-btn-focus').click();
    assert.equal(await popup.locator('#toggle-dailyLimit').isChecked(), false);
    assert.equal(await popup.locator('#select-dailyLimitResetHour').isVisible(), true, 'Reset hour visible even when Daily Limit is Off');
    assert.equal(await popup.locator('#select-dailyLimitResetHour').isDisabled(), false, 'Reset hour enabled even when Daily Limit is Off');
    await popup.locator('#select-dailyLimitResetHour').selectOption('6');
    await popup.locator('#btn-profile-work').click();
    assert.equal(await popup.locator('#modal-pro-license').isVisible(), false, 'Deep Work preset stays free even after trial ends');
    await popup.waitForFunction(() => document.getElementById('btn-profile-work')?.textContent === 'Active');

    // Restore active trial for manual Study tagger UI check in Stats
    await worker.evaluate(async () => {
      const future = Date.now() + 3 * 24 * 60 * 60 * 1000;
      await browser.storage.local.set({ proTrial: { startedAt: Date.now(), expiresAt: future } });
    });
    await popup.reload();
    await popup.locator('#tab-btn-stats').click();
    await popup.waitForFunction(() => document.getElementById('stats-reset-hour-note')?.textContent.includes('6:00 AM'));
    await popup.locator('#input-stats-channel-tag').fill('MIT OpenCourseWare');
    await popup.locator('#btn-tag-channel-study').click();
    await popup.locator('#stats-tagged-channels .stats-tagged-chip').filter({ hasText: 'MIT OpenCourseWare' }).waitFor();
    assert.match(await popup.locator('#stats-tagged-channels').innerText(), /MIT OpenCourseWare/);
    await popup.setViewportSize({ width: 320, height: 640 });
    assert.equal(
      await popup.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      '320px viewport has zero horizontal overflow in Stats with manual tagger'
    );
    await popup.locator('#stats-tagged-channels button[aria-label*="MIT OpenCourseWare"]').click();
    await popup.waitForFunction(() => !document.getElementById('stats-tagged-channels')?.textContent?.includes('MIT OpenCourseWare'));
    console.log('PASS: reset hour, free Schedule Profiles, and manual Study channel tagger verified');

    assert.deepEqual(errors, []);
    console.log('PASS: features-smoke completed with zero page errors');
  } finally {
    await context.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
