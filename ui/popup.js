/**
 * popup.js — Intentional YT v3
 * Restructured tabbed navigation, Focus Lock, Scheduled Blocking,
 * relocated language selector, and reset to defaults.
 */

'use strict';

var browser = globalThis.browser || globalThis.chrome;

function getMsg(key, subs, fallback) {
  if (typeof I18N !== 'undefined' && I18N.getMessage) {
    return I18N.getMessage(key, subs, fallback);
  }
  try {
    if (browser && browser.i18n && typeof browser.i18n.getMessage === 'function') {
      const msg = browser.i18n.getMessage(key, subs);
      if (msg) return msg;
    }
  } catch (e) {}
  return fallback !== undefined ? fallback : null;
}

const t = getMsg;
let dismissSettingHelp = () => {};

const VALID_APPEARANCE_PRESETS = ['default', 'paper', 'graphite', 'zen'];
const APPEARANCE_PRESET_DESCRIPTIONS = {
  default: 'Crisp neutral surface palette across popup & YouTube',
  paper: 'Warm archival stationery across popup & YouTube',
  graphite: 'Cool anodized slate across popup & YouTube',
  zen: 'Pure achromatic surface with zero color distraction'
};
let _currentIsPro = false;

function normalizeAppearancePreset(preset) {
  return VALID_APPEARANCE_PRESETS.includes(preset) ? preset : 'default';
}

function resolveEffectiveAppearance(preset, isPro = _currentIsPro) {
  const clean = normalizeAppearancePreset(preset);
  return (isPro || clean === 'default') ? clean : 'default';
}

function applyTheme(themeMode, appearancePreset = (_s?.appearancePreset || 'default')) {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const mode = themeMode || 'auto';
  if (mode === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else if (mode === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }

  const effectivePreset = resolveEffectiveAppearance(appearancePreset);
  if (effectivePreset === 'default') {
    document.documentElement.removeAttribute('data-appearance');
  } else {
    document.documentElement.setAttribute('data-appearance', effectivePreset);
  }
}

function renderAppearancePresets(preset = (_s?.appearancePreset || 'default'), isPro = _currentIsPro) {
  const group = $('appearance-presets-group');
  const activePreset = resolveEffectiveAppearance(preset, isPro);
  if (group) {
    group.querySelectorAll('.appearance-chip').forEach(chip => {
      const chipPreset = chip.getAttribute('data-preset') || 'default';
      const isSelected = chipPreset === activePreset;
      const isLocked = !isPro && chipPreset !== 'default';
      chip.classList.toggle('is-selected', isSelected);
      chip.setAttribute('aria-checked', String(isSelected));
      chip.classList.toggle('is-locked', isLocked);
      chip.setAttribute('aria-disabled', String(isLocked));
    });
  }
  const descEl = $('appearance-preset-desc');
  if (descEl) {
    descEl.textContent = APPEARANCE_PRESET_DESCRIPTIONS[activePreset] || APPEARANCE_PRESET_DESCRIPTIONS.default;
  }
}

function syncProAppearance(isPro) {
  _currentIsPro = Boolean(isPro);
  const preset = (typeof _s !== 'undefined' && _s?.appearancePreset) ? _s.appearancePreset : 'default';
  const mode = (typeof _s !== 'undefined' && _s?.themeMode) ? _s.themeMode : 'auto';
  renderAppearancePresets(preset, _currentIsPro);
  applyTheme(mode, preset);
}

function localizeDOM() {
  dismissSettingHelp();
  const dir = (typeof I18N !== 'undefined' && I18N.getDirection)
    ? I18N.getDirection()
    : (getMsg('@@bidi_dir') || 'ltr');
  document.documentElement.setAttribute('dir', dir);

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const arg = el.getAttribute('data-i18n-arg');
    const msg = arg ? getMsg(key, [arg]) : getMsg(key);
    if (msg) el.textContent = msg;
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const msg = getMsg(key);
    if (msg) el.setAttribute('placeholder', msg);
  });

  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    const key = el.getAttribute('data-i18n-aria');
    const msg = getMsg(key);
    if (msg) el.setAttribute('aria-label', msg);
  });

  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    const msg = getMsg(key);
    if (msg) el.setAttribute('title', msg);
  });
}

const TOGGLES = [
  'extensionEnabled',
  'blockHomeFeed', 'blockChannelHome', 'limitHomeFeed', 'blockSidebar', 'blockRecommended',
  'blockLiveChat', 'blockPlaylist', 'blockEndScreens',
  'blockComments',
  'blockMixPlaylists', 'blockMerch',
  'blockVideoInfo', 'blockVideoButtons', 'blockChannelInfo', 'blockVideoDescription',
  'blockIrrelevantSearchResults',
  'blockExploreAndTrending', 'blockShorts',
  'redirectShorts',
  'blockSubscriptionsFeed', 'disableAutoplay', 'disableHoverPreviews', 'fullWindowPlayer',
  'grayscaleMode',
  'enableQuickBlock',
];

const TOGGLE_LABELS = {
  extensionEnabled: 'toggle_extension_enabled',
  blockHomeFeed: 'toggle_block_home_feed',
  blockChannelHome: 'toggle_block_channel_home',
  limitHomeFeed: 'toggle_limit_home_feed',
  blockSidebar: 'toggle_block_sidebar',
  blockRecommended: 'toggle_block_recommended',
  blockLiveChat: 'toggle_block_live_chat',
  blockPlaylist: 'toggle_block_playlist',
  blockEndScreens: 'toggle_block_endscreens',
  blockComments: 'toggle_block_comments',
  blockMixPlaylists: 'toggle_block_mix_playlists',
  blockMerch: 'toggle_block_merch',
  blockVideoInfo: 'toggle_block_video_info',
  blockVideoButtons: 'toggle_block_video_buttons',
  blockChannelInfo: 'toggle_block_channel_info',
  blockVideoDescription: 'toggle_block_video_description',
  blockIrrelevantSearchResults: 'toggle_block_irrelevant_search',
  blockExploreAndTrending: 'toggle_block_explore_trending',
  blockShorts: 'toggle_block_shorts',
  redirectShorts: 'toggle_redirect_shorts',
  blockSubscriptionsFeed: 'toggle_block_subscriptions',
  disableAutoplay: 'toggle_disable_autoplay',
  disableHoverPreviews: 'toggle_disable_hover_previews',
  fullWindowPlayer: 'toggle_full_window_player',
  hideThumbnails: 'toggle_hide_thumbnails',
  neutralThumbnails: 'toggle_neutral_thumbnails',
  grayscaleMode: 'toggle_grayscale_mode',
  enableQuickBlock: 'filters_quick_block_title',
  softReminder: 'toggle_soft_reminder',
  dailyLimit: 'toggle_daily_limit',
  focusLock: 'toggle_focus_lock',
  scheduledBlocking: 'toggle_scheduled_blocking'
};

const SECTION_TOGGLES = {
  "feed": [
    "blockSubscriptionsFeed",
    "blockExploreAndTrending",
    "blockChannelHome",
    "blockIrrelevantSearchResults",
    "blockMixPlaylists",
    "disableHoverPreviews"
  ],
  "video": [
    "disableAutoplay",
    "blockComments",
    "blockEndScreens",
    "blockLiveChat",
    "blockMerch",
    "blockPlaylist",
    "blockVideoInfo",
    "blockVideoButtons",
    "blockChannelInfo",
    "blockVideoDescription"
  ],
  "interface": [
    "thumbnails",
    "blockSidebar",
    "grayscaleMode"
  ]
};

function getPresetLabel(name) {
  // Older cooldowns can still reference presets removed from the picker.
  if (name === 'study') return 'Study';
  const key = name === 'antiShorts' ? 'preset_anti_shorts' : 'preset_' + name;
  return t(key, undefined, name);
}

let _s = null;
let _softCustomMode = false;
let _dailyCustomMode = false;
let _activeTab = 'block';
let _uiMode = 'simple';
let _bannerInterval = null;
let _pendingVerificationCallback = null;

const $ = id => document.getElementById(id);

function getSettingFriendlyName(settingKey) {
  if (settingKey === 'homeFeed') return t('home_feed_label');
  if (settingKey === 'homeRedirect') return t('home_redirect_label') || 'Homepage Redirect';
  if (TOGGLE_LABELS[settingKey]) {
    return t(TOGGLE_LABELS[settingKey]) || settingKey;
  }
  if (settingKey.startsWith('preset:')) {
    const pName = settingKey.split(':')[1];
    const pLabel = getPresetLabel(pName);
    return `${t('presets_title') || 'Preset'}: ${pLabel}`;
  }
  if (settingKey === 'dailyLimit.enabled' || settingKey === 'dailyLimit') {
    return t('toggle_daily_limit') || 'Daily Limit';
  }
  if (settingKey === 'softReminder.enabled' || settingKey === 'softReminder') {
    return t('toggle_soft_reminder') || 'Soft Reminder';
  }
  if (settingKey === 'focusLock.enabled' || settingKey === 'focusLock') {
    return t('toggle_focus_lock') || 'Focus Lock';
  }
  if (settingKey === 'scheduledBlocking.enabled' || settingKey === 'scheduledBlocking') {
    return t('toggle_scheduled_blocking') || 'Scheduled Blocking';
  }
  if (settingKey.startsWith('schedule.toggle:')) {
    const id = settingKey.split(':')[1];
    const sched = _s?.scheduledBlocking?.schedules?.find(x => x.id === id);
    return `${sched?.label || 'Schedule'} (${t('status_paused') || 'Pause'})`;
  }
  if (settingKey.startsWith('schedule.delete:')) {
    const id = settingKey.split(':')[1];
    const sched = _s?.scheduledBlocking?.schedules?.find(x => x.id === id);
    return `${t('schedule_card_delete') || 'Delete'} ${sched?.label || 'Schedule'}`;
  }
  if (settingKey === 'resetStats' || settingKey === 'stats') return t('stats_button_reset') || 'Reset watch time';
  if (settingKey === 'exemptStudyChannels') return 'Exempt Study channels from daily limit';
  if (settingKey === 'leisureLimitMinutes') return 'Leisure / Untagged watch cap';
  if (settingKey === 'intentGate.scope') return 'Intent Gate scope';
  if (settingKey === 'focusEnd' || settingKey === 'focusSessionUntil') return t('focus_session_end');
  if (settingKey.startsWith('schedule')) return t('toggle_scheduled_blocking') || 'Scheduled Blocking';
  if (settingKey === 'resetDefaults' || settingKey === 'reset') {
    return t('btn_reset_defaults') || 'Reset Settings';
  }
  if (settingKey === 'importSettings' || settingKey === 'import') {
    return t('btn_import_settings') || 'Import Settings';
  }
  return settingKey;
}

function fmtTime(secs) {
  secs = Math.floor(secs);
  if (!secs || secs <= 0) return t('time_fmt_zero_min') || '0 min';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return t('time_fmt_hours_minutes', [String(h), String(m)]) || `${h}h ${m}m`;
  if (m > 0) return t('time_fmt_minutes', [String(m)]) || `${m} min`;
  return t('time_fmt_seconds', [String(s)]) || `${s}s`;
}

function fmtMmSs(totalSecs) {
  if (totalSecs <= 0) return '00:00';
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

async function hashPin(pin) {
  const enc = new TextEncoder().encode(pin);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* Onboarding, presets & card badges extracted to ui/popup-onboarding.js */

/* ── In-Popup Toggle Quick Search ──────────────────────── */

const SEARCH_ALIASES = {
  limitHomeFeed: 'limit home feed doomscroll anti-doomscroll scroll infinite',
  blockHomeFeed: 'home feed recommendations homepage algorithmic feed',
  blockChannelHome: 'channel featured trailer tabs creator home page',
  homeRedirect: 'homepage redirect subscriptions watch later history destination auto redirect',
  blockSubscriptionsFeed: 'subscriptions subs feed channels subscribed subscription',
  blockShorts: 'shorts reel reels tiktok vertical videos supported feeds',
  redirectShorts: 'redirect shorts normal player standard view',
  fullWindowPlayer: 'cinema theater full window player wide borderless classroom expand size screen',
  blockEndScreens: 'end screen videowall next watch grid recommendations creator cards annotations popups notes',
  blockLiveChat: 'live chat stream chat replay',
  blockPlaylist: 'playlist panel playlist queue',
  disableAutoplay: 'disable autoplay next video auto play',
  blockComments: 'comments replies discussion community',
  blockSidebar: 'sidebar guide drawer navigation menu left panel',
  blockRecommended: 'recommended sidebar up next related suggestions related videos',
  blockExploreAndTrending: 'explore trending popular destination fire',
  blockIrrelevantSearchResults: 'search shelves for you people also watched searches related',
  blockMerch: 'merch offers shopping products merchandise',
  blockMixPlaylists: 'mix playlists mixes radio endless mix',
  blockVideoInfo: 'video info title view count publish date metadata',
  blockVideoButtons: 'like dislike share download clip save thanks buttons actions',
  blockChannelInfo: 'channel name subscribe button subscriber count creator',
  blockVideoDescription: 'description expander details show more text notes',
  thumbnails: 'hide hidden original neutral thumbnails preview images blur picture frame middle static clean clickbait anti-clickbait declickbait hq2',
  grayscaleMode: 'grayscale black and white b&w monochrome desaturate'
};

let _searchPrevCollapsed = null;
let _searchPrevBelowVideoOpen = null;
let _focusTickerInterval = null;

// Reuse the translated control labels so search follows the selected language.
const SEARCH_DESTINATIONS = [
  { tab: 'blocklists', target: 'input-channel-blocklist', filter: 'channel', aliases: 'channel channels creator handle url filter' },
  { tab: 'blocklists', target: 'input-keyword-blocklist', filter: 'keyword', aliases: 'keyword keywords words title description descriptions snippet topic filter' },
  { tab: 'blocklists', target: 'toggle-enableQuickBlock', filter: 'quick', aliases: 'quick buttons channel' },
  { tab: 'focus', target: 'toggle-intentGateEnabled', label: 'toggle_intent_gate', aliases: 'intent gate mindful pause breathe goal autopilot pro check' },
  { tab: 'focus', target: 'toggle-dailyLimit', label: 'toggle_daily_limit', aliases: 'daily limit timer time watch budget minutes stop' },
  { tab: 'focus', target: 'toggle-softReminder', label: 'toggle_soft_reminder', aliases: 'break reminder reminders time interval' },
  { tab: 'focus', target: 'toggle-focusLockEnabled', label: 'toggle_focus_lock', aliases: 'focus lock pin password cooldown unlock protect settings' },
  { tab: 'focus', target: 'toggle-scheduledBlockingEnabled', label: 'toggle_scheduled_blocking', aliases: 'schedule scheduled blocking hours days strict' },
  { tab: 'focus', target: 'focus-session-card', label: 'focus_session_title', aliases: 'focus session study 15 25 45 60 minutes custom', selector: '[data-focus-minutes="25"]:enabled' }
];

function renderSearchShortcuts(queryTerms) {
  const container = $('setting-search-shortcuts');
  if (!container) return 0;
  const focusedTarget = container.contains(document.activeElement) ? document.activeElement.dataset.target : null;
  container.replaceChildren();
  if (queryTerms.length) {
    for (const destination of SEARCH_DESTINATIONS) {
      const label = destination.filter ? filterControlLabel(destination.filter) : t(destination.label) || '';
      const tabLabel = t('tab_' + destination.tab) || destination.tab;
      const mode = destination.filter ? (_s?.filterMode === 'allowlist' ? 'allowlist' : 'blocklist') : '';
      const terms = [label, tabLabel, destination.aliases, mode].join(' ').toLowerCase();
      if (!queryTerms.every(term => terms.includes(term))) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'setting-search-shortcut';
      button.dataset.target = destination.target;
      const name = document.createElement('span');
      name.textContent = label;
      const location = document.createElement('small');
      location.textContent = tabLabel;
      button.append(name, location);
      button.addEventListener('click', async () => {
        const input = $('input-toggle-search');
        if (input) input.value = '';
        filterToggles('');
        await switchTab(destination.tab);
        const target = (destination.selector && document.querySelector(destination.selector)) || $(destination.target);
        if (!target) return;
        const card = target.closest('.focus-section-card');
        if (card?.classList.contains('collapsed')) {
          card.classList.remove('collapsed');
          card.querySelector('.focus-card-header')?.setAttribute('aria-expanded', 'true');
          await saveFocusCardState();
        }
        target.scrollIntoView({ block: 'center' });
        target.focus({ preventScroll: true });
      });
      container.append(button);
    }
  }
  container.hidden = !container.childElementCount;
  if (focusedTarget) {
    [...container.children].find(button => button.dataset.target === focusedTarget)?.focus({ preventScroll: true });
  }
  return container.childElementCount;
}

function filterToggles(query) {
  const q = (query || '').trim().toLowerCase();
  const clearBtn = $('btn-clear-search');
  const noResultsEl = $('search-no-results');
  const detailedHeader = document.querySelector('.detailed-header');

  if (clearBtn) clearBtn.style.display = q ? 'flex' : 'none';
  document.body?.classList?.toggle('is-searching', Boolean(q));

  if (!q) {
    renderSearchShortcuts([]);
    if (noResultsEl) noResultsEl.style.display = 'none';
    if (detailedHeader) {
      detailedHeader.style.display = 'flex';
      detailedHeader.classList.remove('search-match');
    }

    for (const sec of ACCORDION_SECTIONS) {
      const secEl = $(`sec-${sec}`);
      if (secEl) {
        secEl.style.display = '';
        secEl.classList.remove('search-match');
        if (_searchPrevCollapsed && _searchPrevCollapsed[sec] !== undefined) {
          const btn = secEl.querySelector('.sh-btn');
          secEl.classList.toggle('collapsed', _searchPrevCollapsed[sec]);
          btn?.setAttribute('aria-expanded', _searchPrevCollapsed[sec] ? 'false' : 'true');
        }
      }
      const body = $(`sec-${sec}-body`);
      if (body) {
        body.querySelectorAll('.row').forEach(row => {
          row.style.display = '';
          row.classList.remove('search-match');
        });
      }
    }

    const belowVideo = $('below-video-controls');
    if (belowVideo) {
      belowVideo.style.display = '';
      belowVideo.classList.remove('search-match');
      if (_searchPrevBelowVideoOpen !== null) belowVideo.open = _searchPrevBelowVideoOpen;
    }
    _searchPrevBelowVideoOpen = null;

    const common = $('common-controls');
    if (common) {
      common.style.display = '';
      common.querySelectorAll('.row').forEach(row => {
        row.style.display = '';
        row.classList.remove('search-match');
      });
    }
    _searchPrevCollapsed = null;
    renderSubRows();
    updateAccordionBadges(_s);
    return;
  }

  // Save previous collapsed state on first keystroke
  if (!_searchPrevCollapsed) {
    _searchPrevCollapsed = {};
    const belowVideo = $('below-video-controls');
    _searchPrevBelowVideoOpen = belowVideo ? belowVideo.open : false;
    for (const sec of ACCORDION_SECTIONS) {
      const secEl = $(`sec-${sec}`);
      if (secEl) {
        _searchPrevCollapsed[sec] = secEl.classList.contains('collapsed');
      }
    }
  }

  const queryTerms = q.split(/\s+/).filter(Boolean);
  let totalMatches = renderSearchShortcuts(queryTerms);

  let categoryMatches = 0;
  for (const sec of ['common', ...ACCORDION_SECTIONS]) {
    const secEl = sec === 'common' ? $('common-controls') : $(`sec-${sec}`);
    const body = sec === 'common' ? secEl : $(`sec-${sec}-body`);
    if (!secEl || !body) continue;

    let secMatches = 0;
    const belowVideo = body.querySelector('#below-video-controls');
    let belowMatches = 0;
    for (const row of body.querySelectorAll('.row')) {
      const key = row.dataset.setting || row.querySelector('input.chk')?.id?.replace(/^toggle-/, '') || '';
      const aliases = key === 'homeFeed'
        ? SEARCH_ALIASES.blockHomeFeed + ' ' + SEARCH_ALIASES.limitHomeFeed
        : SEARCH_ALIASES[key] || '';
      const group = row.closest('.setting-group');
      const context = group ? group.querySelector('summary').textContent + ' video info panel metadata ' : '';
      const combined = (row.textContent + ' ' + aliases + ' ' + context).toLowerCase();
      const matches = queryTerms.every(term => combined.includes(term));
      row.style.display = matches ? '' : 'none';
      row.classList.toggle('search-match', matches);
      if (matches) {
        secMatches++;
        totalMatches++;
        if (sec !== 'common') categoryMatches++;
        if (group) belowMatches++;
      }
    }
    if (belowVideo) {
      belowVideo.style.display = belowMatches ? '' : 'none';
      belowVideo.classList.toggle('search-match', belowMatches > 0);
      if (belowMatches) belowVideo.open = true;
    }

    if (secMatches > 0) {
      secEl.style.display = '';
      secEl.classList.add('search-match');
      secEl.classList.remove('collapsed');
      const btn = secEl.querySelector('.sh-btn');
      btn?.setAttribute('aria-expanded', 'true');
    } else {
      secEl.style.display = 'none';
      secEl.classList.remove('search-match');
    }
  }

  if (noResultsEl) noResultsEl.style.display = totalMatches === 0 ? 'flex' : 'none';
  if (detailedHeader) {
    detailedHeader.style.display = categoryMatches === 0 ? 'none' : 'flex';
    detailedHeader.classList.toggle('search-match', categoryMatches > 0);
  }
}

/* ── Simple vs Advanced Mode ─────────────────────────── */

function applyUIMode(mode) {
  _uiMode = mode === 'advanced' ? 'advanced' : 'simple';
  const isSimple = _uiMode === 'simple';
  document.body.classList.toggle('mode-simple', isSimple);
  document.body.classList.toggle('mode-advanced', !isSimple);

  const btnSimple = $('btn-mode-simple');
  const btnAdvanced = $('btn-mode-advanced');
  if (btnSimple) {
    btnSimple.classList.toggle('active', isSimple);
    btnSimple.setAttribute('aria-checked', isSimple ? 'true' : 'false');
    btnSimple.tabIndex = isSimple ? 0 : -1;
  }
  if (btnAdvanced) {
    btnAdvanced.classList.toggle('active', !isSimple);
    btnAdvanced.setAttribute('aria-checked', !isSimple ? 'true' : 'false');
    btnAdvanced.tabIndex = isSimple ? -1 : 0;
  }
}

/* ── Tab Management ──────────────────────────────────── */

const RENDERABLE_TABS = ['block', 'blocklists', 'focus', 'stats', 'settings'];
const _dirtyTabs = new Set(RENDERABLE_TABS);

function markAllTabsDirty() {
  for (const tab of RENDERABLE_TABS) _dirtyTabs.add(tab);
}

function applyActiveTabDOM(tabName) {
  _activeTab = tabName;
  document.querySelectorAll('#tab-bar .tab-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-tab') === tabName;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    btn.tabIndex = isActive ? 0 : -1;
    if (isActive) btn.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  });

  document.querySelectorAll('#scroll .tab-panel').forEach(panel => {
    const isActive = panel.id === `panel-${tabName}`;
    panel.classList.toggle('active', isActive);
  });
}

function flushTabRender(tabName, s = _s) {
  if (!s) return;
  if (!_dirtyTabs.has(tabName)) return;
  _dirtyTabs.delete(tabName);
  if (tabName === 'block') renderBlockTab(s);
  else if (tabName === 'blocklists') renderBlocklistsTab(s);
  else if (tabName === 'focus') renderFocusTab(s);
  else if (tabName === 'stats') renderStatsPanel(s);
  else if (tabName === 'settings') renderSettingsTab(s);
}

async function switchTab(tabName, { persist = true } = {}) {
  const validPanel = $(`panel-${tabName}`);
  const target = validPanel ? tabName : 'block';
  applyActiveTabDOM(target);
  if (_s) flushTabRender(target, _s);

  if (persist) {
    try {
      await browser.storage.local.set({ activeTab: target });
    } catch (err) {
      console.warn('[IYT] Failed to save activeTab:', err);
    }
  }
}

let _toastTimeout = null;
function showToast(message, durationMs = 3200, position = 'bottom') {
  const toast = $('iyt-toast');
  const msgEl = $('toast-message');
  if (!toast || !msgEl) return;

  msgEl.textContent = message;
  toast.classList.toggle('toast-top', position === 'top');
  toast.classList.remove('toast-hide');
  toast.style.display = 'flex';

  // Force reflow for CSS transition
  void toast.offsetWidth;
  toast.classList.add('toast-show');

  if (_toastTimeout) clearTimeout(_toastTimeout);
  _toastTimeout = setTimeout(() => {
    toast.classList.remove('toast-show');
    toast.classList.add('toast-hide');
    _toastTimeout = setTimeout(() => {
      toast.style.display = 'none';
      toast.classList.remove('toast-hide');
    }, 220);
  }, durationMs);
}

/* ── Focus Lock Mechanics ────────────────────────────── */

