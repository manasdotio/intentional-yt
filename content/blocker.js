/**
 * blocker.js — Intentional YT v3
 * Applies CSS classes to <html> based on settings. No dynamic JS blocking.
 * Event-driven blocking with batched DOM maintenance.
 */

'use strict';

var browser = globalThis.browser || globalThis.chrome;

const CLASS_MAP = {
  blockHomeFeed:               'iyt-no-home-feed',
  blockChannelHome:            'iyt-no-channel-home',
  limitHomeFeed:               'iyt-limit-home-feed',
  blockSidebar:                'iyt-no-sidebar',
  blockRecommended:            'iyt-no-recommended',
  blockLiveChat:               'iyt-no-live-chat',
  blockPlaylist:               'iyt-no-playlist',
  blockEndScreens:             'iyt-no-endscreens',
  blockComments:               'iyt-no-comments',
  blockMixPlaylists:           'iyt-no-mix-playlists',
  blockMerch:                  'iyt-no-merch',
  blockVideoInfo:              'iyt-no-video-info',
  blockVideoButtons:           'iyt-no-video-buttons',
  blockChannelInfo:            'iyt-no-channel-info',
  blockVideoDescription:       'iyt-no-video-desc',
  blockIrrelevantSearchResults:'iyt-no-irrelevant-search',
  blockExploreAndTrending:     'iyt-no-explore',
  blockShorts:                 'iyt-no-shorts',
  blockSubscriptionsFeed:      'iyt-no-subscriptions',
  disableAutoplay:             'iyt-no-autoplay',
  disableHoverPreviews:        'iyt-no-hover-previews',
  fullWindowPlayer:            'iyt-full-window-player',
  hideThumbnails:              'iyt-no-thumbnails',
  neutralThumbnails:           'iyt-neutral-thumbnails',
  grayscaleMode:               'iyt-grayscale',
};

const html = document.documentElement;
let _rawSettings = null;
let _settings = null;
let _snoozeTimer = null;
let _studyChannels = [];
let _studyChannelsSig = '';
let _cachedBaseAllowlistRef = null;
let _cachedMergedAllowlist = null;

let _isPro = typeof IYT_Licensing === 'undefined';

function isStudyAllowlistScheduleActive(settings = _settings) {
  return typeof IYT_Policy !== 'undefined'
    && typeof IYT_Policy.studyAllowlistActive === 'function'
    && IYT_Policy.studyAllowlistActive(settings, new Date(), _isPro);
}

function getEffectiveChannelAllowlist(settings = _settings) {
  const base = settings?.channelAllowlist || [];
  if (!isStudyAllowlistScheduleActive(settings) || _studyChannels.length === 0) return base;
  if (_cachedBaseAllowlistRef === base && _cachedMergedAllowlist) return _cachedMergedAllowlist;
  _cachedBaseAllowlistRef = base;
  _cachedMergedAllowlist = [...new Set([...base, ..._studyChannels])];
  return _cachedMergedAllowlist;
}

async function refreshStudyChannels(rescan = false) {
  if (typeof IYT_Analytics === 'undefined' || typeof IYT_Analytics.getStudyChannels !== 'function') return;
  try {
    const list = await IYT_Analytics.getStudyChannels();
    const sig = JSON.stringify(list);
    if (sig !== _studyChannelsSig) {
      _studyChannelsSig = sig;
      _studyChannels = list;
      _cachedMergedAllowlist = null;
      if (rescan && _settings) scanAllCards(document);
    }
  } catch (_) {}
}

function normalizePathname(target) {
  if (typeof target !== 'string' || !target) return (typeof window !== 'undefined' && window.location?.pathname) || '';
  const clean = target.replace(/^[a-zA-Z]+:\/\/[^/]+/, '').split('?')[0].split('#')[0];
  return clean.startsWith('/') ? clean : '/' + clean;
}

function isHomePage(target) {
  const p = target ? normalizePathname(target) : ((typeof window !== 'undefined' && window.location?.pathname) || '');
  return p === '/' || p === '';
}

function updateHomePageState(targetPath) {
  const currentPath = normalizePathname(targetPath);
  const channel = currentPath.match(/^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)(?:\/(.*))?$/);
  html.toggleAttribute('data-iyt-is-channel', !!channel);
  html.toggleAttribute('data-iyt-is-channel-home', !!channel && (!channel[1] || /^featured\/?$/.test(channel[1])));
  if (isHomePage(currentPath)) {
    html.setAttribute('data-iyt-is-home', 'true');
  } else {
    html.removeAttribute('data-iyt-is-home');
  }
  pauseBlockedChannelVideos();
}

// CSS hides channel Home content; separately stop its player from continuing
// invisibly. Capture play events so late-mounted/autoplaying trailers stop too.
function pauseBlockedChannelVideos() {
  if (!isEffectiveActive(_settings) || !_settings.blockChannelHome || !html.hasAttribute('data-iyt-is-channel-home')) return;
  document.querySelectorAll('ytd-browse video, ytm-browse video').forEach(video => {
    if (!video.paused) video.pause();
  });
}

document.addEventListener('play', event => {
  if (event.target.matches?.('ytd-browse video, ytm-browse video')) pauseBlockedChannelVideos();
  if (event.target.matches?.('ytd-video-preview video, ytd-inline-preview-renderer video, #video-preview video, .ytp-inline-preview-ui video')) {
    if (isEffectiveActive(_settings) && _settings.disableHoverPreviews) {
      event.target.pause();
    }
  }
}, true);

// Initial home page state detection
updateHomePageState();

const BLOCKED_SHORTS_VIDEO_SELECTORS = 'ytd-shorts video, #shorts-container video, #shorts-player video, ytd-reel-video-renderer video, ytm-shorts-page video, ytm-reel-video-renderer video';

function isShortsRoute(targetPath) {
  const path = normalizePathname(targetPath);
  return path === '/shorts' || path.startsWith('/shorts/');
}

function pauseBlockedShortsVideos() {
  if (!isEffectiveActive(_settings) || !_settings.blockShorts) return;
  document.querySelectorAll(BLOCKED_SHORTS_VIDEO_SELECTORS).forEach(video => {
    if (!video.paused) video.pause();
  });
  if (isShortsRoute()) {
    document.querySelectorAll('video').forEach(video => {
      if (!video.paused) video.pause();
    });
  }
}

document.addEventListener('play', event => {
  if (event.target.tagName === 'VIDEO' && (event.target.matches?.(BLOCKED_SHORTS_VIDEO_SELECTORS) || isShortsRoute())) {
    pauseBlockedShortsVideos();
  }
}, true);

document.addEventListener('playing', event => {
  if (event.target.tagName === 'VIDEO' && (event.target.matches?.(BLOCKED_SHORTS_VIDEO_SELECTORS) || isShortsRoute())) {
    pauseBlockedShortsVideos();
  }
}, true);

function isEffectiveActive(settings) { return IYT_Policy.active(settings); }

function clearSnoozeTimers() {
  if (_snoozeTimer) {
    clearTimeout(_snoozeTimer);
    _snoozeTimer = null;
  }
}

function onSnoozeExpired() {
  clearSnoozeTimers();
  if (_rawSettings) {
    _rawSettings = { ..._rawSettings, snoozeUntil: null };
  }
  if (_settings) {
    _settings.snoozeUntil = null;
    applyResolvedSettings(_rawSettings || _settings);
  }
  StorageManager.updateSetting('snoozeUntil', null).catch(() => {});
  applyAllSettings().catch(error => {
    if (!/Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(String(error?.stack || error?.message || error || '')) && error?.code !== 'CONTEXT_INVALIDATED' && !(error instanceof TypeError && /undefined|null|sendMessage/i.test(String(error?.stack || error)))) console.warn('[IYT] Snooze update failed', error);
  });
}

function scheduleSnoozeWakeup(settings) {
  clearSnoozeTimers();
  if (!settings?.snoozeUntil) return;

  const now = Date.now();
  if (now >= settings.snoozeUntil) {
    onSnoozeExpired();
    return;
  }

  // Background alarms and focus/visibility wake checks cover background/sleep expiry.
  const ms = Math.min(2147483647, Math.max(50, settings.snoozeUntil - now));
  _snoozeTimer = setTimeout(() => {
    if (_settings?.snoozeUntil && Date.now() < _settings.snoozeUntil) {
      scheduleSnoozeWakeup(_settings);
      return;
    }
    onSnoozeExpired();
  }, ms);
}

function checkSnoozeExpiry() {
  if (_settings?.snoozeUntil && Date.now() >= _settings.snoozeUntil) {
    onSnoozeExpired();
  }
}

function checkShortsRedirect(settings) {
  if (!isEffectiveActive(settings) || !settings.redirectShorts) return;
  const path = window.location.pathname;
  if (path === '/shorts' || path === '/shorts/') {
    window.location.replace('/');
    return;
  }
  const match = path.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    const videoId = match[1];
    const searchParams = new URLSearchParams(window.location.search);
    const qs = searchParams.toString() ? '&' + searchParams.toString() : '';
    window.location.replace('/watch?v=' + encodeURIComponent(videoId) + qs);
  }
}

function extractPathFromNavEvent(e) {
  if (!e) return null;
  const detail = e.detail;
  if (typeof detail === 'string') return detail;
  if (typeof detail?.url === 'string') return detail.url;
  const webUrl = detail?.endpoint?.commandMetadata?.webCommandMetadata?.url;
  if (typeof webUrl === 'string') return webUrl;
  const canonUrl = detail?.endpoint?.browseEndpoint?.canonicalBaseUrl;
  if (typeof canonUrl === 'string') return canonUrl;
  const navUrl = detail?.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url;
  if (typeof navUrl === 'string') return navUrl;
  return null;
}

function findAnchorInEvent(event) {
  if (typeof event.composedPath === 'function') {
    const path = event.composedPath();
    for (let i = 0; i < path.length; i++) {
      const el = path[i];
      if (el && el.nodeType === 1 && el.tagName === 'A' && el.hasAttribute('href')) {
        return el;
      }
    }
  }
  return event.target?.closest?.('a[href]') || null;
}

