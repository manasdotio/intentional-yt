// Run with node tests/popup-discovery.cjs. Uses an isolated unpacked extension.
const { chromium } = require(process.env.IYT_PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'iyt-discovery-'));
const extension = path.join(temporary, 'extension');
fs.mkdirSync(extension);
for (const dir of ['content','utils','background','ui','styles','fonts','icons','_locales']) {
  fs.cpSync(path.join(root, dir), path.join(extension, dir), { recursive: true });
}
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json')));
delete manifest.background.scripts;
fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));

(async () => {
  const context = await chromium.launchPersistentContext(path.join(temporary, 'profile'), {
    channel: 'chromium', headless: true, viewport: { width: 540, height: 530 },
    args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension]
  });
  context.setDefaultTimeout(10000);
  try {
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    const popup = await context.newPage();
    const errors = [];
    popup.on('pageerror', error => errors.push(error.message));
    await popup.goto('chrome-extension://' + worker.url().split('/')[2] + '/ui/popup.html');
    await popup.waitForFunction(() => document.getElementById('toggle-extensionEnabled')?.checked);
    await popup.locator('#btn-dismiss-welcome').click();
    const simpleSearch = popup.locator('#input-toggle-search');
    for (const [query, destination] of [
      ['daily limit', '#toggle-dailyLimit'],
      ['focus session', '[data-focus-minutes="25"]'],
      ['keyword', '#input-keyword-blocklist']
    ]) {
      await simpleSearch.fill(query);
      assert.equal(await popup.locator('#simple-mode-banner').isVisible(), false);
      assert.equal(await popup.locator('#setting-search-shortcuts').isVisible(), true);
      await simpleSearch.press('ArrowDown');
      await popup.keyboard.press('Enter');
      await popup.waitForFunction(selector => document.querySelector(selector) === document.activeElement, destination);
      assert.equal(await popup.locator('#btn-mode-simple').getAttribute('aria-checked'), 'true');
      await popup.locator('#tab-btn-block').click();
    }
    await simpleSearch.fill('zzzznomatch');
    assert.equal(await popup.locator('#search-no-results').isVisible(), true);
    await simpleSearch.press('Escape');
    assert.equal(await popup.locator('#simple-mode-banner').isVisible(), true);
    console.log('PASS Simple mode shows cross-tab results and preserves the selected mode');
    await popup.locator('#btn-mode-simple').press('ArrowRight');
    assert.equal(await popup.locator('#btn-mode-advanced').getAttribute('aria-checked'), 'true');
    assert.equal(await popup.evaluate(() => document.activeElement.id), 'btn-mode-advanced');
    const tabs = popup.locator('#tab-bar');
    assert.equal(await tabs.getAttribute('aria-orientation'), 'vertical');
    await popup.setViewportSize({ width: 320, height: 320 });
    await tabs.locator('[aria-selected="true"]').focus();
    for (const [key, name] of [
      ['ArrowDown', 'blocklists'], ['End', 'about'], ['ArrowDown', 'block'],
      ['ArrowUp', 'about'], ['Home', 'block']
    ]) {
      await popup.keyboard.press(key);
      const active = tabs.locator('[aria-selected="true"]');
      assert.equal(await active.getAttribute('data-tab'), name);
      assert.equal(await tabs.locator('[tabindex="0"]').count(), 1);
      assert.ok(await active.evaluate(button => {
        const bounds = button.getBoundingClientRect();
        const bar = button.parentElement.getBoundingClientRect();
        return button === document.activeElement && button.tabIndex === 0 &&
          bounds.top >= bar.top && bounds.bottom <= bar.bottom;
      }), 'selected sidebar tab stays focused and visible');
      assert.ok(await popup.locator('#panel-' + name).isVisible());
    }
    await popup.setViewportSize({ width: 540, height: 530 });
    console.log('PASS sidebar keyboard navigation and short viewport scrolling');
    const before = await popup.evaluate(() => StorageManager.getSettings());
    const destinations = [
      ['daily limit', 'toggle-dailyLimit'], ['block channel', 'input-channel-blocklist'],
      ['keyword', 'input-keyword-blocklist'], ['quick block', 'toggle-enableQuickBlock'],
      ['break reminder', 'toggle-softReminder'], ['focus lock', 'toggle-focusLockEnabled'],
      ['schedule', 'toggle-scheduledBlockingEnabled'], ['study', 'focus-session-card']
    ];
    for (const [query, target] of destinations) {
      await popup.locator('#tab-btn-block').click();
      // Search must reveal controls even when their destination card is collapsed.
      await popup.evaluate(() => {
        document.querySelectorAll('.focus-card-header').forEach(header => {
          header.closest('.focus-section-card').classList.add('collapsed');
          header.setAttribute('aria-expanded', 'false');
        });
      });
      await popup.locator('#input-toggle-search').fill(query);
      assert.equal(await popup.locator('#search-no-results').isVisible(), false);
      await popup.locator('.setting-search-shortcut[data-target="' + target + '"]').press('Enter');
      const expected = target === 'focus-session-card' ? '[data-focus-minutes="25"]' : '#' + target;
      assert.equal(await popup.locator(expected).isVisible(), true, query);
      assert.equal(await popup.locator(expected).evaluate(el => el === document.activeElement), true, query);
    }
    assert.deepEqual(await popup.evaluate(() => StorageManager.getSettings()), before, 'search never changes protection settings');

    await popup.locator('#tab-btn-block').click();
    for (const query of ['limit', 'channel']) {
      await popup.locator('#input-toggle-search').fill(query);
      const matchingControls = popup.locator('#setting-controls .row input.chk:visible, #setting-controls .row select:visible');
      assert.ok(await matchingControls.count() > 0, query + ' has Block matches');
      assert.ok(await popup.locator('.setting-search-shortcut:visible').count() > 0, query + ' has cross-tab matches');
      assert.equal(await matchingControls.evaluateAll(controls => {
        const shortcuts = document.getElementById('setting-search-shortcuts');
        return controls.every(control =>
          Boolean(control.compareDocumentPosition(shortcuts) & Node.DOCUMENT_POSITION_FOLLOWING)
          && control.getBoundingClientRect().bottom <= shortcuts.getBoundingClientRect().top);
      }), true, query + ': Block matches precede cross-tab shortcuts visually and in tab order');
      await popup.locator('#input-toggle-search').press('ArrowDown');
      assert.equal(await matchingControls.first().evaluate(el => el === document.activeElement), true,
        query + ': Arrow Down focuses the first Block match');
    }
    await popup.locator('#input-toggle-search').fill('daily limit');
    await popup.locator('#input-toggle-search').press('ArrowDown');
    assert.equal(await popup.locator('[data-target="toggle-dailyLimit"]').evaluate(el => el === document.activeElement), true);
    await popup.evaluate(async () => renderAll(await StorageManager.getSettings()));
    assert.equal(await popup.locator('[data-target="toggle-dailyLimit"]').evaluate(el => el === document.activeElement), true, 'storage refresh preserves keyboard focus');
    await popup.locator('#input-toggle-search').focus();
    await popup.locator('#input-toggle-search').press('Escape');
    assert.equal(await popup.locator('#setting-search-shortcuts').isVisible(), false);
    assert.equal(await popup.locator('#select-homeFeed').isVisible(), true);
    console.log('PASS cross-tab search, keyboard navigation, collapsed controls and unchanged settings');

    await popup.locator('#tab-btn-blocklists').click();
    const channelInput = popup.locator('#input-channel-blocklist');
    const settingsBeforeInvalid = await popup.evaluate(() => StorageManager.getSettings());
    for (const [index, value] of ['https://www.youtube.com/watch?v=123', 'https://youtu.be/123', 'https://youtube.com/playlist?list=123', 'https://example.com/@Creator'].entries()) {
      await channelInput.fill(value);
      if (index % 2) await popup.locator('#btn-add-channel').click();
      else await channelInput.press('Enter');
      assert.equal(await popup.locator('#channel-input-error').isVisible(), true);
      assert.equal(await channelInput.getAttribute('aria-invalid'), 'true');
      assert.equal(await channelInput.inputValue(), value, 'invalid input remains available to correct');
      assert.equal(await channelInput.evaluate(el => el === document.activeElement), true);
      assert.deepEqual(await popup.evaluate(() => StorageManager.getSettings()), settingsBeforeInvalid);
    }
    await channelInput.fill('https://www.youtube.com/@Study.Channel/videos');
    assert.equal(await popup.locator('#channel-input-error').isVisible(), false);
    assert.equal(await channelInput.getAttribute('aria-invalid'), null);
    await channelInput.press('Enter');
    await popup.waitForFunction(async () => (await StorageManager.getSettings()).channelBlocklist.includes('@study.channel'));
    await channelInput.fill('@Study.Channel');
    await channelInput.press('Enter');
    await popup.waitForFunction(() => document.getElementById('toast-message').textContent.includes('already'));
    assert.equal(await popup.evaluate(async () => (await StorageManager.getSettings()).channelBlocklist.filter(entry => entry === '@study.channel').length), 1);
    const expectToast = message => popup.waitForFunction(
      expected => document.getElementById('toast-message').textContent === expected, message, { timeout: 4000 }
    );
    await expectToast('"@study.channel" is already in the channel blocklist');
    const checkFilterSearch = async (mode, action) => {
      await popup.waitForFunction(mode => document.getElementById('btn-mode-' + mode).getAttribute('aria-checked') === 'true', mode.toLowerCase());
      for (const [query, target, heading, label] of [
        ['keyword', 'input-keyword-blocklist', 'keyword-filter-title', 'Keyword ' + mode],
        ['channel ' + mode, 'input-channel-blocklist', 'channel-filter-title', 'Channel ' + mode],
        ['quick ' + action, 'toggle-enableQuickBlock', 'quick-block-label', 'Show ' + action + ' buttons']
      ]) {
        await popup.locator('#tab-btn-block').click();
        await popup.locator('#input-toggle-search').fill(query);
        const result = popup.locator(`.setting-search-shortcut[data-target="${target}"]`);
        assert.equal(await result.locator('span').textContent({ timeout: 4000 }), label);
        await result.press('Enter');
        await popup.waitForFunction(id => document.activeElement.id === id, target, { timeout: 4000 });
        assert.equal(await popup.locator('#' + heading).textContent(), label);
        assert.equal(await popup.evaluate(async () => (await StorageManager.getSettings()).filterMode), mode.toLowerCase());
      }
    };
    await popup.locator('#btn-mode-allowlist').click();
    await checkFilterSearch('Allowlist', 'Allow');
    const dialog = popup.locator('#confirm-clear-list');
    const confirmClear = popup.locator('#btn-confirm-clear-list');
    const cancelClear = popup.locator('#btn-cancel-clear-list');
    await popup.setViewportSize({ width: 320, height: 530 });
    for (const [type, item] of [['channel', '@study.channel'], ['keyword', 'algebra']]) {
      const input = popup.locator(`#input-${type}-blocklist`);
      const add = async () => {
        await input.fill(item);
        await input.press('Enter');
      };
      await add();
      await expectToast(`Added “${item}” to the ${type} allowlist`);
      await add();
      await expectToast(`“${item}” is already in the ${type} allowlist`);
      await popup.locator(`#${type}-blocklist-chips .blocklist-chip-remove`).click();
      await expectToast(`Removed “${item}” from the ${type} allowlist`);
      await add();
      await expectToast(`Added “${item}” to the ${type} allowlist`);
      const clear = popup.locator(`#btn-clear-${type}s`);
      await clear.click();
      assert.equal(await popup.locator('#clear-list-title').textContent(), type === 'channel' ? 'Channel Allowlist (1)' : 'Keyword Allowlist (1)');
      assert.equal(await cancelClear.evaluate(el => el === document.activeElement), true);
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth));
      await cancelClear.click();
      await clear.click();
      await popup.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden', timeout: 4000 });
      await clear.click();
      await popup.mouse.click(2, 2);
      await dialog.waitFor({ state: 'hidden', timeout: 4000 });
      assert.deepEqual(await popup.evaluate(async type => (await StorageManager.getSettings())[type + 'Allowlist'], type), [item]);
      await clear.click();
      await confirmClear.click();
      await expectToast(`Cleared the ${type} allowlist`);
      assert.equal(await input.evaluate(el => el === document.activeElement), true);
    }
    await popup.setViewportSize({ width: 540, height: 530 });
    await popup.locator('#btn-mode-blocklist').click();
    await checkFilterSearch('Blocklist', 'Block');
    console.log('PASS search labels and destinations follow both filter modes without changing them');
    await popup.locator('#channel-blocklist-chips .blocklist-chip-remove').waitFor();
    await popup.locator('#btn-clear-channels').click();
    await worker.evaluate(() => StorageManager.changeList('channelBlocklist', '@another'));
    await dialog.waitFor({ state: 'hidden', timeout: 4000 });
    await popup.locator('#channel-blocklist-chips .blocklist-chip-remove').nth(1).waitFor();
    await popup.locator('#btn-clear-channels').click();
    assert.equal(await popup.locator('#clear-list-title').textContent(), 'Channel Blocklist (2)');
    await confirmClear.press('Enter');
    await popup.waitForFunction(async () => (await StorageManager.getSettings()).channelBlocklist.length === 0);
    console.log('PASS Clear all requires confirmation, cancels safely and dismisses stale list prompts');
    console.log('PASS channel and keyword allowlist notifications for add, duplicate, remove and clear');
    await popup.locator('#tab-btn-block').click();
    console.log('PASS invalid channel links never save; correction, valid channel links and duplicate handling work');

    // Discoverable for free users (or shows Beta Preview modal when Open Preview is active).
    const isPreviewOpen = await popup.evaluate(() => typeof IYT_Licensing?.isPreviewOpen === 'function' && IYT_Licensing.isPreviewOpen());
    if (isPreviewOpen) {
      assert.equal(await popup.locator('#btn-header-pro').isVisible(), false);
      await popup.locator('#tab-btn-settings').click();
      await popup.locator('#row-open-pro-modal').click();
      await popup.locator('#modal-pro-license').waitFor({ state: 'visible' });
      assert.equal(await popup.locator('#pro-member-workspace').isVisible(), true, 'Open Preview shows guardrail workspace');
      await popup.locator('#btn-close-pro-modal').click();
      await popup.locator('#modal-pro-license').waitFor({ state: 'hidden' });
      await popup.locator('#tab-btn-block').click();
    } else {
      const trialSnapshot = await popup.evaluate(async () => {
        const prev = await browser.storage.local.get('proTrial');
        await browser.storage.local.set({ proTrial: { startedAt: Date.now() - 8 * 86400000, expiresAt: Date.now() - 86400000 } });
        return prev;
      });
      const videoBaselinePreview = await popup.evaluate(() => StorageManager.getSettings());
      await popup.locator('#tab-btn-focus').click();
      await popup.evaluate(() => {
        const card=document.getElementById('btn-video-session-start').closest('.focus-section-card');
        card.classList.remove('collapsed');card.querySelector('.focus-card-header')?.setAttribute('aria-expanded','true');
      });
      await popup.locator('#btn-video-session-start').press('Enter');
      await popup.locator('#modal-pro-license').waitFor({state:'visible'});
      await popup.locator('#input-license-key').press('Escape');
      await popup.locator('#modal-pro-license').waitFor({state:'hidden'});
      await popup.evaluate(prev => browser.storage.local.set(prev), trialSnapshot);
      assert.deepEqual(await popup.evaluate(() => StorageManager.getSettings()),videoBaselinePreview,'free discovery never changes protections');
    }
    const videoBaseline=await popup.evaluate(() => StorageManager.getSettings());
    await popup.locator('#tab-btn-focus').click();
    await popup.evaluate(() => {
      const card=document.getElementById('btn-video-session-start').closest('.focus-section-card');
      card.classList.remove('collapsed');card.querySelector('.focus-card-header')?.setAttribute('aria-expanded','true');
    });
    for (const [reason,patch] of [
      ['off',{extensionEnabled:false}], ['snooze',{snoozeUntil:Date.now()+60000}],
      ['budget',{dailyLimit:{enabled:true,limitMinutes:1},stats:{...videoBaseline.stats,todayWatchSeconds:60}}],
      ['schedule',{scheduledBlocking:{enabled:true,schedules:[{id:'test',label:'Test',enabled:true,days:[new Date().getDay()],startTime:'00:00',endTime:'00:00',mode:'full'}]}}]
    ]) {
      await popup.evaluate(({baseline,patch})=>renderAll({...baseline,...patch}),{baseline:videoBaseline,patch});
      assert.equal(await popup.locator('#video-session-status').textContent(),await popup.evaluate(reason=>videoSessionReason(reason),reason));
    }
    await popup.evaluate(baseline=>{
      window.videoTestQuery=browser.tabs.query;window.videoTestSend=browser.tabs.sendMessage;
      browser.tabs.query=async()=>[{id:999,url:'https://www.youtube.com/watch?v=abcdefghijk',status:'complete'}];
      browser.tabs.sendMessage=async(_id,msg)=>msg.type==='IYT_VIDEO_INFO'?{eligible:true,videoId:'abcdefghijk',title:'Test lesson'}:null;
      renderAll(baseline);
    },videoBaseline);
    await popup.evaluate(()=>refreshVideoInfo());
    assert.equal(await popup.locator('#video-session-title').textContent(),'Test lesson');
    assert.equal(await popup.locator('#video-session-status').textContent(),await popup.evaluate(()=>t('video_session_ready')));
    const startedAt=Date.now();
    const displayedSession={token:'display-only',ownerEpoch:'display-only',phase:'watching',videoId:'abcdefghijk',title:'Test lesson',ownerTabId:999,startedAt,sessionDeadline:startedAt+86400000,completedAt:null,breakUntil:null};
    await popup.evaluate(({baseline,session})=>renderAll({...baseline,videoSession:session}),{baseline:videoBaseline,session:displayedSession});
    assert.equal(await popup.locator('#btn-video-session-start').isVisible(),false);
    assert.equal(await popup.locator('#btn-video-session-finish').isVisible(),true);
    assert.equal(await popup.locator('[data-focus-minutes="25"]').isDisabled(),true);
    displayedSession.phase='break';displayedSession.completedAt=startedAt;displayedSession.breakUntil=startedAt+300000;
    await popup.evaluate(({baseline,session})=>renderAll({...baseline,videoSession:session}),{baseline:videoBaseline,session:displayedSession});
    assert.equal(await popup.locator('#btn-video-session-finish').isVisible(),false,'no finish/skip button during break');
    await popup.evaluate(baseline=>{browser.tabs.query=videoTestQuery;browser.tabs.sendMessage=videoTestSend;renderAll(baseline);},videoBaseline);
    await popup.locator('#tab-btn-stats').click();
    assert.equal(await popup.locator('[data-i18n="stats_learning_share"]').first().textContent(),'Learning share');
    assert.equal(await popup.locator('[data-i18n="stats_busiest_hours"]').textContent(),'Busiest viewing hours');
    await popup.locator('#btn-chart-tab-hours').click();
    await popup.locator('#stats-heatmap-chart .heatmap-bar-col').first().waitFor({ state: 'attached', timeout: 5000 });
    assert.equal(await popup.locator('#btn-heatmap-schedule').isDisabled(),true,'no invented window without data');
    await popup.evaluate(async () => {
      const today = StorageManager.getTodayString();
      for (const hour of [19, 20]) {
        await IYT_Analytics.recordChannelWatch(900, '@test', 'Test', today, hour);
      }
    });
    assert.equal(await popup.evaluate(async () => (await IYT_Analytics.getHourlyDistribution()).peakWindow.startStr), '19:00');
    await popup.locator('#btn-heatmap-schedule:enabled').waitFor({ timeout: 5000 });
    const header = popup.locator('#card-focus-schedule .focus-card-header');
    const schedulesBefore = await popup.evaluate(async () => (await StorageManager.getSettings()).scheduledBlocking);
    for (const expanded of ['true', 'false']) {
      await popup.locator('#tab-btn-focus').click();
      if (await header.getAttribute('aria-expanded') !== expanded) await header.click();
      assert.equal(await header.getAttribute('aria-expanded'), expanded);
      await popup.locator('#tab-btn-stats').click();
      await popup.locator('#btn-chart-tab-hours').click();
      await popup.locator('#btn-heatmap-schedule').click({ timeout: 5000 });
      await popup.locator('#schedule-form-wrap').waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await header.getAttribute('aria-expanded'), 'true');
      assert.equal(await popup.evaluate(() => document.activeElement.id), 'schedule-input-label');
      assert.equal(await popup.locator('#schedule-input-start').inputValue(), '19:00');
      assert.equal(await popup.locator('#schedule-input-end').inputValue(), '21:00');
      assert.deepEqual(await popup.evaluate(async () => (await StorageManager.getSettings()).scheduledBlocking), schedulesBefore);
      await popup.locator('#btn-cancel-schedule').click();
    }
    console.log('PASS Set Schedule opens and prefills the form from either card state without changing saved schedules');
    await popup.locator('#tab-btn-stats').click();
    await popup.locator('#btn-chart-tab-hours').click();
    await popup.locator('#btn-heatmap-schedule:enabled').waitFor();
    await popup.locator('#btn-stats-panel-reset').click();
    await popup.locator('#btn-heatmap-schedule:disabled').waitFor({ timeout: 5000 });
    assert.equal(await popup.locator('#stats-heatmap-chart .heatmap-bar:not([hidden])').count(), 0);
    assert.equal(await popup.evaluate(async () => (await IYT_Analytics.getHourlyDistribution()).peakWindow.hasData), false);
    console.log('PASS Reset Today refreshes hourly data even with a zero budget counter');
    const playback = await popup.evaluate(async () => {
      const { stats } = await StorageManager.getSettings();
      const batch = { channelId: '@lesson', hour: 11, resetId: stats.resetId };
      await StorageManager.recordWatch(15, 'lesson', stats.lastStatsReset, batch);
      await StorageManager.recordWatch(15, 'lesson', stats.lastStatsReset, batch);
      return batch;
    });
    await popup.locator('#btn-heatmap-schedule:enabled').waitFor({ timeout: 5000 });
    const readTotals = () => popup.evaluate(async () => {
      const { usage, analytics } = await browser.storage.local.get(['usage', 'analytics']);
      const day = analytics.dailyHistory[usage.stats.lastStatsReset];
      return [usage.stats.todayWatchSeconds, day?.totalSeconds, day?.hours[11], day?.channels['@lesson']];
    });
    assert.deepEqual(await readTotals(), [15, 15, 15, 15]);
    await popup.locator('#btn-stats-panel-reset').click();
    await popup.locator('#btn-heatmap-schedule:disabled').waitFor({ timeout: 5000 });
    await popup.evaluate(async batch => {
      const { stats } = await StorageManager.getSettings();
      await StorageManager.recordWatch(15, 'late', stats.lastStatsReset, batch);
      await StorageManager.recordWatch(5, 'fresh', stats.lastStatsReset, { ...batch, resetId: stats.resetId });
    }, playback);
    assert.deepEqual(await readTotals(), [5, 5, 5, 5]);
    console.log('PASS open Stats counts retries once and rejects late playback across consecutive resets');
    const options=await context.newPage();
    await options.goto('chrome-extension://'+worker.url().split('/')[2]+'/ui/options.html');
    await options.waitForFunction(()=>typeof _s!=='undefined' && _s);
    assert.equal(await options.locator('#video-session-description').textContent(),await popup.locator('#video-session-description').textContent(),'popup/options explanation matches');
    await options.evaluate(()=>refreshVideoInfo());
    assert.equal(await options.locator('#video-session-status').textContent(),await options.evaluate(()=>videoSessionReason('options')));
    await options.close();
    await popup.locator('#tab-btn-block').click();
    console.log('PASS one-video free discovery, unavailable reasons, session/break presentation, truthful labels and options parity');

    await context.route('https://www.youtube.com/**', route => route.fulfill({
      contentType: 'text/html', body: '<html><body><ytd-app><h1>Test lesson</h1></ytd-app></body></html>'
    }));
    const youtube = await context.newPage();
    await youtube.goto('https://www.youtube.com/watch?v=fixture');
    await youtube.waitForFunction(() => document.documentElement.hasAttribute('data-iyt-ready'));
    const tab = await popup.evaluate(async () => (await browser.tabs.query({ url: 'https://www.youtube.com/*' }))[0]);
    assert.equal(await popup.evaluate(async id => (await browser.tabs.sendMessage(id, { type: 'IYT_CONNECTION_CHECK' })).ready, tab.id), true);

    // Simulate the pre-install/stale-tab condition while retaining real browser messaging elsewhere.
    await popup.evaluate(tab => {
      window.originalTabQuery = browser.tabs.query.bind(browser.tabs);
      window.originalTabSend = browser.tabs.sendMessage.bind(browser.tabs);
      browser.tabs.query = query => query.active ? Promise.resolve([tab]) : originalTabQuery(query);
      browser.tabs.sendMessage = (id, message) => message.type === 'IYT_CONNECTION_CHECK'
        ? Promise.reject(new Error('Receiving end does not exist')) : originalTabSend(id, message);
    }, tab);
    await popup.evaluate(() => checkYouTubeConnection());
    assert.equal(await popup.locator('#youtube-connection-notice').isVisible(), true);
    await popup.evaluate(() => { browser.tabs.sendMessage = originalTabSend; });
    await youtube.bringToFront();
    await youtube.reload();
    await youtube.waitForFunction(() => document.documentElement.hasAttribute('data-iyt-ready'));
    await popup.locator('#youtube-connection-notice').waitFor({ state: 'hidden' });
    await popup.evaluate(() => { browser.tabs.query = originalTabQuery; });
    console.log('PASS real content-script acknowledgement, missing receiver notice and automatic recovery on reload');

    for (const lang of ['en','ar']) for (const theme of ['light','dark']) {
      await popup.setViewportSize({ width: 320, height: 600 });
      await popup.evaluate(async ({ lang, theme }) => {
        await I18N.setLanguage(lang); localizeDOM(); applyTheme(theme);
        document.getElementById('youtube-connection-notice').hidden = false;
      }, { lang, theme });
      assert.equal(await popup.locator('#hd').evaluate(header => {
        const brand = header.querySelector('.hd-left').getBoundingClientRect();
        const controls = header.querySelector('.hd-right').getBoundingClientRect();
        return (brand.right <= controls.left || controls.right <= brand.left) &&
          [...header.querySelectorAll('.mode-pill-btn span')].every(label =>
            label.clientWidth > 0 && label.scrollWidth <= label.clientWidth);
      }), true, 'mode names fit alongside the logo at 320px');
      const query = await popup.evaluate(() => t('toggle_daily_limit'));
      await popup.locator('#input-toggle-search').fill(query);
      assert.equal(await popup.locator('[data-target="toggle-dailyLimit"]').isVisible(), true);
      assert.equal(await popup.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await popup.locator('#tab-btn-blocklists').click();
      await channelInput.fill('https://youtu.be/123');
      await channelInput.press('Enter');
      assert.equal(await popup.locator('#channel-input-error').isVisible(), true);
      assert.equal(await popup.locator('#channel-input-error').textContent(), await popup.evaluate(() => t('channel_input_invalid')));
      assert.equal(await popup.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await popup.locator('#tab-btn-focus').click();
      await popup.evaluate(()=>{
        const card=document.getElementById('btn-video-session-start').closest('.focus-section-card');
        card.classList.remove('collapsed');card.querySelector('.focus-card-header')?.setAttribute('aria-expanded','true');
      });
      assert.equal(await popup.locator('#btn-video-session-start').isVisible(),true);
      assert.equal(await popup.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'one-video card fits 320px in both directions/themes');
      await popup.locator('#tab-btn-block').click();
    }
    assert.deepEqual(errors, []);
    console.log('PASS localized search and reload notice at 320px in English/Arabic, light/dark');
  } finally { await context.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