function isFocusLockActive() {
  if (typeof IYT_Policy !== 'undefined' && typeof IYT_Policy._focusLockActive === 'function') {
    return IYT_Policy._focusLockActive(_s, _currentIsPro);
  }
  return !!(_s && _s.focusLock && _s.focusLock.enabled && _s.focusLock.pin);
}

function friendlyCommandLabel(command) {
  if (!command) return getSettingFriendlyName('focusLock');
  if (command.op === 'clearList') {
    const type = command.key.startsWith('channel') ? 'channel' : 'keyword';
    const list = command.key.endsWith('Allowlist') ? 'allowlist' : 'blocklist';
    return t('btn_clear_all') + ' · ' + t(`section_${type}_${list}`);
  }
  if (command.updates && Object.keys(command.updates).length === 2
      && 'hideThumbnails' in command.updates && 'neutralThumbnails' in command.updates) {
    return t('thumbnail_label');
  }
  if (command.updates && Object.keys(command.updates).length === 2
      && 'blockHomeFeed' in command.updates && 'limitHomeFeed' in command.updates) {
    return getSettingFriendlyName('homeFeed');
  }
  if (command.op === 'preset') return getSettingFriendlyName('preset:' + command.name);
  if (command.parentKey) return getSettingFriendlyName(command.parentKey);
  return getSettingFriendlyName(Object.keys(command.updates || {})[0] || command.op);
}

function showPinModal(type, settingLabel = '', options = {}) {
  if (type === 'setup') {
    $('input-setup-pin').value = '';
    $('input-setup-pin-confirm').value = '';
    $('setup-pin-error').style.display = 'none';
    $('modal-pin-setup').style.display = 'flex';
    setTimeout(() => $('input-setup-pin').focus(), 50);
  } else if (type === 'verify') {
    const lock = _s?.focusLock || {};
    const rawUnlockType = lock.unlockType || 'pin';
    const unlockType = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.effectiveUnlockType === 'function'
      ? IYT_Policy.effectiveUnlockType(_s, _currentIsPro)
      : rawUnlockType;
    const requiresPin = unlockType !== 'phrase';
    const requiresPhrase = unlockType === 'phrase' || unlockType === 'both';

    $('input-verify-pin').value = '';
    $('verify-pin-error').style.display = 'none';
    const targetWrap = $('verify-target-wrap');
    const targetName = $('verify-target-name');
    if (targetWrap && targetName) {
      if (settingLabel) {
        targetName.textContent = settingLabel;
        targetWrap.style.display = 'inline-flex';
      } else {
        targetWrap.style.display = 'none';
      }
    }

    const replaceBanner = $('verify-replace-banner');
    const replacingLabel = options?.replacingLabel || '';
    if (replaceBanner) {
      if (replacingLabel) {
        const cooldownMin = lock.cooldownMinutes || 10;
        replaceBanner.textContent = `A cooldown for “${replacingLabel}” is currently active. Submitting will cancel it and start a fresh ${cooldownMin}-minute cooldown for “${settingLabel || 'this change'}”.`;
        replaceBanner.style.display = 'block';
      } else {
        replaceBanner.style.display = 'none';
      }
    }

    const promptTextEl = $('verify-prompt-text');
    if (promptTextEl) {
      promptTextEl.textContent = (requiresPhrase && !requiresPin)
        ? 'Type your commitment phrase to begin the cooldown delay:'
        : (t('focus_lock_verify_prompt') || 'Enter your 4-digit PIN to begin the cooldown delay:');
    }

    const pinSection = $('verify-pin-section');
    if (pinSection) pinSection.style.display = requiresPin ? 'block' : 'none';

    const phraseSection = $('verify-phrase-section');
    if (phraseSection) {
      phraseSection.style.display = requiresPhrase ? 'block' : 'none';
      if (requiresPhrase) {
        const expected = StorageManager.getFrictionPhrase(lock);
        const targetEl = $('verify-phrase-target');
        const phraseInput = $('input-verify-phrase');
        const counterEl = $('verify-phrase-counter');
        const pasteWarn = $('verify-phrase-paste-warn');
        if (targetEl) targetEl.textContent = `“${expected}”`;
        if (phraseInput) {
          phraseInput.value = '';
          phraseInput.classList.remove('is-error', 'is-matched');
        }
        if (counterEl) counterEl.textContent = `0 / ${expected.length}`;
        if (pasteWarn) pasteWarn.style.display = 'none';
      }
    }

    const submitBtn = $('btn-submit-verify-pin');
    if (submitBtn) {
      submitBtn.textContent = replacingLabel
        ? 'Replace & Start Cooldown'
        : (t('focus_lock_btn_submit_pin') || 'Start Cooldown');
      submitBtn.disabled = requiresPhrase;
    }

    $('modal-pin-verify').style.display = 'flex';
    setTimeout(() => {
      if (requiresPin) $('input-verify-pin')?.focus();
      else if (requiresPhrase) $('input-verify-phrase')?.focus();
    }, 50);
  }
}

function hidePinModals() {
  $('modal-pin-setup').style.display = 'none';
  $('modal-pin-verify').style.display = 'none';
  _pendingVerificationCallback = null;
}

function promptForPinVerification(onSuccess, settingLabel = '', options = {}) {
  _pendingVerificationCallback = onSuccess;
  showPinModal('verify', settingLabel, options);
}

/**
 * Intercept a setting change if Focus Lock is active.
 * If Focus Lock is enabled:
 * - Prompts for PIN.
 * - On success, writes to focusLock.pendingUnlock and starts cooldown.
 * - If not enabled, executes directCallback immediately.
 */
async function interceptSettingChange(settingKey, targetValue, revertFn, directCallback) {
  // Authorization is enforced by the background for every mutation, not by individual controls.
  return directCallback();
}

StorageManager.onProtectedChange = async command => {
  const fresh = await StorageManager.getSettings();
  renderAll(fresh);
  const effectiveType = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.effectiveUnlockType === 'function'
    ? IYT_Policy.effectiveUnlockType(fresh, _currentIsPro)
    : fresh.focusLock?.unlockType;
  const hasStrictRestriction = effectiveType === 'strict' && (
    (fresh.focusSessionUntil && fresh.focusSessionUntil > Date.now()) ||
    (typeof IYT_Policy !== 'undefined' && IYT_Policy.schedules(fresh, new Date(), _currentIsPro).length > 0) ||
    (fresh.dailyLimit?.enabled && fresh.stats?.todayWatchSeconds >= IYT_Policy.effectiveLimitMinutes(fresh, _currentIsPro) * 60)
  );

  if (hasStrictRestriction) {
    showToast('🔒 Strict Commitment is active: Early unlocking is strictly disabled until your session finishes.');
  } else {
    const label = friendlyCommandLabel(command);
    const pendingCmd = fresh.focusLock?.pendingUnlock?.command;
    const replacingLabel = pendingCmd ? friendlyCommandLabel(pendingCmd) : '';
    promptForPinVerification(async auth => {
      try {
        const payload = replacingLabel ? { ...auth, replacePending: true } : auth;
        const updated = await StorageManager.queueUnlock(command, payload);
        renderAll(updated);
        showToast(t('focus_lock_banner_unlocking', [label]) || label);
      } catch (error) { showToast(error.message); }
    }, label, { replacingLabel });
  }
  const error = new Error('Change deferred until PIN verification and cooldown.');
  error.code = 'IYT_DEFERRED';
  throw error; // Stop optimistic UI and dependent writes in the initiating handler.
};
window.addEventListener('unhandledrejection', event => {
  event.preventDefault();
  if (/Extension context invalidated/i.test(event.reason?.message || '')) {
    showToast('Extension updated. Close and reopen this popup, then refresh YouTube.');
    return;
  }
  if (event.reason?.code !== 'IYT_DEFERRED') showToast(event.reason?.message || 'Could not save settings');
  StorageManager.getSettings().then(renderAll).catch(console.error);
});

function renderPendingUnlockBanner() {
  const banner = $('focus-lock-banner');
  const pending = _s?.focusLock?.pendingUnlock;

  if (!pending) {
    banner.style.display = 'none';
    if (_bannerInterval) {
      clearInterval(_bannerInterval);
      _bannerInterval = null;
    }
    return;
  }

  banner.style.display = 'flex';
  const friendlyLabel = friendlyCommandLabel(pending.command);
  $('focus-banner-setting').textContent = t('focus_lock_banner_unlocking', [friendlyLabel]) || `Unlocking: ${friendlyLabel}`;

  function updateTimer() {
    const remMs = (_s?.focusLock?.pendingUnlock?.unlocksAt ?? pending.unlocksAt) - Date.now();
    const remSecs = Math.max(0, Math.ceil(remMs / 1000));
    $('focus-banner-timer').textContent = fmtMmSs(remSecs);

    if (remSecs <= 0) {
      if (_bannerInterval) {
        clearInterval(_bannerInterval);
        _bannerInterval = null;
      }
      StorageManager.getSettings().then(renderAll).catch(console.error);
    }
  }

  updateTimer();
  if (!_bannerInterval && pending.unlocksAt > Date.now()) {
    _bannerInterval = setInterval(updateTimer, 1000);
  }
}

/* Scheduled blocking UI extracted to ui/popup-schedules.js */

/* ── Channel & Keyword Blocklists Rendering & Actions ── */

const KEYWORD_PACKS = {
  spoilers: ['spoiler', 'spoilers', 'ending explained', 'leaked', 'post credit', 'plot twist'],
  drama: ['drama', 'react', 'reaction', 'exposed', 'beef', 'canceled', 'controversy'],
  news: ['breaking news', 'politics', 'election', 'debate', 'podcast clips', 'commentary'],
  viral: ['tiktok', 'compilation', 'prank', 'clickbait', 'gone wrong', 'challenge']
};

function updateKeywordPacksUI(list = []) {
  const wrap = $('keyword-starter-packs');
  if (!wrap) return;
  const isAllow = _s?.filterMode === 'allowlist';
  wrap.style.display = isAllow ? 'none' : 'flex';
  const normalized = new Set((Array.isArray(list) ? list : []).map(x => String(x).trim().toLowerCase()));
  document.querySelectorAll('.keyword-pack-chip').forEach(btn => {
    const pack = KEYWORD_PACKS[btn.dataset.pack];
    const allAdded = Boolean(pack && pack.every(kw => normalized.has(kw)));
    btn.classList.toggle('is-added', allAdded);
    btn.setAttribute('aria-pressed', allAdded ? 'true' : 'false');
  });
}

async function applyKeywordPack(packKey) {
  const words = KEYWORD_PACKS[packKey];
  if (!words || _s?.filterMode === 'allowlist') return;
  const current = Array.isArray(_s?.keywordBlocklist) ? [..._s.keywordBlocklist] : [];
  const existing = new Set(current.map(x => String(x).trim().toLowerCase()));
  const toAdd = words.filter(w => !existing.has(w));
  if (toAdd.length === 0) {
    showToast('All keywords from this pack are already in your blocklist');
    return;
  }
  const nextList = [...current, ...toAdd];
  const updated = await StorageManager.updateSetting('keywordBlocklist', nextList);
  if (updated) _s = updated;
  else if (_s) _s.keywordBlocklist = nextList;
  broadcastSettingsToTabs(_s);
  renderBlocklist('keyword', _s.keywordBlocklist);
  showToast(`Added ${toAdd.length} keywords to your blocklist`, 3200, 'top');
}

function getListSettingKey(type) {
  const isAllow = _s?.filterMode === 'allowlist';
  if (type === 'channel') return isAllow ? 'channelAllowlist' : 'channelBlocklist';
  return isAllow ? 'keywordAllowlist' : 'keywordBlocklist';
}

function listToastMessage(settingKey, action, item) {
  const type = settingKey.startsWith('channel') ? 'channel' : 'keyword';
  const list = settingKey.endsWith('Allowlist') ? `allowlist_${type}` : type;
  return t(`toast_${list}_${action}`, item === undefined ? undefined : [item]);
}