// Intercept link clicks to switch channel/home blocker state before DOM render
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = findAnchorInEvent(event);
  if (!anchor || anchor.hasAttribute('download')) return;
  const target = anchor.getAttribute('target');
  if (target && target !== '_self') return;
  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
  if (/^[a-zA-Z]+:\/\//.test(href)) {
    const origin = (typeof window !== 'undefined' && window.location?.origin) || 'https://www.youtube.com';
    if (!href.startsWith(origin)) return;
  }
  updateHomePageState(href);
}, true);

// Intercept in-page SPA navigation start (both shorts redirect and instant home/channel state)
function handleNavStart(e) {
  const url = extractPathFromNavEvent(e);
  updateHomePageState(url);
  checkSnoozeExpiry();
  if (typeof url === 'string' && isShortsRoute(url)) {
    pauseBlockedShortsVideos();
  }
  if (!isEffectiveActive(_settings) || !_settings.redirectShorts) return;
  if (typeof url === 'string') {
    const path = normalizePathname(url);
    if (path === '/shorts' || path === '/shorts/') {
      window.location.replace('/');
      return;
    }
    const match = path.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      const qIndex = url.indexOf('?');
      const qs = qIndex >= 0 ? '&' + url.slice(qIndex + 1).split('#')[0] : '';
      window.location.replace('/watch?v=' + encodeURIComponent(match[1]) + qs);
    }
  }
}

document.addEventListener('yt-navigate-start', handleNavStart, true);
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('yt-navigate-start', handleNavStart, true);
  window.addEventListener('yt-page-type-changed', handleNavStart, true);
}
document.addEventListener('yt-page-type-changed', handleNavStart, true);

// Shorts visibility is controlled by CSS so reused cards update immediately.

let _nudgeTimer = null;
let _feedNudges = new WeakMap();
let _feedNudgePath = '';
function triggerScrollerNudge(grid, count) {
  if (_nudgeTimer) return;
  const path = location.pathname + location.search;
  if (path !== _feedNudgePath) {
    _feedNudgePath = path;
    _feedNudges = new WeakMap();
  }
  const previous = _feedNudges.get(grid);
  const attempts = previous?.count === count ? previous.attempts : 0;
  // Allow a retry, then wait for real feed progress instead of our own resize.
  if (attempts >= 2) return;
  _feedNudges.set(grid, { count, attempts: attempts + 1 });
  _nudgeTimer = setTimeout(() => {
    _nudgeTimer = null;
    if (!grid.isConnected || !isHomePage() || !isEffectiveActive(_settings) || !_settings.limitHomeFeed) return;
    try {
      window.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new Event('scroll'));
      const scroller = document.querySelector('ytd-app') || document.querySelector('ytd-rich-grid-renderer');
      if (scroller) {
        scroller.dispatchEvent(new CustomEvent('iron-resize', { bubbles: true, composed: true }));
      }
      if (window.scrollY === 0 && document.documentElement.scrollHeight > window.innerHeight) {
        window.scrollBy(0, 1);
        setTimeout(() => window.scrollBy(0, -1), 50);
      }
    } catch (e) {}
  }, 80);
}

function limitHomeFeedEnforce() {
  if (!isEffectiveActive(_settings) || !_settings.limitHomeFeed || !isHomePage()) return;

  const grid = document.querySelector('ytd-rich-grid-renderer #contents');
  if (!grid) return;

  let items = grid.querySelectorAll(':scope > ytd-rich-item-renderer');
  if (!items || items.length === 0) {
    items = grid.querySelectorAll('ytd-rich-grid-row ytd-rich-item-renderer');
  }

  // Keep the count identical to document-start CSS in every grid layout.
  const targetLimit = 15;

  const count = items ? items.length : 0;

  // If we haven't reached the target limit yet, let YouTube load more
  if (count < targetLimit) {
    grid.removeAttribute('data-iyt-limit-reached');
    grid.querySelectorAll('ytd-continuation-item-renderer, #continuation').forEach(c => {
      c.style.removeProperty('display');
    });
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].hasAttribute('data-iyt-feed-hidden')) {
          items[i].removeAttribute('data-iyt-feed-hidden');
        }
      }
    }
    triggerScrollerNudge(grid, count);
    return;
  }

  grid.setAttribute('data-iyt-limit-reached', 'true');
  for (let i = 0; i < items.length; i++) {
    if (i < targetLimit) {
      if (items[i].hasAttribute('data-iyt-feed-hidden')) {
        items[i].removeAttribute('data-iyt-feed-hidden');
      }
    } else {
      if (!items[i].hasAttribute('data-iyt-feed-hidden')) {
        items[i].setAttribute('data-iyt-feed-hidden', 'true');
      }
    }
  }

  // Ensure continuations and spinners remain hidden once limit is reached
  grid.querySelectorAll('ytd-continuation-item-renderer, #continuation').forEach(c => {
    c.style.setProperty('display', 'none', 'important');
  });
}

function unlimitHomeFeed() {
  const grid = document.querySelector('ytd-rich-grid-renderer #contents');
  if (grid) {
    grid.removeAttribute('data-iyt-limit-reached');
  }
  document.querySelectorAll('[data-iyt-feed-hidden]').forEach(el => {
    el.removeAttribute('data-iyt-feed-hidden');
  });
  document.querySelectorAll('ytd-continuation-item-renderer, #continuation').forEach(c => {
    c.style.removeProperty('display');
  });
}

let _feedLimitScheduled = false;
function scheduleHomeFeedLimit() {
  if (_feedLimitScheduled || !isEffectiveActive(_settings) || !_settings.limitHomeFeed) return;
  _feedLimitScheduled = true;
  requestAnimationFrame(() => {
    _feedLimitScheduled = false;
    limitHomeFeedEnforce();
  });
}

/* ═══════════════════════════════════════════════════════════
   CHANNEL & KEYWORD BLOCKLISTS
   Strict text-matching only: zero category/topic inference
═══════════════════════════════════════════════════════════ */

const CARD_CONTAINER_SELECTORS = [
  'ytd-rich-item-renderer',       // Home feed & modern channel videos
  'ytd-video-renderer',           // Search results video card
  'ytd-compact-video-renderer',   // Watch next / related videos sidebar
  'ytd-grid-video-renderer',      // Legacy grid video card
  'ytd-channel-renderer',         // Search results channel card
  'ytd-playlist-renderer',        // Search results playlist card
  'ytd-radio-renderer',           // Search results mix/radio
  'ytd-compact-radio-renderer',   // Watch next mix/radio
  'ytd-grid-radio-renderer',      // Legacy grid mix/radio
  'ytm-radio-renderer',
  'ytm-compact-radio-renderer',
  'ytm-video-with-context-renderer',
  'ytm-compact-video-renderer',
  'ytm-channel-renderer',
  'yt-lockup-view-model'          // Modern custom element lockup
].join(', ');

function getCardContainer(el) {
  if (!el || el.nodeType !== 1) return null;
  // If element is inside a rich item (home feed grid cell), prefer that top-level container
  const richItem = el.closest ? el.closest('ytd-rich-item-renderer') : null;
  if (richItem) return richItem;

  if (el.matches && el.matches(CARD_CONTAINER_SELECTORS)) {
    const parentCard = el.parentElement ? el.parentElement.closest(CARD_CONTAINER_SELECTORS) : null;
    return parentCard || el;
  }
  return el.closest ? el.closest(CARD_CONTAINER_SELECTORS) : null;
}

function cleanChannelText(raw) {
  if (!raw) return '';
  return raw.replace(/[\s\n\r]+/g, ' ').trim();
}

function getCardTitle(card) {
  if (!card) return '';
  const titleEl = card.querySelector(
    '.media-item-headline, .compact-media-item-headline, #video-title, #video-title-link, .yt-lockup-metadata-view-model__title, ' +
    'h3.ytd-compact-video-renderer, h3 a, a[id="video-title"], ' +
    'yt-formatted-string#video-title, yt-lockup-metadata-view-model h3, ' +
    '.yt-lockup-metadata-view-model-wiz__title, a.yt-lockup-metadata-view-model__title'
  );
  if (!titleEl) return '';
  const attrTitle = titleEl.getAttribute('title') || titleEl.getAttribute('aria-label');
  if (attrTitle && attrTitle.trim()) {
    return attrTitle.trim();
  }
  return (titleEl.textContent || '').trim();
}

function getCardDescriptions(card) {
  // Only description snippets belonging to this video card: never channel
  // bios, playlist descriptions, bylines, badges or the watch-page description.
  if (!card || card.matches('ytd-channel-renderer, ytm-channel-renderer, ytd-playlist-renderer, ytd-radio-renderer, ytd-compact-radio-renderer, ytd-grid-radio-renderer, ytm-radio-renderer, ytm-compact-radio-renderer')) return [];
  const owner = getCardContainer(card);
  const snippets = card.querySelectorAll('.metadata-snippet-text, #description-text, .media-item-description');
  const descriptions = [];
  for (const snippet of snippets) {
    if (getCardContainer(snippet) !== owner || snippet.closest('[hidden], [aria-hidden="true"]')) continue;
    const text = cleanChannelText(snippet.textContent);
    if (text) descriptions.push(text);
  }
  return descriptions;
}

let _cardChannelCache = new WeakMap();

