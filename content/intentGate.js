/**
 * intentGate.js — Intentional YT Pro Mindful Intent Gate & Session Check-in
 * 
 * 1. Entry Gate: Interrupts autopilot browsing with a mindful breathing pause
 *    and intention prompt before entering YouTube.
 * 2. Mid-Session Check-in: Gently re-checks after X minutes to keep users
 *    accountable to their original goal and prevent algorithmic rabbit holes.
 * 
 * 100% Local privacy: All state stays in the browser session.
 */
'use strict';

(function() {
  var browser = globalThis.browser || globalThis.chrome;

  const SESSION_CLEARED_KEY = 'iyt_intent_cleared';
  const SESSION_GOAL_KEY = 'iyt_intent_goal';
  const SESSION_START_TIME_KEY = 'iyt_intent_start_time';
  const SESSION_DURATION_KEY = 'iyt_intent_duration_min';
  const SESSION_CHECKIN_DUE_KEY = 'iyt_intent_checkin_due';
  const INTENT_SESSION_KEY = 'intentSession';

  let _intentActive = false;
  let _overlayMode = null;
  let _countdownTimer = null;
  let _remainingSeconds = 0;
  let _recheckTimer = null;
  let _hideTimer = null;
  let _latestSettings = null;

  function getMsg(key, substitutions, fallback) {
    try {
      if (typeof I18N !== 'undefined' && I18N && typeof I18N.getMessage === 'function') {
        const msg = I18N.getMessage(key, substitutions);
        if (msg) return msg;
      }
      if (typeof browser !== 'undefined' && browser.i18n && typeof browser.i18n.getMessage === 'function') {
        const msg = browser.i18n.getMessage(key, substitutions);
        if (msg) return msg;
      }
    } catch (_) {}
    return fallback !== undefined ? fallback : '';
  }

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) node.removeChild(node.firstChild);
    node.textContent = '';
  }

  function createEl(tag, opts = {}, children = []) {
    const node = document.createElement(tag);
    if (opts.id) node.id = opts.id;
    if (opts.className) node.className = opts.className;
    if (opts.type) node.type = opts.type;
    if (opts.text !== undefined) node.textContent = String(opts.text);
    if (opts.placeholder !== undefined) node.placeholder = opts.placeholder;
    if (opts.value !== undefined) node.value = String(opts.value);
    if (opts.disabled) node.disabled = true;
    if (opts.style) {
      for (const [k, v] of Object.entries(opts.style)) node.style[k] = v;
    }
    if (opts.dataset && node.dataset) {
      for (const [k, v] of Object.entries(opts.dataset)) node.dataset[k] = String(v);
    }
    if (opts.attrs) {
      for (const [k, v] of Object.entries(opts.attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    for (const child of children) {
      if (child) node.appendChild(child);
    }
    return node;
  }

  function createSearchSvg() {
    if (typeof document.createElementNS !== 'function') return null;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'iyt-ios-search-icon');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '8.5');
    circle.setAttribute('cy', '8.5');
    circle.setAttribute('r', '5.5');
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', '12.5');
    line.setAttribute('y1', '12.5');
    line.setAttribute('x2', '17');
    line.setAttribute('y2', '17');
    svg.appendChild(circle);
    svg.appendChild(line);
    return svg;
  }

  let _mediaObserverActive = false;
  let _pauseInterval = null;

  function freezeMedia(el) {
    if (!el) return;
    try {
      if (!el.paused) {
        el.pause();
      }
    } catch (_) {}
    pauseYouTubePlayer();
  }

  function pauseYouTubePlayer() {
    try {
      const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
      if (player && typeof player.pauseVideo === 'function') {
        player.pauseVideo();
      }
    } catch (_) {}
    try {
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused';
      }
      if (document.pictureInPictureElement) {
        document.exitPictureInPicture().catch(() => {});
      }
    } catch (_) {}
  }

  const mediaObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver((mutations) => {
    if (!_intentActive) return;
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.tagName === 'VIDEO' || node.tagName === 'AUDIO') {
          freezeMedia(node);
        } else if (node.firstElementChild) {
          node.querySelectorAll('video, audio').forEach(freezeMedia);
        }
      }
    }
  }) : null;

  function onMediaIntercept(e) {
    if (_intentActive) {
      const target = e.target;
      if (target && (target.tagName === 'VIDEO' || target.tagName === 'AUDIO' || typeof target.pause === 'function')) {
        freezeMedia(target);
      }
    }
  }

  function startMediaLock() {
    if (_mediaObserverActive) return;
    _mediaObserverActive = true;
    document.querySelectorAll('video, audio').forEach(freezeMedia);
    pauseYouTubePlayer();

    const target = document.documentElement || document;
    try {
      mediaObserver?.observe(target, { childList: true, subtree: true });
    } catch (_) {}

    window.addEventListener('play', onMediaIntercept, true);
    window.addEventListener('playing', onMediaIntercept, true);
    window.addEventListener('timeupdate', onMediaIntercept, true);

    if (_pauseInterval) clearInterval(_pauseInterval);
    _pauseInterval = setInterval(() => {
      if (!_intentActive) {
        stopMediaLock();
        return;
      }
      document.querySelectorAll('video, audio').forEach(freezeMedia);
      pauseYouTubePlayer();
    }, 250);
  }

  function stopMediaLock() {
    if (_pauseInterval) {
      clearInterval(_pauseInterval);
      _pauseInterval = null;
    }
    if (!_mediaObserverActive) return;
    _mediaObserverActive = false;
    try {
      mediaObserver?.disconnect();
    } catch (_) {}
    window.removeEventListener('play', onMediaIntercept, true);
    window.removeEventListener('playing', onMediaIntercept, true);
    window.removeEventListener('timeupdate', onMediaIntercept, true);
  }

  function pauseAllVideos() {
    startMediaLock();
  }

  function getConfiguredRecheckMinutes(settings) {
    const val = Number(settings?.intentGate?.recheckMinutes || 0);
    return Number.isFinite(val) && val > 0 ? Math.min(1440, Math.round(val)) : 0;
  }

  function isSessionTimerLocked(settings) {
    return Boolean(settings?.focusLock?.enabled && getConfiguredRecheckMinutes(settings) > 0);
  }

  function clampDurationMinutes(minutes, settings) {
    const num = Number(minutes);
    if (!Number.isFinite(num) || num <= 0) {
      return isSessionTimerLocked(settings) ? getConfiguredRecheckMinutes(settings) : 0;
    }
    const clamped = Math.min(1440, Math.max(1, Math.round(num)));
    if (isSessionTimerLocked(settings)) {
      return Math.min(getConfiguredRecheckMinutes(settings), clamped);
    }
    return clamped;
  }

  function isSiteScope(settings) {
    return settings?.intentGate?.scope === 'site';
  }

  async function readSiteSession() {
    try {
      const stored = await browser?.storage?.local?.get?.(INTENT_SESSION_KEY);
      return stored?.[INTENT_SESSION_KEY] || null;
    } catch (_) {
      return null;
    }
  }

  function writeSiteSession(data) {
    try {
      browser?.storage?.local?.set?.({ [INTENT_SESSION_KEY]: data })?.catch?.(() => {});
    } catch (_) {}
  }

  function clearSiteSession() {
    try {
      browser?.storage?.local?.remove?.(INTENT_SESSION_KEY)?.catch?.(() => {});
    } catch (_) {}
  }

  function syncLocalFromSiteSession(siteSession) {
    if (!siteSession?.cleared) return;
    try {
      sessionStorage.setItem(SESSION_CLEARED_KEY, 'true');
      if (siteSession.goal) sessionStorage.setItem(SESSION_GOAL_KEY, siteSession.goal);
      if (siteSession.startedAt) sessionStorage.setItem(SESSION_START_TIME_KEY, String(siteSession.startedAt));
      if (siteSession.durationMinutes !== undefined) {
        sessionStorage.setItem(SESSION_DURATION_KEY, String(siteSession.durationMinutes));
      }
      if (siteSession.checkInDue) {
        sessionStorage.setItem(SESSION_CHECKIN_DUE_KEY, String(siteSession.checkInDue));
      } else {
        sessionStorage.removeItem(SESSION_CHECKIN_DUE_KEY);
      }
    } catch (_) {}
  }

  function scheduleRecheck(settings, overrideMinutes) {
    if (_recheckTimer) {
      clearTimeout(_recheckTimer);
      _recheckTimer = null;
    }
    const rawMinutes = overrideMinutes !== undefined
      ? overrideMinutes
      : getConfiguredRecheckMinutes(settings);
    const recheckMinutes = clampDurationMinutes(rawMinutes, settings);
    if (!recheckMinutes || recheckMinutes <= 0) {
      try {
        sessionStorage.removeItem(SESSION_CHECKIN_DUE_KEY);
        sessionStorage.setItem(SESSION_DURATION_KEY, '0');
      } catch (_) {}
      if (isSiteScope(settings)) {
        let goal = 'Intentional watch';
        let startedAt = Date.now();
        try {
          goal = sessionStorage.getItem(SESSION_GOAL_KEY) || goal;
          startedAt = Number(sessionStorage.getItem(SESSION_START_TIME_KEY)) || startedAt;
        } catch (_) {}
        writeSiteSession({ cleared: true, goal, startedAt, durationMinutes: 0, checkInDue: null });
      }
      return;
    }

    const intervalMs = recheckMinutes * 60 * 1000;
    const dueTime = Date.now() + intervalMs;
    try {
      sessionStorage.setItem(SESSION_DURATION_KEY, String(recheckMinutes));
      sessionStorage.setItem(SESSION_CHECKIN_DUE_KEY, String(dueTime));
    } catch (_) {}
    if (isSiteScope(settings)) {
      let goal = 'Intentional watch';
      let startedAt = Date.now();
      try {
        goal = sessionStorage.getItem(SESSION_GOAL_KEY) || goal;
        startedAt = Number(sessionStorage.getItem(SESSION_START_TIME_KEY)) || startedAt;
      } catch (_) {}
      writeSiteSession({ cleared: true, goal, startedAt, durationMinutes: recheckMinutes, checkInDue: dueTime });
    }

    _recheckTimer = setTimeout(() => {
      showCheckInOverlay(settings || _latestSettings);
    }, Math.min(2147483647, Math.max(1000, intervalMs)));
  }

  async function checkAndShowGate(settings) {
    if (!settings) {
      try {
        if (typeof StorageManager !== 'undefined' && StorageManager.getSettings) {
          settings = await StorageManager.getSettings();
        } else {
          return;
        }
      } catch (_) {
        return;
      }
    }
    _latestSettings = settings;

    // Must be enabled, extension active
    if (settings.extensionEnabled === false || !settings.intentGate?.enabled) {
      hideGate();
      if (_recheckTimer) {
        clearTimeout(_recheckTimer);
        _recheckTimer = null;
      }
      return;
    }

    // Must have Pro license
    const isPro = typeof IYT_Licensing !== 'undefined' ? await IYT_Licensing.isPro() : false;
    if (!isPro) {
      hideGate();
      if (_recheckTimer) {
        clearTimeout(_recheckTimer);
        _recheckTimer = null;
      }
      return;
    }

    // Check if full scheduled block is currently active (it takes priority)
    if (typeof IYT_Policy !== 'undefined' && IYT_Policy.schedules) {
      const fullSchedules = IYT_Policy.schedules(settings).filter(s => s.mode === 'full');
      if (fullSchedules.length > 0) {
        return;
      }
    }

    // Optional site-wide session sync across all YouTube tabs
    if (isSiteScope(settings)) {
      const siteSession = await readSiteSession();
      if (siteSession?.cleared) {
        syncLocalFromSiteSession(siteSession);
        if (_intentActive && (_overlayMode === 'entry' || (siteSession.checkInDue && siteSession.checkInDue > Date.now()))) {
          hideGate();
        }
      }
    }

    // Check if user already passed entry gate in this session
    try {
      if (sessionStorage.getItem(SESSION_CLEARED_KEY) === 'true') {
        const storedDurationRaw = sessionStorage.getItem(SESSION_DURATION_KEY);
        const storedDuration = storedDurationRaw !== null ? Number(storedDurationRaw) : null;
        const activeMin = clampDurationMinutes(
          storedDuration !== null && Number.isFinite(storedDuration) ? storedDuration : getConfiguredRecheckMinutes(settings),
          settings
        );
        const dueStr = sessionStorage.getItem(SESSION_CHECKIN_DUE_KEY);
        if (dueStr) {
          const due = Number(dueStr);
          if (due && Date.now() >= due) {
            showCheckInOverlay(settings);
            return;
          } else if (due && activeMin > 0) {
            const remainingMs = Math.min(2147483647, Math.max(1000, due - Date.now()));
            if (_recheckTimer) clearTimeout(_recheckTimer);
            _recheckTimer = setTimeout(() => showCheckInOverlay(settings), remainingMs);
          }
        } else if (activeMin > 0) {
          scheduleRecheck(settings, activeMin);
        }
        return;
      }
    } catch (_) {}

    showGate(settings);
  }

  let _trapListener = null;

  function attachModalFocusTrap(overlay) {
    if (!overlay) return;
    if (_trapListener && typeof overlay.removeEventListener === 'function') {
      overlay.removeEventListener('keydown', _trapListener);
    }
    _trapListener = (e) => {
      if (e.key === 'Tab') {
        const focusables = overlay.querySelectorAll('button:not(:disabled), input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!focusables || !focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    if (typeof overlay.addEventListener === 'function') {
      overlay.addEventListener('keydown', _trapListener);
    }
  }

  function getOrCreateOverlay() {
    const html = document.documentElement;
    if (document.body && document.body.inert) {
      document.body.inert = false;
    }
    if (_hideTimer) {
      clearTimeout(_hideTimer);
      _hideTimer = null;
    }

    let overlay = document.getElementById('iyt-intent-gate-screen');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'iyt-intent-gate-screen';
    } else {
      overlay.style.transition = '';
      overlay.style.opacity = '';
      overlay.style.transform = '';
      overlay.style.pointerEvents = '';
    }

    if (document.body) {
      if (overlay.parentElement !== document.body) {
        document.body.appendChild(overlay);
      }
    } else {
      if (overlay.parentElement !== html) {
        html.appendChild(overlay);
      }
      document.addEventListener('DOMContentLoaded', () => {
        if (document.body && overlay.parentElement !== document.body) {
          document.body.appendChild(overlay);
          if (document.body.inert) document.body.inert = false;
        }
      }, { once: true });
    }

    return overlay;
  }

  /* ═══════════════════════════════════════════════════════════
     1. ENTRY INTENT GATE
  ═══════════════════════════════════════════════════════════ */
  function showGate(settings) {
    if (_intentActive && document.getElementById('iyt-intent-gate-screen')) return;
    _intentActive = true;
    _overlayMode = 'entry';

    const html = document.documentElement;
    html.classList.add('iyt-intent-gate-active');
    pauseAllVideos();

    const overlay = getOrCreateOverlay();

    const duration = Number.isInteger(settings.intentGate?.durationSeconds) ? settings.intentGate.durationSeconds : 5;
    _remainingSeconds = duration;

    const titleText = getMsg('intent_gate_title', null, 'What is your intention?');
    const breathText = getMsg('intent_gate_breathe', null, 'Take a breath');
    const readyText = getMsg('intent_gate_ready', null, 'Ready');
    const chipSearch = getMsg('intent_gate_chip_search', null, 'Specific search');
    const chipStudy = getMsg('intent_gate_chip_study', null, 'Deep study');
    const chipQuick = getMsg('intent_gate_chip_quick', null, '10m check');
    const placeholderText = getMsg('intent_gate_input_placeholder', null, 'Search topic or set goal…');
    const durationQuestionText = getMsg('intent_gate_duration_question', null, 'How long do you want to be here?');
    const durationOffText = getMsg('intent_gate_duration_none', null, 'No timer');
    const proceedText = getMsg('btn_proceed_youtube', null, 'Continue to YouTube');
    const closeBtnText = getMsg('intent_gate_btn_close', null, 'Close Tab');

    const defaultMinutes = getConfiguredRecheckMinutes(settings);
    const timerLocked = isSessionTimerLocked(settings);
    const presetMinutes = [5, 10, 15, 30];
    const initialIsCustom = defaultMinutes > 0 && !presetMinutes.includes(defaultMinutes);
    let selectedDurationMode = defaultMinutes === 0 ? '0' : (initialIsCustom ? 'custom' : String(defaultMinutes));
    let manualDurationPicked = false;

    const visiblePresets = timerLocked
      ? presetMinutes.filter(m => m <= defaultMinutes)
      : presetMinutes;

    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', titleText);
    overlay.setAttribute('dir', typeof I18N !== 'undefined' ? I18N.getDirection() : 'ltr');

    clearNode(overlay);

    const countdownEl = createEl('div', {
      id: 'iyt-intent-countdown',
      className: 'iyt-ios-countdown',
      text: _remainingSeconds > 0 ? _remainingSeconds : '✓'
    });
    const breatheLabel = createEl('div', {
      id: 'iyt-intent-breathe-label',
      className: 'iyt-ios-subtitle',
      text: _remainingSeconds > 0 ? breathText : readyText
    });
    const customInput = createEl('input', {
      id: 'iyt-intent-custom-input',
      type: 'text',
      className: 'iyt-ios-search-input',
      placeholder: placeholderText,
      attrs: { maxlength: '120', autocomplete: 'off', spellcheck: 'false' }
    });
    const chips = [
      createEl('button', { type: 'button', className: 'iyt-intent-chip', dataset: { intent: 'search' }, text: chipSearch }),
      createEl('button', { type: 'button', className: 'iyt-intent-chip', dataset: { intent: 'study' }, text: chipStudy }),
      createEl('button', { type: 'button', className: 'iyt-intent-chip', dataset: { intent: 'quick' }, text: chipQuick })
    ];
    const durationChips = [
      ...visiblePresets.map(m => createEl('button', {
        type: 'button',
        className: `iyt-intent-duration-chip${selectedDurationMode === String(m) ? ' active' : ''}`,
        dataset: { minutes: String(m) },
        text: `${m}m`
      })),
      createEl('button', {
        type: 'button',
        className: `iyt-intent-duration-chip${selectedDurationMode === 'custom' ? ' active' : ''}`,
        dataset: { minutes: 'custom' },
        text: 'Custom'
      }),
      ...(timerLocked ? [] : [createEl('button', {
        type: 'button',
        className: `iyt-intent-duration-chip${selectedDurationMode === '0' ? ' active' : ''}`,
        dataset: { minutes: '0' },
        text: durationOffText
      })])
    ];
    const durationCustomInput = createEl('input', {
      id: 'iyt-intent-duration-custom',
      type: 'number',
      className: 'iyt-intent-duration-input',
      value: initialIsCustom ? defaultMinutes : 20,
      attrs: { min: '1', max: String(timerLocked ? defaultMinutes : 1440), 'aria-label': 'Session length in minutes' }
    });
    const durationCustomWrap = createEl('div', {
      id: 'iyt-intent-duration-custom-wrap',
      className: 'iyt-intent-duration-custom-wrap',
      style: { display: initialIsCustom ? 'flex' : 'none' }
    }, [
      durationCustomInput,
      createEl('span', { className: 'iyt-intent-duration-unit', text: 'min' })
    ]);
    const btnLabel = createEl('span', {
      id: 'iyt-intent-btn-label',
      text: _remainingSeconds > 0 ? `Pause (${_remainingSeconds}s)` : proceedText
    });
    const proceedBtn = createEl('button', {
      id: 'iyt-btn-intent-proceed',
      type: 'button',
      className: 'iyt-intent-btn-proceed',
      disabled: _remainingSeconds > 0
    }, [btnLabel]);
    const closeBtn = createEl('button', {
      id: 'iyt-btn-intent-close',
      type: 'button',
      className: 'iyt-intent-btn-close',
      text: closeBtnText
    });

    const card = createEl('div', { id: 'iyt-intent-card', className: 'iyt-intent-card' }, [
      createEl('div', { className: 'iyt-ios-breathe' }, [
        createEl('div', { className: 'iyt-ios-breathe-ring' }),
        createEl('div', { className: 'iyt-ios-ring-2' }),
        countdownEl
      ]),
      breatheLabel,
      createEl('h1', { className: 'iyt-ios-title', text: titleText }),
      createEl('div', { className: 'iyt-ios-search-wrap' }, [
        createSearchSvg(),
        customInput
      ]),
      createEl('div', { className: 'iyt-ios-pills', attrs: { role: 'group', 'aria-label': 'Goal choices' } }, chips),
      createEl('div', { className: 'iyt-intent-duration-section' }, [
        createEl('div', { className: 'iyt-intent-duration-label', text: durationQuestionText }),
        createEl('div', { className: 'iyt-intent-duration-pills', attrs: { role: 'group', 'aria-label': durationQuestionText } }, durationChips),
        durationCustomWrap
      ]),
      createEl('div', { className: 'iyt-ios-actions' }, [
        proceedBtn,
        closeBtn
      ])
    ]);
    overlay.appendChild(card);

    // Hook elements & events
    let selectedIntent = '';
    const btnArrow = null;

    function setSelectedDuration(mode, isManual) {
      selectedDurationMode = mode;
      if (isManual) manualDurationPicked = true;
      durationChips.forEach(c => c.classList.toggle('active', c.dataset.minutes === mode));
      if (durationCustomWrap) {
        durationCustomWrap.style.display = mode === 'custom' ? 'flex' : 'none';
      }
      if (mode === 'custom' && durationCustomInput && isManual) {
        durationCustomInput.focus();
      }
    }

    durationChips.forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        setSelectedDuration(chip.dataset.minutes, true);
      });
    });

    if (durationCustomInput) {
      durationCustomInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (_remainingSeconds <= 0) {
            proceed();
          }
        }
      });
    }

    chips.forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        const intent = chip.dataset.intent;
        if (selectedIntent === intent) {
          chip.classList.remove('active');
          selectedIntent = '';
          if (customInput) customInput.placeholder = placeholderText;
        } else {
          chips.forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          selectedIntent = intent;
          if (customInput) {
            if (intent === 'search') {
              customInput.placeholder = 'Type what you want to search…';
              customInput.focus();
            } else if (intent === 'study') {
              customInput.placeholder = 'Optional: What are you studying?';
            } else if (intent === 'quick') {
              customInput.placeholder = 'Optional: What are you checking?';
              if (!manualDurationPicked && (!timerLocked || defaultMinutes >= 10)) {
                setSelectedDuration('10', false);
              }
            }
          }
        }
      });
    });

    if (customInput) {
      customInput.addEventListener('input', () => {
        if (customInput.value.trim().length > 0 && selectedIntent !== 'search') {
          chips.forEach(c => c.classList.remove('active'));
          selectedIntent = 'custom';
        }
      });

      customInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (_remainingSeconds <= 0) {
            proceed();
          }
        }
      });

      setTimeout(() => {
        if (customInput && selectedIntent === 'search') customInput.focus();
      }, 100);
    }

    // Accessible keyboard focus trapping
    attachModalFocusTrap(overlay);

    // Countdown timer
    if (_countdownTimer) clearInterval(_countdownTimer);
    if (_remainingSeconds > 0) {
      _countdownTimer = setInterval(() => {
        _remainingSeconds--;
        if (countdownEl) countdownEl.textContent = _remainingSeconds > 0 ? _remainingSeconds : '✓';
        if (btnLabel && _remainingSeconds > 0) {
          btnLabel.textContent = `Mindful pause (${_remainingSeconds}s)`;
        }
        if (_remainingSeconds <= 0) {
          clearInterval(_countdownTimer);
          _countdownTimer = null;
          if (proceedBtn) {
            proceedBtn.disabled = false;
            if (btnLabel) btnLabel.textContent = proceedText;
            if (btnArrow) btnArrow.style.display = 'inline-block';
          }
          if (breatheLabel) breatheLabel.textContent = readyText;
        }
      }, 1000);
    }

    function proceed() {
      if (_countdownTimer) {
        clearInterval(_countdownTimer);
        _countdownTimer = null;
      }
      const rawInput = customInput ? customInput.value.trim() : '';
      let finalGoal = 'Intentional watch';
      if (rawInput) {
        finalGoal = rawInput;
      } else if (selectedIntent === 'study') {
        finalGoal = 'Study / Deep Work';
      } else if (selectedIntent === 'quick') {
        finalGoal = 'Quick check';
      } else if (selectedIntent === 'search') {
        finalGoal = 'Specific search';
      }

      const chosenMinutes = selectedDurationMode === 'custom'
        ? clampDurationMinutes(durationCustomInput ? durationCustomInput.value : 20, settings)
        : clampDurationMinutes(selectedDurationMode, settings);

      try {
        sessionStorage.setItem(SESSION_CLEARED_KEY, 'true');
        sessionStorage.setItem(SESSION_GOAL_KEY, finalGoal);
        sessionStorage.setItem(SESSION_START_TIME_KEY, String(Date.now()));
      } catch (_) {}

      // Schedule mid-session check-in for the user's chosen duration (or configured interval)
      scheduleRecheck(settings, chosenMinutes);

      const isHome = window.location.pathname === '/' || window.location.pathname === '';
      const isExplicitSearch = selectedIntent === 'search' && rawInput.length > 0;

      hideGate();

      // Only redirect to search if user clicked search AND actively typed a search query
      if (isHome && isExplicitSearch) {
        window.location.href = '/results?search_query=' + encodeURIComponent(rawInput);
      } else if (selectedIntent === 'search') {
        setTimeout(() => {
          const searchInput = document.querySelector('input#search') || document.querySelector('input.ytd-searchbox');
          searchInput?.focus();
        }, 150);
      }
    }

    proceedBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      proceed();
    });

    closeBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      closeTab();
    });
  }

  /* ═══════════════════════════════════════════════════════════
     2. MID-SESSION INTENTION CHECK-IN OVERLAY
  ═══════════════════════════════════════════════════════════ */
  function showCheckInOverlay(settings) {
    if (_intentActive && document.getElementById('iyt-intent-gate-screen')) return;
    settings = settings || _latestSettings || {};
    _intentActive = true;
    _overlayMode = 'checkin';

    const html = document.documentElement;
    html.classList.add('iyt-intent-gate-active');
    pauseAllVideos();

    const overlay = getOrCreateOverlay();

    let goal = 'Intentional watch';
    let plannedMin = getConfiguredRecheckMinutes(settings);
    let elapsedMin = plannedMin || 10;
    try {
      goal = sessionStorage.getItem(SESSION_GOAL_KEY) || 'Intentional watch';
      const storedDuration = Number(sessionStorage.getItem(SESSION_DURATION_KEY));
      if (Number.isFinite(storedDuration) && storedDuration > 0) plannedMin = storedDuration;
      const start = Number(sessionStorage.getItem(SESSION_START_TIME_KEY));
      if (start) {
        elapsedMin = Math.max(1, Math.round((Date.now() - start) / 60000));
      }
    } catch (_) {}

    const checkinTitle = getMsg('intent_checkin_title', null, 'Are you still on track?');
    const continueBtnText = getMsg('intent_checkin_btn_continue', null, 'Still on track — Continue');
    const closeBtnText = getMsg('intent_checkin_btn_close', null, 'Got distracted — Close Tab');
    const extendLabelText = getMsg('intent_checkin_extend_label', null, 'How much more time?');
    const durationOffText = getMsg('intent_gate_duration_none', null, 'No timer');

    const configuredMin = getConfiguredRecheckMinutes(settings);
    const timerLocked = isSessionTimerLocked(settings);
    const extendOptions = [5, 10, 15, 30].filter(m => !timerLocked || m <= configuredMin);
    let selectedExtend = clampDurationMinutes(
      extendOptions.includes(plannedMin) ? plannedMin : (extendOptions.includes(10) ? 10 : (configuredMin || 10)),
      settings
    );
    const subtitleText = plannedMin > 0
      ? `${plannedMin}m planned · ${elapsedMin}m on YouTube`
      : `${elapsedMin}m on YouTube`;

    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', checkinTitle);
    overlay.setAttribute('dir', typeof I18N !== 'undefined' ? I18N.getDirection() : 'ltr');

    clearNode(overlay);

    const extendChips = [
      ...extendOptions.map(m => createEl('button', {
        type: 'button',
        className: `iyt-intent-duration-chip${selectedExtend === m ? ' active' : ''}`,
        dataset: { extend: String(m) },
        text: `+${m}m`
      })),
      ...(timerLocked ? [] : [createEl('button', {
        type: 'button',
        className: `iyt-intent-duration-chip${selectedExtend === 0 ? ' active' : ''}`,
        dataset: { extend: '0' },
        text: durationOffText
      })])
    ];
    const newInput = createEl('input', {
      id: 'iyt-checkin-new-input',
      type: 'text',
      className: 'iyt-ios-search-input',
      placeholder: 'Update your intention…',
      attrs: { maxlength: '120', autocomplete: 'off', spellcheck: 'false' }
    });
    const editWrap = createEl('div', {
      id: 'iyt-checkin-edit-wrap',
      className: 'iyt-checkin-edit-wrap',
      style: { display: 'none', marginBottom: '14px' }
    }, [newInput]);
    const continueBtn = createEl('button', {
      id: 'iyt-btn-checkin-continue',
      type: 'button',
      className: 'iyt-intent-btn-proceed'
    }, [createEl('span', { id: 'iyt-checkin-btn-label', text: continueBtnText })]);
    const editBtn = createEl('button', {
      id: 'iyt-btn-checkin-edit',
      type: 'button',
      className: 'iyt-checkin-btn-edit',
      text: 'Edit Intention'
    });
    const closeBtn = createEl('button', {
      id: 'iyt-btn-checkin-close',
      type: 'button',
      className: 'iyt-intent-btn-close',
      text: closeBtnText
    });

    const checkinCard = createEl('div', { id: 'iyt-checkin-card', className: 'iyt-intent-card' }, [
      createEl('div', { className: 'iyt-ios-subtitle', text: subtitleText }),
      createEl('h1', { className: 'iyt-ios-title', text: checkinTitle }),
      createEl('div', { id: 'iyt-checkin-goal-box', className: 'iyt-checkin-goal-card' }, [
        createEl('div', { className: 'iyt-checkin-goal-heading', text: 'Intention' }),
        createEl('div', { id: 'iyt-checkin-current-goal', className: 'iyt-checkin-goal-text', text: `“${goal}”` })
      ]),
      editWrap,
      createEl('div', { className: 'iyt-intent-duration-section' }, [
        createEl('div', { className: 'iyt-intent-duration-label', text: extendLabelText }),
        createEl('div', { className: 'iyt-intent-duration-pills', attrs: { role: 'group', 'aria-label': extendLabelText } }, extendChips)
      ]),
      createEl('div', { className: 'iyt-ios-actions' }, [
        continueBtn,
        editBtn,
        closeBtn
      ])
    ]);
    overlay.appendChild(checkinCard);

    extendChips.forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        selectedExtend = clampDurationMinutes(chip.dataset.extend, settings);
        extendChips.forEach(c => c.classList.toggle('active', c === chip));
      });
    });

    let isEditing = false;
    editBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      isEditing = !isEditing;
      if (editWrap) editWrap.style.display = isEditing ? 'block' : 'none';
      if (isEditing && newInput) {
        newInput.value = goal;
        newInput.focus();
        editBtn.textContent = 'Cancel';
      } else if (editBtn) {
        editBtn.textContent = 'Edit Intention';
      }
    });

    if (newInput) {
      newInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveAndContinue();
        }
      });
    }

    function saveAndContinue() {
      if (isEditing && newInput && newInput.value.trim().length > 0) {
        goal = newInput.value.trim();
        try { sessionStorage.setItem(SESSION_GOAL_KEY, goal); } catch (_) {}
      }
      hideGate();
      scheduleRecheck(settings, selectedExtend);
    }

    continueBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      saveAndContinue();
    });

    closeBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      closeTab();
    });

    attachModalFocusTrap(overlay);
    continueBtn?.focus();
  }

  function closeTab() {
    stopMediaLock();
    if (_countdownTimer) {
      clearInterval(_countdownTimer);
      _countdownTimer = null;
    }
    if (_recheckTimer) {
      clearTimeout(_recheckTimer);
      _recheckTimer = null;
    }
    Promise.resolve().then(() => {
      const runtime = globalThis.browser?.runtime || globalThis.chrome?.runtime;
      if (runtime?.sendMessage) return runtime.sendMessage({ type: 'IYT_CLOSE_TAB' });
      window.location.replace('about:blank');
    }).catch(() => window.location.replace('about:blank'));
  }

  function hideGate() {
    _intentActive = false;
    _overlayMode = null;
    stopMediaLock();
    if (_countdownTimer) {
      clearInterval(_countdownTimer);
      _countdownTimer = null;
    }
    if (_hideTimer) {
      clearTimeout(_hideTimer);
      _hideTimer = null;
    }
    const html = document.documentElement;
    html.classList.remove('iyt-intent-gate-active');
    const overlay = document.getElementById('iyt-intent-gate-screen');
    if (overlay) {
      overlay.style.transition = 'opacity 180ms ease, transform 180ms ease';
      overlay.style.opacity = '0';
      overlay.style.transform = 'scale(0.98)';
      overlay.style.pointerEvents = 'none';
      _hideTimer = setTimeout(() => {
        _hideTimer = null;
        if (overlay.parentElement) overlay.remove();
      }, 180);
    }
  }

  // Initial check (prefer shared ContentHub to avoid duplicate startup IPC calls)
  if (typeof IYT_ContentHub !== 'undefined' && IYT_ContentHub.getSettings) {
    IYT_ContentHub.getSettings().then(checkAndShowGate).catch(() => {});
  } else if (typeof StorageManager !== 'undefined' && StorageManager.getSettings) {
    StorageManager.getSettings().then(checkAndShowGate).catch(() => {});
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !_intentActive && _latestSettings) {
      checkAndShowGate(_latestSettings);
    }
  });
  window.addEventListener('focus', () => {
    if (!_intentActive && _latestSettings) {
      checkAndShowGate(_latestSettings);
    }
  });

  function clearIntentSessionFlags() {
    try {
      sessionStorage.removeItem(SESSION_CLEARED_KEY);
      sessionStorage.removeItem(SESSION_DURATION_KEY);
      sessionStorage.removeItem(SESSION_CHECKIN_DUE_KEY);
    } catch (_) {}
    clearSiteSession();
  }

  function handleIntentSessionStorageChange(siteSession) {
    if (!_latestSettings || !isSiteScope(_latestSettings)) return;
    if (siteSession?.cleared) {
      syncLocalFromSiteSession(siteSession);
      if (_intentActive && (_overlayMode === 'entry' || (siteSession.checkInDue && siteSession.checkInDue > Date.now()))) {
        hideGate();
      }
      if (siteSession.checkInDue) {
        const remainingMs = siteSession.checkInDue - Date.now();
        if (_recheckTimer) {
          clearTimeout(_recheckTimer);
          _recheckTimer = null;
        }
        if (remainingMs <= 0) {
          showCheckInOverlay(_latestSettings);
        } else {
          _recheckTimer = setTimeout(() => showCheckInOverlay(_latestSettings), Math.min(2147483647, Math.max(1000, remainingMs)));
        }
      }
    }
  }

  if (typeof IYT_ContentHub !== 'undefined' && IYT_ContentHub.onUpdate) {
    IYT_ContentHub.onUpdate(({ settings, oldSettings, hasSettingsChange, source }) => {
      if (!hasSettingsChange || !settings) return;
      const newlyEnabled = settings.intentGate?.enabled && (
        source === 'message' ? !_intentActive : !oldSettings?.intentGate?.enabled
      );
      if (newlyEnabled) clearIntentSessionFlags();
      checkAndShowGate(settings);
    });
    if (typeof browser !== 'undefined' && browser.storage?.onChanged) {
      browser.storage.onChanged.addListener((changes) => {
        if (changes[INTENT_SESSION_KEY]?.newValue) {
          handleIntentSessionStorageChange(changes[INTENT_SESSION_KEY].newValue);
        }
        if ((changes.proLicense || changes.proTrial) && _latestSettings) {
          checkAndShowGate(_latestSettings);
        }
      });
    }
  } else {
    // Observe storage updates (e.g. if toggled or changed from popup)
    if (typeof browser !== 'undefined' && browser.storage?.onChanged) {
      browser.storage.onChanged.addListener((changes) => {
        if (changes[INTENT_SESSION_KEY]?.newValue) {
          handleIntentSessionStorageChange(changes[INTENT_SESSION_KEY].newValue);
        }
        if ((changes.proLicense || changes.proTrial) && _latestSettings) {
          checkAndShowGate(_latestSettings);
        }
        if (changes.settings?.newValue) {
          const newlyEnabled = changes.settings.newValue.intentGate?.enabled && !changes.settings.oldValue?.intentGate?.enabled;
          if (newlyEnabled) clearIntentSessionFlags();
          checkAndShowGate(changes.settings.newValue);
        }
      });
    }

    // Also react to direct runtime messages from popup
    if (typeof browser !== 'undefined' && browser.runtime?.onMessage) {
      browser.runtime.onMessage.addListener((msg) => {
        if (msg && msg.type === 'IYT_APPLY_SETTINGS' && msg.settings) {
          if (msg.settings.intentGate?.enabled && !_intentActive) {
            clearIntentSessionFlags();
          }
          checkAndShowGate(msg.settings);
        }
      });
    }
  }
})();