function renderBlocklist(type, items) {
  const chipsList = $(`${type}-blocklist-chips`);
  const emptyState = $(`${type}-blocklist-empty`);
  const badge = $(`badge-${type}-count`);
  const clearBtn = $(`btn-clear-${type}s`);
  if (!chipsList || !emptyState) return;

  const currentKey = getListSettingKey(type);
  const list = Array.isArray(items) ? items : (_s?.[currentKey] || []);
  if (type === 'keyword') updateKeywordPacksUI(list);

  if (badge) {
    badge.textContent = String(list.length);
    badge.style.display = list.length > 0 ? 'inline-flex' : 'none';
  }

  if (clearBtn) {
    clearBtn.style.display = list.length > 0 ? 'inline-block' : 'none';
  }

  if (list.length === 0) {
    chipsList.style.display = 'none';
    chipsList.innerHTML = '';
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';
  chipsList.style.display = 'flex';
  chipsList.innerHTML = '';

  list.forEach(item => {
    const chip = document.createElement('div');
    chip.className = 'blocklist-chip';

    const textSpan = document.createElement('span');
    textSpan.className = 'blocklist-chip-text';
    textSpan.textContent = item;
    textSpan.title = item;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'blocklist-chip-remove';
    removeBtn.setAttribute('aria-label', `Remove ${item}`);
    removeBtn.title = `Remove ${item}`;
    removeBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    `;

    removeBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const settingKey = getListSettingKey(type);
      _s = await StorageManager.changeList(settingKey, item, true);
      const updatedList = _s[settingKey];

      broadcastSettingsToTabs(_s);
      renderBlocklist(type, updatedList);
      showToast(listToastMessage(settingKey, 'removed', item), 3200, 'top');
    });

    chip.appendChild(textSpan);
    chip.appendChild(removeBtn);
    chipsList.appendChild(chip);
  });
}

function normalizeChannelEntry(rawValue) {
  const value = rawValue.trim().toLowerCase();
  if (value.startsWith('@')) return value.length > 1 && !/[\s/?#\\]/u.test(value) ? value : null;
  // Names and handles remain local text matches. Only link-shaped input needs URL parsing.
  const looksLikeLink = /^(?:[a-z][a-z\d+.-]*:(?=\S)|\/\/|www\.)|^(?:[^\s/]+\.)+[a-z]{2,}(?:[/?#:]|$)/iu.test(value);
  if (!looksLikeLink) return value;
  try {
    const url = new URL(value.startsWith('//') ? 'https:' + value
      : /^[a-z][a-z\d+.-]*:/i.test(value) ? value : 'https://' + value);
    if (!['http:', 'https:'].includes(url.protocol)
      || !['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)
      || url.username || url.password || url.port) return null;
    const parts = url.pathname.split('/').filter(Boolean).map(part => decodeURIComponent(part));
    const identifier = parts[0]?.startsWith('@') ? parts[0]
      : ['channel', 'c', 'user'].includes(parts[0]) ? parts[1] : null;
    if (!identifier || identifier === '@' || /[\s/?#\\\u0000-\u001f\u007f]/u.test(identifier)) return null;
    return identifier.toLowerCase();
  } catch {
    return null;
  }
}

async function handleAddBlocklistEntry(type) {
  const input = $(`input-${type}-blocklist`);
  if (!input) return;

  const rawVal = input.value || '';
  let cleanVal = rawVal.trim().toLowerCase();
  if (!cleanVal) {
    input.focus();
    return;
  }

  if (type === 'channel') {
    cleanVal = normalizeChannelEntry(rawVal);
    const invalid = cleanVal === null;
    $('channel-input-error').hidden = !invalid;
    if (!invalid) input.removeAttribute('aria-invalid');
    if (invalid) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
  }

  const settingKey = getListSettingKey(type);
  const currentList = Array.isArray(_s?.[settingKey]) ? [..._s[settingKey]] : [];

  if (currentList.includes(cleanVal)) {
    showToast(listToastMessage(settingKey, 'exists', cleanVal));
    input.focus();
    input.select();
    return;
  }

  currentList.push(cleanVal);
  const updated = await StorageManager.changeList(settingKey, cleanVal);
  currentList.splice(0, currentList.length, ...updated[settingKey]);
  if (_s) _s[settingKey] = currentList;

  input.value = '';
  broadcastSettingsToTabs(_s);
  renderBlocklist(type, currentList);
  showToast(listToastMessage(settingKey, 'added', cleanVal), 3200, 'top');
}

function renderFilterMode() {
  _dirtyTabs.delete('blocklists');
  const isAllow = _s?.filterMode === 'allowlist';
  const proActive = typeof _currentIsPro === 'boolean' ? _currentIsPro : true;
  const studySchedActive = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.studyAllowlistActive === 'function' && IYT_Policy.studyAllowlistActive(_s, new Date(), proActive);

  const explanationEl = $('filter-mode-explanation');
  if (explanationEl) {
    explanationEl.textContent = isAllow
      ? (t('allowlist_explanation') || 'Only videos matching a channel or keyword below stay visible. Other videos are hidden (if both lists are empty, all videos stay visible). Direct video links still work.')
      : 'Videos matching any channel or keyword below are hidden from feeds and search. Everything else stays visible.';
  }
  const studyNoteEl = $('study-allowlist-schedule-note');
  if (studyNoteEl) {
    studyNoteEl.style.display = studySchedActive ? 'block' : 'none';
  }

  const btnBlock = $('btn-mode-blocklist');
  const btnAllow = $('btn-mode-allowlist');
  if (btnBlock && btnAllow) {
    btnBlock.classList.toggle('active', !isAllow);
    btnBlock.setAttribute('aria-checked', !isAllow ? 'true' : 'false');
    btnAllow.classList.toggle('active', isAllow);
    btnAllow.setAttribute('aria-checked', isAllow ? 'true' : 'false');
  }

  const channelTitle = $('channel-filter-title');
  if (channelTitle) {
    channelTitle.textContent = filterControlLabel('channel');
  }
  const keywordTitle = $('keyword-filter-title');
  if (keywordTitle) {
    keywordTitle.textContent = filterControlLabel('keyword');
  }

  const channelInput = $('input-channel-blocklist');
  if (channelInput) {
    channelInput.placeholder = isAllow ? (t('placeholder_channel_allow_input') || 'e.g. 3Blue1Brown, Veritasium...') : (t('placeholder_channel_input') || 'Channel name or @handle...');
  }
  const keywordInput = $('input-keyword-blocklist');
  if (keywordInput) {
    keywordInput.placeholder = isAllow ? (t('placeholder_keyword_allow_input') || 'e.g. calculus, python, physics...') : (t('placeholder_keyword_input') || 'e.g. podcast, spoiler, react...');
  }

  const channelEmpty = $('channel-blocklist-empty');
  if (channelEmpty) {
    channelEmpty.textContent = isAllow ? (t('allowlist_channels_empty') || 'No channels allowlisted') : (t('blocklist_channels_empty') || 'No channels added');
  }
  const keywordEmpty = $('keyword-blocklist-empty');
  if (keywordEmpty) {
    keywordEmpty.textContent = isAllow ? (t('allowlist_keywords_empty') || 'No keywords allowlisted') : (t('blocklist_keywords_empty') || 'No keywords added');
  }

  const quickBlockLabel = $('quick-block-label');
  if (quickBlockLabel) {
    quickBlockLabel.textContent = filterControlLabel('quick');
  }
  const quickBlockDesc = $('help-quick-block');
  if (quickBlockDesc) {
    quickBlockDesc.textContent = isAllow ? (t('filters_quick_allow_desc') || 'Show an Allow button beside channels on video cards.') : (t('filters_quick_block_desc') || 'Show a Block button beside channels on video cards.');
  }

  renderBlocklist('channel', _s?.[getListSettingKey('channel')] || []);
  renderBlocklist('keyword', _s?.[getListSettingKey('keyword')] || []);
}

function filterControlLabel(type) {
  const allow = _s?.filterMode === 'allowlist';
  if (type === 'quick') {
    return allow ? (t('filters_quick_allow_title') || 'Show Allow buttons')
      : (t('filters_quick_block_title') || 'Show Block buttons');
  }
  const list = allow ? 'Allowlist' : 'Blocklist';
  return t(`section_${type}_${list.toLowerCase()}`) || `${type === 'channel' ? 'Channel' : 'Keyword'} ${list}`;
}

/* ── Master Render ───────────────────────────────────── */

let _statusTimeout = null;
let _latestUsageStats = null;
let _videoInfo = null;
let _videoInfoGeneration = 0;
let _videoSessionBusy = false;

function videoSessionReason(reason) {
  const normalized = String(reason || '').replace(/([a-z])([A-Z])/g, '$1_$2').replace(/-/g, '_').toLowerCase();
  const aliases = {
    'extension_off': 'off',
    'disabled': 'off',
    'snoozed': 'snooze',
    'scheduled': 'schedule',
    'full_block': 'schedule',
    'daily_limit': 'budget',
    'limit_reached': 'budget',
    'active': 'active_session',
    'session_active': 'active_session',
    'active_session': 'active_session',
    'commitment': 'active_session',
    'not_video': 'nonvideo',
    'not_watch_page': 'nonvideo',
    'not_ready': 'loading',
    'no_receiver': 'no_receiver'
  };
  const key = aliases[normalized] || normalized;
  return t(`video_session_reason_${key}`, null, t('video_session_reason_unavailable'));
}

function localVideoSessionReason(now = Date.now()) {
  const proActive = typeof _currentIsPro === 'boolean' ? _currentIsPro : true;
  if (IYT_Policy.videoSessionPhase(_s, now) || _s.focusSessionUntil > now) return 'active_session';
  if (_s.extensionEnabled === false) return 'off';
  if (_s.snoozeUntil > now) return 'snooze';
  if (IYT_Policy.schedules(_s, new Date(now), proActive).some(rule => rule.mode === 'full')) return 'schedule';
  if (_s.dailyLimit?.enabled && (_s.stats?.limitDismissedToday ||
      (_s.stats?.todayWatchSeconds || 0) >= IYT_Policy.effectiveLimitMinutes(_s, proActive) * 60)) return 'budget';
  return null;
}

function renderVideoSession(now = Date.now()) {
  const phase = IYT_Policy.videoSessionPhase(_s, now);
  const session = _s.videoSession;
  const start = $('btn-video-session-start');
  const finish = $('btn-video-session-finish');
  const title = $('video-session-title');
  const status = $('video-session-status');
  if (!start || !finish || !title || !status) return;
  start.hidden = !!phase;
  start.disabled = _videoSessionBusy;
  finish.hidden = phase !== 'watching';
  finish.disabled = _videoSessionBusy;
  title.textContent = phase ? session.title : (_videoInfo?.title || '');
  title.hidden = !title.textContent;
  if (phase === 'watching') {
    status.textContent = t('video_session_watching');
  } else if (phase === 'break') {
    const until = session.breakUntil || session.sessionDeadline + 5 * 60000;
    status.textContent = t('video_session_break', [String(Math.max(1, Math.ceil((until - now) / 60000)))]);
  } else {
    const reason = localVideoSessionReason(now) || _videoInfo?.reason;
    status.textContent = reason ? videoSessionReason(reason) : (_videoInfo?.eligible ? t('video_session_ready') : t('video_session_checking'));
  }
  if (phase) {
    const badge = $('ext-badge');
    badge?.classList.remove('badge-active', 'badge-scheduled', 'badge-limit', 'badge-off');
    badge?.classList.add('badge-focus');
    if (badge) badge.textContent = t(phase === 'break' ? 'video_session_badge_break' : 'video_session_badge_watching');
  }
}

async function sendVideoMessage(tabId, type) {
  let timeout;
  try {
    return await Promise.race([
      browser.tabs.sendMessage(tabId, { type }),
      new Promise(resolve => { timeout = setTimeout(() => resolve(null), 1500); })
    ]);
  } catch (_) { return null; }
  finally { clearTimeout(timeout); }
}

async function refreshVideoInfo() {
  const generation = ++_videoInfoGeneration;
  let info = { eligible: false, reason: 'no_receiver' };
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!isSupportedYouTubeTab(tab) || !Number.isInteger(tab.id)) {
      info.reason = location.pathname.endsWith('/options.html') ? 'options' : 'nonvideo';
    } else if (tab.status === 'loading') {
      info.reason = 'loading';
    } else {
      const response = await sendVideoMessage(tab.id, 'IYT_VIDEO_INFO');
      if (response) info = { ...response, tabId: tab.id };
    }
  } catch (_) { /* A missing active tab is not an eligible video. */ }
  if (generation !== _videoInfoGeneration) return null;
  _videoInfo = info;
  if (_s) renderVideoSession();
  return info;
}

async function startVideoSession() {
  if (_videoSessionBusy) return;
  _videoSessionBusy = true;
  renderVideoSession();
  try {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) { openProModal(); return; }
    const info = await refreshVideoInfo();
    const reason = localVideoSessionReason() || info?.reason;
    if (!info?.eligible || reason) { showToast(videoSessionReason(reason || 'unavailable')); return; }
    const response = await sendVideoMessage(info.tabId, 'IYT_VIDEO_START');
    if (response?.ok && response.settings) renderAll(response.settings);
    else if (response?.code === 'PRO_REQUIRED') openProModal();
    else showToast(videoSessionReason(response?.code || (response ? 'unavailable' : 'no_receiver')));
  } catch (_) { showToast(videoSessionReason('unavailable')); }
  finally { _videoSessionBusy = false; renderVideoSession(); }
}

let _videoNoticeShown = false;
async function showVideoSessionNotice(value) {
  if (value !== 'pending-change-cancelled' || _videoNoticeShown) return;
  _videoNoticeShown = true;
  showToast(t('video_session_notice_cancelled'), 8000);
  try { await browser.storage.local.remove('videoSessionNotice'); }
  catch (_) { /* The notice is still shown only once during this popup lifetime. */ }
}

async function finishVideoSession() {
  if (_videoSessionBusy || IYT_Policy.videoSessionPhase(_s) !== 'watching') return;
  const token = _s.videoSession.token;
  _videoSessionBusy = true;
  renderVideoSession();
  try { renderAll(await StorageManager.finishVideoNow(token)); }
  catch (_) { showToast(videoSessionReason('unavailable')); }
  finally { _videoSessionBusy = false; renderVideoSession(); }
}
function setStatusText(id, text) {
  const node = $(id);
  if (node.textContent !== text) node.textContent = text;
}
function renderBudgetStatus() {
  let message = '';
  if (_s?.dailyLimit.enabled && IYT_Policy.active(_s)) {
    const limitMin = IYT_Policy.effectiveLimitMinutes(_s, _currentIsPro);
    const left = Math.max(0, Math.ceil((limitMin * 60 - _s.stats.todayWatchSeconds) / 60));
    message = _s.stats.limitDismissedToday
      ? t('clear_status_dismissed')
      : left ? t('clear_status_remaining', [String(left)]) : t('clear_status_limit_reached');
  }
  setStatusText('protection-status-budget', message);
}
function focusTimeRemaining(now) {
  const minutes = Math.max(1, Math.ceil((_s.focusSessionUntil - now) / 60000));
  const duration = t('time_option_minutes', [String(minutes)]);
  return t('snooze_banner_remaining', [duration]);
}
function updateFocusTimer() {
  if (!_s?.focusSessionUntil) {
    if (_focusTickerInterval) {
      clearInterval(_focusTickerInterval);
      _focusTickerInterval = null;
    }
    return;
  }
  const now = Date.now();
  if (_s.focusSessionUntil <= now) {
    if (_focusTickerInterval) {
      clearInterval(_focusTickerInterval);
      _focusTickerInterval = null;
    }
    renderAll(_s);
    return;
  }
  const badge = $('ext-badge');
  if (badge && IYT_Policy.focusSessionActive(_s, now)) {
    const remainingMins = Math.max(1, Math.ceil((_s.focusSessionUntil - now) / 60000));
    badge.textContent = `${t('status_focus_session') || 'Focus'} (${remainingMins}m)`;
  }
  const activeCountdown = $('focus-active-countdown');
  if (activeCountdown && $('focus-active-pill') && !$('focus-active-pill').hidden) {
    activeCountdown.textContent = focusTimeRemaining(now);
  }
}

function renderProtectionStatus() {
  if (!_s) return;
  clearTimeout(_statusTimeout);
  const now = Date.now();
  const time = value => new Date(value).toLocaleString(_s.userLanguage === 'auto' ? undefined : _s.userLanguage.replace('_', '-'), { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const active = IYT_Policy.schedules(_s, new Date(now), _currentIsPro);
  const mode = active.some(rule => rule.mode === 'full')
    ? 'full'
    : active.some(rule => rule.mode === 'strict') ? 'strict' : 'study_allowlist';
  let main = '';
  if (!_s.extensionEnabled) main = t('clear_status_off');
  else if (active.length) {
    const rules = active.filter(rule => rule.mode === mode);
    const end = IYT_Policy.scheduleEnds(_s, mode, new Date(now), _currentIsPro);
    const labels = rules.map(rule => rule.label || t('toggle_scheduled_blocking')).join(', ');
    main = mode === 'study_allowlist'
      ? `Study Allowlist active (${labels})`
      : t(mode === 'full' ? 'clear_status_full' : 'clear_status_strict', [labels]);
    if (end) main += ' ' + t('clear_status_until', [time(end)]);
  }
  else if (IYT_Policy.focusSessionActive(_s)) main = '';
  setStatusText('protection-status-main', main);
  const videoPhase = IYT_Policy.videoSessionPhase(_s, now);
  const videoDeadline = videoPhase === 'break'
    ? (_s.videoSession.breakUntil || _s.videoSession.sessionDeadline + 5 * 60000)
    : _s.videoSession?.sessionDeadline;
  const running = _s.focusSessionUntil > now;
  const locked = IYT_Policy.focusSessionLocked(_s, now);
  $('focus-session-card')?.classList.toggle('is-locked', locked);
  const lockSwitch = $('toggle-focus-session-lock');
  if (lockSwitch) {
    lockSwitch.disabled = running || !!videoPhase;
    if (running || videoPhase) lockSwitch.checked = false;
    $('focus-session-lock-row').hidden = running;
    $('focus-session-actions').hidden = !!videoPhase;
    $('focus-duration-options').hidden = running;
  }
  const master = $('toggle-extensionEnabled');
  if (master) master.disabled = locked;
  const videoStatus = videoPhase ? t(videoPhase === 'break' ? 'video_session_status_break' : 'video_session_status_watching', [time(videoDeadline)]) : '';
  const sessionKey = locked ? 'focus_session_locked_until'
    : IYT_Policy.focusSessionActive(_s) ? 'clear_status_session' : 'clear_status_session_paused';
  setStatusText('protection-status-session', videoStatus || (running ? t(sessionKey, [time(_s.focusSessionUntil)]) : ''));
  document.querySelectorAll('[data-focus-minutes]').forEach(button => { button.disabled = running || !!videoPhase; });
  $('btn-end-focus-session').hidden = !running || locked;

  const customInput = $('input-focus-custom');
  const customStartBtn = $('btn-focus-custom-start');
  const activePill = $('focus-active-pill');
  const activeCountdown = $('focus-active-countdown');

  if (customInput) customInput.disabled = running || !!videoPhase;
  if (customStartBtn) {
    customStartBtn.disabled = running || !!videoPhase;
    customStartBtn.hidden = running;
  }
  if (activePill) {
    activePill.hidden = !running;
    if (running && activeCountdown) {
      activeCountdown.textContent = focusTimeRemaining(now);
    }
  }

  if (running) {
    if (!_focusTickerInterval) {
      _focusTickerInterval = setInterval(updateFocusTimer, 1000);
    }
  } else if (_focusTickerInterval) {
    clearInterval(_focusTickerInterval);
    _focusTickerInterval = null;
  }

  renderBudgetStatus();
  $('protection-status').hidden = !main && !running && !videoPhase && !$('protection-status-budget').textContent;
  if (_activeTab === 'block') renderBlockingControls();
  else _dirtyTabs.add('block');
  renderShieldPill();
  if (_activeTab === 'focus') renderVideoSession(now);
  else _dirtyTabs.add('focus');
  // Reuse the popup's deadline refresh; video commitments add no polling interval.
  const deadlines = [_s.focusSessionUntil, videoDeadline].filter(value => value > now);
  if (_s.scheduledBlocking.enabled) deadlines.push(now + 60000 - now % 60000);
  if (deadlines.length) _statusTimeout = setTimeout(() => renderAll(_s), Math.min(...deadlines) - now + 30);
}

function renderBlockingControls() {
  if (!_s) return;
  const active = IYT_Policy.active(_s);
  const effective = IYT_Policy.effective(_s, new Date(), _currentIsPro);
  const schedules = IYT_Policy.schedules(_s, new Date(), _currentIsPro);
  // Tint only protections that are currently effective, including schedule overrides.
  const thumbnails = $('select-thumbnails');
  if (thumbnails) {
    thumbnails.value = effective.hideThumbnails ? 'hidden' : effective.neutralThumbnails ? 'neutral' : 'original';
    thumbnails.disabled = schedules.some(rule => rule.mode === 'strict');
    thumbnails.setAttribute('aria-describedby', thumbnails.disabled
      ? 'thumbnail-description schedule-override' : 'thumbnail-description');
  }
  for (const row of document.querySelectorAll('#setting-controls .row')) {
    const key = row.querySelector('input.chk')?.id.replace(/^toggle-/, '');
    row.dataset.active = String(active && (row.dataset.setting === 'homeFeed'
      ? effective.blockHomeFeed || effective.limitHomeFeed
      : row.dataset.setting === 'homeRedirect'
      ? effective.blockHomeFeed && effective.homeRedirect && effective.homeRedirect !== 'none'
      : row.dataset.setting === 'thumbnails'
      ? effective.hideThumbnails || effective.neutralThumbnails
      : !!effective[key]));
  }
  renderHomeFeedControls();
  $('schedule-override').hidden = !schedules.length;
  for (const input of document.querySelectorAll('#common-controls input.chk')) {
    input.disabled = schedules.length > 0;
    const ids = [input.closest('.row').querySelector('.setting-help-text, .row-subtext')?.id,
      schedules.length ? 'schedule-override' : ''].filter(Boolean).join(' ');
    if (ids) input.setAttribute('aria-describedby', ids);
    else input.removeAttribute('aria-describedby');
  }
  renderShieldPill();
}

// ── Shield Pill ───────────────────────────────────────────
// The keys that count as "a protection" for the pill counter.
const _SHIELD_BOOL_KEYS = [
  'blockShorts', 'redirectShorts',
  'blockHomeFeed', 'limitHomeFeed',
  'blockRecommended', 'fullWindowPlayer',
  'blockSubscriptionsFeed', 'blockExploreAndTrending', 'blockChannelHome',
  'blockIrrelevantSearchResults', 'blockMixPlaylists', 'disableHoverPreviews',
  'disableAutoplay', 'blockComments', 'blockEndScreens',
  'blockLiveChat', 'blockMerch', 'blockPlaylist',
  'blockVideoInfo', 'blockVideoButtons', 'blockChannelInfo', 'blockVideoDescription',
  'hideThumbnails', 'neutralThumbnails', 'blockSidebar', 'grayscaleMode',
];

let _shieldLastCount = -1;

function renderShieldPill() {
  if (!_s) return;
  const pill = $('hd-shield-pill');
  const countEl = $('hd-shield-count');
  if (!pill || !countEl) return;

  const extOn = _s.extensionEnabled !== false;
  pill.hidden = false;

  if (!extOn) {
    // Extension is off — show pill in muted off state
    pill.classList.remove('shield-alive', 'shield-zero', 'count-pop');
    pill.classList.add('shield-off');
    countEl.textContent = '0';
    _shieldLastCount = 0;
    return;
  }

  const eff = IYT_Policy.effective(_s, new Date(), _currentIsPro);
  let count = 0;
  for (const key of _SHIELD_BOOL_KEYS) {
    if (eff[key] === true) count++;
  }
  // Also count feature-level extras
  if (_s.dailyLimit?.enabled) count++;
  if (_s.softReminder?.enabled) count++;
  if (_s.focusLock?.enabled && _s.focusLock?.pin) count++;
  if (_s.scheduledBlocking?.enabled && _s.scheduledBlocking?.schedules?.some(r => r.enabled)) count++;
  if (_s.filterMode === 'allowlist') count++;
  if ((_s.channelBlocklist?.length || 0) > 0 || (_s.keywordBlocklist?.length || 0) > 0) count++;

  pill.classList.remove('shield-off');
  if (count > 0) {
    pill.classList.remove('shield-zero');
    pill.classList.add('shield-alive');
  } else {
    pill.classList.remove('shield-alive');
    pill.classList.add('shield-zero');
  }

  if (count !== _shieldLastCount) {
    countEl.textContent = count;
    // Trigger the pop animation
    pill.classList.remove('count-pop');
    // Force reflow so removing then re-adding the class triggers the animation
    void pill.offsetWidth;
    pill.classList.add('count-pop');
    _shieldLastCount = count;
  }
}

function renderHomeFeedControls() {
  const mode = _s.limitHomeFeed ? 'limit' : _s.blockHomeFeed ? 'hide' : 'show';
  const overridden = IYT_Policy.schedules(_s).length > 0;
  for (const select of document.querySelectorAll('[data-home-feed]')) {
    select.value = mode;
    select.disabled = overridden;
    const description = select.id === 'select-homeFeed' ? 'home-feed-description' : '';
    const ids = [description, overridden ? 'schedule-override' : ''].filter(Boolean).join(' ');
    if (ids) select.setAttribute('aria-describedby', ids);
    else select.removeAttribute('aria-describedby');
  }
  const redirectSelect = $('select-homeRedirect');
  if (redirectSelect) {
    redirectSelect.value = _s.homeRedirect || 'none';
    redirectSelect.disabled = overridden;
  }
  renderSubRows();
}

function renderSubRows() {
  if (!_s) return;
  const isSearching = !!$('input-toggle-search')?.value?.trim();
  const redirectRow = $('row-homeRedirect');
  if (redirectRow && !isSearching) {
    redirectRow.style.display = _s.blockHomeFeed ? '' : 'none';
  }
  const fullPlayerRow = $('row-fullWindowPlayer');
  if (fullPlayerRow && !isSearching) {
    fullPlayerRow.style.display = _s.blockRecommended ? '' : 'none';
  }
}

function renderBlockTab(s) {
  for (const key of TOGGLES) {
    if (key === 'extensionEnabled' || key === 'enableQuickBlock') continue;
    const el = $(`toggle-${key}`);
    if (el) el.checked = !!s[key];
  }
  renderBlockingControls();
  renderSubRows();
  const searchInput = $('input-toggle-search');
  if (searchInput?.value?.trim()) {
    filterToggles(searchInput.value);
  }
  updatePresetUI();
  updateAccordionBadges(s);
}

function renderBlocklistsTab(s) {
  const qb = $('toggle-enableQuickBlock');
  if (qb) qb.checked = !!s.enableQuickBlock;
  renderFilterMode();
}

function syncCustomPhraseMeta(rawVal) {
  const len = String(rawVal || '').trim().length;
  const countEl = $('focusLockCustomPhrase-count');
  if (countEl) {
    if (len === 0) countEl.textContent = '0 / 20 min chars (leave blank for default)';
    else if (len < 20) countEl.textContent = `${len} / 20 min chars (${20 - len} more needed)`;
    else countEl.textContent = `${len} / 150 chars · Saved ready`;
    countEl.classList.toggle('is-valid', len >= 20);
    countEl.classList.toggle('is-short', len > 0 && len < 20);
  }
}

function renderFocusTab(s) {
  const warnEl = $('toggle-limitWarning');
  if (warnEl) {
    warnEl.checked = s.dailyLimit.warningEnabled !== false;
    warnEl.disabled = !s.dailyLimit.enabled;
  }
  const exemptEl = $('toggle-limitExemptStudy');
  if (exemptEl) {
    exemptEl.checked = _currentIsPro && !!s.exemptStudyChannels;
    exemptEl.disabled = !s.dailyLimit.enabled;
  }
  const exemptHintEl = $('hint-limit-exempt-study');
  if (exemptHintEl) {
    if (!_currentIsPro && s.exemptStudyChannels) {
      exemptHintEl.textContent = 'Paused — Trial ended. Study channels count toward your Daily Limit until Pro is active.';
    } else {
      exemptHintEl.innerHTML = 'Tag any channel as <strong>Study</strong> in Stats so educational videos never pause or count toward your cap.';
    }
  }
  const leisureRow = $('row-leisure-cap');
  const leisureSelect = $('select-leisureLimitMinutes');
  if (leisureRow) {
    leisureRow.style.display = (_currentIsPro && s.exemptStudyChannels) ? 'flex' : 'none';
  }
  if (leisureSelect) {
    const valStr = String(Number.isInteger(s.leisureLimitMinutes) && s.leisureLimitMinutes > 0 ? s.leisureLimitMinutes : 0);
    if (![...leisureSelect.options].some(opt => opt.value === valStr)) {
      const opt = document.createElement('option');
      opt.value = valStr;
      opt.textContent = `${valStr} min`;
      leisureSelect.appendChild(opt);
    }
    leisureSelect.value = valStr;
    leisureSelect.disabled = !_currentIsPro || !s.dailyLimit.enabled || !s.exemptStudyChannels;
  }

  // Soft reminder
  const softMin = s.softReminder?.intervalMinutes || 30;
  $('toggle-softReminder').checked = !!s.softReminder?.enabled;
  $('soft-reminder-expand').classList.toggle('open', !!s.softReminder?.enabled);

  if (_softCustomMode) {
    $('select-softReminderInterval').value = 'custom';
    $('soft-reminder-custom-wrap').style.display = 'inline-flex';
    if (document.activeElement !== $('input-softReminderCustom')) {
      $('input-softReminderCustom').value = softMin;
    }
  } else {
    $('select-softReminderInterval').value = String(softMin);
    $('soft-reminder-custom-wrap').style.display = 'none';
  }

  // Daily limit
  const dailyMin = s.dailyLimit?.limitMinutes || 60;
  $('toggle-dailyLimit').checked = !!s.dailyLimit?.enabled;
  $('daily-limit-expand').classList.toggle('open', !!s.dailyLimit?.enabled);

  if (_dailyCustomMode) {
    $('select-dailyLimitMinutes').value = 'custom';
    $('daily-limit-custom-wrap').style.display = 'inline-flex';
    if (document.activeElement !== $('input-dailyLimitCustom')) {
      $('input-dailyLimitCustom').value = dailyMin;
    }
  } else {
    $('select-dailyLimitMinutes').value = String(dailyMin);
    $('daily-limit-custom-wrap').style.display = 'none';
  }
  const resetHour = s.dailyLimit?.resetHour ?? 4;
  const resetSel = $('select-dailyLimitResetHour');
  if (resetSel) {
    resetSel.value = String(resetHour);
    resetSel.disabled = false;
  }

  // Focus Lock
  const focusLockEnabled = !!s.focusLock?.enabled;
  $('toggle-focusLockEnabled').checked = focusLockEnabled;
  $('focus-lock-config-wrap').style.display = focusLockEnabled ? 'block' : 'none';
  $('select-focusLockCooldown').value = String(s.focusLock?.cooldownMinutes || 10);

  const unlockType = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.effectiveUnlockType === 'function'
    ? IYT_Policy.effectiveUnlockType(s, _currentIsPro)
    : (s.focusLock?.unlockType || 'pin');
  const unlockTypeSel = $('select-focusLockUnlockType');
  if (unlockTypeSel) unlockTypeSel.value = unlockType;

  const strictNoticeRow = $('row-focusLockStrictNotice');
  if (strictNoticeRow) strictNoticeRow.style.display = unlockType === 'strict' ? 'flex' : 'none';

  const phraseStyleRow = $('row-focusLockPhraseType');
  if (phraseStyleRow) phraseStyleRow.style.display = (unlockType === 'phrase' || unlockType === 'both') ? 'flex' : 'none';

  const phraseType = s.focusLock?.phraseType || 'reflective';
  const phraseTypeSel = $('select-focusLockPhraseType');
  if (phraseTypeSel) phraseTypeSel.value = phraseType;

  const customPhraseRow = $('row-focusLockCustomPhrase');
  if (customPhraseRow) customPhraseRow.style.display = (phraseType === 'custom' && (unlockType === 'phrase' || unlockType === 'both')) ? 'flex' : 'none';
  const customPhraseInput = $('input-focusLockCustomPhrase');
  if (customPhraseInput && customPhraseInput !== document.activeElement) {
    customPhraseInput.value = s.focusLock?.customPhrase || '';
    customPhraseInput.removeAttribute('aria-invalid');
    const customPhraseErr = $('focusLockCustomPhrase-error');
    if (customPhraseErr) customPhraseErr.style.display = 'none';
  }
  if (typeof syncCustomPhraseMeta === 'function') {
    syncCustomPhraseMeta(customPhraseInput ? customPhraseInput.value : (s.focusLock?.customPhrase || ''));
  }

  // Scheduled Blocking
  $('toggle-scheduledBlockingEnabled').checked = !!s.scheduledBlocking?.enabled;
  renderSchedulesList(s);

  // Intent Gate (Pro)
  const intentPaused = !_currentIsPro && Boolean(s.intentGate?.enabled);
  const intentEffective = _currentIsPro && Boolean(s.intentGate?.enabled);
  const intentToggle = $('toggle-intentGateEnabled');
  if (intentToggle) {
    intentToggle.checked = intentEffective;
  }
  const intentPausedNote = $('intent-gate-pro-paused-note');
  if (intentPausedNote) {
    intentPausedNote.style.display = intentPaused ? 'block' : 'none';
  }
  const intentExpand = $('intent-gate-expand');
  if (intentExpand) {
    intentExpand.classList.toggle('open', intentEffective);
  }
  const curDur = s.intentGate?.durationSeconds || 5;
  const durSel = $('select-intentGateDuration');
  if (durSel) {
    durSel.value = String(curDur);
  }
  const curRecheck = s.intentGate?.recheckMinutes || 0;
  const recheckSel = $('select-intentGateRecheck');
  if (recheckSel) {
    recheckSel.value = String(curRecheck);
  }
  const curScope = s.intentGate?.scope || 'tab';
  const scopeSel = $('select-intentGateScope');
  if (scopeSel) {
    scopeSel.value = curScope === 'site' ? 'site' : 'tab';
  }

  updateFocusCardBadges(s);
  renderVideoSession();
  renderBudgetStatus();
}

function renderSettingsTab(s) {
  const langSel = $('select-userLanguage');
  if (langSel) {
    langSel.value = s.userLanguage || 'auto';
  }

  const themeSel = $('select-themeMode');
  if (themeSel) {
    themeSel.value = s.themeMode || 'auto';
  }

  renderAppearancePresets(s.appearancePreset || 'default', _currentIsPro);
}

function renderAll(s) {
  const skipPro = Boolean(arguments[1]?.skipPro);
  if (_latestUsageStats) s = { ...s, stats: _latestUsageStats };
  _s = s;
  markAllTabsDirty();

  const extToggle = $('toggle-extensionEnabled');
  if (extToggle) extToggle.checked = !!s.extensionEnabled;

  const on = s.extensionEnabled !== false;
  document.body.classList.toggle('ext-off', !on);
  const badge = $('ext-badge');
  if (badge) {
    badge.classList.remove('badge-active', 'badge-focus', 'badge-scheduled', 'badge-limit', 'badge-off');
    if (!on) {
      badge.classList.add('badge-off');
      badge.textContent = t('status_off') || t('status_paused') || 'Off';
    } else if (IYT_Policy.videoSessionPhase(s)) {
      badge.classList.add('badge-focus');
      badge.textContent = t(IYT_Policy.videoSessionPhase(s) === 'break' ? 'video_session_badge_break' : 'video_session_badge_watching');
    } else if (IYT_Policy.focusSessionActive(s)) {
      badge.classList.add('badge-focus');
      const remainingMins = Math.max(1, Math.ceil((s.focusSessionUntil - Date.now()) / 60000));
      badge.textContent = `${t('status_focus_session') || 'Focus'} (${remainingMins}m)`;
    } else if (IYT_Policy.schedules(s, new Date(), _currentIsPro)?.length > 0) {
      badge.classList.add('badge-scheduled');
      badge.textContent = t('status_scheduled') || 'Scheduled';
    } else if (s.dailyLimit?.enabled && (s.stats?.todayWatchSeconds >= IYT_Policy.effectiveLimitMinutes(s, _currentIsPro) * 60)) {
      badge.classList.add('badge-limit');
      badge.textContent = t('status_limit_reached') || 'Limit Reached';
    } else {
      badge.classList.add('badge-active');
      badge.textContent = t('status_active') || 'Active';
    }
  }

  applyTheme(s.themeMode || 'auto', s.appearancePreset || 'default');
  renderProtectionStatus();
  renderPendingUnlockBanner();
  renderWatchBarStats(s);
  flushTabRender(_activeTab, s);
  renderShieldPill();
  if (!skipPro) renderProState().catch(() => {});
}

async function renderProState() {
  const skipValidate = Boolean(arguments[0]?.skipValidate);
  if (typeof IYT_Licensing === 'undefined') return;
  try {
    const lic = await IYT_Licensing.getLicense();
    const isPro = Boolean(lic.isPro);
    const isTrial = Boolean(lic.isTrial);
    const isPreview = Boolean(lic.isPreview);
    const isMember = isPro && !isTrial;
    const daysLeft = Number.isFinite(lic.daysLeft) ? lic.daysLeft : 7;

    const prevIsPro = typeof _currentIsPro === 'boolean' ? _currentIsPro : null;
    if (typeof syncProAppearance === 'function') syncProAppearance(isPro);
    if (prevIsPro !== null && prevIsPro !== isPro && typeof renderAll === 'function' && _s) {
      renderAll(_s, { skipPro: true });
    }

    if (!skipValidate && !isPreview && lic.provider === 'dodopayments' && typeof IYT_Licensing.validate === 'function') {
      IYT_Licensing.validate().then((res) => {
        if (res && res.revoked) renderProState({ skipValidate: true }).catch(() => {});
      }).catch(() => {});
    }

    if (typeof document !== 'undefined' && document.body?.classList) {
      document.body.classList.toggle('is-pro-user', isPro);
      document.body.classList.toggle('is-trial-user', isTrial);
      document.body.classList.toggle('is-preview-user', isPreview);
    }

    // Visual lock state on Pro analytics buttons/cards for non-Pro users
    for (const lockedId of ['btn-chart-tab-hours', 'btn-chart-tab-progress', 'btn-export-csv', 'btn-export-json', 'kpi-focus-card']) {
      const el = $(lockedId);
      if (el?.classList) el.classList.toggle('is-pro-locked', !isPro);
    }
    if (!isPro) {
      if ($('btn-chart-tab-hours')?.classList?.contains('is-active') || $('btn-chart-tab-progress')?.classList?.contains('is-active')) {
        $('btn-chart-tab-days')?.classList?.add('is-active');
        $('btn-chart-tab-days')?.setAttribute?.('aria-selected', 'true');
        for (const tabId of ['btn-chart-tab-hours', 'btn-chart-tab-progress']) {
          $(tabId)?.classList?.remove('is-active');
          $(tabId)?.setAttribute?.('aria-selected', 'false');
        }
        const viewDays = $('stats-view-days');
        const viewHours = $('stats-view-hours');
        const viewProgress = $('stats-view-progress');
        if (viewDays) viewDays.style.display = 'block';
        if (viewHours) viewHours.style.display = 'none';
        if (viewProgress) viewProgress.style.display = 'none';
      }
      const kpiScoreEl = $('stats-kpi-focus-score');
      const kpiSubEl = $('stats-kpi-focus-sub');
      if (kpiScoreEl) kpiScoreEl.textContent = 'Pro';
      if (kpiSubEl) kpiSubEl.textContent = 'Unlock Study Insights';
    }

    // 1. Header Pro Pill (Mini badge)
    const headerPill = $('btn-header-pro');
    const headerText = $('hd-pro-text');
    if (headerPill) {
      headerPill.hidden = isPreview;
      headerPill.classList.toggle('is-pro', isPro);
      headerPill.classList.toggle('is-trial', isTrial);
      headerPill.classList.toggle('is-preview', isPreview);
      if (isTrial) {
        headerPill.title = `Intentional YT 7-Day Pro Trial (${daysLeft}d left) · Core blockers stay Free Forever`;
        if (headerText) headerText.textContent = `TRIAL · ${daysLeft}D`;
      } else if (isPro) {
        headerPill.title = 'Intentional YT Lifetime Pro Active';
        if (headerText) headerText.textContent = 'PRO';
      } else {
        headerPill.title = lic.trialExpired ? 'Pro Trial Ended · Core blockers stay Free Forever · Upgrade for $14.99 once' : 'Core blockers Free Forever · Optional Lifetime Pro ($14.99 once)';
        if (headerText) headerText.textContent = 'UPGRADE';
      }
    }

    // 2. Sidebar Pro Button
    const sidebarBtn = $('btn-sidebar-pro');
    const sidebarText = $('sidebar-pro-text');
    if (sidebarBtn) {
      sidebarBtn.classList.toggle('is-pro', isPro);
      sidebarBtn.classList.toggle('is-trial', isTrial);
      sidebarBtn.classList.toggle('is-preview', isPreview);
      if (isTrial) {
        sidebarBtn.title = `Intentional YT 7-Day Free Trial (${daysLeft}d left)`;
        if (sidebarText) sidebarText.textContent = `Trial (${daysLeft}d)`;
      } else if (isPreview) {
        sidebarBtn.title = 'Open Pro Preview Active';
        if (sidebarText) sidebarText.textContent = 'Beta';
      } else if (isPro) {
        sidebarBtn.title = 'Intentional YT Lifetime Pro Active';
        if (sidebarText) sidebarText.textContent = 'Pro';
      } else {
        sidebarBtn.title = lic.trialExpired ? 'Trial Ended · Unlock Lifetime Pro' : 'Unlock Lifetime Pro Features';
        if (sidebarText) sidebarText.textContent = 'Get Pro';
      }
    }

    const cleanKey = lic.licenseKey || '';
    const last4 = cleanKey.length >= 4 ? cleanKey.slice(-4) : cleanKey;

    // 3. Settings Membership Row
    const settingsBadge = $('settings-pro-badge');
    const settingsSub = $('settings-pro-sub');
    if (settingsBadge) {
      settingsBadge.classList.toggle('is-pro', isPro);
      settingsBadge.classList.toggle('is-trial', isTrial);
      settingsBadge.classList.toggle('is-preview', isPreview);
      if (isTrial) {
        settingsBadge.textContent = `7-Day Trial (${daysLeft}d left)`;
      } else if (isPreview) {
        settingsBadge.textContent = 'Free Beta';
      } else if (isPro) {
        settingsBadge.textContent = 'Lifetime';
      } else {
        settingsBadge.textContent = lic.trialExpired ? 'Free (Trial Ended)' : 'Free';
      }
    }
    if (settingsSub) {
      if (isTrial) {
        settingsSub.textContent = 'All Pro features active on this device · Zero card required · Falls back to Free Forever after trial';
      } else if (isPreview) {
        settingsSub.textContent = 'All upcoming Pro guardrails unlocked free during Open Preview · 100% local';
      } else if (isPro) {
        settingsSub.textContent = last4
          ? `Lifetime license active on this device · Key ••••-${last4} · 100% local`
          : (t('membership_pro_description') || 'Lifetime license active on this device · 100% local');
      } else {
        settingsSub.textContent = t('membership_free_description');
      }
    }

    // 4. Pro Modal State: Member Workspace (Paid Lifetime / Open Preview) vs Upgrade Sheet (Trial / Free)
    const modal = $('modal-pro-license');
    const memberWorkspace = $('pro-member-workspace');
    const upgradeSection = $('pro-upgrade-section');
    const modalSubtitle = $('pro-modal-subtitle');
    const dismissBtn = $('btn-dismiss-pro-modal');
    if (modal?.classList) {
      modal.classList.toggle('is-member-view', isMember);
      modal.classList.toggle('is-preview-view', isPreview);
    }
    if (memberWorkspace) memberWorkspace.style.display = isMember ? 'flex' : 'none';
    if (upgradeSection) upgradeSection.style.display = isMember ? 'none' : 'flex';
    if (dismissBtn) dismissBtn.textContent = isMember ? 'Done' : 'Close';

    const activeBanner = $('pro-active-banner');
    const bannerTitle = $('pro-active-title');
    const maskedKeyEl = $('pro-active-masked-key');
    const entryWrap = $('pro-license-entry-wrap');
    const deactivateBtn = $('btn-deactivate-license');
    const modalStatusPill = $('pro-modal-status-pill');
    const buyBtnTitle = $('pro-buy-btn-title');
    const buyBtnSub = $('pro-buy-btn-sub');
    const trustTrialText = $('pro-trial-trust-text');
    const anchorCard = $('pro-personal-proof');
    const anchorHeading = $('pro-anchor-heading');
    const anchorSub = $('pro-anchor-sub');

    const activeProtections = _s ? _SHIELD_BOOL_KEYS.filter(k => _s[k]).length : 0;
    const todaySecs = _s?.stats?.todayWatchSeconds || 0;
    if (anchorCard) {
      anchorCard.style.display = isTrial ? 'none' : 'flex';
    }
    const graceVerifyWrap = $('pro-grace-verify-wrap');
    if (graceVerifyWrap) {
      graceVerifyWrap.style.display = (!isPro && lic.graceExpired) ? 'flex' : 'none';
    }
    if (anchorHeading && anchorSub) {
      if (isTrial) {
        anchorHeading.textContent = `${daysLeft} day${daysLeft === 1 ? '' : 's'} left in your local Pro trial`;
        anchorSub.textContent = `${activeProtections} active protections · ${fmtTime(todaySecs)} tracked today on this device.`;
      } else if (lic.graceExpired && !isPro) {
        anchorHeading.textContent = 'Offline license verification expired';
        anchorSub.textContent = 'Click Verify License Online below (or reconnect to the internet) to restore Lifetime Pro access.';
      } else if (lic.trialExpired && !isPro) {
        anchorHeading.textContent = 'Your 7-day Pro trial has ended';
        anchorSub.textContent = `${activeProtections} core rules & Focus Lock remain free forever. Upgrade once for Intent Gate, 1-Video Lock, Study Suite, Deep Insights & Calm Themes.`;
      } else if (isPro) {
        anchorHeading.textContent = 'All Pro guardrails & insights unlocked';
        anchorSub.textContent = `${activeProtections} protections active · ${fmtTime(todaySecs)} tracked today.`;
      }
    }

    if (trustTrialText) {
      if (isTrial) trustTrialText.textContent = `${daysLeft}d Left in Free Trial`;
      else if (isPro) trustTrialText.textContent = 'Lifetime License Active';
      else if (lic.trialExpired) trustTrialText.textContent = '7-Day Free Trial Ended';
      else trustTrialText.textContent = '7-Day Free Trial Included';
    }

    if (modalStatusPill) {
      modalStatusPill.textContent = isTrial
        ? `${daysLeft}-DAY TRIAL ACTIVE`
        : (isPreview ? 'BETA PREVIEW' : (isPro ? 'LIFETIME' : 'LIFETIME ACCESS'));
      modalStatusPill.classList.toggle('is-trial', isTrial);
      modalStatusPill.classList.toggle('is-preview', isPreview);
      modalStatusPill.classList.toggle('is-member', isMember && !isPreview);
    }

    if (modalSubtitle) {
      if (isTrial) modalSubtitle.textContent = '7-day trial · All guardrails & study insights unlocked';
      else if (isPreview) modalSubtitle.textContent = 'Free beta access · Help test upcoming Pro guardrails locally';
      else if (isMember) modalSubtitle.textContent = 'All Pro guardrails unlocked · 100% local on this device';
      else modalSubtitle.textContent = 'One-time upgrade · Focus guardrails & study insights';
    }

    if (isMember) {
      const memberStateLabel = $('pro-member-state-label');
      const providerEl = $('pro-member-provider');
      const protectionsEl = $('pro-member-protections');
      const todayEl = $('pro-member-today');
      const streakEl = $('pro-member-streak');
      const keyMetaEl = $('pro-member-key-meta');
      const deviceMetaEl = $('pro-member-device-meta');
      const feedbackSepEl = $('pro-preview-feedback-sep');
      const feedbackLinkEl = $('pro-preview-feedback-link');

      if (memberStateLabel) {
        memberStateLabel.textContent = isPreview ? 'Open Pro Preview Active' : 'Lifetime License Active';
      }
      if (providerEl) {
        providerEl.textContent = isPreview
          ? 'Free Beta'
          : (lic.provider === 'dodopayments'
            ? 'Verified · 30d grace'
            : (lic.provider === 'dev' ? 'Developer License' : 'Offline License'));
      }
      if (protectionsEl) protectionsEl.textContent = `${activeProtections} active`;
      if (todayEl) todayEl.textContent = fmtTime(todaySecs);
      if (streakEl) {
        const cachedStreak = $('stats-streak-current')?.textContent;
        streakEl.textContent = cachedStreak || '0d';
      }

      const statusIntent = $('pro-status-intent');
      if (statusIntent) {
        const intentOn = Boolean(_s?.intentGate?.enabled);
        const dur = _s?.intentGate?.durationSeconds || 5;
        const recheck = _s?.intentGate?.recheckMinutes || 0;
        statusIntent.textContent = intentOn ? (recheck > 0 ? `${dur}s · ${recheck}m` : `${dur}s pause`) : 'Off';
        statusIntent.classList?.toggle('is-on', intentOn);
      }

      const statusStudy = $('pro-status-study');
      if (statusStudy) {
        const studyOn = Boolean(_s?.exemptStudyChannels);
        const leisureMin = _s?.leisureLimitMinutes || 0;
        statusStudy.textContent = studyOn
          ? (leisureMin > 0 && _s?.dailyLimit?.enabled ? `${leisureMin}m leisure` : 'Study ∞')
          : 'Off';
        statusStudy.classList?.toggle('is-on', studyOn);
      }

      const statusVideo = $('pro-status-video');
      const videoPhase = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.videoSessionPhase === 'function'
        ? IYT_Policy.videoSessionPhase(_s)
        : null;
      if (statusVideo) {
        statusVideo.classList?.remove('is-on', 'is-accent');
        if (videoPhase) {
          statusVideo.textContent = videoPhase === 'break' ? '5m break' : '1-Video On';
          statusVideo.classList?.add('is-accent');
        } else {
          statusVideo.textContent = 'Ready';
        }
      }

      const statusAppearance = $('pro-status-appearance');
      if (statusAppearance) {
        const presetNames = { default: 'Default', paper: 'Warm Paper', graphite: 'Graphite', zen: 'Zen' };
        const presetKey = resolveEffectiveAppearance(_s?.appearancePreset || 'default', true);
        statusAppearance.textContent = presetNames[presetKey] || 'Default';
        statusAppearance.classList?.toggle('is-on', presetKey !== 'default');
      }

      const statusAnalytics = $('pro-status-analytics');
      if (statusAnalytics) {
        const scoreText = $('stats-fs-score')?.textContent;
        statusAnalytics.textContent = (scoreText && scoreText !== '--%') ? `${scoreText} Study` : 'Open Stats';
        statusAnalytics.classList?.toggle('is-on', Boolean(scoreText && scoreText !== '--%'));
      }

      if (keyMetaEl) {
        keyMetaEl.textContent = isPreview
          ? 'Open Preview (No key needed)'
          : (last4 ? `Key ••••-••••-${last4}` : 'Local License');
      }
      if (deviceMetaEl) {
        if (isPreview) {
          deviceMetaEl.textContent = '100% local · Pricing launches later';
        } else {
          const parts = [];
          if (lic.provider === 'dodopayments') parts.push('Chrome/Edge/Firefox slot');
          if (Number.isFinite(lic.activatedAt) && typeof Intl !== 'undefined') {
            try {
              parts.push('Since ' + new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(lic.activatedAt)));
            } catch (_) {}
          }
          deviceMetaEl.textContent = parts.length ? parts.join(' · ') : '100% local on this device';
        }
      }
      if (feedbackSepEl) feedbackSepEl.style.display = isPreview ? 'inline' : 'none';
      if (feedbackLinkEl) feedbackLinkEl.style.display = isPreview ? 'inline' : 'none';

      if (streakEl && typeof IYT_Analytics !== 'undefined') {
        const limit = _s?.dailyLimit?.enabled ? IYT_Policy.effectiveLimitMinutes(_s, _currentIsPro) : 30;
        IYT_Analytics.getStreaks(_s?.dailyLimit?.resetHour ?? 4, limit).then(({ focusStreak }) => {
          streakEl.textContent = `${focusStreak}d`;
        }).catch(() => {});
      }
      if (typeof IYT_Analytics !== 'undefined' && typeof StorageManager !== 'undefined' && statusAnalytics) {
        const resetHour = _s?.dailyLimit?.resetHour ?? 4;
        const todayStr = StorageManager.getTodayString(resetHour);
        IYT_Analytics.getFocusScore(1, todayStr, resetHour).then((fsData) => {
          if (!fsData) return;
          const tagged = (fsData.studySeconds || 0) + (fsData.leisureSeconds || 0);
          if (tagged > 0) {
            const share = Math.round((fsData.studySeconds / tagged) * 100);
            statusAnalytics.textContent = `${share}% Study`;
            statusAnalytics.classList?.add('is-on');
          }
        }).catch(() => {});
      }
    }

    if (isTrial) {
      if (activeBanner) {
        activeBanner.style.display = 'flex';
        activeBanner.classList.add('is-trial');
      }
      if (bannerTitle) bannerTitle.textContent = `7-Day Free Trial Active (${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining)`;
      if (maskedKeyEl) maskedKeyEl.textContent = `${activeProtections} protections active · ${fmtTime(todaySecs)} tracked today`;
      if (entryWrap) entryWrap.style.display = 'flex';
      if (buyBtnTitle) buyBtnTitle.textContent = 'Lock In Lifetime Pro';
      if (buyBtnSub) buyBtnSub.textContent = 'One-time payment · Own forever · Instant activation';
      if (deactivateBtn) deactivateBtn.style.display = 'none';
    } else if (isPreview) {
      if (activeBanner) activeBanner.style.display = 'none';
      if (entryWrap) entryWrap.style.display = 'none';
      if (deactivateBtn) deactivateBtn.style.display = 'none';
    } else if (isPro) {
      if (activeBanner) {
        activeBanner.style.display = 'flex';
        activeBanner.classList.remove('is-trial');
      }
      if (bannerTitle) bannerTitle.textContent = 'Lifetime Pro Active';
      if (maskedKeyEl) {
        maskedKeyEl.textContent = `Key: ••••-••••-${last4}`;
      }
      if (entryWrap) entryWrap.style.display = 'none';
      if (deactivateBtn) deactivateBtn.style.display = 'inline-block';
    } else {
      if (activeBanner) activeBanner.style.display = 'none';
      if (entryWrap) entryWrap.style.display = 'flex';
      if (buyBtnTitle) buyBtnTitle.textContent = 'Unlock Lifetime Pro';
      if (buyBtnSub) buyBtnSub.textContent = 'One-time payment · Instant access · No subscriptions';
      if (deactivateBtn) deactivateBtn.style.display = 'none';
    }
  } catch (_) {}
}

function openProModal() {
  const modal = $('modal-pro-license');
  if (!modal) return;
  renderProState();
  const errorEl = $('pro-license-error');
  const successEl = $('pro-license-success');
  if (errorEl) errorEl.style.display = 'none';
  if (successEl) successEl.style.display = 'none';
  const input = $('input-license-key');
  if (input) input.value = '';
  const bodyEl = modal.querySelector('.pro-modal-body');
  if (bodyEl) bodyEl.scrollTop = 0;
  modal.style.display = 'flex';
  setTimeout(() => {
    if (bodyEl) bodyEl.scrollTop = 0;
    $('btn-close-pro-modal')?.focus({ preventScroll: true });
  }, 30);
}

function closeProModal() {
  const modal = $('modal-pro-license');
  if (modal) modal.style.display = 'none';
}

async function handleActivateLicense() {
  const input = $('input-license-key');
  const errorEl = $('pro-license-error');
  const successEl = $('pro-license-success');
  const btn = $('btn-activate-license');
  if (!input) return;

  const key = input.value.trim();
  if (errorEl) errorEl.style.display = 'none';
  if (successEl) successEl.style.display = 'none';

  if (!key) {
    if (errorEl) {
      errorEl.textContent = 'Please enter your license key.';
      errorEl.style.display = 'block';
    }
    input.focus();
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Activating…';
  }
  try {
    const result = await IYT_Licensing.activate(key);
    if (successEl) {
      successEl.textContent = result.devMode
        ? 'Test Pro license activated.'
        : 'Lifetime Pro activated on this device.';
      successEl.style.display = 'block';
    }
    showToast('Lifetime Pro activated');
    await renderProState({ skipValidate: true });
    setTimeout(() => {
      closeProModal();
    }, 1200);
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message || 'Invalid license key.';
      errorEl.style.display = 'block';
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Activate';
    }
  }
}

async function handleDeactivateLicense() {
  try {
    await IYT_Licensing.deactivate();
    showToast('License deactivated');
    await renderProState();
  } catch (err) {
    showToast(err.message || 'Failed to deactivate license');
  }
}

async function handleVerifyLicenseOnline() {
  const btn = $('btn-verify-license-online');
  const errorEl = $('pro-license-error');
  const successEl = $('pro-license-success');
  if (errorEl) errorEl.style.display = 'none';
  if (successEl) successEl.style.display = 'none';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Checking…';
  }
  try {
    const res = await IYT_Licensing.validate({ force: true });
    if (res?.valid) {
      if (successEl) {
        successEl.textContent = 'Lifetime Pro verified on this device.';
        successEl.style.display = 'block';
      }
      showToast('Lifetime Pro verified');
      await renderProState({ skipValidate: true });
    } else if (res?.revoked) {
      if (errorEl) {
        errorEl.textContent = 'This license key is no longer active.';
        errorEl.style.display = 'block';
      }
      await renderProState({ skipValidate: true });
    } else {
      if (errorEl) {
        errorEl.textContent = 'Could not reach Dodo Payments. Check your internet connection and try again.';
        errorEl.style.display = 'block';
      }
    }
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err?.message || 'Could not reach Dodo Payments right now.';
      errorEl.style.display = 'block';
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Verify License Online';
    }
  }
}

function fmtTrendMins(mins) {
  if (!mins || mins <= 0) return '0m';
  if (mins < 60) return `${mins}m`;
  const h = (mins / 60).toFixed(1);
  return h.endsWith('.0') ? `${Math.round(mins / 60)}h` : `${h}h`;
}

async function renderStatsTrend(todaySecs, focusThresholdMin = 30, resetHour = 4) {
  const chartEl = $('stats-trend-chart');
  if (!chartEl) return { weekTotalMins: 0, weekDailyAvgMins: 0 };

  let history = {};
  let dailyHist;
  try {
    const stored = await browser.storage.local.get(['watchHistory', 'analytics']);
    if (stored?.watchHistory && typeof stored.watchHistory === 'object') {
      history = { ...stored.watchHistory };
    }
    // Merge per-day watch totals from analytics engine if present
    dailyHist = stored?.analytics?.dailyHistory;
    if (dailyHist && typeof dailyHist === 'object') {
      for (const [dateKey, dayObj] of Object.entries(dailyHist)) {
        const recordedMins = Math.round((dayObj?.totalSeconds || 0) / 60);
        if (recordedMins > (history[dateKey] || 0)) {
          history[dateKey] = recordedMins;
        }
      }
    }
  } catch (_) {}

  const baseNow = Date.now();
  const todayStr = StorageManager.getTodayString(resetHour, baseNow);
  const todayMins = Math.round((todaySecs || 0) / 60);
  history[todayStr] = todayMins;

  // Legacy watchHistory is read-only here. A late render must not undo Reset Today.

  // Generate last 7 days ending today (respecting daily reset hour)
  const language = I18N.getLanguage();
  const locale = language && language !== 'auto' ? language.replace('_', '-') : undefined;
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const dateLabel = new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'short', day: 'numeric' });
  const daysData = [];
  let weekTotalMins = 0;
  let peakDay = { dayName: 'Today', mins: 0 };
  let focusDaysCount = 0;
  let completedDays = 0;
  const activityDate = StorageManager.getActivityDate(resetHour, baseNow);

  for (let i = 6; i >= 0; i--) {
    const d = new Date(activityDate);
    d.setDate(d.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    const mins = history[key] || 0;
    weekTotalMins += mins;
    if (mins >= peakDay.mins) {
      peakDay = { dayName: i === 0 ? t('stats_trend_today') : weekday.format(d), mins };
    }
    if (i > 0) {
      const onTarget = IYT_Analytics.focusDayStatus(dailyHist?.[key], focusThresholdMin);
      if (onTarget !== null) completedDays++;
      if (onTarget) focusDaysCount++;
    }
    daysData.push({
      dateStr: dateLabel.format(d),
      dayName: weekday.format(d),
      mins,
      isToday: i === 0
    });
  }

  const maxMins = Math.max(1, ...daysData.map(d => d.mins));
  const totalEl = $('stats-trend-total');
  if (totalEl) totalEl.textContent = fmtTime(weekTotalMins * 60);

  const insightEl = $('stats-trend-insight-text');
  let defaultInsightText = '';
  if (insightEl) {
    if (weekTotalMins === 0) {
      defaultInsightText = 'Clean slate. Your chart will appear when you start watching.';
    } else {
      const peakFormatted = fmtTime(peakDay.mins * 60);
      const progress = completedDays ? `${focusDaysCount} of ${completedDays} completed ${completedDays === 1 ? 'day' : 'days'} on target · ` : '';
      defaultInsightText = `${progress}Peak: ${peakDay.dayName} (${peakFormatted})`;
    }
    insightEl.textContent = defaultInsightText;
  }

  chartEl.hidden = weekTotalMins === 0;
  if (chartEl.hidden) chartEl.replaceChildren();
  if (chartEl.hidden) return { weekTotalMins: 0, weekDailyAvgMins: 0 };
  for (const [index, item] of daysData.entries()) {
    // Reuse the buttons so a watch-time refresh keeps keyboard focus.
    const col = chartEl.children[index] || document.createElement('button');
    col.type = 'button';
    col.className = `stats-trend-col${item.isToday ? ' is-today' : ''}`;
    const exactFormatted = fmtTrendMins(item.mins);
    const detail = `${item.dateStr} · ${fmtTime(item.mins * 60)}`;
    col.setAttribute('aria-label', detail);

    // 1. Exact watch time label above the bar
    const valLabel = document.createElement('span');
    valLabel.className = `stats-trend-val${item.mins === 0 ? ' is-zero' : ''}`;
    valLabel.textContent = exactFormatted;

    // 2. Bar track and fill
    const track = document.createElement('span');
    track.className = 'stats-trend-bar-track';

    const fill = document.createElement('span');
    fill.className = 'stats-trend-bar-fill';
    fill.style.setProperty('--watch-share', `${(item.mins / maxMins) * 100}%`);

    track.appendChild(fill);

    // 3. Day label below the bar
    const dayLabel = document.createElement('span');
    dayLabel.className = 'stats-trend-day';
    dayLabel.textContent = item.isToday ? (t('stats_trend_today') || 'Today') : item.dayName;

    col.replaceChildren(valLabel, track, dayLabel);
    const showDetail = () => { if (insightEl) insightEl.textContent = detail; };
    const restore = () => {
      const focused = chartEl.querySelector(':focus');
      if (insightEl) insightEl.textContent = focused?.getAttribute('aria-label') || defaultInsightText;
    };
    col.onmouseenter = col.onfocus = col.onclick = showDetail;
    col.onmouseleave = col.onblur = restore;
    if (!col.parentNode) chartEl.appendChild(col);
    if (document.activeElement === col) showDetail();
  }

  const weekDailyAvgMins = Math.round(weekTotalMins / 7);
  return { weekTotalMins, weekDailyAvgMins };
}

/**
 * Renders the 3-KPI Overview Grid, Top Channels, and Focus Streak using analytics data.
 * Falls back gracefully if analytics module is unavailable.
 */
async function updateChannelTagAndRefresh(channelId, newTag, channelName, todaySecs, settings) {
  const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
  if (!isPro) {
    openProModal();
    return false;
  }
  await IYT_Analytics.setChannelTag(channelId, newTag, channelName);
  const effectiveToday = Number.isFinite(todaySecs) ? todaySecs : (_s?.stats?.todayWatchSeconds || 0);
  await renderStatsAnalytics(effectiveToday, settings || _s);
  return true;
}

function renderTaggedChannelsList(taggedList, todaySecs, settings) {
  const wrap = $('stats-tagged-channels');
  if (!wrap) return;
  wrap.replaceChildren();
  const items = Array.isArray(taggedList) ? taggedList : [];
  if (items.length === 0) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  for (const item of items) {
    const isStudy = item.tag === 'study';
    const chip = document.createElement('span');
    chip.className = `stats-tagged-chip ${isStudy ? 'is-study' : 'is-leisure'}`;

    const badge = document.createElement('span');
    badge.className = 'stats-tagged-badge';
    badge.textContent = isStudy
      ? (t('stats_learning_tag_study') || 'Study')
      : (t('stats_learning_tag_leisure') || 'Leisure');

    const label = document.createElement('span');
    label.className = 'stats-tagged-name';
    label.textContent = item.name;
    label.title = item.name;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'stats-tagged-remove';
    removeBtn.setAttribute('aria-label', `Remove ${badge.textContent} tag from ${item.name}`);
    removeBtn.title = 'Remove tag';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      updateChannelTagAndRefresh(item.id, 'unassigned', item.name, todaySecs, settings).catch(() => {});
    });

    chip.appendChild(badge);
    chip.appendChild(label);
    chip.appendChild(removeBtn);
    wrap.appendChild(chip);
  }
}

async function handleManualChannelTag(targetTag) {
  const input = $('input-stats-channel-tag');
  const errEl = $('stats-channel-tag-error');
  if (!input) return;

  const raw = input.value || '';
  if (!raw.trim()) {
    if (errEl) errEl.hidden = true;
    input.removeAttribute('aria-invalid');
    input.focus();
    return;
  }

  const normalized = normalizeChannelEntry(raw);
  if (!normalized) {
    if (errEl) errEl.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  if (errEl) errEl.hidden = true;
  input.removeAttribute('aria-invalid');

  const isUrlLike = /^(?:[a-z][a-z\d+.-]*:(?=\S)|\/\/|www\.)|^(?:[^\s/]+\.)+[a-z]{2,}(?:[/?#:]|$)/iu.test(raw.trim());
  const displayName = isUrlLike ? normalized : raw.trim();
  const ok = await updateChannelTagAndRefresh(normalized, targetTag, displayName, _s?.stats?.todayWatchSeconds || 0, _s);
  if (!ok) return;

  input.value = '';
  const tagWord = targetTag === 'study'
    ? (t('stats_learning_tag_study') || 'Study')
    : (t('stats_learning_tag_leisure') || 'Leisure');
  showToast(`Tagged "${displayName}" as ${tagWord}`);
}

async function renderStatsAnalytics(todaySecs, settings) {
  const resetHour = settings?.dailyLimit?.resetHour ?? 4;
  // Focus threshold: use the user's effective daily/leisure limit, fallback to 30 min
  const FOCUS_THRESHOLD_MIN = settings?.dailyLimit?.enabled
    ? IYT_Policy.effectiveLimitMinutes(settings, _currentIsPro)
    : 30;

  // 1. Render the 7-day trend chart and get week metrics
  let trendData = { weekTotalMins: 0, weekDailyAvgMins: 0 };
  try {
    trendData = await renderStatsTrend(todaySecs, FOCUS_THRESHOLD_MIN, resetHour);
  } catch (_) {}

  // 2. Active Protections KPI
  try {
    const eff = IYT_Policy.effective(settings, new Date(), _currentIsPro);
    const activeCount = _SHIELD_BOOL_KEYS.filter(k => eff[k]).length;
    const shieldsEl = $('stats-protections-active');
    if (shieldsEl) shieldsEl.textContent = `${activeCount} / 26`;
  } catch (_) {}

  // 3. Daily Average KPI
  const avgEl = $('stats-daily-avg');
  if (avgEl) {
    const avgM = trendData.weekDailyAvgMins || 0;
    avgEl.textContent = fmtTime(avgM * 60);
  }

  // 4. Focus Streak & Top Channels via serialized IYT_Analytics
  const todayStr = StorageManager.getTodayString(resetHour);
  try {
    const streaks = await IYT_Analytics.updateStreaks(resetHour, FOCUS_THRESHOLD_MIN);
    const streak = streaks?.focusStreak || 0;
    const longest = streaks?.longestStreak || 0;

    const streakEl = $('stats-streak-current');
    if (streakEl) streakEl.textContent = `${streak}d`;
    const memberStreak = $('pro-member-streak');
    if (memberStreak) memberStreak.textContent = `${streak}d`;
    const bestEl = $('stats-streak-best');
    if (bestEl) bestEl.textContent = `Best: ${longest}d`;

    if (!_currentIsPro) {
      const kpiScoreEl = $('stats-kpi-focus-score');
      const kpiSubEl = $('stats-kpi-focus-sub');
      if (kpiScoreEl) kpiScoreEl.textContent = 'Pro';
      if (kpiSubEl) kpiSubEl.textContent = 'Unlock Study Insights';
      $('stats-channels-list')?.querySelectorAll('.stats-channel-row').forEach(el => el.remove());
      const taggedWrap = $('stats-tagged-channels');
      if (taggedWrap) {
        if (typeof taggedWrap.replaceChildren === 'function') taggedWrap.replaceChildren();
        else taggedWrap.textContent = '';
        taggedWrap.hidden = true;
      }
      const heatmapChart = $('stats-heatmap-chart');
      if (heatmapChart) heatmapChart.innerHTML = '';
      return;
    }

    // ── Learning share: Study / (Study + Leisure), tagged watch time only ──
    try {
      const fsData = await IYT_Analytics.getFocusScore(1, todayStr, resetHour);
      const fsScoreEl = $('stats-fs-score');
      const fsStatusEl = $('stats-fs-status');
      const fsBreakdownEl = $('stats-fs-breakdown');
      const barStudyEl = $('stats-fs-bar-study');
      const barLeisureEl = $('stats-fs-bar-leisure');
      const kpiScoreEl = $('stats-kpi-focus-score');
      const kpiSubEl = $('stats-kpi-focus-sub');

      if (fsScoreEl) {
        const taggedSeconds = fsData.studySeconds + fsData.leisureSeconds;
        const share = taggedSeconds > 0 ? Math.round(fsData.studySeconds / taggedSeconds * 100) : null;
        const value = share === null ? '--%' : `${share}%`;
        fsScoreEl.textContent = value;
        if (kpiScoreEl) kpiScoreEl.textContent = share === null ? '—' : value;
        if (fsStatusEl) fsStatusEl.textContent = t(share === null ? 'stats_learning_empty' : 'stats_learning_denominator');
        if (kpiSubEl) kpiSubEl.textContent = t(share === null ? 'stats_learning_empty' : 'stats_learning_denominator');
        if (fsBreakdownEl) fsBreakdownEl.textContent = t('stats_learning_breakdown', [
          fmtTrendMins(fsData.studyMinutes), fmtTrendMins(fsData.leisureMinutes),
          fmtTrendMins(Math.round((fsData.unassignedSeconds || 0) / 60))
        ]);
        if (barStudyEl) barStudyEl.style.width = `${share || 0}%`;
        if (barLeisureEl) barLeisureEl.style.width = `${share === null ? 0 : 100 - share}%`;
      }
    } catch (_) {}

    // ── Busiest viewing hours: summed playback over the last 7 days ────────
    try {
      const hourlyData = await IYT_Analytics.getHourlyDistribution(7, resetHour);
      const heatmapChart = $('stats-heatmap-chart');
      const heatmapInsight = $('stats-heatmap-insight');
      const btnHeatmapSchedule = $('btn-heatmap-schedule');

      if (heatmapChart && hourlyData?.hours) {
        heatmapChart.innerHTML = '';
        const maxSeconds = Math.max(1, ...hourlyData.hours.map(h => h.seconds));
        hourlyData.hours.forEach(item => {
          const col = document.createElement('div');
          col.className = 'heatmap-bar-col';
          col.title = t('stats_busiest_hour_value', [item.label, String(item.minutes)]);

          const bar = document.createElement('div');
          bar.className = `heatmap-bar ${item.isPeak ? 'is-peak' : ''}`;
          const pctHeight = item.seconds / maxSeconds * 100;
          bar.style.height = `${pctHeight}%`;
          bar.hidden = item.seconds === 0;

          col.appendChild(bar);
          heatmapChart.appendChild(col);
        });
      }

      const hasHourlyData = hourlyData?.peakWindow?.hasData === true;
      if (heatmapInsight) heatmapInsight.textContent = hasHourlyData
        ? t('stats_busiest_window', [hourlyData.peakWindow.label, String(hourlyData.peakWindow.totalMinutes)])
        : t('stats_busiest_empty');
      if (btnHeatmapSchedule) {
        btnHeatmapSchedule.disabled = !hasHourlyData;
        delete btnHeatmapSchedule.dataset.start;
        delete btnHeatmapSchedule.dataset.end;
        if (hasHourlyData) {
          btnHeatmapSchedule.dataset.start = hourlyData.peakWindow.startStr;
          btnHeatmapSchedule.dataset.end = hourlyData.peakWindow.endStr;
        }
      }
    } catch (_) {}

    // ── Weekly & 30-Day Progress Report (Pro) ────────────────────────────
    try {
      if (typeof IYT_Analytics.getProgressReport === 'function') {
        const rep = await IYT_Analytics.getProgressReport(resetHour);
        const fmtDur = (secs) => {
          const m = Math.round((secs || 0) / 60);
          return m >= 60 ? `${(m / 60).toFixed(1)}h` : `${m}m`;
        };
        const deltaBadge = $('stats-progress-delta-badge');
        const weekVal = $('stats-progress-week-val');
        const weekSub = $('stats-progress-week-sub');
        const studyVal = $('stats-progress-study-val');
        const studySub = $('stats-progress-study-sub');
        const monthVal = $('stats-progress-month-val');
        const monthSub = $('stats-progress-month-sub');

        if (weekVal) weekVal.textContent = fmtDur(rep.thisWeekSeconds);
        if (weekSub) weekSub.textContent = `Last week: ${fmtDur(rep.lastWeekSeconds)}`;
        if (deltaBadge) {
          deltaBadge.classList.remove('is-positive', 'is-negative');
          if (rep.weekDeltaPct === null) {
            deltaBadge.textContent = 'First week';
          } else if (rep.weekDeltaPct <= 0) {
            deltaBadge.textContent = `${rep.weekDeltaPct}% vs last wk`;
            deltaBadge.classList.add('is-positive');
          } else {
            deltaBadge.textContent = `+${rep.weekDeltaPct}% vs last wk`;
            deltaBadge.classList.add('is-negative');
          }
        }
        if (studyVal) studyVal.textContent = `${fmtDur(rep.thisWeekStudySeconds)} · ${fmtDur(rep.thisWeekLeisureSeconds)}`;
        if (studySub) studySub.textContent = `${fmtDur(rep.thisWeekUnassignedSeconds)} untagged`;
        if (monthVal) monthVal.textContent = fmtDur(rep.monthTotalSeconds);
        if (monthSub) monthSub.textContent = `${rep.monthDailyAvgMinutes}m/day (${rep.monthDaysTracked}d)`;
      }
    } catch (_) {}

    // ── Top Channels (last 7 days) ─────────────────────────────────────────
    const topRes = await IYT_Analytics.getTopChannels(7, 5, resetHour);
    const topChannels = (topRes?.channels || []).map(ch => ({
      ...ch,
      mins: Math.round((ch.seconds || 0) / 60)
    }));

    const listEl = $('stats-channels-list');
    const emptyEl = $('stats-channels-empty');
    if (listEl) {
      listEl.querySelectorAll('.stats-channel-row').forEach(el => el.remove());
      if (topChannels.length === 0) {
        if (emptyEl) emptyEl.style.display = 'flex';
      } else {
        if (emptyEl) emptyEl.style.display = 'none';
        const palette = ['#D97706', '#007AFF', '#AF52DE', '#10B981', '#6366F1'];
        topChannels.forEach((ch, i) => {
          const row = document.createElement('div');
          row.className = 'stats-channel-row';

          const rank = document.createElement('span');
          rank.className = `stats-channel-rank rank-${i + 1}`;
          rank.textContent = `#${i + 1}`;

          const info = document.createElement('div');
          info.className = 'stats-channel-info';

          const nameRow = document.createElement('div');
          nameRow.className = 'stats-channel-name-row';

          const nameWrap = document.createElement('div');
          nameWrap.style.display = 'inline-flex';
          nameWrap.style.alignItems = 'center';
          nameWrap.style.gap = '6px';
          nameWrap.style.overflow = 'hidden';

          const name = document.createElement('span');
          name.className = 'stats-channel-name';
          name.textContent = ch.name;
          name.title = ch.name;
          nameWrap.appendChild(name);

          // Tag Selector (Study vs Leisure)
          const tagWrap = document.createElement('div');
          tagWrap.className = 'stats-ch-tags';

          const studyBtn = document.createElement('button');
          studyBtn.type = 'button';
          studyBtn.className = `btn-ch-tag tag-study ${ch.tag === 'study' ? 'is-active' : ''}`;
          studyBtn.title = t('stats_learning_tag_study');
          studyBtn.textContent = t('stats_learning_tag_study');
          studyBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const newTag = ch.tag === 'study' ? 'unassigned' : 'study';
            await updateChannelTagAndRefresh(ch.id, newTag, ch.name, todaySecs, settings);
          });

          const leisureBtn = document.createElement('button');
          leisureBtn.type = 'button';
          leisureBtn.className = `btn-ch-tag tag-leisure ${ch.tag === 'leisure' ? 'is-active' : ''}`;
          leisureBtn.title = t('stats_learning_tag_leisure');
          leisureBtn.textContent = t('stats_learning_tag_leisure');
          leisureBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const newTag = ch.tag === 'leisure' ? 'unassigned' : 'leisure';
            await updateChannelTagAndRefresh(ch.id, newTag, ch.name, todaySecs, settings);
          });

          tagWrap.appendChild(studyBtn);
          tagWrap.appendChild(leisureBtn);
          nameWrap.appendChild(tagWrap);

          const pct = document.createElement('span');
          pct.className = 'stats-channel-pct';
          pct.textContent = `${ch.pct}%`;

          nameRow.appendChild(nameWrap);
          nameRow.appendChild(pct);

          const bar = document.createElement('div');
          bar.className = 'stats-channel-bar-wrap';
          const fill = document.createElement('div');
          fill.className = 'stats-channel-bar-fill';
          fill.style.width = `${ch.pct}%`;
          fill.style.background = palette[i] || palette[0];
          bar.appendChild(fill);

          info.appendChild(nameRow);
          info.appendChild(bar);

          const time = document.createElement('span');
          time.className = 'stats-channel-time';
          time.textContent = ch.mins >= 60 ? `${(ch.mins / 60).toFixed(1)}h` : `${ch.mins}m`;

          row.appendChild(rank);
          row.appendChild(info);
          row.appendChild(time);
          listEl.appendChild(row);
        });
      }
    }

    if (typeof IYT_Analytics.getTaggedChannels === 'function') {
      const taggedList = await IYT_Analytics.getTaggedChannels();
      renderTaggedChannelsList(taggedList, todaySecs, settings);
    }
  } catch (_) {
    // Analytics rendering is non-critical — fail silently
  }
}