function getCardChannelInfo(card) {
  if (!card) return { names: [], handles: [], ids: [] };

  const cached = _cardChannelCache.get(card);
  if (cached && (cached.names.length > 0 || cached.handles.length > 0 || cached.ids.length > 0)) {
    return cached;
  }

  const names = [];
  const handles = [];
  const ids = [];

  function addUnique(arr, val) {
    if (val && !arr.includes(val)) arr.push(val);
  }

  // 1. Explicit Channel Name Containers (Classic & Modern Lit View-Models)
  const nameElements = card.querySelectorAll(
    '.media-item-byline, .compact-media-item-byline, ytd-channel-name yt-formatted-string, ytd-channel-name #text, ytd-channel-name a, ' +
    '#channel-name yt-formatted-string, #channel-name #text, #channel-name a, ' +
    '#byline a, #byline, #byline-container #text, #byline-container a, ' +
    'yt-content-metadata-view-model .yt-content-metadata-view-model__metadata-row:first-child a, ' +
    'yt-content-metadata-view-model .yt-content-metadata-view-model__metadata-row:first-child span, ' +
    'yt-content-metadata-view-model a[href*="/@"], yt-content-metadata-view-model a[href*="/channel/"], ' +
    'yt-content-metadata-view-model .yt-content-metadata-view-model__metadata-text, ' +
    'yt-lockup-metadata-view-model a[href*="/@"], yt-lockup-metadata-view-model a[href*="/channel/"], ' +
    'yt-lockup-metadata-view-model .yt-lockup-metadata-view-model__byline, ' +
    '.yt-lockup-metadata-view-model-wiz__byline a, .yt-lockup-metadata-view-model-wiz__byline, ' +
    'a.yt-core-attributed-string__link[href*="/@"], a.yt-core-attributed-string__link[href*="/channel/"], ' +
    'ytd-collaborations-badge-renderer a, yt-collaborations-badge-view-model a, .yt-collaborations-badge-view-model a, ' +
    '#channel-title, yt-formatted-string.ytd-channel-name'
  );

  nameElements.forEach(el => {
    // Avoid reading badges or icons as channel names
    if (el.closest && el.closest('ytd-badge-supported-renderer, .badge-style-type-verified')) return;

    const text = cleanChannelText(el.textContent);
    if (text) addUnique(names, text);

    const titleAttr = el.getAttribute('title') || el.getAttribute('aria-label');
    if (titleAttr) {
      const cleanAttr = cleanChannelText(titleAttr);
      if (cleanAttr) addUnique(names, cleanAttr);
    }
  });

  // 2. Scan all channel-related links in the card for handles and titles (including avatars & collab links)
  const links = card.querySelectorAll(
    'a[href*="/@"], a[href*="/channel/"], a[href*="/c/"], a[href*="/user/"], ' +
    '#avatar-link, #avatar-container a, #avatar a, ' +
    'ytd-channel-avatar-renderer a, ytd-channel-avatar-stack-renderer a, ' +
    'yt-channel-avatar-stack-view-model a, yt-decorated-avatar-view-model a, yt-avatar-shape a, ' +
    '#channel-name a, ytd-channel-name a, #byline a, #byline-container a, ' +
    'yt-content-metadata-view-model a, yt-lockup-metadata-view-model a, .yt-lockup-metadata-view-model-wiz__byline a, ' +
    'ytd-collaborations-badge-renderer a, yt-collaborations-badge-view-model a, .yt-collaborations-badge-view-model a'
  );

  links.forEach(a => {
    const href = a.getAttribute('href') || a.href || '';
    if (!href) return;

    // Extract channel IDs: /channel/([^/?#]+)
    const channelIdMatch = href.match(/\/channel\/([^/?#]+)/i);
    if (channelIdMatch) {
      addUnique(ids, channelIdMatch[1].toLowerCase());
    }

    // Extract handles: /@([^/?#]+)
    const handleMatch = href.match(/(?:\/|^)@([^/?#]+)/u);
    if (handleMatch) {
      try {
        const rawHandle = decodeURIComponent(handleMatch[1]).toLowerCase();
        addUnique(handles, '@' + rawHandle);
        addUnique(handles, rawHandle);
      } catch {}
    }

    // Extract legacy custom/user paths: /c/([^/?#]+) or /user/([^/?#]+)
    const customMatch = href.match(/\/(?:c|user)\/([^/?#]+)/i);
    if (customMatch) {
      try {
        const custom = decodeURIComponent(customMatch[1]).toLowerCase();
        addUnique(handles, custom);
        addUnique(names, custom);
      } catch {}
    }

    // Extract title, aria-label, and textContent when the anchor is a channel/collab link or in metadata/avatar containers
    const isChannelLink = !!(handleMatch || channelIdMatch || customMatch);
    const isMetadataOrAvatar = Boolean(a.closest && a.closest(
      '#channel-name, ytd-channel-name, #byline, #byline-container, ' +
      'yt-content-metadata-view-model, yt-lockup-metadata-view-model, .yt-lockup-metadata-view-model-wiz__byline, ' +
      'ytd-collaborations-badge-renderer, yt-collaborations-badge-view-model, .yt-collaborations-badge-view-model, ' +
      '#avatar-link, ytd-channel-avatar-renderer, ytd-channel-avatar-stack-renderer, yt-channel-avatar-stack-view-model, ' +
      'yt-decorated-avatar-view-model, yt-avatar-shape, #avatar-container, #avatar, .media-item-byline, .compact-media-item-byline'
    ));

    if (isChannelLink || isMetadataOrAvatar) {
      const titleAttr = a.getAttribute('title') || a.getAttribute('aria-label');
      if (titleAttr) {
        const cleanAttr = cleanChannelText(titleAttr);
        if (cleanAttr) {
          if (!cleanAttr.toLowerCase().startsWith('go to ')) {
            addUnique(names, cleanAttr);
          } else {
            const stripped = cleanAttr.replace(/^go to\s+/i, '').replace(/'s channel$/i, '').trim();
            if (stripped) addUnique(names, stripped);
          }
        }
      }

      const text = cleanChannelText(a.textContent);
      if (text) addUnique(names, text);
    }
  });

  const result = { names, handles, ids };
  if (names.length > 0 || handles.length > 0 || ids.length > 0) {
    _cardChannelCache.set(card, result);
  }
  return result;
}

function getCurrentPageChannelInfo() {
  const path = window.location.pathname || '';
  let handle = '';
  const handleMatch = path.match(/^\/(@[^/?#]+)/u);
  if (handleMatch) {
    try { handle = decodeURIComponent(handleMatch[1]).toLowerCase(); } catch {}
  }
  let name = '';
  const headerNameEl = document.querySelector(
    'ytd-c4-tabbed-header-renderer #channel-name, ' +
    'yt-page-header-view-model .page-header-view-model-wiz__page-header-title, ' +
    '#channel-header-container #text, #channel-header yt-formatted-string'
  );
  if (headerNameEl) {
    name = cleanChannelText(headerNameEl.textContent).toLowerCase();
  }
  return { name, handle };
}

function matchesChannel(channelInfo, channelBlocklist, pageChannelInfo) {
  if (!channelBlocklist || channelBlocklist.length === 0) return false;

  if (!matchesChannel._cache) matchesChannel._cache = new WeakMap();
  let indexed = matchesChannel._cache.get(channelBlocklist);
  if (!indexed) {
    const ids = new Set();
    const handles = new Set();
    const names = new Set();

    for (let i = 0; i < channelBlocklist.length; i++) {
      const blocked = channelBlocklist[i];
      if (!blocked) continue;
      const bLower = blocked.toLowerCase().trim();
      if (!bLower) continue;

      const bChannelId = bLower.includes('/channel/') ? bLower.split('/channel/')[1].split(/[/?#]/)[0] : bLower.replace(/^\/channel\//, '');
      ids.add(bChannelId);

      let bClean = bLower;
      const bHandleUrl = bLower.match(/(?:\/|^)@([^/?#]+)/);
      if (bHandleUrl) bClean = '@' + bHandleUrl[1];
      const bHandle = bClean.startsWith('@') ? bClean : '@' + bClean;
      const bNoAt = bClean.startsWith('@') ? bClean.slice(1) : bClean;

      handles.add(bHandle);
      handles.add(bLower);
      handles.add(bNoAt);

      names.add(bLower);
      names.add(bNoAt);
    }
    indexed = { ids, handles, names };
    matchesChannel._cache.set(channelBlocklist, indexed);
  }

  // 1. Channel IDs
  if (channelInfo?.ids) {
    for (let i = 0; i < channelInfo.ids.length; i++) {
      if (indexed.ids.has(channelInfo.ids[i])) return true;
    }
  }

  let hasCandidates = false;

  // 2. Handles
  if (channelInfo?.handles) {
    for (let i = 0; i < channelInfo.handles.length; i++) {
      const h = channelInfo.handles[i];
      if (!h) continue;
      hasCandidates = true;
      const hLower = h.toLowerCase();
      const hNoAt = hLower.startsWith('@') ? hLower.slice(1) : hLower;
      if (indexed.handles.has(hLower) || indexed.handles.has(hNoAt)) return true;
    }
  }

  // 3. Names
  if (channelInfo?.names) {
    for (let i = 0; i < channelInfo.names.length; i++) {
      const cleaned = cleanChannelText(channelInfo.names[i]);
      if (!cleaned) continue;
      hasCandidates = true;
      if (indexed.names.has(cleaned.toLowerCase())) return true;
    }
  }

  // 4. Fallback to current page channel info if card has no candidate names/handles
  if (!hasCandidates && pageChannelInfo) {
    if (pageChannelInfo.handle) {
      const ph = pageChannelInfo.handle.toLowerCase();
      const phNoAt = ph.startsWith('@') ? ph.slice(1) : ph;
      if (indexed.handles.has(ph) || indexed.handles.has(phNoAt)) return true;
    }
    if (pageChannelInfo.name) {
      const pn = cleanChannelText(pageChannelInfo.name);
      if (pn && indexed.names.has(pn.toLowerCase())) return true;
    }
  }

  return false;
}

function matchesKeyword(title, keywordBlocklist) {
  if (!keywordBlocklist || keywordBlocklist.length === 0 || !title) return false;

  if (!matchesKeyword._cache) matchesKeyword._cache = new WeakMap();
  let indexed = matchesKeyword._cache.get(keywordBlocklist);
  if (!indexed) {
    const shortRegexes = [];
    const substrings = [];
    for (let i = 0; i < keywordBlocklist.length; i++) {
      const kw = keywordBlocklist[i];
      if (!kw) continue;
      const kwLower = kw.toLowerCase().trim();
      if (!kwLower) continue;
      if (kwLower.length <= 3) {
        const escaped = kwLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        shortRegexes.push(new RegExp(`(?:^|[\\s.,!?:;"'()[\\]{}<>/\\\\#@\\-_])(${escaped})(?:$|[\\s.,!?:;"'()[\\]{}<>/\\\\#@\\-_])`, 'i'));
      } else {
        substrings.push(kwLower);
      }
    }
    indexed = { shortRegexes, substrings };
    matchesKeyword._cache.set(keywordBlocklist, indexed);
  }

  const titleLower = title.toLowerCase();
  for (let i = 0; i < indexed.substrings.length; i++) {
    if (titleLower.includes(indexed.substrings[i])) return true;
  }
  for (let i = 0; i < indexed.shortRegexes.length; i++) {
    if (indexed.shortRegexes[i].test(titleLower)) return true;
  }
  return false;
}

function dimCard(card) {
  if (!card || card.nodeType !== 1) return;
  unhideCard(card);
  card.setAttribute('data-iyt-dimmed', 'true');
  const richItem = card.closest ? card.closest('ytd-rich-item-renderer') : null;
  if (richItem && richItem !== card) {
    richItem.setAttribute('data-iyt-dimmed', 'true');
  }
}

function undimCard(card) {
  if (!card || card.nodeType !== 1) return;
  if (card.getAttribute('data-iyt-dimmed') === 'true') {
    card.removeAttribute('data-iyt-dimmed');
  }
  const richItem = card.closest ? card.closest('ytd-rich-item-renderer') : null;
  if (richItem && richItem !== card && richItem.getAttribute('data-iyt-dimmed') === 'true') {
    richItem.removeAttribute('data-iyt-dimmed');
  }
}

function hideCard(card) {
  if (!card || card.nodeType !== 1) return;
  undimCard(card);
  card.setAttribute('data-iyt-filtered', 'true');
  card.style.setProperty('display', 'none', 'important');

  // If card is inside a ytd-rich-item-renderer, hide it too so the grid cell collapses cleanly
  const richItem = card.closest ? card.closest('ytd-rich-item-renderer') : null;
  if (richItem && richItem !== card) {
    richItem.setAttribute('data-iyt-filtered', 'true');
    richItem.style.setProperty('display', 'none', 'important');
  }
}

function unhideCard(card) {
  if (!card || card.nodeType !== 1) return;
  if (card.getAttribute('data-iyt-filtered') === 'true') {
    card.removeAttribute('data-iyt-filtered');
    card.style.removeProperty('display');
  }
  const richItem = card.closest ? card.closest('ytd-rich-item-renderer') : null;
  if (richItem && richItem !== card && richItem.getAttribute('data-iyt-filtered') === 'true') {
    richItem.removeAttribute('data-iyt-filtered');
    richItem.style.removeProperty('display');
  }
}

function findBylineAnchor(card) {
  if (!card) return null;
  const modernRow = card.querySelector(
    '.yt-content-metadata-view-model__metadata-row, ' +
    'yt-content-metadata-view-model, ' +
    '.yt-lockup-metadata-view-model__byline, ' +
    '.yt-lockup-metadata-view-model-wiz__byline'
  );
  if (modernRow) return modernRow;

  const classicByline = card.querySelector(
    'ytd-channel-name #text-container, ' +
    'ytd-channel-name #container, ' +
    'ytd-channel-name, ' +
    '#channel-name, ' +
    '#byline-container, ' +
    '#byline'
  );
  if (classicByline) return classicByline;

  return card.querySelector('a[href*="/@"], a[href*="/channel/"]');
}

let _quickBlockToastTimer = null;

function showQuickBlockToast(displayName, identifier, card) {
  document.getElementById('iyt-quick-block-toast')?.remove();
  if (_quickBlockToastTimer) {
    clearTimeout(_quickBlockToastTimer);
    _quickBlockToastTimer = null;
  }

  const toast = document.createElement('div');
  toast.id = 'iyt-quick-block-toast';
  toast.setAttribute('role', 'status');
  toast.className = 'iyt-quick-block-toast';
  const dir = (typeof I18N !== 'undefined' && I18N.getDirection) ? I18N.getDirection() : 'ltr';
  toast.setAttribute('dir', dir);

  toast.innerHTML = `
    <div class="iyt-qb-toast-content">
      <span class="iyt-qb-toast-icon">🚫</span>
      <span class="iyt-qb-toast-text"></span>
      <button type="button" class="iyt-qb-toast-undo"></button>
    </div>
    <button type="button" class="iyt-qb-toast-close" >×</button>
  `;

  toast.querySelector('.iyt-qb-toast-text').textContent = I18N.getMessage('channel_blocked', [displayName], 'Blocked ' + displayName);
  toast.querySelector('.iyt-qb-toast-close').setAttribute('aria-label', I18N.getMessage('toast_dismiss_aria', null, 'Dismiss'));
  const undoBtn = toast.querySelector('.iyt-qb-toast-undo');
  undoBtn.textContent = I18N.getMessage('action_undo', null, 'Undo');
  undoBtn.hidden = !!_settings?.focusLock?.enabled;
  undoBtn.addEventListener('click', async (e) => {
    try {
    e.stopPropagation();
    if (_quickBlockToastTimer) {
      clearTimeout(_quickBlockToastTimer);
      _quickBlockToastTimer = null;
    }
    toast.remove();
    if (_settings?.focusLock?.enabled) return;
    if (_settings?.channelBlocklist) {
      _settings.channelBlocklist = _settings.channelBlocklist.filter(x => x !== identifier);
      _settings = IYT_Policy.effective(await StorageManager.changeList('channelBlocklist', identifier, true), new Date(), _isPro);
      unhideCard(card);
      scanAllCards(document);
    }
    } catch (error) {
      if (!/Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(String(error?.stack || error?.message || error || '')) && error?.code !== 'CONTEXT_INVALIDATED' && !(error instanceof TypeError && /undefined|null|sendMessage/i.test(String(error?.stack || error)))) console.warn('[IYT] Undo failed', error);
    }
  });

  const closeBtn = toast.querySelector('.iyt-qb-toast-close');
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (_quickBlockToastTimer) {
      clearTimeout(_quickBlockToastTimer);
      _quickBlockToastTimer = null;
    }
    toast.remove();
  });

  document.body.appendChild(toast);

  _quickBlockToastTimer = setTimeout(() => {
    toast.classList.add('iyt-qb-toast-fadeout');
    setTimeout(() => toast.remove(), 250);
  }, 5000);
}

function showQuickAllowToast(displayName, identifier, card) {
  document.getElementById('iyt-quick-block-toast')?.remove();
  if (_quickBlockToastTimer) {
    clearTimeout(_quickBlockToastTimer);
    _quickBlockToastTimer = null;
  }

  const toast = document.createElement('div');
  toast.id = 'iyt-quick-block-toast';
  toast.setAttribute('role', 'status');
  toast.className = 'iyt-quick-block-toast';
  const dir = (typeof I18N !== 'undefined' && I18N.getDirection) ? I18N.getDirection() : 'ltr';
  toast.setAttribute('dir', dir);

  toast.innerHTML = `
    <div class="iyt-qb-toast-content">
      <span class="iyt-qb-toast-icon">✓</span>
      <span class="iyt-qb-toast-text"></span>
      <button type="button" class="iyt-qb-toast-undo"></button>
    </div>
    <button type="button" class="iyt-qb-toast-close">×</button>
  `;

  toast.querySelector('.iyt-qb-toast-text').textContent = I18N.getMessage('channel_allowed', [displayName], 'Allowed ' + displayName);
  toast.querySelector('.iyt-qb-toast-close').setAttribute('aria-label', I18N.getMessage('toast_dismiss_aria', null, 'Dismiss'));
  const undoBtn = toast.querySelector('.iyt-qb-toast-undo');
  undoBtn.textContent = I18N.getMessage('action_undo', null, 'Undo');
  undoBtn.hidden = !!_settings?.focusLock?.enabled;
  undoBtn.addEventListener('click', async (e) => {
    try {
      e.stopPropagation();
      if (_quickBlockToastTimer) {
        clearTimeout(_quickBlockToastTimer);
        _quickBlockToastTimer = null;
      }
      toast.remove();
      if (_settings?.focusLock?.enabled) return;
      if (_settings?.channelAllowlist) {
        _settings.channelAllowlist = _settings.channelAllowlist.filter(x => x !== identifier);
        _settings = IYT_Policy.effective(await StorageManager.changeList('channelAllowlist', identifier, true), new Date(), _isPro);
        scanAllCards(document);
      }
    } catch (error) {
      if (!/Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(String(error?.stack || error?.message || error || '')) && error?.code !== 'CONTEXT_INVALIDATED' && !(error instanceof TypeError && /undefined|null|sendMessage/i.test(String(error?.stack || error)))) console.warn('[IYT] Undo failed', error);
    }
  });

  const closeBtn = toast.querySelector('.iyt-qb-toast-close');
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (_quickBlockToastTimer) {
      clearTimeout(_quickBlockToastTimer);
      _quickBlockToastTimer = null;
    }
    toast.remove();
  });

  document.body.appendChild(toast);

  _quickBlockToastTimer = setTimeout(() => {
    toast.classList.add('iyt-qb-toast-fadeout');
    setTimeout(() => toast.remove(), 250);
  }, 5000);
}

async function handleQuickBlockChannel(card, displayName, channelInfo) {
  const identifier = (channelInfo?.ids?.[0] || channelInfo?.handles?.[0] || displayName || channelInfo?.names?.[0] || '').trim().toLowerCase();
  if (!identifier) return;

  if (!_settings.channelBlocklist) _settings.channelBlocklist = [];
  if (!_settings.channelBlocklist.includes(identifier)) {
    _settings = IYT_Policy.effective(await StorageManager.changeList('channelBlocklist', identifier), new Date(), _isPro);
  }

  hideCard(card);
  scanAllCards(document);
  showQuickBlockToast(displayName, identifier, card);
}

async function handleQuickAllowChannel(card, displayName, channelInfo) {
  const identifier = (channelInfo?.ids?.[0] || channelInfo?.handles?.[0] || displayName || channelInfo?.names?.[0] || '').trim().toLowerCase();
  if (!identifier) return;

  if (!_settings.channelAllowlist) _settings.channelAllowlist = [];
  if (!_settings.channelAllowlist.includes(identifier)) {
    _settings = IYT_Policy.effective(await StorageManager.changeList('channelAllowlist', identifier), new Date(), _isPro);
  }

  undimCard(card);
  unhideCard(card);
  scanAllCards(document);
  showQuickAllowToast(displayName, identifier, card);
}

function removeAllQuickBlockButtons() {
  document.querySelectorAll('.iyt-quick-block-btn, .iyt-quick-allow-btn').forEach(btn => btn.remove());
}

function injectQuickBlockButton(card, channelInfo) {
  if (!_settings || _settings.enableQuickBlock === false || !isEffectiveActive(_settings)) return;
  if (!card || card.nodeType !== 1) return;

  const info = channelInfo || getCardChannelInfo(card);
  const displayName = info.names[0] || info.handles[0];
  if (!displayName) { card.querySelector('.iyt-quick-block-btn, .iyt-quick-allow-btn')?.remove(); return; }

  const isAllowlist = _settings.filterMode === 'allowlist';
  if (isAllowlist) {
    const allowList = typeof getEffectiveChannelAllowlist === 'function'
      ? getEffectiveChannelAllowlist(_settings)
      : (_settings.channelAllowlist || []);
    if (matchesChannel(info, allowList)) {
      card.querySelector('.iyt-quick-allow-btn, .iyt-quick-block-btn')?.remove();
      return;
    }
    const identity = info.ids?.[0] || info.handles[0] || displayName;
    const existingButton = card.querySelector('.iyt-quick-allow-btn');
    if (existingButton?.dataset.channel === identity) return;
    existingButton?.remove();
    card.querySelector('.iyt-quick-block-btn')?.remove();

    const targetContainer = findBylineAnchor(card);
    if (!targetContainer) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'iyt-quick-allow-btn';
    btn.dataset.channel = identity;
    btn.title = `${I18N.getMessage('action_allow', null, 'Allow')} ${displayName}`;
    btn.setAttribute('aria-label', btn.title);

    const allowLabel = (typeof I18N !== 'undefined' && I18N.getMessage)
      ? (I18N.getMessage('action_allow') || 'Allow')
      : ((browser?.i18n?.getMessage && browser.i18n.getMessage('action_allow')) || 'Allow');

    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14"/>
      </svg>
      <span class="iyt-qa-label"></span>
    `;

    btn.querySelector('.iyt-qa-label').textContent = allowLabel;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      handleQuickAllowChannel(card, displayName, info).catch(console.warn);
    });

    targetContainer.appendChild(btn);
    return;
  }

  const identity = info.ids?.[0] || info.handles[0] || displayName;
  const existingButton = card.querySelector('.iyt-quick-block-btn');
  if (existingButton?.dataset.channel === identity) return;
  existingButton?.remove();
  card.querySelector('.iyt-quick-allow-btn')?.remove();
  const targetContainer = findBylineAnchor(card);
  if (!targetContainer) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'iyt-quick-block-btn';
  btn.dataset.channel = identity;
  btn.title = `${I18N.getMessage('action_block', null, 'Block')} ${displayName}`;
  btn.setAttribute('aria-label', btn.title);

  const blockLabel = (typeof I18N !== 'undefined' && I18N.getMessage)
    ? (I18N.getMessage('action_block') || 'Block')
    : ((browser?.i18n?.getMessage && browser.i18n.getMessage('action_block')) || 'Block');

  btn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
    </svg>
    <span class="iyt-qb-label"></span>
  `;

  btn.querySelector('.iyt-qb-label').textContent = blockLabel;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    handleQuickBlockChannel(card, displayName, info).catch(console.warn);
  });

  targetContainer.appendChild(btn);
}

function evaluateCard(card, channelBlocklist, keywordBlocklist, pageChannelInfo) {
  if (!card || card.nodeType !== 1) return;

  const isAllowlist = _settings?.filterMode === 'allowlist';
  const studyScheduleActive = typeof isStudyAllowlistScheduleActive === 'function' && isStudyAllowlistScheduleActive(_settings);
  const channelAllowlist = isAllowlist
    ? (typeof getEffectiveChannelAllowlist === 'function' ? getEffectiveChannelAllowlist(_settings) : (_settings?.channelAllowlist || []))
    : [];
  const keywordAllowlist = _settings?.keywordAllowlist || [];
  const hasFilters = isAllowlist
    ? (channelAllowlist.length > 0 || keywordAllowlist.length > 0 || studyScheduleActive)
    : (channelBlocklist.length > 0 || keywordBlocklist.length > 0);
  if (!hasFilters && isHomePage() && _settings?.blockHomeFeed && !_settings?.limitHomeFeed
      && card.closest?.('ytd-browse[page-subtype="home"], ytm-browse[tab-identifier="FEwhat_to_watch"]')) {
    return;
  }
  const channelInfo = getCardChannelInfo(card);

  if (isAllowlist) {
    if (!studyScheduleActive && channelAllowlist.length === 0 && keywordAllowlist.length === 0) {
      unhideCard(card);
      undimCard(card);
      return;
    }

    const isAllowedChannel = channelAllowlist.length > 0 && matchesChannel(channelInfo, channelAllowlist, null);
    let isAllowedKeyword = false;
    if (!isAllowedChannel && keywordAllowlist.length > 0) {
      const title = getCardTitle(card);
      isAllowedKeyword = matchesKeyword(title, keywordAllowlist)
        || getCardDescriptions(card).some(description => matchesKeyword(description, keywordAllowlist));
    }

    if (isAllowedChannel || isAllowedKeyword) {
      unhideCard(card);
      undimCard(card);
    } else {
      if (_settings?.allowlistAction === 'hide') {
        hideCard(card);
      } else {
        dimCard(card);
      }
    }

    if (_settings?.enableQuickBlock !== false && isEffectiveActive(_settings)) {
      injectQuickBlockButton(card, channelInfo);
    }
    return;
  }

  const isBlockedChannel = channelBlocklist.length > 0 && matchesChannel(channelInfo, channelBlocklist, null);
  let isBlockedKeyword = false;
  if (!isBlockedChannel && keywordBlocklist.length > 0) {
    const title = getCardTitle(card);
    isBlockedKeyword = matchesKeyword(title, keywordBlocklist)
      || getCardDescriptions(card).some(description => matchesKeyword(description, keywordBlocklist));
  }

  if (isBlockedChannel || isBlockedKeyword) {
    hideCard(card);
  } else {
    unhideCard(card);
    undimCard(card);
    if (_settings?.enableQuickBlock !== false && isEffectiveActive(_settings)) {
      injectQuickBlockButton(card, channelInfo);
    }
  }
}

function updateCalmEmptyNotice() {
  if (typeof document === 'undefined' || !document.body || typeof document.getElementById !== 'function' || typeof document.createElement !== 'function') {
    return;
  }
  const existing = document.getElementById('iyt-calm-empty-notice');
  const fullBlocked = html.classList?.contains('iyt-scheduled-full-block') || html.classList?.contains('iyt-intent-gate-active');
  if (!isEffectiveActive(_settings) || fullBlocked) {
    if (existing) existing.remove();
    return;
  }

  let message = '';
  const homeHidden = isHomePage() && Boolean(_settings?.blockHomeFeed) && !_settings?.limitHomeFeed
    && (!_settings?.homeRedirect || _settings.homeRedirect === 'none');
  if (homeHidden) {
    message = 'Home feed is hidden by Intentional YT — use Search or Subscriptions above.';
  } else {
    const path = (typeof window !== 'undefined' && window.location?.pathname) ? window.location.pathname : '';
    const onWatchOrShorts = path.startsWith('/watch') || isShortsRoute(path);
    if (!onWatchOrShorts && typeof document.querySelectorAll === 'function') {
      if (!existing && typeof document.querySelector === 'function' && !document.querySelector('[data-iyt-filtered="true"]')) {
        return;
      }
      const filteredCount = document.querySelectorAll('[data-iyt-filtered="true"]').length;
      if (filteredCount > 0) {
        const allCards = document.querySelectorAll(CARD_CONTAINER_SELECTORS);
        let anyVisible = false;
        for (let i = 0; i < allCards.length; i++) {
          const card = getCardContainer(allCards[i]);
          if (card && card.getAttribute?.('data-iyt-filtered') !== 'true') {
            anyVisible = true;
            break;
          }
        }
        if (!anyVisible) {
          message = (typeof isStudyAllowlistScheduleActive === 'function' && isStudyAllowlistScheduleActive(_settings))
            ? `All ${filteredCount} video${filteredCount === 1 ? '' : 's'} hidden — Study Allowlist schedule is active.`
            : `All ${filteredCount} video${filteredCount === 1 ? '' : 's'} on this view were hidden by Intentional YT filters.`;
        }
      }
    }
  }

  if (!message) {
    if (existing) existing.remove();
    return;
  }

  const notice = existing || document.createElement('div');
  notice.id = 'iyt-calm-empty-notice';
  notice.setAttribute?.('role', 'status');
  notice.setAttribute?.('aria-live', 'polite');
  if (notice.textContent !== message) notice.textContent = message;
  if (!notice.parentElement) {
    document.body.appendChild(notice);
  }
}

function scanAllCards(root = document) {
  if (!isEffectiveActive(_settings)) {
    document.querySelectorAll('[data-iyt-filtered="true"]').forEach(el => {
      unhideCard(el);
    });
    document.querySelectorAll('[data-iyt-dimmed="true"]').forEach(el => {
      undimCard(el);
    });
    removeAllQuickBlockButtons();
    restoreOriginalThumbnails(document);
    updateCalmEmptyNotice();
    return;
  }

  const isAllowlist = _settings?.filterMode === 'allowlist';
  const studyScheduleActive = typeof isStudyAllowlistScheduleActive === 'function' && isStudyAllowlistScheduleActive(_settings);
  const channelList = isAllowlist
    ? (typeof getEffectiveChannelAllowlist === 'function' ? getEffectiveChannelAllowlist(_settings) : (_settings?.channelAllowlist || []))
    : (_settings?.channelBlocklist || []);
  const keywordList = isAllowlist ? (_settings?.keywordAllowlist || []) : (_settings?.keywordBlocklist || []);
  const enableQuickBlock = _settings?.enableQuickBlock !== false;

  if (!studyScheduleActive && channelList.length === 0 && keywordList.length === 0) {
    document.querySelectorAll('[data-iyt-filtered="true"]').forEach(el => {
      unhideCard(el);
    });
    document.querySelectorAll('[data-iyt-dimmed="true"]').forEach(el => {
      undimCard(el);
    });
    if (!enableQuickBlock || isAllowlist) {
      removeAllQuickBlockButtons();
      if (isEffectiveActive(_settings) && _settings?.neutralThumbnails) {
        replaceThumbnailsWithNeutralFrames(root);
      }
      updateCalmEmptyNotice();
      return;
    }
  }

  if (!enableQuickBlock) {
    removeAllQuickBlockButtons();
  }

  const pageChannelInfo = channelList.length > 0 ? getCurrentPageChannelInfo() : null;
  if (!studyScheduleActive && channelList.length === 0 && keywordList.length === 0 && isHomePage() && _settings?.blockHomeFeed && !_settings?.limitHomeFeed) {
    if (isEffectiveActive(_settings) && _settings?.neutralThumbnails) {
      replaceThumbnailsWithNeutralFrames(root);
    }
    updateCalmEmptyNotice();
    return;
  }
  const cards = root.querySelectorAll(CARD_CONTAINER_SELECTORS);
  if (cards.length > 0) {
    const evaluated = new Set();
    for (let i = 0; i < cards.length; i++) {
      // Use the same outer card as incremental scans so nested lockups cannot
      // retain their own hidden state after a card's description changes.
      const card = getCardContainer(cards[i]);
      if (!card || evaluated.has(card)) continue;
      evaluated.add(card);
      evaluateCard(card, channelList, keywordList, pageChannelInfo);
    }
  }
  if (isEffectiveActive(_settings) && _settings?.neutralThumbnails) {
    replaceThumbnailsWithNeutralFrames(root);
  }
  updateCalmEmptyNotice();
}

let _filterDebounceTimer = null;
const _pendingFilterNodes = new Set();
let _pendingFullFilterScan = false;
const MAX_PENDING_FILTER_NODES = 256;

function scheduleFilterScanForNodes(nodes) {
  if (!isEffectiveActive(_settings)) return;
  const isAllowlist = _settings?.filterMode === 'allowlist';
  const studyScheduleActive = typeof isStudyAllowlistScheduleActive === 'function' && isStudyAllowlistScheduleActive(_settings);
  const channelList = isAllowlist
    ? (typeof getEffectiveChannelAllowlist === 'function' ? getEffectiveChannelAllowlist(_settings) : (_settings?.channelAllowlist || []))
    : (_settings?.channelBlocklist || []);
  const keywordList = isAllowlist ? (_settings?.keywordAllowlist || []) : (_settings?.keywordBlocklist || []);
  const enableQuickBlock = _settings?.enableQuickBlock !== false;
  if (!studyScheduleActive && channelList.length === 0 && keywordList.length === 0 && !enableQuickBlock) return;

  for (const node of nodes) {
    if (_pendingFullFilterScan) break;
    if (node.nodeType === 1 && node.isConnected) {
      _pendingFilterNodes.add(node);
      if (_pendingFilterNodes.size >= MAX_PENDING_FILTER_NODES) {
        // Throttled background tabs can accumulate entire detached page trees.
        // Retain no nodes once a single full scan is cheaper than the queue.
        _pendingFilterNodes.clear();
        _pendingFullFilterScan = true;
      }
    }
  }

  // Keep a bounded batch window even while YouTube continuously updates.
  if (_filterDebounceTimer) return;
  _filterDebounceTimer = setTimeout(() => {
    flushPendingFilterNodes();
  }, 300);
}

function flushPendingFilterNodes() {
  _filterDebounceTimer = null;
  if (!isEffectiveActive(_settings)) {
    _pendingFilterNodes.clear();
    _pendingFullFilterScan = false;
    return;
  }
  if (_pendingFullFilterScan) {
    _pendingFullFilterScan = false;
    _pendingFilterNodes.clear();
    scanAllCards(document);
    return;
  }
  if (_pendingFilterNodes.size === 0) return;

  const isAllowlist = _settings?.filterMode === 'allowlist';
  const channelList = isAllowlist
    ? (typeof getEffectiveChannelAllowlist === 'function' ? getEffectiveChannelAllowlist(_settings) : (_settings?.channelAllowlist || []))
    : (_settings?.channelBlocklist || []);
  const keywordList = isAllowlist ? (_settings?.keywordAllowlist || []) : (_settings?.keywordBlocklist || []);
  const pageChannelInfo = channelList.length > 0 ? getCurrentPageChannelInfo() : null;

  const cardsToEvaluate = new Set();

  for (const node of _pendingFilterNodes) {
    if (!node.isConnected) continue;

    // 1. Is this node itself or an ancestor a card? (Catches lazy-loaded details, titles, channels)
    const parentCard = getCardContainer(node);
    if (parentCard) {
      cardsToEvaluate.add(parentCard);
    }

    // 2. Does this node contain any cards? (Catches rows, sections, grids)
    if (node.querySelectorAll) {
      const nestedCards = node.querySelectorAll(CARD_CONTAINER_SELECTORS);
      for (let i = 0; i < nestedCards.length; i++) {
        const card = getCardContainer(nestedCards[i]);
        if (card) cardsToEvaluate.add(card);
      }
    }
  }

  _pendingFilterNodes.clear();

  for (const card of cardsToEvaluate) {
    if (typeof _cardChannelCache !== 'undefined') _cardChannelCache.delete(card);
    evaluateCard(card, channelList, keywordList, pageChannelInfo);
  }
  if (typeof updateCalmEmptyNotice === 'function') updateCalmEmptyNotice();
}

const _routeFilterTimers = new Map();
function scheduleFullFilterScan(delayMs = 80) {
  if (_routeFilterTimers.has(delayMs)) return;
  _routeFilterTimers.set(delayMs, setTimeout(() => {
    _routeFilterTimers.delete(delayMs);
    scanAllCards(document);
  }, delayMs));
}

let _isApplyingClasses = false;
let _pendingClassSettings = null;
let _lastAppliedPreferences = '';

function applyAllClasses(settings) {
  settings = IYT_Policy.effective(settings, new Date(), _isPro);
  _settings = settings;
  if (_isApplyingClasses) {
    _pendingClassSettings = settings;
    return;
  }
  _isApplyingClasses = true;
  try {
    const active = isEffectiveActive(settings);
    const appearance = (_isPro && active && ['paper', 'graphite', 'zen'].includes(settings.appearancePreset))
      ? settings.appearancePreset
      : null;
    if (appearance) {
      html.setAttribute('data-iyt-appearance', appearance);
    } else {
      html.removeAttribute('data-iyt-appearance');
    }
    html.classList.toggle('iyt-scheduled-full-block', IYT_Policy.schedules(settings).some(s => s.mode === 'full'));
    updateHomePageState();
    const prevFullWindow = html.classList.contains('iyt-full-window-player');
    for (const [key, cls] of Object.entries(CLASS_MAP)) {
      if (key === 'blockHomeFeed' && settings.limitHomeFeed) {
        html.classList.remove(cls);
        continue;
      }
      if (key === 'fullWindowPlayer' && !settings.blockRecommended) {
        html.classList.remove(cls);
        continue;
      }
      if (active && settings[key]) {
        html.classList.add(cls);
      } else {
        html.classList.remove(cls);
      }
    }
    pauseBlockedShortsVideos();
    const currentFullWindow = html.classList.contains('iyt-full-window-player');
    if (prevFullWindow !== currentFullWindow) {
      // Trigger YouTube's internal player resize engine immediately and after layout settles
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
        const moviePlayer = document.getElementById('movie_player');
        if (moviePlayer) {
          moviePlayer.dispatchEvent(new Event('resize', { bubbles: true }));
        }
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
          moviePlayer?.dispatchEvent(new Event('resize', { bubbles: true }));
        }, 50);
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
          moviePlayer?.dispatchEvent(new Event('resize', { bubbles: true }));
        }, 200);
      });
    }
    // Conflict resolution: limitHomeFeed vs blockHomeFeed
    // If limitHomeFeed is active, prioritize limiting over completely hiding the feed
    if (active && settings.limitHomeFeed) {
      html.classList.remove('iyt-no-home-feed');
      html.classList.add('iyt-limit-home-feed');
      unlimitHomeFeed();
      scheduleHomeFeedLimit();
    } else {
      unlimitHomeFeed();
      _feedNudges = new WeakMap();
    }
    // Ensure any leftover intentional home element is removed
    const existing = document.getElementById('iyt-intentional-home');
    if (existing) existing.remove();
    updateCalmEmptyNotice();

    // Re-evaluate content blocklists whenever card-affecting preferences change
    const signature = JSON.stringify({
      active,
      extensionEnabled: Boolean(settings.extensionEnabled),
      snoozeUntil: settings.snoozeUntil || null,
      filterMode: settings.filterMode,
      allowlistAction: settings.allowlistAction,
      enableQuickBlock: settings.enableQuickBlock !== false,
      neutralThumbnails: Boolean(settings.neutralThumbnails),
      blockHomeFeed: Boolean(settings.blockHomeFeed),
      limitHomeFeed: Boolean(settings.limitHomeFeed),
      homeRedirect: settings.homeRedirect,
      channelBlocklist: settings.channelBlocklist || [],
      keywordBlocklist: settings.keywordBlocklist || [],
      channelAllowlist: settings.channelAllowlist || [],
      keywordAllowlist: settings.keywordAllowlist || [],
      _studyAllowlistActive: isStudyAllowlistScheduleActive(settings)
    });
    if (signature !== _lastAppliedPreferences) {
      _lastAppliedPreferences = signature;
      scanAllCards(document);
    } else {
      scheduleFullFilterScan();
    }
    configureDomObserver();
    if (active && settings.neutralThumbnails) {
      replaceThumbnailsWithNeutralFrames(document);
    } else {
      restoreOriginalThumbnails(document);
    }
  } finally {
    _isApplyingClasses = false;
    if (_pendingClassSettings) {
      const queued = _pendingClassSettings;
      _pendingClassSettings = null;
      applyAllClasses(queued);
    }
  }
}

const YOUTUBE_THUMB_URL_REGEX = /(?:i\d*\.ytimg\.com|img\.youtube\.com)\/(?:vi|vi_webp)\/([a-zA-Z0-9_-]{11})\/(?!hq2\.jpg)[^?#]+/;
const THUMBNAIL_IMG_SELECTORS = [
  'ytd-thumbnail img',
  'yt-thumbnail-view-model img',
  '#thumbnail img',
  'a#thumbnail img',
  'a.yt-lockup-view-model__content-image img',
  'yt-image img',
  'yt-img-shadow img',
  'img.yt-core-image',
  '.yt-core-image--fill-parent-height',
  'ytd-playlist-thumbnail img'
].join(', ');

function onNeutralThumbnailError(event) {
  const img = event?.currentTarget;
  if (!img || !img.dataset) return;
  const videoId = img.dataset.iytVideoId;
  if (!videoId) return;
  const src = img.getAttribute('src') || img.src || '';
  if (!src.includes(`/vi/${videoId}/hq2.jpg`)) return;
  img.dataset.iytNeutralFailed = videoId;
  if (img.dataset.iytOrigSrc) {
    img.src = img.dataset.iytOrigSrc;
    img.setAttribute('src', img.dataset.iytOrigSrc);
  }
  if (img.dataset.iytOrigSrcset) {
    img.setAttribute('srcset', img.dataset.iytOrigSrcset);
    img.srcset = img.dataset.iytOrigSrcset;
  }
}

function swapImageToNeutralFrame(img) {
  if (!img || img.nodeType !== 1) return;
  if (img.closest?.('#avatar, #channel-header, yt-avatar-shape, ytd-channel-avatar-editor, ytd-comment-renderer #author-thumbnail, .ytd-channel-avatar-renderer')) return;

  const currentSrc = img.getAttribute('src') || img.src || '';
  const currentSrcset = img.getAttribute('srcset') || '';

  let videoId = null;
  const srcMatch = (currentSrc + ' ' + currentSrcset).match(YOUTUBE_THUMB_URL_REGEX);
  if (srcMatch) {
    videoId = srcMatch[1];
  } else if (!currentSrc.includes('/hq2.jpg')) {
    const card = img.closest?.('a[href*="watch?v="], a[href*="/shorts/"], a[href*="/live/"]')
      || img.closest?.(CARD_CONTAINER_SELECTORS)
      || img.closest?.('ytd-thumbnail, yt-thumbnail-view-model, yt-lockup-view-model, ytd-rich-grid-media, #content');
    const link = card?.tagName === 'A' ? card : card?.querySelector?.('a[href*="watch?v="], a[href*="/shorts/"], a[href*="/live/"], a[href*="watch"]');
    if (link) {
      const href = link.getAttribute('href') || link.href || '';
      const vMatch = href.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || href.match(/\/(?:shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (vMatch) videoId = vMatch[1];
    }
  }

  if (!videoId) return;

  const targetUrl = `https://i.ytimg.com/vi/${videoId}/hq2.jpg`;
  if (currentSrc === targetUrl && !currentSrcset) return;
  if (img.dataset.iytNeutralFailed === videoId) return;

  if (img.dataset.iytVideoId !== videoId) {
    if (currentSrc && !currentSrc.includes('/hq2.jpg')) {
      img.dataset.iytOrigSrc = currentSrc;
    }
    if (currentSrcset) {
      img.dataset.iytOrigSrcset = currentSrcset;
    }
  }

  img.dataset.iytNeutral = 'true';
  img.dataset.iytVideoId = videoId;
  if (img.hasAttribute('srcset')) {
    img.removeAttribute('srcset');
  }
  img.srcset = '';
  img.src = targetUrl;
  img.setAttribute('src', targetUrl);

  const parent = img.parentElement;
  if (parent && parent.tagName === 'PICTURE') {
    for (const child of parent.children) {
      if (child.tagName === 'SOURCE') {
        child.srcset = '';
        child.removeAttribute('srcset');
      }
    }
  }

  img.removeEventListener('error', onNeutralThumbnailError);
  img.addEventListener('error', onNeutralThumbnailError, { once: true });
}

function replaceThumbnailsWithNeutralFrames(root = document) {
  const settings = _settings;
  if (!isEffectiveActive(settings) || !settings?.neutralThumbnails) return;
  if (root && root.nodeType === 1 && (root.tagName === 'IMG' || (root.matches && root.matches(THUMBNAIL_IMG_SELECTORS)))) {
    swapImageToNeutralFrame(root);
    return;
  }
  const target = (root && root.querySelectorAll) ? root : document;
  const images = target.querySelectorAll(THUMBNAIL_IMG_SELECTORS);
  for (let i = 0; i < images.length; i++) {
    swapImageToNeutralFrame(images[i]);
  }
}

function restoreOriginalThumbnails(root = document) {
  if (root && root.nodeType === 1 && root.tagName === 'IMG') {
    if (root.dataset.iytNeutral === 'true') {
      if (root.dataset.iytOrigSrc) {
        root.src = root.dataset.iytOrigSrc;
        root.setAttribute('src', root.dataset.iytOrigSrc);
      }
      if (root.dataset.iytOrigSrcset) {
        root.setAttribute('srcset', root.dataset.iytOrigSrcset);
        root.srcset = root.dataset.iytOrigSrcset;
      }
      delete root.dataset.iytNeutral;
      delete root.dataset.iytVideoId;
      delete root.dataset.iytOrigSrc;
      delete root.dataset.iytOrigSrcset;
      delete root.dataset.iytNeutralFailed;
    }
    return;
  }
  const target = (root && root.querySelectorAll) ? root : document;
  const images = target.querySelectorAll('img[data-iyt-neutral="true"]');
  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    if (img.dataset.iytOrigSrc) {
      img.src = img.dataset.iytOrigSrc;
      img.setAttribute('src', img.dataset.iytOrigSrc);
    }
    if (img.dataset.iytOrigSrcset) {
      img.setAttribute('srcset', img.dataset.iytOrigSrcset);
      img.srcset = img.dataset.iytOrigSrcset;
    }
    delete img.dataset.iytNeutral;
    delete img.dataset.iytVideoId;
    delete img.dataset.iytOrigSrc;
    delete img.dataset.iytOrigSrcset;
    delete img.dataset.iytNeutralFailed;
  }
}

// Ensure YouTube's internal SPA router doesn't strip our classes from <html>
const _classObserver = new MutationObserver(() => {
  if (_isApplyingClasses || !_settings || !isEffectiveActive(_settings)) return;
  if (IYT_Policy.schedules(_settings).some(s => s.mode === 'full') && !html.classList.contains('iyt-scheduled-full-block')) {
    applyAllClasses(_rawSettings || _settings);
    return;
  }
  for (const [key, cls] of Object.entries(CLASS_MAP)) {
    if (key === 'blockHomeFeed' && _settings.limitHomeFeed) continue;
    if (key === 'fullWindowPlayer' && !_settings.blockRecommended) continue;
    if (_settings[key] && !html.classList.contains(cls)) {
      applyAllClasses(_rawSettings || _settings);
      break;
    }
  }
});
_classObserver.observe(html, { attributes: true, attributeFilter: ['class'] });

let _autonavObserver = null;
let _observedAutonavBtn = null;

let _lastAutonavToggleTime = 0;

function applyAutoplay(settings) {
  settings = IYT_Policy.effective(settings, new Date(), _isPro);
  if (!isEffectiveActive(settings) || !settings.disableAutoplay) {
    if (_autonavObserver) {
      _autonavObserver.disconnect();
      _autonavObserver = null;
      _observedAutonavBtn = null;
    }
    return;
  }
  document.querySelectorAll('video[autoplay]').forEach(v => v.removeAttribute('autoplay'));
  const btn = document.querySelector('.ytp-autonav-toggle-button');
  if (btn) {
    const now = Date.now();
    if (btn.getAttribute('aria-checked') === 'true' && now - _lastAutonavToggleTime > 500) {
      _lastAutonavToggleTime = now;
      btn.click();
    }
    if (_observedAutonavBtn !== btn) {
      if (_autonavObserver) _autonavObserver.disconnect();
      _observedAutonavBtn = btn;
      _autonavObserver = new MutationObserver(() => {
        const t = Date.now();
        if (isEffectiveActive(_settings) && _settings.disableAutoplay && btn.getAttribute('aria-checked') === 'true' && t - _lastAutonavToggleTime > 500) {
          _lastAutonavToggleTime = t;
          btn.click();
        }
      });
      _autonavObserver.observe(btn, { attributes: true, attributeFilter: ['aria-checked'] });
    }
  }
}

let _autoplayScheduled = false;
function scheduleAutoplay() {
  if (_autoplayScheduled || !_settings?.disableAutoplay) return;
  _autoplayScheduled = true;
  setTimeout(() => {
    _autoplayScheduled = false;
    applyAutoplay(_settings);
  }, 150);
}

let _settingsGeneration = 0;

function applyResolvedSettings(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !('extensionEnabled' in saved)) return;
  _rawSettings = saved;
  _settings = IYT_Policy.effective(saved, new Date(), _isPro);
  scheduleSnoozeWakeup(_settings);
  checkShortsRedirect(_settings);
  applyAllClasses(_settings);
  applyAutoplay(_settings);
  if (isStudyAllowlistScheduleActive(_settings)) {
    refreshStudyChannels(true);
  }
  html.setAttribute('data-iyt-ready', 'true');
}

async function applyAllSettings(prefetchedSettings) {
  const runtime = globalThis.browser?.runtime || globalThis.chrome?.runtime || (typeof browser !== 'undefined' ? browser?.runtime : null);
  const validPrefetch = (prefetchedSettings && typeof prefetchedSettings === 'object' && !Array.isArray(prefetchedSettings) && 'extensionEnabled' in prefetchedSettings)
    ? prefetchedSettings
    : null;
  if (!validPrefetch && (!runtime || !runtime.sendMessage)) return;
  const generation = ++_settingsGeneration;
  const proPromise = typeof IYT_Licensing !== 'undefined' && typeof IYT_Licensing.isPro === 'function'
    ? IYT_Licensing.isPro().catch(() => false)
    : Promise.resolve(true);
  let saved = validPrefetch;
  if (!saved) {
    try {
      saved = typeof IYT_ContentHub !== 'undefined'
        ? await IYT_ContentHub.getSettings()
        : await StorageManager.getSettings();
    } catch (e) {
      if (/Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(String(e?.stack || e?.message || e || '')) || e?.code === 'CONTEXT_INVALIDATED' || (e instanceof TypeError)) {
        return;
      }
      console.warn('[IYT] applyAllSettings failed', e);
      return;
    }
  }
  const resolvedPro = await proPromise;
  if (generation !== _settingsGeneration || !saved) return;
  _isPro = Boolean(resolvedPro);
  if (typeof IYT_ContentHub !== 'undefined' && validPrefetch) {
    IYT_ContentHub.setCachedSettings(validPrefetch);
  }
  if (isStudyAllowlistScheduleActive(saved)) {
    await refreshStudyChannels(false);
    if (generation !== _settingsGeneration) return;
  }
  applyResolvedSettings(saved);
}

// React instantly when user toggles settings via shared ContentHub or storage event
if (typeof IYT_ContentHub !== 'undefined' && IYT_ContentHub.onUpdate) {
  IYT_ContentHub.onUpdate(({ settings, hasSettingsChange, changes }) => {
    if ((changes?.proLicense || changes?.proTrial) && typeof IYT_Licensing !== 'undefined' && typeof IYT_Licensing.isPro === 'function') {
      IYT_Licensing.isPro().then(v => {
        _isPro = Boolean(v);
        if (_rawSettings) applyResolvedSettings(_rawSettings);
      }).catch(() => {});
    }
    if (changes?.analytics?.newValue && isStudyAllowlistScheduleActive(_settings)) {
      refreshStudyChannels(true);
    }
    if (!hasSettingsChange || !settings) return;
    ++_settingsGeneration;
    applyResolvedSettings(settings);
  });
} else {
  browser.storage.onChanged.addListener((changes) => {
    if ((changes.proLicense || changes.proTrial) && typeof IYT_Licensing !== 'undefined' && typeof IYT_Licensing.isPro === 'function') {
      IYT_Licensing.isPro().then(v => {
        _isPro = Boolean(v);
        if (_rawSettings) applyResolvedSettings(_rawSettings);
      }).catch(() => {});
    }
    if (changes.analytics?.newValue && isStudyAllowlistScheduleActive(_settings)) {
      refreshStudyChannels(true);
    }
    if (!changes.settings?.newValue) return;
    ++_settingsGeneration;
    applyResolvedSettings(changes.settings.newValue);
  });
}

// Also react immediately to direct runtime messages from popup
if (browser && browser.runtime && browser.runtime.onMessage) {
  browser.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'IYT_GET_CURRENT_CHANNEL') {
      const el = document.querySelector(
        'ytd-watch-metadata #owner ytd-channel-name a, ytd-channel-name yt-formatted-string, #channel-name yt-formatted-string, ' +
        'ytd-video-owner-renderer ytd-channel-name a, #owner #channel-name a, #owner a[href*="/@"], #owner a[href*="/channel/"]'
      );
      sendResponse({ channel: el?.textContent?.trim() || null });
      return;
    }
    if (msg?.type === 'IYT_CONNECTION_CHECK') {
      // A loaded listener can receive settings even while initial storage is loading.
      sendResponse({ ready: true });
      return;
    }
    if (typeof IYT_ContentHub === 'undefined' && msg && msg.type === 'IYT_APPLY_SETTINGS' && msg.settings) {
      ++_settingsGeneration;
      applyResolvedSettings(msg.settings);
    }
  });
}

// Initial injection at document_start
applyAllSettings().catch(() => html.setAttribute("data-iyt-ready", "true"));

let _domObserver = null;
let _domObserverMode = '';
function needsCardObservation() {
  if (!isEffectiveActive(_settings)) return false;
  if (_settings.neutralThumbnails) return true;
  if (_settings.enableQuickBlock !== false) return true;
  if (_settings.filterMode === 'allowlist') {
    const studySchedActive = typeof isStudyAllowlistScheduleActive === 'function' && isStudyAllowlistScheduleActive(_settings);
    return (studySchedActive || _settings.channelAllowlist?.length > 0 || _settings.keywordAllowlist?.length > 0);
  }
  return (_settings.channelBlocklist?.length > 0 || _settings.keywordBlocklist?.length > 0);
}
function configureDomObserver() {
  if (!_domObserver) return;
  const cards = needsCardObservation();
  const structure = isEffectiveActive(_settings) && (_settings.limitHomeFeed || _settings.disableAutoplay);
  const neutral = Boolean(isEffectiveActive(_settings) && _settings?.neutralThumbnails);
  const mode = cards ? `cards:${neutral}` : structure ? 'structure' : 'off';
  if (mode === _domObserverMode) return;
  _domObserverMode = mode;
  _domObserver.disconnect();
  if (!cards) {
    clearTimeout(_filterDebounceTimer);
    _filterDebounceTimer = null;
    _pendingFilterNodes.clear();
    _pendingFullFilterScan = false;
  }
  if (mode === 'off') return;
  const options = { childList: true, subtree: true };
  if (cards) {
    const attrFilters = ['href', 'title', 'aria-label', 'hidden', 'aria-hidden'];
    if (neutral) {
      attrFilters.push('src', 'srcset');
    }
    Object.assign(options, { characterData: true, attributes: true, attributeFilter: attrFilters });
  }
  _domObserver.observe(document.body || document.documentElement, options);
}

function initDomObserver() {
  const target = document.body || document.documentElement;
  if (!target) {
    document.addEventListener('DOMContentLoaded', initDomObserver, { once: true });
    return;
  }
  let _lastObservedPath = (typeof window !== 'undefined' && window.location?.pathname) || '';
  _domObserver = new MutationObserver((mutations) => {
    if (!isEffectiveActive(_settings)) return;
    const currentPath = (typeof window !== 'undefined' && window.location?.pathname) || '';
    if (_lastObservedPath !== currentPath) {
      _lastObservedPath = currentPath;
      if (typeof updateHomePageState === 'function') updateHomePageState();
    }
    const cards = needsCardObservation();
    let addedElements = null;
    let structureChanged = false;
    for (let i = 0; i < mutations.length; i++) {
      const mutation = mutations[i];
      const target = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
      if (target?.closest?.('.iyt-quick-block-btn, .iyt-quick-allow-btn, #chat, #chat-container, ytd-live-chat-frame, #comments, ytd-comments, .ytp-caption-window-container, .ytp-tooltip, ytd-masthead, #masthead')) continue;
      if (target?.closest?.('#movie_player')) {
        if (mutation.type === 'childList' && _settings?.disableAutoplay && (typeof _observedAutonavBtn === 'undefined' || !_observedAutonavBtn?.isConnected)) {
          structureChanged = true;
          scheduleAutoplay();
        }
        continue;
      }
      // Player clocks, captions and live chat update continuously. Only card
      // metadata changes can affect channel/keyword filtering.
      if (mutation.type !== 'childList') {
        if (mutation.attributeName === 'src' || mutation.attributeName === 'srcset') {
          if (_settings?.neutralThumbnails) {
            const img = target?.tagName === 'IMG' ? target : (target?.querySelector?.('img') || target?.parentElement?.querySelector?.('img'));
            if (img) {
              const src = img.getAttribute('src') || img.src || '';
              const srcset = img.getAttribute('srcset') || '';
              if (!src.includes('/hq2.jpg') || srcset) {
                (addedElements ||= []).push(img);
              }
            }
          }
          continue;
        }
        if (cards && target && getCardContainer(target)) (addedElements ||= []).push(target);
        continue;
      }
      let hasTextNode = false;
      const added = mutation.addedNodes;
      for (let k = 0; k < added.length; k++) {
        if (added[k].nodeType === 3) { hasTextNode = true; break; }
      }
      if (added.length === 0 || hasTextNode) {
        const changed = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
        if (cards && changed && getCardContainer(changed)) (addedElements ||= []).push(changed);
      }
      for (let j = 0; j < added.length; j++) {
        if (added[j].nodeType === 1) {
          if (added[j].matches('.iyt-quick-block-btn, .iyt-quick-allow-btn, .iyt-qb-label, .iyt-qa-label') || added[j].closest?.('.iyt-quick-block-btn, .iyt-quick-allow-btn')) continue;
          (addedElements ||= []).push(added[j]);
          structureChanged = true;
        }
      }
    }
    if (addedElements) {
      if (structureChanged && _settings.limitHomeFeed) scheduleHomeFeedLimit();
      if (cards) scheduleFilterScanForNodes(addedElements);
      if (isEffectiveActive(_settings) && _settings?.neutralThumbnails) {
        for (let i = 0; i < addedElements.length; i++) {
          replaceThumbnailsWithNeutralFrames(addedElements[i]);
        }
      }
      if (structureChanged) scheduleAutoplay();
    }
  });
  configureDomObserver();

  // Immediately scan any elements already parsed in the DOM
  scanAllCards(document);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initDomObserver();
  }, { once: true });
} else {
  initDomObserver();
}

window.addEventListener('load', () => {
  scanAllCards(document);
});

document.addEventListener('yt-navigate-finish', (e) => {
  if (!isHomePage()) _feedNudges = new WeakMap();
  _cardChannelCache = new WeakMap();
  const url = extractPathFromNavEvent(e);
  updateHomePageState(url);
  checkSnoozeExpiry();
  checkShortsRedirect(_settings);
  pauseBlockedShortsVideos();
  scheduleHomeFeedLimit();
  scheduleFullFilterScan(80);
  scheduleFullFilterScan(1000);
});
document.addEventListener('yt-page-data-updated', (e) => {
  _cardChannelCache = new WeakMap();
  const url = extractPathFromNavEvent(e);
  updateHomePageState(url);
  checkSnoozeExpiry();
  checkShortsRedirect(_settings);
  pauseBlockedShortsVideos();
  scheduleHomeFeedLimit();
  scheduleFullFilterScan(80);
  scheduleFullFilterScan(1000);
});
window.addEventListener('popstate', () => {
  updateHomePageState();
  checkShortsRedirect(_settings);
  pauseBlockedShortsVideos();
  scheduleHomeFeedLimit();
  scheduleFullFilterScan(80);
});
window.addEventListener('resize', () => {
  scheduleHomeFeedLimit();
});
function recoverOnWake() {
  checkSnoozeExpiry();
  if (_rawSettings && typeof IYT_Policy !== 'undefined') {
    const nextEffective = IYT_Policy.effective(_rawSettings, new Date(), _isPro);
    const prevSched = JSON.stringify(IYT_Policy.schedules(_settings || {}, new Date(), _isPro));
    const nextSched = JSON.stringify(IYT_Policy.schedules(nextEffective, new Date(), _isPro));
    const sessionChanged = Boolean(
      _settings?.focusSessionUntil > 0
      && IYT_Policy.focusSessionActive(_settings) !== IYT_Policy.focusSessionActive(nextEffective)
    );
    if (prevSched !== nextSched || sessionChanged) {
      applyResolvedSettings(_rawSettings);
    }
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    recoverOnWake();
  }
});
window.addEventListener('focus', () => {
  recoverOnWake();
});

window.__iytBlocker = {
  applyAllSettings,
  applyAutoplay,
  limitHomeFeedEnforce,
  refreshStudyChannels: () => refreshStudyChannels(true),
  scanContentFilters: () => scanAllCards(document),
  checkShortsRedirect: () => checkShortsRedirect(_settings),
  getSettings: () => _settings
};
