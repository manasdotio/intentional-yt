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
    const popup = await context.newPage();
    await popup.setViewportSize({ width: 540, height: 680 });
    await popup.goto(`chrome-extension://${id}/ui/popup.html`);
    await popup.waitForFunction(() => document.getElementById('toggle-extensionEnabled')?.checked);

    // 1. Simple mode, clutter-free Hide Shorts row, Focus Lock accessible, simplified Learning share tooltip
    assert.equal(await popup.evaluate(() => document.body.classList.contains('mode-simple')), true, 'defaults to Simple Mode');
    assert.equal(await popup.locator('#row-blockShorts .row-subtext').count(), 0, 'Hide Shorts does not carry bloated subtitle clutter');
    await popup.locator('#tab-btn-stats').click();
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
    const toggleDaily = popup.locator('#toggle-dailyLimit');
    if (!(await toggleDaily.isChecked())) await toggleDaily.check();
    await popup.locator('#daily-limit-expand.open').waitFor({ state: 'visible' });
    const toggleExempt = popup.locator('#toggle-limitExemptStudy');
    if (!(await toggleExempt.isChecked())) await toggleExempt.check();
    await popup.locator('#row-leisure-cap').waitFor({ state: 'visible' });
    await popup.locator('#select-dailyLimitMinutes').selectOption('60');
    await popup.locator('#select-leisureLimitMinutes').selectOption('15');
    await popup.waitForFunction(() => document.getElementById('badge-focus-time').textContent.includes('15'));
    const savedSplit = await popup.evaluate(() => StorageManager.getSettings());
    assert.equal(savedSplit.exemptStudyChannels, true);
    assert.equal(savedSplit.dailyLimit.limitMinutes, 60);
    assert.equal(savedSplit.leisureLimitMinutes, 15);
    for (const width of [540, 320]) {
      await popup.setViewportSize({ width, height: 680 });
      const overflow = await popup.evaluate(() => ({
        docOverflow: document.documentElement.scrollWidth > window.innerWidth,
        expandStacked: getComputedStyle(document.getElementById('daily-limit-expand')).flexDirection === 'column',
        capFits: document.getElementById('select-leisureLimitMinutes').getBoundingClientRect().right <= window.innerWidth
      }));
      assert.deepEqual(overflow, { docOverflow: false, expandStacked: true, capFits: true }, `Daily limit fits cleanly at ${width}px`);
    }
    await popup.setViewportSize({ width: 540, height: 680 });
    console.log('PASS: Daily Limit vertical stacking and Pro Study/Leisure split cap at 540px and 320px');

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
    // Now delayed channel owner metadata resolves to the Study-tagged creator
    await yt.evaluate(() => {
      const flexy = document.querySelector('ytd-watch-flexy');
      flexy.insertAdjacentHTML('beforeend',
        '<ytd-video-owner-renderer><div id="channel-name"><yt-formatted-string><a href="/@StudyChannel">Study Channel</a></yt-formatted-string></div></ytd-video-owner-renderer>');
      document.dispatchEvent(new Event('yt-page-data-updated'));
    });
    await yt.waitForSelector('#iyt-limit-overlay', { state: 'detached' });
    console.log('PASS: late Study channel identification via yt-page-data-updated lifts daily-limit block automatically');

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