function hasLeisureCap(s) {
  return _currentIsPro && s.exemptStudyChannels && Number.isInteger(s.leisureLimitMinutes) && s.leisureLimitMinutes > 0;
}

function renderWatchBarStats(s) {
  const secs = s.stats?.todayWatchSeconds || 0;
  const timeFormatted = fmtTime(secs);

  const statsTimeEl = $('stats-time');
  if (statsTimeEl) statsTimeEl.textContent = timeFormatted;
  const counter = $('watch-capsule');
  if (counter) counter.disabled = s.extensionEnabled === false;

  const progWrap = $('watch-prog-wrap');
  const progEl = $('prog-fill');
  const limitLabelEl = $('stats-limit-label');
  if (limitLabelEl) {
    limitLabelEl.disabled = s.extensionEnabled === false;
    limitLabelEl.title = t('stats_btn_set_limit') || 'Configure Limit';
  }

  if (s.dailyLimit?.enabled) {
    const limitMin = IYT_Policy.effectiveLimitMinutes(s, _currentIsPro);
    const isLeisureCap = hasLeisureCap(s);
    const pct = Math.min(100, Math.round((secs / (limitMin * 60)) * 100));

    if (progWrap) progWrap.style.display = 'block';
    if (progEl) {
      progEl.style.width = `${pct}%`;
      progEl.classList.toggle('prog-warning', pct >= 80 && pct < 100);
      progEl.classList.toggle('prog-danger', pct >= 100);
    }
    if (limitLabelEl) {
      limitLabelEl.textContent = isLeisureCap
        ? `${pct}% of ${limitMin}m leisure`
        : (t('stats_limit_progress', [String(pct), String(limitMin)]) || `${pct}% of ${limitMin}m`);
      limitLabelEl.classList.remove('limit-unrestricted');
    }
  } else {
    // When no daily limit is active, hide the arbitrary progress bar
    if (progWrap) progWrap.style.display = 'none';
    if (progEl) {
      progEl.style.width = '0%';
      progEl.classList.remove('prog-warning', 'prog-danger');
    }
    if (limitLabelEl) {
      limitLabelEl.textContent = t('stats_no_limit') || 'No Limit';
      limitLabelEl.classList.add('limit-unrestricted');
    }
  }
}

function formatResetHourLabel(hour) {
  const h = (Number.isFinite(hour) && hour >= 0 && hour <= 23) ? hour : 4;
  if (h === 0) return '12:00 AM (Midnight)';
  if (h === 4) return '4:00 AM';
  if (h === 12) return '12:00 PM';
  return h < 12 ? `${h}:00 AM` : `${h - 12}:00 PM`;
}

function renderStatsPanel(s) {
  _dirtyTabs.delete('stats');
  const secs = s.stats?.todayWatchSeconds || 0;
  const timeFormatted = fmtTime(secs);

  const panelTimeEl = $('stats-panel-time');
  if (panelTimeEl) panelTimeEl.textContent = timeFormatted;

  const resetNoteEl = $('stats-reset-hour-note');
  if (resetNoteEl) {
    const resetHour = s.dailyLimit?.resetHour ?? 4;
    resetNoteEl.textContent = `Resets daily at ${formatResetHourLabel(resetHour)}`;
  }

  const panelStatusEl = $('stats-panel-status');
  const heroProgWrap = $('stats-hero-prog-wrap');
  const heroProgFill = $('stats-hero-prog-fill');
  if (panelStatusEl) panelStatusEl.hidden = !s.dailyLimit?.enabled;

  if (s.dailyLimit?.enabled) {
    const limitMin = IYT_Policy.effectiveLimitMinutes(s, _currentIsPro);
    const isLeisureCap = hasLeisureCap(s);
    const pct = Math.min(100, Math.round((secs / (limitMin * 60)) * 100));

    if (heroProgWrap) heroProgWrap.style.display = 'block';
    if (heroProgFill) {
      heroProgFill.style.width = `${pct}%`;
      heroProgFill.classList.toggle('prog-warning', pct >= 80 && pct < 100);
      heroProgFill.classList.toggle('prog-danger', pct >= 100);
    }
    if (panelStatusEl) {
      panelStatusEl.textContent = isLeisureCap
        ? (secs === 0 ? `0% used · Clean slate (${limitMin}m leisure cap · Study unlimited)` : `${pct}% of ${limitMin}m leisure cap used (Study unlimited)`)
        : (secs === 0 ? `0% used · Clean slate today (${limitMin}m limit)` : `${pct}% of ${limitMin} min limit used today`);
      panelStatusEl.classList.toggle('status-warning', pct >= 80);
    }
  } else {
    if (heroProgWrap) heroProgWrap.style.display = 'none';
    if (panelStatusEl) {
      panelStatusEl.textContent = '';
      panelStatusEl.classList.remove('status-warning');
    }
  }

  renderStatsAnalytics(secs, s).catch(() => {});
}

function renderStats(s) {
  renderWatchBarStats(s);
  if (_activeTab === 'stats') {
    renderStatsPanel(s);
  } else {
    _dirtyTabs.add('stats');
  }
}

const YOUTUBE_CONTENT_URLS = ['*://www.youtube.com/*', '*://m.youtube.com/*'];
let _connectionCheckGeneration = 0;

function isSupportedYouTubeTab(tab) {
  try {
    const url = new URL(tab?.url);
    return ['http:', 'https:'].includes(url.protocol) && ['www.youtube.com', 'm.youtube.com'].includes(url.hostname);
  } catch (_) { return false; }
}

async function checkYouTubeConnection() {
  const generation = ++_connectionCheckGeneration;
  const notice = $('youtube-connection-notice');
  if (!notice || !browser?.tabs) return;
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (generation !== _connectionCheckGeneration) return;
    if (!isSupportedYouTubeTab(tab) || !Number.isInteger(tab.id) || tab.status === 'loading') {
      notice.hidden = true;
      return;
    }
    let timeout;
    let response;
    try {
      response = await Promise.race([
        browser.tabs.sendMessage(tab.id, { type: 'IYT_CONNECTION_CHECK' }),
        new Promise(resolve => { timeout = setTimeout(() => resolve(null), 1500); })
      ]);
    } catch (_) { /* Missing or invalidated content script: offer a reload. */ }
    finally { clearTimeout(timeout); }
    if (generation === _connectionCheckGeneration) notice.hidden = response?.ready === true;
  } catch (_) {
    // An unknown tab or a failed query isn't evidence that YouTube needs a reload.
    if (generation === _connectionCheckGeneration) notice.hidden = true;
  }
}

async function broadcastSettingsToTabs(settings) {
  if (!browser || !browser.tabs) return;
  const contactedTabIds = new Set();

  const sendToTab = (tabId) => {
    if (Number.isInteger(tabId) && !contactedTabIds.has(tabId)) {
      contactedTabIds.add(tabId);
      try {
        browser.tabs.sendMessage(tabId, { type: 'IYT_APPLY_SETTINGS', settings }).catch(() => {});
      } catch (e) {}
    }
  };

  // 1. Primary: match all YouTube URL patterns
  try {
    const tabs = await browser.tabs.query({
      url: YOUTUBE_CONTENT_URLS
    });
    if (Array.isArray(tabs)) {
      for (const tab of tabs) {
        sendToTab(tab.id);
      }
    }
  } catch (e) {}

  // 2. Active tab fallback (requires no tabs permission in MV3)
  try {
    const activeTabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (Array.isArray(activeTabs) && isSupportedYouTubeTab(activeTabs[0])) {
      sendToTab(activeTabs[0].id);
    }
  } catch (e) {}
  // Readiness is checked separately: saving settings does not prove a tab received them.
  await checkYouTubeConnection();
}

/* ── Event Bindings ──────────────────────────────────── */

const SETTING_DIAGRAMS = {
  cinema: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="10" y="8" width="16" height="3" rx="1.5" fill="var(--ink-ghost)"/>
    <rect x="10" y="18" width="180" height="58" rx="3" fill="var(--surface-inset)" stroke="var(--accent)" stroke-width="1.2"/>
    <polygon points="96 42 108 48 96 54" fill="var(--accent)"/>
    <path d="M16 24h6m-6 0v6m168-6h-6m6 0v6m0 40h-6m6 0v-6m-168 6h6m-6 0v-6" stroke="var(--accent)" stroke-width="1.2" stroke-linecap="round"/>
  </svg>`,
  endscreen: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="10" y="8" width="16" height="3" rx="1.5" fill="var(--ink-ghost)"/>
    <rect x="10" y="20" width="124" height="54" rx="3" fill="var(--surface-inset)" stroke="var(--rule-strong)" stroke-width="1"/>
    <rect x="16" y="26" width="52" height="19" rx="2" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="2 2"/>
    <rect x="74" y="26" width="52" height="19" rx="2" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="2 2"/>
    <rect x="16" y="49" width="52" height="19" rx="2" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="2 2"/>
    <rect x="74" y="49" width="52" height="19" rx="2" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="2 2"/>
    <rect x="42" y="38" width="58" height="14" rx="3" fill="var(--accent)"/>
    <text x="71" y="48" font-size="8" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="sans-serif">END SCREENS</text>
    <rect x="142" y="20" width="48" height="15" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="142" y="39" width="48" height="15" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="142" y="58" width="48" height="15" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
  </svg>`,

  endscreenCards: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="10" y="20" width="124" height="54" rx="3" fill="var(--surface-inset)" stroke="var(--rule-strong)" stroke-width="1"/>
    <polygon points="62 42 76 50 62 58" fill="var(--ink-ghost)" opacity="0.4"/>
    <rect x="78" y="24" width="50" height="20" rx="3" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.5"/>
    <circle cx="87" cy="34" r="5" fill="var(--accent)"/>
    <rect x="96" y="31" width="26" height="3" rx="1.5" fill="var(--accent)"/>
    <rect x="96" y="36" width="18" height="2" rx="1" fill="var(--accent)"/>
    <rect x="14" y="52" width="28" height="16" rx="3" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.5"/>
    <rect x="142" y="20" width="48" height="15" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="142" y="39" width="48" height="15" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="142" y="58" width="48" height="15" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
  </svg>`,

  sidebar: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="10" y="20" width="124" height="54" rx="3" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="140" y="18" width="52" height="58" rx="4" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="3 3"/>
    <line x1="144" y1="22" x2="188" y2="72" stroke="var(--accent)" stroke-width="1.5"/>
    <rect x="146" y="40" width="40" height="14" rx="3" fill="var(--accent)"/>
    <text x="166" y="50" font-size="7.5" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="sans-serif">SIDEBAR</text>
  </svg>`,

  shorts: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <text x="14" y="23" font-size="7" font-weight="700" fill="var(--ink-secondary)" font-family="sans-serif">SHORTS SHELF</text>
    <g stroke="var(--accent)" stroke-width="1.4" fill="var(--accent-subtle)">
      <rect x="24" y="28" width="38" height="48" rx="4"/>
      <rect x="81" y="28" width="38" height="48" rx="4"/>
      <rect x="138" y="28" width="38" height="48" rx="4"/>
    </g>
    <line x1="28" y1="32" x2="58" y2="72" stroke="var(--accent)" stroke-width="1.5"/>
    <line x1="85" y1="32" x2="115" y2="72" stroke="var(--accent)" stroke-width="1.5"/>
    <line x1="142" y1="32" x2="172" y2="72" stroke="var(--accent)" stroke-width="1.5"/>
    <rect x="71" y="46" width="58" height="13" rx="3" fill="var(--accent)"/>
    <text x="100" y="55" font-size="7.5" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="sans-serif">BLOCKED</text>
  </svg>`,

  home: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="12" y="18" width="22" height="5" rx="2.5" fill="var(--ink-ghost)" opacity="0.5"/>
    <rect x="38" y="18" width="22" height="5" rx="2.5" fill="var(--ink-ghost)" opacity="0.3"/>
    <rect x="64" y="18" width="22" height="5" rx="2.5" fill="var(--ink-ghost)" opacity="0.3"/>
    <g fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.3">
      <rect x="14" y="28" width="80" height="22" rx="3"/>
      <rect x="106" y="28" width="80" height="22" rx="3"/>
      <rect x="14" y="54" width="80" height="22" rx="3"/>
      <rect x="106" y="54" width="80" height="22" rx="3"/>
    </g>
    <rect x="70" y="42" width="60" height="15" rx="3" fill="var(--accent)"/>
    <text x="100" y="52.5" font-size="7.5" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="sans-serif">HOME FEED</text>
  </svg>`,

  playerDetails: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="10" y="18" width="124" height="42" rx="3" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="10" y="63" width="124" height="15" rx="3" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.3"/>
    <rect x="16" y="67" width="55" height="3" rx="1.5" fill="var(--accent)"/>
    <rect x="16" y="72" width="35" height="2" rx="1" fill="var(--accent)"/>
    <circle cx="85" cy="70.5" r="3" fill="var(--accent)"/>
    <circle cx="95" cy="70.5" r="3" fill="var(--accent)"/>
    <circle cx="105" cy="70.5" r="3" fill="var(--accent)"/>
    <rect x="142" y="18" width="48" height="16" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="142" y="38" width="48" height="16" rx="2" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
  </svg>`,

  channel: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="16" y="24" width="70" height="45" rx="3" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="94" y="28" width="85" height="6" rx="2" fill="var(--ink-secondary)" opacity="0.6"/>
    <rect x="92" y="40" width="94" height="24" rx="3" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.3"/>
    <circle cx="103" cy="52" r="6" fill="var(--accent)"/>
    <rect x="114" y="49" width="38" height="4" rx="2" fill="var(--accent)"/>
    <rect x="156" y="47" width="25" height="10" rx="3" fill="var(--accent)"/>
    <text x="168" y="54.5" font-size="6.5" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="sans-serif">BLOCK</text>
  </svg>`,

  focus: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <rect x="25" y="42" width="150" height="8" rx="4" fill="var(--surface-inset)" stroke="var(--rule-hairline)"/>
    <rect x="25" y="42" width="105" height="8" rx="4" fill="var(--accent)"/>
    <circle cx="100" cy="27" r="10" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.5"/>
    <path d="M97 27v-2a3 3 0 0 1 6 0v2m-8 0h10a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H95a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z" stroke="var(--accent)" stroke-width="1.3" fill="none"/>
    <text x="100" y="65" font-size="8" font-weight="700" fill="var(--ink-primary)" text-anchor="middle" font-family="sans-serif">DAILY TIME LIMIT ACTIVE</text>
  </svg>`,

  lock: `<svg viewBox="0 0 200 85" width="200" height="85" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="192" height="77" rx="5" fill="var(--surface-elevated)" stroke="var(--rule-strong)" stroke-width="1.2"/>
    <line x1="4" y1="14" x2="196" y2="14" stroke="var(--rule-hairline)" stroke-width="1"/>
    <path d="M100 20s22 8 22 24c0 15-22 25-22 25s-22-10-22-25c0-16 22-24 22-24z" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.6"/>
    <path d="M97 42v-3a3 3 0 0 1 6 0v3m-8 0h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H95a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z" stroke="var(--accent)" stroke-width="1.4" fill="none"/>
  </svg>`
};

function getDiagramSVG(helpId) {
  if (helpId === 'help-toggle-fullWindowPlayer') return SETTING_DIAGRAMS.cinema;
  if (helpId === 'help-toggle-blockEndScreens' || helpId === 'help-toggle-blockEndScreenVideowall' || helpId === 'help-toggle-blockEndScreenCards') return SETTING_DIAGRAMS.endscreen;
  if (helpId === 'help-toggle-blockSidebar') return SETTING_DIAGRAMS.sidebar;
  if (helpId === 'help-toggle-blockShorts' || helpId === 'help-toggle-redirectShorts') return SETTING_DIAGRAMS.shorts;
  if (helpId === 'home-feed-description' || helpId === 'home-redirect-description') return SETTING_DIAGRAMS.home;
  if (helpId === 'help-filter-channel' || helpId === 'help-quick-block' || helpId === 'help-filter-keyword') return SETTING_DIAGRAMS.channel;
  if (helpId === 'help-toggle-dailyLimit' || helpId === 'help-focus-session' || helpId === 'help-toggle-softReminder') return SETTING_DIAGRAMS.focus;
  if (helpId === 'help-toggle-focusLockEnabled') return SETTING_DIAGRAMS.lock;
  return null;
}

function bindSettingHelp() {
  const tooltip = $('setting-help-tooltip');
  let trigger = null;
  let pinned = false;
  let hideTimer;
  const hide = () => {
    clearTimeout(hideTimer);
    tooltip.hidden = true;
    trigger = null;
    pinned = false;
  };
  dismissSettingHelp = hide;
  const show = button => {
    clearTimeout(hideTimer);
    if (trigger !== button) pinned = false;
    trigger = button;
    const helpId = button.dataset.help;
    const helpEl = $(helpId);
    const text = helpEl ? helpEl.textContent.trim() : '';
    const diagram = getDiagramSVG(helpId);

    if (!text && !diagram) return;

    tooltip.replaceChildren();
    if (diagram) {
      const wrap = document.createElement('div');
      wrap.className = 'tooltip-diagram-wrap';
      const doc = new DOMParser().parseFromString(diagram, 'image/svg+xml');
      const svgEl = doc.documentElement;
      if (svgEl) wrap.appendChild(svgEl);
      tooltip.appendChild(wrap);
    }
    const content = document.createElement('div');
    content.className = 'tooltip-text-content';
    content.textContent = text;
    tooltip.appendChild(content);

    tooltip.hidden = false;
    const rect = button.getBoundingClientRect();
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const left = document.documentElement.dir === 'rtl' ? rect.right - width : rect.left;
    tooltip.style.left = Math.max(8, Math.min(left, innerWidth - width - 8)) + 'px';
    const top = rect.bottom + height + 8 <= innerHeight - 8 ? rect.bottom + 8 : rect.top - height - 8;
    tooltip.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
  };
  const leave = () => {
    clearTimeout(hideTimer);
    // Keep the explanation available while moving from its icon onto the text.
    hideTimer = setTimeout(() => {
      if (!pinned && document.activeElement !== trigger && !tooltip.matches(':hover')) hide();
    }, 150);
  };
  for (const button of document.querySelectorAll('.setting-help')) {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') show(button);
    });
    button.addEventListener('mouseenter', () => show(button));
    button.addEventListener('pointerleave', leave);
    button.addEventListener('mouseleave', leave);
    button.addEventListener('focus', () => show(button));
    button.addEventListener('blur', hide);
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      if (trigger === button && pinned) hide();
      else { show(button); pinned = true; }
    });
  }
  tooltip.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  tooltip.addEventListener('pointerleave', leave);
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.setting-help, #setting-help-tooltip')) hide();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  document.addEventListener('scroll', event => {
    if (event.target === tooltip) return;
    // Scrolling a focused/hovered icon into view must not dismiss its help.
    const rect = trigger?.getBoundingClientRect();
    const viewport = $('scroll').getBoundingClientRect();
    if (rect && rect.top >= viewport.top && rect.bottom <= viewport.bottom &&
        (trigger.matches(':hover') || document.activeElement === trigger)) show(trigger);
    else hide();
  }, true);
  document.addEventListener('input', hide);
  window.addEventListener('resize', hide);
}

function bindAll() {
  bindSettingHelp();
  $('btn-video-session-start')?.addEventListener('click', startVideoSession);
  $('btn-video-session-finish')?.addEventListener('click', finishVideoSession);
  const sessionLock = $('toggle-focus-session-lock');
  const customInput = $('input-focus-custom');
  const startButton = $('btn-focus-custom-start');
  const durations = document.querySelectorAll('[data-focus-minutes]');
  const syncDuration = () => {
    for (const button of durations) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.focusMinutes) === customInput.valueAsNumber));
    }
  };
  for (const button of durations) {
    button.addEventListener('click', () => {
      customInput.value = button.dataset.focusMinutes;
      syncDuration();
    });
  }
  customInput.addEventListener('input', syncDuration);
  customInput.addEventListener('focus', () => customInput.select());
  const startTimedSession = async () => {
    if (startButton.disabled || IYT_Policy.videoSessionPhase(_s)) return;
    if (!customInput.reportValidity()) return;
    const minutes = customInput.valueAsNumber;
    const locked = sessionLock.checked;
    startButton.disabled = true;
    sessionLock.disabled = true;
    customInput.disabled = true;
    for (const button of durations) button.disabled = true;
    try {
      renderAll(await StorageManager.startFocusSession(minutes, locked));
    } catch (error) {
      showToast(error.message);
      renderProtectionStatus();
    }
  };
  startButton.addEventListener('click', startTimedSession);
  customInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      startTimedSession();
    }
  });
  $('btn-end-focus-session').addEventListener('click', async () => {
    try { renderAll(await StorageManager.endFocusSession()); }
    catch (error) { showToast(error.message); }
  });
  $('toggle-limitWarning').addEventListener('change', async event => {
    try { renderAll(await StorageManager.updateNestedSetting('dailyLimit', 'warningEnabled', event.target.checked)); }
    catch (error) { showToast(error.message); renderAll(_s); }
  });
  $('toggle-limitExemptStudy')?.addEventListener('change', async event => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      event.target.checked = false;
      showToast('Study Channel Exemption requires Pro');
      openProModal();
      return;
    }
    const willEnable = event.target.checked;
    if (willEnable && _s?.dailyLimit?.enabled && isFocusLockActive()) {
      await interceptSettingChange(
        'exemptStudyChannels',
        true,
        () => { event.target.checked = false; },
        async () => {
          const updated = await StorageManager.updateSetting('exemptStudyChannels', true);
          if (updated) {
            _s = updated;
            renderAll(updated);
            broadcastSettingsToTabs(updated);
          }
        }
      );
      return;
    }
    try {
      const updated = await StorageManager.updateSetting('exemptStudyChannels', willEnable);
      if (updated) {
        _s = updated;
        renderAll(updated);
        broadcastSettingsToTabs(updated);
      }
    } catch (error) {
      showToast(error.message);
      renderAll(_s);
    }
  });
  $('select-leisureLimitMinutes')?.addEventListener('change', async event => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      event.target.value = String(_s?.leisureLimitMinutes || 0);
      showToast('Leisure Watch Cap requires Pro');
      openProModal();
      return;
    }
    const val = parseInt(event.target.value, 10);
    const nextVal = Number.isInteger(val) && val >= 0 && val <= 1440 ? val : 0;
    try {
      const updated = await StorageManager.updateSetting('leisureLimitMinutes', nextVal);
      if (updated) {
        _s = updated;
        renderAll(updated);
        broadcastSettingsToTabs(updated);
      }
    } catch (error) {
      showToast(error.message);
      renderAll(_s);
    }
  });
  const modalObserver = new MutationObserver(() => {
    const modal = [...document.querySelectorAll('.iyt-modal-overlay')].find(el => el.style.display !== 'none');
    if (modal) IYT_Dialog.open(modal); else IYT_Dialog.close();
  });
  document.querySelectorAll('.iyt-modal-overlay').forEach(el => modalObserver.observe(el, { attributes: true, attributeFilter: ['style'] }));
  // Tab Bar navigation
  const sidebarTabs = document.querySelectorAll('#tab-bar .tab-btn');
  sidebarTabs.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      if (tab) switchTab(tab);
    });
    btn.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const count = sidebarTabs.length;
      let next;
      switch (event.key) {
        case 'ArrowDown': next = (index + 1) % count; break;
        case 'ArrowUp': next = (index + count - 1) % count; break;
        case 'Home': next = 0; break;
        case 'End': next = count - 1; break;
        default: return;
      }
      event.preventDefault();
      sidebarTabs[next].focus();
      if (next !== index) switchTab(sidebarTabs[next].dataset.tab);
    });
  });

  // Block tab accordion section header buttons
  for (const sec of ACCORDION_SECTIONS) {
    const secEl = $(`sec-${sec}`);
    const btn = secEl?.querySelector('.sh-btn');
    if (btn) {
      btn.addEventListener('click', () => toggleAccordion(sec));
    }
  }

  // Toggle all accordions (Collapse All / Expand All)
  const btnToggleAll = $('btn-toggle-all-accordions');
  if (btnToggleAll) {
    btnToggleAll.addEventListener('click', toggleAllAccordions);
  }

  // Focus tab modular feature card collapse/expand
  document.querySelectorAll('.focus-card-header').forEach(header => {
    header.addEventListener('click', () => {
      const cardName = header.getAttribute('data-card');
      if (cardName) toggleFocusCard(cardName);
    });
    header.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const cardName = header.getAttribute('data-card');
        if (cardName) toggleFocusCard(cardName);
      }
    });
  });

  // YouTube reload needed button
  $('btn-reload-youtube')?.addEventListener('click', async () => {
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (tab?.id && isSupportedYouTubeTab(tab)) {
        if (typeof browser.tabs.reload === 'function') {
          browser.tabs.reload(tab.id);
        }
        window.close();
      }
    } catch (_) {}
  });

  // Pending Unlock banner cancel
  $('btn-cancel-unlock').addEventListener('click', async () => {
    await StorageManager.updateNestedSetting('focusLock', 'pendingUnlock', null);
    if (_s?.focusLock) _s.focusLock.pendingUnlock = null;
    renderPendingUnlockBanner();
  });

  // 1st-Run Welcome Card dismiss
  $('btn-dismiss-welcome')?.addEventListener('click', dismissWelcomeCard);
  $('btn-skip-setup')?.addEventListener('click', async () => {
    await dismissWelcomeCard();
    $('toggle-blockShorts')?.focus();
  });
  $('btn-open-wizard-from-card')?.addEventListener('click', () => {
    browser.tabs.create({ url: browser.runtime.getURL('ui/welcome.html') });
    window.close();
  });
  $('welcome-setup-form')?.addEventListener('submit', saveWelcomeSetup);


  // Quick Search Bar in Distractions Tab
  const searchInput = $('input-toggle-search');
  const clearBtn = $('btn-clear-search');

  if (searchInput) {
    searchInput.addEventListener('input', e => {
      filterToggles(e.target.value);
    });

    searchInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && searchInput.value.trim()) {
        const firstBlockControl = [...$('setting-controls').querySelectorAll('.row input.chk, .row select')]
          .find(control => !control.disabled && control.getClientRects().length > 0);
        const firstResult = firstBlockControl || $('setting-search-shortcuts')?.querySelector('button');
        if (firstResult) {
          e.preventDefault();
          firstResult.focus();
        }
      }
      if (e.key === 'Escape') {
        searchInput.value = '';
        filterToggles('');
        searchInput.blur();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        filterToggles('');
        searchInput.focus();
      }
    });
  }

  // Quick Modes Preset dropdown
  const selectPreset = $('select-preset');
  if (selectPreset) {
    selectPreset.addEventListener('change', (e) => {
      applyPreset(e.target.value);
    });
  }

  $('select-thumbnails')?.addEventListener('change', async ({ target }) => {
    const mode = target.value;
    target.disabled = true;
    try {
      renderAll(await StorageManager.updateSettings({
        hideThumbnails: mode === 'hidden',
        neutralThumbnails: mode === 'neutral'
      }));
    } finally { renderBlockingControls(); }
  });

  // Home feed mode selector
  for (const select of document.querySelectorAll('[data-home-feed]')) {
    select.addEventListener('change', async () => {
      const mode = select.value;
      if (!['show', 'limit', 'hide'].includes(mode)) return;
      for (const control of document.querySelectorAll('[data-home-feed]')) control.disabled = true;
      try {
        renderAll(await StorageManager.updateSettings({
          blockHomeFeed: mode === 'hide',
          limitHomeFeed: mode === 'limit'
        }));
      } finally { renderHomeFeedControls(); }
    });
  }

  // Homepage redirect selector
  const selectHomeRedirect = $('select-homeRedirect');
  if (selectHomeRedirect) {
    selectHomeRedirect.addEventListener('change', async (e) => {
      const val = e.target.value;
      if (!['none', 'subscriptions', 'watchLater', 'history'].includes(val)) return;
      const updated = await StorageManager.updateSetting('homeRedirect', val);
      if (updated) _s = updated;
      else if (_s) _s.homeRedirect = val;
      broadcastSettingsToTabs(_s);
      renderAll(_s);
    });
  }

  // Simple distraction toggles
  for (const key of TOGGLES) {
    const el = $(`toggle-${key}`);
    if (!el) continue;
    el.addEventListener('change', async () => {
      const targetVal = el.checked;

      // Turning protections OFF is intercepted if Focus Lock is active
      if (!targetVal && isFocusLockActive()) {
        await interceptSettingChange(
          key,
          false,
          () => { el.checked = true; },
          async () => {
            const updated = await StorageManager.updateSetting(key, false);
            if (updated) _s = updated;
            else if (_s) _s[key] = false;
            broadcastSettingsToTabs(_s);
            renderAll(_s);
          }
        );
      } else {
        const updates = { [key]: targetVal };
        const updated = await StorageManager.updateSettings(updates);
        if (updated) _s = updated;
        broadcastSettingsToTabs(_s);
        if (key === 'extensionEnabled') {
          document.body.classList.toggle('ext-off', !targetVal);
          const badge = $('ext-badge');
          if (badge) {
            badge.textContent = targetVal ? (t('status_active') || 'Active') : (t('status_paused') || 'Paused');
          }
        }
        updateAccordionBadges(_s);
        updatePresetUI();
      }
    });
  }

  async function updateNestedSafely(parentKey, childKey, value, onRevert) {
    try {
      const updated = await StorageManager.updateNestedSetting(parentKey, childKey, value);
      if (updated) {
        _s = updated;
        renderAll(updated);
        broadcastSettingsToTabs(updated);
      }
      return updated;
    } catch (err) {
      if (typeof onRevert === 'function') onRevert();
      if (_s) renderAll(_s);
      if (err?.code !== 'IYT_DEFERRED' && err?.code !== 'LOCKED') {
        showToast(err?.message || 'Could not save setting');
      }
      return null;
    }
  }

  // Intent Gate Toggle (Pro Gated)
  $('toggle-intentGateEnabled')?.addEventListener('change', async e => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      e.target.checked = false;
      showToast('Mindful Intent Gate requires Pro');
      openProModal();
      return;
    }
    const targetVal = e.target.checked;
    if (!targetVal && isFocusLockActive()) {
      await interceptSettingChange(
        'intentGate.enabled',
        false,
        () => { e.target.checked = true; },
        async () => {
          await updateNestedSafely('intentGate', 'enabled', false, () => { e.target.checked = true; });
        }
      );
    } else {
      $('intent-gate-expand')?.classList.toggle('open', targetVal);
      await updateNestedSafely('intentGate', 'enabled', targetVal, () => {
        e.target.checked = !targetVal;
        $('intent-gate-expand')?.classList.toggle('open', !targetVal);
      });
    }
  });

  // Intent Gate duration selector
  $('select-intentGateDuration')?.addEventListener('change', async e => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      e.target.value = String(_s?.intentGate?.durationSeconds || 5);
      showToast('Mindful Intent Gate requires Pro');
      openProModal();
      return;
    }
    const secs = Number(e.target.value) || 5;
    await updateNestedSafely('intentGate', 'durationSeconds', secs, () => {
      e.target.value = String(_s?.intentGate?.durationSeconds || 5);
    });
  });

  // Intent Gate recheck selector
  $('select-intentGateRecheck')?.addEventListener('change', async e => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      e.target.value = String(_s?.intentGate?.recheckMinutes || 0);
      showToast('Mindful Intent Gate requires Pro');
      openProModal();
      return;
    }
    const mins = Number(e.target.value) || 0;
    const prevRecheck = String(_s?.intentGate?.recheckMinutes || 0);
    if (isFocusLockActive()) {
      const curRecheck = _s?.intentGate?.recheckMinutes || 0;
      if (curRecheck > 0 && (mins === 0 || mins > curRecheck)) {
        await interceptSettingChange(
          'intentGate.recheckMinutes',
          mins,
          () => { e.target.value = String(curRecheck); },
          async () => {
            await updateNestedSafely('intentGate', 'recheckMinutes', mins, () => { e.target.value = String(curRecheck); });
          }
        );
        return;
      }
    }
    await updateNestedSafely('intentGate', 'recheckMinutes', mins, () => { e.target.value = prevRecheck; });
  });

  // Intent Gate scope selector (Per tab vs All YouTube tabs)
  $('select-intentGateScope')?.addEventListener('change', async e => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      e.target.value = _s?.intentGate?.scope === 'site' ? 'site' : 'tab';
      showToast('Mindful Intent Gate requires Pro');
      openProModal();
      return;
    }
    const nextScope = e.target.value === 'site' ? 'site' : 'tab';
    const curScope = _s?.intentGate?.scope || 'tab';
    if (isFocusLockActive() && curScope === 'site' && nextScope !== 'site') {
      await interceptSettingChange(
        'intentGate.scope',
        nextScope,
        () => { e.target.value = curScope; },
        async () => {
          await updateNestedSafely('intentGate', 'scope', nextScope, () => { e.target.value = curScope; });
        }
      );
      return;
    }
    await updateNestedSafely('intentGate', 'scope', nextScope, () => { e.target.value = curScope; });
  });

  // Nested: soft reminder
  $('toggle-softReminder').addEventListener('change', async e => {
    const targetVal = e.target.checked;
    if (!targetVal && isFocusLockActive()) {
      await interceptSettingChange(
        'softReminder.enabled',
        false,
        () => { e.target.checked = true; },
        async () => {
          await StorageManager.updateNestedSetting('softReminder', 'enabled', false);
          $('soft-reminder-expand').classList.remove('open');
        }
      );
    } else {
      await StorageManager.updateNestedSetting('softReminder', 'enabled', targetVal);
      $('soft-reminder-expand').classList.toggle('open', targetVal);
    }
  });

  $('select-softReminderInterval').addEventListener('change', async e => {
    if (e.target.value === 'custom') {
      _softCustomMode = true;
      $('soft-reminder-custom-wrap').style.display = 'inline-flex';
      const input = $('input-softReminderCustom');
      if (!input.value) {
        input.value = _s?.softReminder?.intervalMinutes || 30;
      }
      input.focus();
      input.select();
    } else {
      _softCustomMode = false;
      $('soft-reminder-custom-wrap').style.display = 'none';
      await StorageManager.updateNestedSetting('softReminder', 'intervalMinutes', Number(e.target.value));
    }
  });

  $('input-softReminderCustom').addEventListener('input', async e => {
    if (isFocusLockActive()) return;
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val) && val > 0 && val <= 1440) {
      await StorageManager.updateNestedSetting('softReminder', 'intervalMinutes', val);
    }
  });

  $('input-softReminderCustom').addEventListener('blur', async e => {
    let val = parseInt(e.target.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    if (val > 1440) val = 1440;
    e.target.value = val;
    await StorageManager.updateNestedSetting('softReminder', 'intervalMinutes', val);
  });

  // Preview soft reminder toast on active YouTube tab
  const btnPreviewSoft = $('btn-preview-soft-reminder');
  if (btnPreviewSoft) {
    btnPreviewSoft.addEventListener('click', async () => {
      try {
        const softMin = _s?.softReminder?.intervalMinutes || 30;
        const tabs = await browser.tabs.query({ active: true, currentWindow: true });
        const activeTab = tabs && tabs[0];
        const isYt = activeTab?.url && (activeTab.url.includes('youtube.com') || activeTab.url.includes('youtu.be'));

        if (activeTab?.id && isYt) {
          await browser.tabs.sendMessage(activeTab.id, {
            type: 'IYT_PREVIEW_TOAST',
            minutes: softMin
          });
          const span = btnPreviewSoft.querySelector('span');
          const originalText = span ? span.textContent : 'Preview';
          if (span) span.textContent = t('btn_preview_sent') || 'Sent!';
          btnPreviewSoft.classList.add('is-sent');
          setTimeout(() => {
            if (span) span.textContent = originalText;
            btnPreviewSoft.classList.remove('is-sent');
          }, 1500);
        } else {
          showToast(t('toast_preview_need_yt') || 'Open a YouTube tab to preview the reminder toast');
        }
      } catch (e) {
        showToast(t('toast_preview_need_yt') || 'Open a YouTube tab to preview the reminder toast');
      }
    });
  }

  // Nested: daily limit
  $('toggle-dailyLimit').addEventListener('change', async e => {
    const targetVal = e.target.checked;
    if (!targetVal && isFocusLockActive()) {
      await interceptSettingChange(
        'dailyLimit.enabled',
        false,
        () => { e.target.checked = true; },
        async () => {
          await StorageManager.updateNestedSetting('dailyLimit', 'enabled', false);
          $('daily-limit-expand').classList.remove('open');
        }
      );
    } else {
      await StorageManager.updateNestedSetting('dailyLimit', 'enabled', targetVal);
      if (targetVal) {
        await StorageManager.updateNestedSetting('stats', 'limitDismissedToday', false);
      }
      $('daily-limit-expand').classList.toggle('open', targetVal);
    }
  });

  $('select-dailyLimitMinutes').addEventListener('change', async e => {
    if (e.target.value === 'custom') {
      _dailyCustomMode = true;
      $('daily-limit-custom-wrap').style.display = 'inline-flex';
      const input = $('input-dailyLimitCustom');
      if (!input.value) {
        input.value = _s?.dailyLimit?.limitMinutes || 60;
      }
      input.focus();
      input.select();
    } else {
      _dailyCustomMode = false;
      $('daily-limit-custom-wrap').style.display = 'none';
      const val = Number(e.target.value);
      await StorageManager.updateNestedSetting('dailyLimit', 'limitMinutes', val);
      await StorageManager.updateNestedSetting('stats', 'limitDismissedToday', false);
    }
  });

  $('input-dailyLimitCustom').addEventListener('input', async e => {
    if (isFocusLockActive()) return;
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val) && val > 0 && val <= 1440) {
      await StorageManager.updateNestedSetting('dailyLimit', 'limitMinutes', val);
      await StorageManager.updateNestedSetting('stats', 'limitDismissedToday', false);
    }
  });

  $('input-dailyLimitCustom').addEventListener('blur', async e => {
    let val = parseInt(e.target.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    if (val > 1440) val = 1440;
    e.target.value = val;
    await StorageManager.updateNestedSetting('dailyLimit', 'limitMinutes', val);
    await StorageManager.updateNestedSetting('stats', 'limitDismissedToday', false);
  });

  $('select-dailyLimitResetHour')?.addEventListener('change', async e => {
    const val = parseInt(e.target.value, 10);
    if (isNaN(val) || val < 0 || val > 23) return;
    await updateNestedSafely('dailyLimit', 'resetHour', val, () => {
      e.target.value = String(_s?.dailyLimit?.resetHour ?? 4);
    });
  });

  // Focus Lock toggle
  $('toggle-focusLockEnabled').addEventListener('change', async e => {
    const willEnable = e.target.checked;
    if (willEnable) {
      if (_s.focusLock?.pin) {
        await updateNestedSafely('focusLock', 'enabled', true, () => { e.target.checked = false; });
        if (_s?.focusLock?.enabled) $('focus-lock-config-wrap').style.display = 'block';
      } else {
        e.target.checked = false;
        showPinModal('setup');
      }
    } else {
      // Disabling Focus Lock goes through PIN + cooldown flow!
      e.target.checked = true;
      await interceptSettingChange(
        'focusLock.enabled',
        false,
        () => { e.target.checked = true; },
        async () => {
          const updated = await updateNestedSafely('focusLock', 'enabled', false, () => { e.target.checked = true; });
          if (updated) $('focus-lock-config-wrap').style.display = 'none';
        }
      );
    }
  });

  // Focus Lock cooldown selector
  $('select-focusLockCooldown').addEventListener('change', async e => {
    const minutes = Number(e.target.value);
    await updateNestedSafely('focusLock', 'cooldownMinutes', minutes, () => {
      e.target.value = String(_s?.focusLock?.cooldownMinutes || 10);
    });
  });

  // Focus Lock unlock method selector (all unlock methods Free Forever)
  $('select-focusLockUnlockType')?.addEventListener('change', async e => {
    const val = e.target.value;
    const prevEffective = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.effectiveUnlockType === 'function'
      ? IYT_Policy.effectiveUnlockType(_s, _currentIsPro)
      : (_s?.focusLock?.unlockType || 'pin');
    await updateNestedSafely('focusLock', 'unlockType', val, () => {
      e.target.value = prevEffective;
    });
  });

  // Focus Lock phrase style selector
  $('select-focusLockPhraseType')?.addEventListener('change', async e => {
    const val = e.target.value;
    await updateNestedSafely('focusLock', 'phraseType', val, () => {
      e.target.value = _s?.focusLock?.phraseType || 'reflective';
    });
  });

  $('input-focusLockCustomPhrase')?.addEventListener('input', e => {
    const val = e.target.value.trim();
    syncCustomPhraseMeta(val);
    const errEl = $('focusLockCustomPhrase-error');
    if (errEl && (val.length === 0 || val.length >= 20)) {
      errEl.style.display = 'none';
      e.target.removeAttribute('aria-invalid');
    }
  });

  $('input-focusLockCustomPhrase')?.addEventListener('change', async e => {
    const val = e.target.value.trim().slice(0, 150);
    const errEl = $('focusLockCustomPhrase-error');
    syncCustomPhraseMeta(val);
    if (val.length > 0 && val.length < 20) {
      if (errEl) errEl.style.display = 'block';
      e.target.setAttribute('aria-invalid', 'true');
      return;
    }
    if (errEl) errEl.style.display = 'none';
    e.target.removeAttribute('aria-invalid');
    await updateNestedSafely('focusLock', 'customPhrase', val, () => {
      e.target.value = _s?.focusLock?.customPhrase || '';
      syncCustomPhraseMeta(e.target.value);
    });
  });

  // Focus Lock PIN setup modal actions
  $('btn-save-setup-pin').addEventListener('click', async () => {
    const pin1 = $('input-setup-pin').value.trim();
    const pin2 = $('input-setup-pin-confirm').value.trim();
    const errorEl = $('setup-pin-error');

    if (pin1.length !== 4 || !/^\d{4}$/.test(pin1)) {
      errorEl.textContent = t('focus_lock_error_invalid_pin') || 'PIN must be exactly 4 digits.';
      errorEl.style.display = 'block';
      return;
    }
    if (pin1 !== pin2) {
      errorEl.textContent = t('focus_lock_error_mismatch') || 'PINs do not match. Please try again.';
      errorEl.style.display = 'block';
      return;
    }

    const hashed = await hashPin(pin1);
    await StorageManager.updateSetting('focusLock', {
      ..._s.focusLock,
      pin: hashed,
      enabled: true
    });

    hidePinModals();
    $('toggle-focusLockEnabled').checked = true;
    $('focus-lock-config-wrap').style.display = 'block';
  });

  $('btn-cancel-setup-pin').addEventListener('click', hidePinModals);

  // Focus Lock PIN verify modal actions
  const submitPinVerify = async () => {
    const lock = _s?.focusLock || {};
    const unlockType = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.effectiveUnlockType === 'function'
      ? IYT_Policy.effectiveUnlockType(_s, _currentIsPro)
      : (lock.unlockType || 'pin');
    const requiresPin = unlockType !== 'phrase';
    const requiresPhrase = unlockType === 'phrase' || unlockType === 'both';
    const errorEl = $('verify-pin-error');

    let pin = null;
    if (requiresPin) {
      pin = $('input-verify-pin').value.trim();
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        errorEl.textContent = t('focus_lock_error_invalid_pin') || 'PIN must be exactly 4 digits.';
        errorEl.style.display = 'block';
        return;
      }

      const hashed = await hashPin(pin);
      if (hashed !== lock.pin) {
        errorEl.textContent = t('focus_lock_error_incorrect_pin') || 'Incorrect PIN. Try again.';
        errorEl.style.display = 'block';
        $('input-verify-pin').value = '';
        $('input-verify-pin').focus();
        return;
      }
    }

    let phrase = null;
    if (requiresPhrase) {
      phrase = $('input-verify-phrase')?.value.trim() || '';
      const expected = StorageManager.getFrictionPhrase(lock);
      if (phrase !== expected.trim()) {
        errorEl.textContent = 'Commitment phrase does not match. Please type it exactly.';
        errorEl.style.display = 'block';
        return;
      }
    }

    const callback = _pendingVerificationCallback;
    hidePinModals();
    if (callback) await callback({ pin, phrase });
  };

  $('btn-submit-verify-pin').addEventListener('click', submitPinVerify);

  // Auto-submit when user enters 4th digit (if only PIN is required)
  $('input-verify-pin').addEventListener('input', e => {
    const unlockType = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.effectiveUnlockType === 'function'
      ? IYT_Policy.effectiveUnlockType(_s, _currentIsPro)
      : (_s?.focusLock?.unlockType || 'pin');
    if (unlockType === 'pin' && e.target.value.trim().length === 4) {
      submitPinVerify();
    }
  });

  // Real-time character matching & anti-paste on friction phrase textarea
  const phraseInputEl = $('input-verify-phrase');
  if (phraseInputEl) {
    phraseInputEl.addEventListener('input', () => {
      const lock = _s?.focusLock || {};
      const expected = StorageManager.getFrictionPhrase(lock);
      const typed = phraseInputEl.value;
      const counterEl = $('verify-phrase-counter');
      if (counterEl) counterEl.textContent = `${typed.length} / ${expected.length}`;

      const isMatchSoFar = expected.startsWith(typed);
      phraseInputEl.classList.toggle('is-error', !isMatchSoFar && typed.length > 0);
      const isComplete = typed.trim() === expected.trim();
      phraseInputEl.classList.toggle('is-matched', isComplete);

      const unlockType = typeof IYT_Policy !== 'undefined' && typeof IYT_Policy.effectiveUnlockType === 'function'
        ? IYT_Policy.effectiveUnlockType(_s, _currentIsPro)
        : (lock.unlockType || 'pin');
      const requiresPin = unlockType !== 'phrase';
      const pinComplete = !requiresPin || $('input-verify-pin').value.trim().length === 4;
      const submitBtn = $('btn-submit-verify-pin');
      if (submitBtn) {
        submitBtn.disabled = !(isComplete && pinComplete);
      }
    });

    phraseInputEl.addEventListener('paste', e => {
      e.preventDefault();
      const warn = $('verify-phrase-paste-warn');
      if (warn) {
        warn.style.display = 'inline';
        setTimeout(() => { warn.style.display = 'none'; }, 2500);
      }
    });

    phraseInputEl.addEventListener('drop', e => e.preventDefault());
  }

  // Enter to submit, Escape to cancel
  $('input-verify-pin').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      submitPinVerify();
    } else if (e.key === 'Escape') {
      hidePinModals();
    }
  });

  $('btn-cancel-verify-pin').addEventListener('click', hidePinModals);

  // Focus Lock PIN setup modal keyboard support
  $('input-setup-pin').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      $('input-setup-pin-confirm').focus();
    } else if (e.key === 'Escape') {
      hidePinModals();
    }
  });

  $('input-setup-pin-confirm').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      $('btn-save-setup-pin').click();
    } else if (e.key === 'Escape') {
      hidePinModals();
    }
  });

  // Scheduled Blocking master toggle
  $('toggle-scheduledBlockingEnabled').addEventListener('change', async e => {
    const willEnable = e.target.checked;
    if (!willEnable && isFocusLockActive()) {
      await interceptSettingChange(
        'scheduledBlocking.enabled',
        false,
        () => { e.target.checked = true; },
        async () => {
          await StorageManager.updateNestedSetting('scheduledBlocking', 'enabled', false);
        }
      );
    } else {
      await StorageManager.updateNestedSetting('scheduledBlocking', 'enabled', willEnable);
    }
  });

  // Scheduled Blocking inline form controls
  $('btn-add-schedule').addEventListener('click', () => openScheduleForm());
  $('btn-cancel-schedule').addEventListener('click', closeScheduleForm);

  document.querySelectorAll('#schedule-day-chips .day-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('active');
    });
  });

  $('btn-save-schedule').addEventListener('click', async () => {
    const errorEl = $('schedule-form-error');
    errorEl.style.display = 'none';

    const label = $('schedule-input-label').value.trim();
    if (!label) {
      errorEl.textContent = t('schedule_validation_label') || 'Please enter a schedule label.';
      errorEl.style.display = 'block';
      return;
    }

    const activeDays = [];
    document.querySelectorAll('#schedule-day-chips .day-chip.active').forEach(chip => {
      activeDays.push(parseInt(chip.getAttribute('data-day'), 10));
    });

    if (activeDays.length === 0) {
      errorEl.textContent = t('schedule_validation_days') || 'Please select at least one day.';
      errorEl.style.display = 'block';
      return;
    }

    const startTime = $('schedule-input-start').value;
    const endTime = $('schedule-input-end').value;
    if (!startTime || !endTime) {
      errorEl.textContent = t('schedule_validation_times') || 'Please specify both start and end times.';
      errorEl.style.display = 'block';
      return;
    }

    let mode = 'full';
    document.getElementsByName('schedule-mode').forEach(r => {
      if (r.checked) mode = r.value;
    });

    if (mode === 'study_allowlist') {
      const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
      if (!isPro) {
        showToast('Study Allowlist Schedule requires Pro');
        openProModal();
        return;
      }
    }

    const editId = $('schedule-edit-id').value;
    const schedules = [...(_s.scheduledBlocking?.schedules || [])];
    let savedId = editId;

    if (editId) {
      const existing = schedules.find(x => x.id === editId);
      if (existing) {
        existing.label = label;
        existing.days = activeDays;
        existing.startTime = startTime;
        existing.endTime = endTime;
        existing.mode = mode;
      }
    } else {
      const newId = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `sched_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      savedId = newId;
      schedules.push({
        id: newId,
        label,
        days: activeDays,
        startTime,
        endTime,
        mode,
        enabled: true
      });
    }

    _s = await StorageManager.saveSchedule(schedules.find(s => s.id === savedId));

    closeScheduleForm();
    renderSchedulesList(_s);
  });

  // Schedule Profiles 1-Click Toggles (Free Presets)
  $('btn-profile-work')?.addEventListener('click', () => toggleScheduleProfile('work'));
  $('btn-profile-evening')?.addEventListener('click', () => toggleScheduleProfile('evening'));
  $('btn-profile-night')?.addEventListener('click', () => toggleScheduleProfile('night'));

  // Peak Hours Heatmap CTA (Pro)
  $('btn-heatmap-schedule')?.addEventListener('click', async () => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      openProModal();
      return;
    }
    const btn = $('btn-heatmap-schedule');
    const start = btn?.dataset.start;
    const end = btn?.dataset.end;
    if (!start || !end || btn.disabled) return;

    await switchTab('focus');
    if (_activeTab !== 'focus') return;
    if ($('card-focus-schedule').classList.contains('collapsed')) {
      await toggleFocusCard('schedule');
    }
    if (_activeTab !== 'focus') return;
    openScheduleForm();
    const labelInput = $('schedule-input-label');
    const startInput = $('schedule-input-start');
    const endInput = $('schedule-input-end');
    if (labelInput) labelInput.value = t('stats_busiest_schedule_label');
    if (startInput) startInput.value = start;
    if (endInput) endInput.value = end;

    $('schedule-form-wrap').scrollIntoView({ block: 'start' });
    showToast(t('stats_busiest_schedule_prefill'));
  });

  // Watch Analytics Export (CSV & JSON) (Pro)
  $('btn-export-csv')?.addEventListener('click', async () => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) { openProModal(); return; }
    try {
      const csv = await IYT_Analytics.exportWatchData('csv');
      const todayStr = StorageManager.getTodayString();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `intentional-yt-analytics-${todayStr}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded watch analytics (CSV) 📊');
    } catch (_) {
      showToast('Failed to export CSV');
    }
  });

  $('btn-export-json')?.addEventListener('click', async () => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) { openProModal(); return; }
    try {
      const json = await IYT_Analytics.exportWatchData('json');
      const todayStr = StorageManager.getTodayString();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `intentional-yt-analytics-${todayStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded watch analytics (JSON) 📊');
    } catch (_) {
      showToast('Failed to export JSON');
    }
  });

  // Chart Segmented Switcher (7 Days vs Peak Hours PRO vs Progress PRO)
  const STATS_CHART_TABS = [
    { btnId: 'btn-chart-tab-days', viewId: 'stats-view-days', pro: false },
    { btnId: 'btn-chart-tab-hours', viewId: 'stats-view-hours', pro: true },
    { btnId: 'btn-chart-tab-progress', viewId: 'stats-view-progress', pro: true }
  ];
  const activateStatsChartTab = async (targetBtnId) => {
    const target = STATS_CHART_TABS.find(tab => tab.btnId === targetBtnId);
    if (!target) return;
    if (target.pro) {
      const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
      if (!isPro) { openProModal(); return; }
    }
    for (const tab of STATS_CHART_TABS) {
      const active = tab.btnId === targetBtnId;
      $(tab.btnId)?.classList.toggle('is-active', active);
      $(tab.btnId)?.setAttribute('aria-selected', String(active));
      const view = $(tab.viewId);
      if (view) view.style.display = active ? 'block' : 'none';
    }
  };
  for (const [index, tab] of STATS_CHART_TABS.entries()) {
    const button = $(tab.btnId);
    button?.addEventListener('click', () => { activateStatsChartTab(tab.btnId).catch(() => {}); });
    button?.addEventListener('keydown', event => {
      const count = STATS_CHART_TABS.length;
      const rtl = document.documentElement.dir === 'rtl';
      let next;
      switch (event.key) {
        case 'Home': next = 0; break;
        case 'End': next = count - 1; break;
        case 'ArrowLeft':
        case 'ArrowRight':
          next = (index + ((event.key === 'ArrowRight') !== rtl ? 1 : -1) + count) % count;
          break;
        default: return;
      }
      event.preventDefault();
      // Leave activation to Enter or Space so navigation never opens a Pro prompt.
      $(STATS_CHART_TABS[next].btnId).focus();
    });
  }

  // KPI Focus Score card click -> scroll to Focus Meter or open Pro Modal if not pro
  $('kpi-focus-card')?.addEventListener('click', async () => {
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      openProModal();
      return;
    }
    $('stats-channels-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  $('btn-tag-channel-study')?.addEventListener('click', () => handleManualChannelTag('study'));
  $('btn-tag-channel-leisure')?.addEventListener('click', () => handleManualChannelTag('leisure'));
  $('input-stats-channel-tag')?.addEventListener('input', (e) => {
    const errEl = $('stats-channel-tag-error');
    if (errEl) errEl.hidden = true;
    e.target.removeAttribute('aria-invalid');
  });
  $('input-stats-channel-tag')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleManualChannelTag('study');
    }
  });

  // Watch bar capsule click -> navigate to Stats tab
  $('watch-capsule')?.addEventListener('click', () => {
    switchTab('stats');
  });

  $('stats-limit-label')?.addEventListener('click', () => openDailyLimit({ fromFooter: true }));

  // Appearance / Theme selector in Settings tab
  const themeSel = $('select-themeMode');
  if (themeSel) {
    themeSel.addEventListener('change', async e => {
      const selectedTheme = e.target.value;
      await StorageManager.updateSetting('themeMode', selectedTheme);
      if (_s) _s.themeMode = selectedTheme;
      applyTheme(selectedTheme, _s?.appearancePreset || 'default');
    });
  }

  // Pro Surface Finish preset selector in Settings tab
  const presetGroup = $('appearance-presets-group');
  if (presetGroup) {
    const chips = Array.from(presetGroup.querySelectorAll('.appearance-chip'));
    const selectPreset = async (rawPreset) => {
      const chosen = normalizeAppearancePreset(rawPreset);
      if (chosen !== 'default' && typeof IYT_Licensing !== 'undefined' && !(await IYT_Licensing.isPro())) {
        showToast('Surface finishes require Intentional YT Pro');
        openProModal();
        return;
      }
      try {
        await StorageManager.updateSetting('appearancePreset', chosen);
      } catch (err) {
        if (err?.code === 'PRO_REQUIRED') {
          showToast('Surface finishes require Intentional YT Pro');
          openProModal();
          renderProState().catch(() => {});
          return;
        }
        throw err;
      }
      if (chosen !== 'default') _currentIsPro = true;
      if (_s) _s.appearancePreset = chosen;
      applyTheme(_s?.themeMode || 'auto', chosen);
      renderAppearancePresets(chosen, _currentIsPro);
    };

    chips.forEach((chip, idx) => {
      chip.addEventListener('click', () => {
        selectPreset(chip.getAttribute('data-preset')).catch(() => {});
      });
      chip.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
        const forward = e.key === 'ArrowDown' || (isRtl ? e.key === 'ArrowLeft' : e.key === 'ArrowRight');
        const nextIdx = (idx + (forward ? 1 : -1) + chips.length) % chips.length;
        const nextChip = chips[nextIdx];
        if (!nextChip) return;
        nextChip.focus();
        selectPreset(nextChip.getAttribute('data-preset')).catch(() => {});
      });
    });
  }

  // Relocated Language selector in Settings tab
  const langSel = $('select-userLanguage');
  if (langSel) {
    langSel.addEventListener('change', async e => {
      const selectedLang = e.target.value;
      await StorageManager.updateSetting('userLanguage', selectedLang);
      if (_s) _s.userLanguage = selectedLang;
      if (typeof I18N !== 'undefined') {
        await I18N.setLanguage(selectedLang);
      }
      localizeDOM();
      if (_s) renderAll(_s);
    });
  }

  // Settings tab: click "About Intentional YT" row -> navigate to About tab
  const rowOpenAbout = $('row-open-about');
  if (rowOpenAbout) {
    rowOpenAbout.addEventListener('click', () => {
      switchTab('about');
    });
    rowOpenAbout.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        switchTab('about');
      }
    });
  }

  // Smart Store Review link detection (Firefox AMO vs Edge Add-ons vs Chrome Web Store)
  const linkRateStore = $('link-rate-store');
  const labelRateStore = $('label-rate-store');
  const isFirefox = typeof navigator !== 'undefined' && navigator.userAgent.includes('Firefox');
  const isEdge = typeof navigator !== 'undefined' && (navigator.userAgent.includes('Edg/') || navigator.userAgent.includes('Edge/'));
  if (linkRateStore) {
    linkRateStore.href = isFirefox
      ? 'https://addons.mozilla.org/en-US/firefox/addon/intentional-yt/reviews/'
      : isEdge
      ? 'https://microsoftedge.microsoft.com/addons/detail/intentional-yt-youtube-/jjgijacfockomgkhljkhalhapnloonbb'
      : 'https://chromewebstore.google.com/detail/intentional-yt/plhapakjiekkfhpjmhmjaplnbckpndbg/reviews';
  }
  const reviewLink = $('link-review-prompt');
  if (reviewLink && linkRateStore) reviewLink.href = linkRateStore.href;
  const dismissReview = () => { $('review-card').style.display = 'none'; };
  reviewLink?.addEventListener('click', dismissReview);
  $('btn-dismiss-review')?.addEventListener('click', dismissReview);
  if (isFirefox) {
    if (linkRateStore) {
      linkRateStore.title = t('setting_rate_firefox') || 'Rate on Firefox AMO';
    }
    if (labelRateStore) {
      labelRateStore.setAttribute('data-i18n', 'setting_rate_firefox');
      labelRateStore.textContent = t('setting_rate_firefox') || 'Rate on Firefox AMO';
    }
  } else if (isEdge) {
    if (linkRateStore) {
      linkRateStore.title = t('setting_rate_edge') || 'Rate on Edge Add-ons';
    }
    if (labelRateStore) {
      labelRateStore.setAttribute('data-i18n', 'setting_rate_edge');
      labelRateStore.textContent = t('setting_rate_edge') || 'Rate on Edge Add-ons';
    }
  }

  // Backup & Restore: Export Settings
  $('btn-export-settings')?.addEventListener('click', async () => {
    try {
      const current = IYT_validate(await StorageManager.getSettings(), true);
      const exportData = JSON.stringify({ schemaVersion: 1, settings: current }, null, 2);
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = StorageManager.getTodayString();
      a.href = url;
      a.download = `intentional-yt-settings-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(t('settings_exported') || 'Settings exported successfully');
    } catch (err) {
      console.error('[IYT] Export settings failed:', err);
    }
  });

  // Backup & Restore: Import Settings
  const triggerImportFile = () => {
    const fileInput = $('input-import-file');
    if (fileInput) {
      fileInput.value = '';
      fileInput.click();
    }
  };

  $('btn-import-settings')?.addEventListener('click', () => {
    if (isFocusLockActive()) {
      interceptSettingChange(
        'importSettings',
        true,
        null,
        triggerImportFile
      );
    } else {
      triggerImportFile();
    }
  });

  $('input-import-file')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 250000) { showToast('Settings file is too large (maximum 250 KB).'); return; }
    const reader = new FileReader();
    reader.onload = async event => {
      try {
        const text = event.target?.result;
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Invalid JSON format');
        }
        const merged = await StorageManager.importSettings(parsed);
        _s = merged;
        applyTheme(merged.themeMode || 'auto', merged.appearancePreset || 'default');
        if (merged.userLanguage && typeof I18N !== 'undefined') {
          await I18N.setLanguage(merged.userLanguage);
          localizeDOM();
        }
        broadcastSettingsToTabs(merged);
        renderAll(merged);
        showToast(t('settings_imported') || 'Settings imported successfully');
      } catch (err) {
        if (err.code === 'IYT_DEFERRED') return;
        console.error('[IYT] Import settings failed:', err);
        showToast(err.message || t('settings_import_failed'));
      }
    };
    reader.readAsText(file);
  });

  // Reset Defaults in-page confirmation modal
  let _confirmResetAction = null;
  function showConfirmResetModal(onConfirm) {
    _confirmResetAction = onConfirm;
    const modal = $('modal-confirm-reset');
    if (modal) modal.style.display = 'flex';
  }

  function hideConfirmResetModal() {
    const modal = $('modal-confirm-reset');
    if (modal) modal.style.display = 'none';
    _confirmResetAction = null;
  }

  $('btn-confirm-reset-ok')?.addEventListener('click', async () => {
    const action = _confirmResetAction;
    hideConfirmResetModal();
    if (action) await action();
  });

  $('btn-confirm-reset-cancel')?.addEventListener('click', hideConfirmResetModal);

  // Reset all settings to default in Settings tab
  $('btn-reset-defaults').addEventListener('click', () => {
    const doReset = async () => {
      await StorageManager.resetToDefaults();
      const fresh = await StorageManager.getSettings();
      broadcastSettingsToTabs(fresh);
      renderAll(fresh);
      showToast('All settings reset to default');
    };

    if (isFocusLockActive()) {
      interceptSettingChange(
        'resetDefaults',
        true,
        null,
        () => showConfirmResetModal(doReset)
      );
    } else {
      showConfirmResetModal(doReset);
    }
  });



  // Simple vs Advanced Mode switches
  for (const button of document.querySelectorAll('#hd .mode-pill-btn')) {
    button.addEventListener('click', async () => {
      const uiMode = button.dataset.mode;
      applyUIMode(uiMode);
      await browser.storage.local.set({ uiMode });
    });
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const other = button.dataset.mode === 'simple' ? $('btn-mode-advanced') : $('btn-mode-simple');
      other.focus();
      other.click();
    });
  }

  $('btn-switch-to-advanced')?.addEventListener('click', async () => {
    applyUIMode('advanced');
    await browser.storage.local.set({ uiMode: 'advanced' });
  });

    

  // 1-Click Shareable Preset
  $('btn-share-setup')?.addEventListener('click', async () => {
    try {
      const { url } = await StorageManager.exportShareableSetup();
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast('Share link copied to clipboard!');
      } else {
        prompt('Copy your 1-click setup link:', url);
      }
    } catch (err) {
      showToast('Error sharing setup: ' + err.message);
    }
  });

  let _importedPresetData = null;
  const modalImport = $('import-preset-modal');
  const inputImport = $('input-import-preset');
  const previewImport = $('import-preset-preview');
  const previewName = $('preset-preview-name');
  const previewTags = $('preset-preview-tags');
  const errorImport = $('import-preset-error');
  const btnConfirmImport = $('btn-confirm-import-preset');
  const btnPastePreset = $('btn-paste-preset');

  function openImportPresetModal() {
    if (!modalImport) return;
    _importedPresetData = null;
    if (inputImport) inputImport.value = '';
    if (previewImport) previewImport.style.display = 'none';
    if (previewTags) previewTags.innerHTML = '';
    if (errorImport) { errorImport.style.display = 'none'; errorImport.textContent = ''; }
    if (btnConfirmImport) btnConfirmImport.disabled = true;
    modalImport.style.display = 'flex';
    setTimeout(() => inputImport?.focus(), 50);
  }

  function closeImportPresetModal() {
    if (modalImport) modalImport.style.display = 'none';
    _importedPresetData = null;
  }

  function renderPresetPreview(parsed) {
    if (!parsed || !parsed.settings) return;
    const s = parsed.settings;
    if (previewName) previewName.textContent = parsed.name || 'Shared Setup';

    const tags = [];
    if (s.blockShorts) tags.push({ text: 'Hide Shorts' });
    if (s.redirectShorts) tags.push({ text: 'Redirect Shorts' });
    if (s.blockHomeFeed) tags.push({ text: 'Hide Home Feed' });
    if (s.limitHomeFeed) tags.push({ text: 'Limit Home (15)' });
    if (s.blockRecommended) tags.push({ text: 'Hide Suggestions' });
    if (s.blockSidebar) tags.push({ text: 'Hide Sidebar' });
    if (s.blockComments) tags.push({ text: 'Hide Comments' });
    if (s.blockEndScreens) tags.push({ text: 'Clean End Screen' });
    if (s.fullWindowPlayer) tags.push({ text: 'Full-Window Player' });
    if (s.hideThumbnails) tags.push({ text: 'Hide Thumbnails' });
    if (s.neutralThumbnails) tags.push({ text: 'Neutral Thumbnails' });
    if (s.disableAutoplay) tags.push({ text: 'No Autoplay' });
    if (s.blockExploreAndTrending) tags.push({ text: 'Hide Trending' });
    if (s.channelBlocklist?.length) tags.push({ text: `${s.channelBlocklist.length} Channels`, special: 'channel' });
    if (s.keywordBlocklist?.length) tags.push({ text: `${s.keywordBlocklist.length} Keywords`, special: 'keyword' });

    if (previewTags) {
      previewTags.innerHTML = '';
      if (tags.length === 0) {
        const span = document.createElement('span');
        span.className = 'preset-tag-chip';
        span.textContent = 'Custom Preferences';
        previewTags.appendChild(span);
      } else {
        tags.forEach(t => {
          const span = document.createElement('span');
          span.className = 'preset-tag-chip' + (t.special ? ` special-${t.special}` : '');
          span.textContent = t.text;
          previewTags.appendChild(span);
        });
      }
    }
  }

  function handlePresetInputChange(val) {
    const raw = (val || '').trim();
    if (!raw) {
      _importedPresetData = null;
      if (previewImport) previewImport.style.display = 'none';
      if (errorImport) { errorImport.style.display = 'none'; errorImport.textContent = ''; }
      if (btnConfirmImport) btnConfirmImport.disabled = true;
      return;
    }
    try {
      const parsed = StorageManager.decodeShareableSetup(raw);
      _importedPresetData = parsed;
      if (errorImport) { errorImport.style.display = 'none'; errorImport.textContent = ''; }
      renderPresetPreview(parsed);
      if (previewImport) previewImport.style.display = 'flex';
      if (btnConfirmImport) btnConfirmImport.disabled = false;
    } catch (err) {
      _importedPresetData = null;
      if (previewImport) previewImport.style.display = 'none';
      if (btnConfirmImport) btnConfirmImport.disabled = true;
      if (errorImport) {
        errorImport.textContent = err.message || 'Invalid setup link or code';
        errorImport.style.display = 'block';
      }
    }
  }

  $('btn-import-preset-link')?.addEventListener('click', openImportPresetModal);
  $('btn-close-import-preset-modal')?.addEventListener('click', closeImportPresetModal);
  $('btn-cancel-import-preset')?.addEventListener('click', closeImportPresetModal);

  modalImport?.addEventListener('click', (e) => {
    if (e.target === modalImport) closeImportPresetModal();
  });

  inputImport?.addEventListener('input', (e) => handlePresetInputChange(e.target.value));

  inputImport?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && _importedPresetData && !btnConfirmImport?.disabled) {
      e.preventDefault();
      btnConfirmImport.click();
    } else if (e.key === 'Escape') {
      closeImportPresetModal();
    }
  });

  btnPastePreset?.addEventListener('click', async () => {
    try {
      if (navigator?.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (inputImport && text) {
          inputImport.value = text;
          handlePresetInputChange(text);
          inputImport.focus();
        }
      } else {
        inputImport?.focus();
      }
    } catch (_) {
      inputImport?.focus();
      showToast('Press Ctrl+V or right-click to paste');
    }
  });

  btnConfirmImport?.addEventListener('click', async () => {
    if (!_importedPresetData || !inputImport) return;
    try {
      const result = await StorageManager.importShareableSetup(inputImport.value);
      closeImportPresetModal();
      showToast(`Setup "${result.name}" applied!`);
    } catch (err) {
      showToast(err.message || 'Failed to apply preset');
    }
  });

  $('btn-open-options-page')?.addEventListener('click', () => {
    if (browser?.runtime?.openOptionsPage) {
      browser.runtime.openOptionsPage();
    } else {
      browser.tabs.create({ url: browser.runtime.getURL('ui/options.html') });
    }
    window.close();
  });
  $('btn-open-welcome-wizard')?.addEventListener('click', () => {
    browser.tabs.create({ url: browser.runtime.getURL('ui/welcome.html') });
    window.close();
  });

  // Stats dashboard action buttons
  async function openDailyLimit({ study = false, fromFooter = false } = {}) {
    await switchTab('focus');
    if (_activeTab !== 'focus') return;
    if ($('card-focus-time').classList.contains('collapsed')) {
      await toggleFocusCard('time');
    }
    if (_activeTab !== 'focus') return;
    const toggle = $('toggle-dailyLimit');
    if (fromFooter && toggle.checked && hasLeisureCap(_s)) {
      $('row-leisure-cap').scrollIntoView({ block: 'center' });
      $('select-leisureLimitMinutes').focus({ preventScroll: true });
      return;
    }
    if (study && toggle.checked) {
      $('row-limit-exempt-study').scrollIntoView({ block: 'center' });
      $('toggle-limitExemptStudy').focus({ preventScroll: true });
      return;
    }
    const duration = $('select-dailyLimitMinutes');
    const target = !toggle.checked ? toggle
      : duration.value === 'custom' ? $('input-dailyLimitCustom') : duration;
    $('row-daily-limit').scrollIntoView({ block: 'start' });
    target.focus({ preventScroll: true });
    if (study) showToast(t('study_limit_setup_hint'));
  }
  $('btn-stats-goto-focus')?.addEventListener('click', () => openDailyLimit());
  $('btn-stats-panel-reset')?.addEventListener('click', async () => {
    await StorageManager.resetDailyStats();
    showToast(t('stats_reset_toast') || 'Daily watch time reset');
  });

  // Pro License Modal triggers & actions
  $('btn-header-pro')?.addEventListener('click', openProModal);
  $('btn-sidebar-pro')?.addEventListener('click', openProModal);
  $('row-open-pro-modal')?.addEventListener('click', openProModal);
  $('btn-close-pro-modal')?.addEventListener('click', closeProModal);
  $('btn-dismiss-pro-modal')?.addEventListener('click', closeProModal);
  $('btn-activate-license')?.addEventListener('click', handleActivateLicense);
  $('btn-deactivate-license')?.addEventListener('click', handleDeactivateLicense);
  $('btn-verify-license-online')?.addEventListener('click', handleVerifyLicenseOnline);
  $('input-license-key')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleActivateLicense();
    } else if (e.key === 'Escape') {
      closeProModal();
    }
  });

  // 1-Click Buy Pro external navigation
  $('link-buy-pro')?.addEventListener('click', (e) => {
    e.preventDefault();
    const url = 'https://www.intentionalyt.me/pro';
    if (typeof browser !== 'undefined' && browser?.tabs?.create) {
      browser.tabs.create({ url });
    } else {
      window.open(url, '_blank');
    }
  });

  // Global delegated click listener for any PRO badge or explicit pro trigger
  document.addEventListener('click', (e) => {
    const jumpRow = e.target.closest('.pro-guardrail-row[data-pro-jump]');
    if (jumpRow) {
      const targetKey = jumpRow.dataset.proJump;
      closeProModal();
      if (targetKey === 'study-limit') return openDailyLimit({ study: true });
      if (targetKey === 'analytics') {
        switchTab('stats');
        return;
      }
      if (targetKey === 'appearance') {
        switchTab('settings').then(() => {
          $('row-appearance-presets')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }).catch(() => {});
        return;
      }
      switchTab('focus').then(() => {
        const targetIdMap = {
          intent: 'card-focus-intent',
          'one-video': 'btn-video-session-start'
        };
        const card = targetKey === 'intent' ? $('card-focus-intent') : null;
        if (card?.classList.contains('collapsed')) {
          card.classList.remove('collapsed');
          card.querySelector('.focus-card-header')?.setAttribute('aria-expanded', 'true');
          saveFocusCardState?.();
        }
        const scrollTarget = $(targetIdMap[targetKey]) || card;
        scrollTarget?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }).catch(() => {});
      return;
    }
    const trigger = e.target.closest('.badge-pro-micro, [data-open-pro], .btn-pro-trigger');
    if (trigger) {
      e.preventDefault();
      e.stopPropagation();
      openProModal();
    }
  });

  const modalPro = $('modal-pro-license');
  modalPro?.addEventListener('click', (e) => {
    if (e.target === modalPro) closeProModal();
  });

  // Channel & Keyword Blocklist Form Actions
  $('btn-add-channel')?.addEventListener('click', () => handleAddBlocklistEntry('channel'));
  $('input-channel-blocklist')?.addEventListener('input', e => {
    $('channel-input-error').hidden = true;
    e.target.removeAttribute('aria-invalid');
  });
  $('input-channel-blocklist')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddBlocklistEntry('channel');
    }
  });

  $('btn-add-keyword')?.addEventListener('click', () => handleAddBlocklistEntry('keyword'));
  document.querySelectorAll('.keyword-pack-chip').forEach(btn => {
    btn.addEventListener('click', () => applyKeywordPack(btn.dataset.pack));
  });
  $('input-keyword-blocklist')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddBlocklistEntry('keyword');
    }
  });

  // Clear all buttons
  const clearDialog = $('confirm-clear-list');
  let pendingClear = null;
  for (const type of ['channel', 'keyword']) {
    $('btn-clear-' + type + 's')?.addEventListener('click', () => {
      const key = getListSettingKey(type);
      const items = _s[key];
      if (!items?.length) return;
      pendingClear = { type, key, mode: _s.filterMode, items: [...items] };
      $('clear-list-title').textContent = `${filterControlLabel(type)} (${items.length})`;
      clearDialog.showModal();
    });
  }
  const listChanged = settings => {
    const { key, mode, items } = pendingClear;
    return settings.filterMode !== mode || settings[key]?.length !== items.length ||
      items.some((item, index) => settings[key][index] !== item);
  };
  $('btn-cancel-clear-list')?.addEventListener('click', () => clearDialog.close());
  clearDialog?.addEventListener('click', event => {
    if (event.target !== clearDialog) return;
    const box = clearDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) clearDialog.close();
  });
  clearDialog?.addEventListener('close', () => {
    if (!clearDialog.open) pendingClear = null;
  });
  $('btn-confirm-clear-list')?.addEventListener('click', async () => {
    if (!clearDialog.open || !pendingClear) return;
    const { type, key, items } = pendingClear;
    clearDialog.close();
    _s = await StorageManager.clearList(key, items);
    broadcastSettingsToTabs(_s);
    renderFilterMode();
    $(`input-${type}-blocklist`).focus();
    showToast(listToastMessage(key, 'cleared'));
  });

  // Filter Mode & Allowlist Action selectors
  $('btn-mode-blocklist')?.addEventListener('click', async () => {
    if (_s?.filterMode === 'blocklist') return;
    try {
      _s = await StorageManager.updateSetting('filterMode', 'blocklist');
      broadcastSettingsToTabs(_s);
      renderFilterMode();
      showToast(t('toast_mode_blocklist') || 'Switched to Blocklist mode');
    } catch (err) {
      if (err?.code === 'LOCKED') showToast(err.message);
    }
  });

  $('btn-mode-allowlist')?.addEventListener('click', async () => {
    if (_s?.filterMode === 'allowlist') return;
    try {
      _s = await StorageManager.updateSetting('filterMode', 'allowlist');
      broadcastSettingsToTabs(_s);
      renderFilterMode();
      showToast(t('toast_mode_allowlist') || 'Switched to Allowlist mode');
    } catch (err) {
      if (err?.code === 'LOCKED') showToast(err.message);
    }
  });

  // Backdrop click dismisses any active modal overlay
  document.querySelectorAll('.iyt-modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) {
        hidePinModals();
        hideConfirmResetModal();
        closeImportPresetModal();
      }
    });
  });

  // Global Escape key dismisses modals, '/' focuses search
  document.addEventListener('keydown', e => {
    if (clearDialog?.open) return;
    if (e.key === 'Escape') {
      hidePinModals();
      hideConfirmResetModal();
      closeImportPresetModal();
      closeProModal();
    } else if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      switchTab('block');
      const search = $('input-toggle-search');
      search?.focus();
      search?.select();
    }
  });

  // Live update when settings write while popup is open
  browser.storage.onChanged.addListener(async changes => {
    if (changes.welcomeDismissed?.newValue === true) {
      const card = $('welcome-card');
      if (card) card.style.display = 'none';
    }
    if (changes.videoSessionNotice?.newValue) showVideoSessionNotice(changes.videoSessionNotice.newValue);
    if (changes.proLicense || changes.proTrial) {
      renderProState().catch(() => {});
    }
    if (changes.usage?.newValue) _latestUsageStats = changes.usage.newValue.stats;
    if (changes.usage?.newValue && !changes.settings) {
      if (_s) { _s.stats = changes.usage.newValue.stats; renderStats(_s); renderProtectionStatus(); }
    } else if (changes.analytics && _s && !changes.settings) {
      // Exempt study time can change or reset without changing the daily budget.
      const day = StorageManager.getTodayString(_s.dailyLimit?.resetHour ?? 4);
      const { oldValue, newValue } = changes.analytics;
      if (oldValue?.dailyHistory?.[day]?.totalSeconds !== newValue?.dailyHistory?.[day]?.totalSeconds) {
        renderStats(_s);
      }
    }
    if (changes.settings?.newValue) {
      if (clearDialog?.open && listChanged(changes.settings.newValue)) clearDialog.close();
      const newSettings = await StorageManager.getSettings();
      if (
        changes.settings.oldValue?.themeMode !== newSettings.themeMode ||
        changes.settings.oldValue?.appearancePreset !== newSettings.appearancePreset
      ) {
        applyTheme(newSettings.themeMode || 'auto', newSettings.appearancePreset || 'default');
      }
      if (changes.settings.oldValue?.userLanguage !== newSettings.userLanguage) {
        if (typeof I18N !== 'undefined') {
          await I18N.setLanguage(newSettings.userLanguage || 'auto');
        }
        localizeDOM();
      }
      renderAll(newSettings);
    }
  });
}

async function init() {
  const [s, lic, storedTab, storedAccordions, storedWelcome, storedFocusCards, storedUiMode] = await Promise.all([
    StorageManager.getSettings(),
    typeof IYT_Licensing !== 'undefined' ? IYT_Licensing.getLicense().catch(() => null) : Promise.resolve(null),
    browser.storage.local.get('activeTab'),
    browser.storage.local.get('accordionCollapsed'),
    browser.storage.local.get('welcomeDismissed'),
    browser.storage.local.get('focusCardsCollapsed'),
    browser.storage.local.get('uiMode')
  ]);

  if (lic && typeof lic.isPro === 'boolean') {
    _currentIsPro = lic.isPro;
  }

  applyTheme(s.themeMode || 'auto', s.appearancePreset || 'default');

  if (typeof I18N !== 'undefined') {
    await I18N.setLanguage(s.userLanguage || 'auto');
  }
  localizeDOM();

  const softPresets = ['15', '30', '45', '60', '90'];
  _softCustomMode = !softPresets.includes(String(s.softReminder?.intervalMinutes || 30));

  const dailyPresets = ['15', '30', '45', '60', '90', '120'];
  _dailyCustomMode = !dailyPresets.includes(String(s.dailyLimit?.limitMinutes || 60));

  // Select initial tab before renderAll() so inactive tabs stay lazy-deferred until opened.
  const rawTab = storedTab?.activeTab || 'block';
  const initialTab = $(`panel-${rawTab}`) ? rawTab : 'block';
  applyActiveTabDOM(initialTab);

  // Apply persisted or default UI mode (simple vs advanced)
  const uiMode = storedUiMode?.uiMode || 'simple';
  applyUIMode(uiMode);

  restoreAccordionState(storedAccordions?.accordionCollapsed);
  restoreFocusCardState(storedFocusCards?.focusCardsCollapsed);
  renderAll(s);
  bindAll();
  browser.storage.local.get('videoSessionNotice').then(data => showVideoSessionNotice(data.videoSessionNotice)).catch(() => {});

  // Show 1st-run welcome card if not dismissed yet
  if (!storedWelcome?.welcomeDismissed) {
    initializeWelcomeSetup(s);
    const welcomeCard = $('welcome-card');
    if (welcomeCard) welcomeCard.style.display = 'flex';
  }
  checkYouTubeConnection();
  refreshVideoInfo();
  browser.tabs.onActivated?.addListener(() => { checkYouTubeConnection(); refreshVideoInfo(); });
  browser.tabs.onUpdated?.addListener((_tabId, changeInfo, tab) => {
    if (tab.active && (changeInfo.status || changeInfo.url)) { checkYouTubeConnection(); refreshVideoInfo(); }
  });
  try {
    const response = await browser.runtime.sendMessage({ type: 'IYT_REVIEW_PROMPT' });
    if (response?.show) $('review-card').style.display = 'flex';
  } catch (_) { /* A review request must never prevent using the popup. */ }
}

document.addEventListener('DOMContentLoaded', init);
