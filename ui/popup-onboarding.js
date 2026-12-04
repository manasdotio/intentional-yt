/**
 * popup-onboarding.js — Accordion badges, focus card badges, presets, and welcome card.
 * Loaded before ui/popup.js; relies on shared popup state/helpers (_s, $, t, StorageManager).
 */

'use strict';

/* ── Block Tab Accordion Cards & Active Badges ─────────── */

const ACCORDION_SECTIONS = ['feed', 'video', 'interface'];

function getSectionActiveCount(secName, s) {
  const settings = s || _s;
  if (!settings) return 0;
  const toggleKeys = SECTION_TOGGLES[secName] || [];
  let count = 0;
  for (const key of toggleKeys) {
    if (settings[key]) {
      count++;
    }
  }
  return count;
}

function updateAccordionBadges(s) {
  const settings = s || _s;
  if (!settings) return;

  for (const sec of ACCORDION_SECTIONS) {
    const secEl = $(`sec-${sec}`);
    const badgeEl = $(`count-${sec}`);
    if (!secEl || !badgeEl) continue;

    const count = getSectionActiveCount(sec, settings);
    const total = (SECTION_TOGGLES[sec] || []).length;
    const isCollapsed = secEl.classList.contains('collapsed');

    if (count > 0) {
      badgeEl.textContent = isCollapsed ? `${count}/${total}` : `${count} active`;
      badgeEl.style.display = 'inline-flex';
    } else {
      badgeEl.style.display = 'none';
    }
  }
}

async function toggleAccordion(secName) {
  const secEl = $(`sec-${secName}`);
  const btn = secEl?.querySelector('.sh-btn');
  if (!secEl || !btn) return;

  const isCollapsed = secEl.classList.toggle('collapsed');
  btn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');

  updateAccordionBadges(_s);
  updateToggleAllAccordionsBtn();
  await saveAccordionState();
}

async function saveAccordionState() {
  const collapsedMap = {};
  for (const sec of ACCORDION_SECTIONS) {
    const el = $(`sec-${sec}`);
    if (el) {
      collapsedMap[sec] = el.classList.contains('collapsed');
    }
  }
  try {
    await browser.storage.local.set({ accordionCollapsed: collapsedMap });
  } catch (err) {
    console.warn('[IYT] Failed to save accordionCollapsed state:', err);
  }
}

function restoreAccordionState(state) {
  const collapsedMap = { ...state };
  // Keep moved controls reachable when their old category was expanded.
  if (state && ('social' in state || 'appearance' in state)) {
    collapsedMap.video = !['video', 'social', 'interface', 'feed'].some(key => state[key] === false);
    collapsedMap.interface = !['interface', 'appearance', 'feed'].some(key => state[key] === false);
  }
  for (const sec of ACCORDION_SECTIONS) {
    const secEl = $(`sec-${sec}`);
    const btn = secEl?.querySelector('.sh-btn');
    if (!secEl || !btn) continue;

    const shouldCollapse = state ? !!collapsedMap[sec] : true;
    secEl.classList.toggle('collapsed', shouldCollapse);
    btn.setAttribute('aria-expanded', shouldCollapse ? 'false' : 'true');
  }
  updateAccordionBadges(_s);
  updateToggleAllAccordionsBtn();
}

function updateToggleAllAccordionsBtn() {
  const btn = $('btn-toggle-all-accordions');
  const label = $('label-toggle-all-accordions');
  if (!btn || !label) return;
  const anyOpen = ACCORDION_SECTIONS.some(sec => {
    const el = $(`sec-${sec}`);
    return el && !el.classList.contains('collapsed');
  });
  const key = anyOpen ? 'action_collapse_all' : 'action_expand_all';
  const text = getMsg(key) || (anyOpen ? 'Collapse All' : 'Expand All');
  label.textContent = text;
  label.setAttribute('data-i18n', key);
  btn.title = text;
  btn.setAttribute('aria-label', text);
  btn.setAttribute('data-action', anyOpen ? 'collapse' : 'expand');
}

async function toggleAllAccordions() {
  const btn = $('btn-toggle-all-accordions');
  if (!btn) return;
  const shouldCollapse = btn.getAttribute('data-action') === 'collapse';
  for (const sec of ACCORDION_SECTIONS) {
    const secEl = $(`sec-${sec}`);
    const shBtn = secEl?.querySelector('.sh-btn');
    if (secEl && shBtn) {
      secEl.classList.toggle('collapsed', shouldCollapse);
      shBtn.setAttribute('aria-expanded', shouldCollapse ? 'false' : 'true');
    }
  }
  updateAccordionBadges(_s);
  updateToggleAllAccordionsBtn();
  await saveAccordionState();
}

/* ── Focus Tab Modular Feature Cards ───────────────────── */

const FOCUS_CARD_NAMES = ['intent', 'time', 'lock', 'schedule'];

function updateFocusCardBadges(s) {
  const settings = s || _s;
  if (!settings) return;
  const isProActive = typeof _currentIsPro === 'boolean' ? _currentIsPro : true;

  // 0. Intent Gate Card
  const intentBadge = $('badge-focus-intent');
  const intentCard = $('card-focus-intent');
  if (intentBadge) {
    const intentOn = !!settings.intentGate?.enabled;
    const dur = settings.intentGate?.durationSeconds || 5;
    const recheck = settings.intentGate?.recheckMinutes || 0;
    if (intentOn && isProActive) {
      intentBadge.textContent = recheck > 0 ? `${dur}s / ${recheck}m` : `${dur}s Pause`;
      intentBadge.className = 'focus-card-badge badge-active';
      intentCard?.classList.add('is-active');
    } else if (intentOn && !isProActive) {
      intentBadge.textContent = 'Paused (Pro)';
      intentBadge.className = 'focus-card-badge';
      intentCard?.classList.remove('is-active');
    } else {
      intentBadge.textContent = t('status_off') || 'Off';
      intentBadge.className = 'focus-card-badge';
      intentCard?.classList.remove('is-active');
    }
  }

  // 1. Time & Limits Card
  const timeBadge = $('badge-focus-time');
  const timeCard = $('card-focus-time');
  if (timeBadge) {
    const softOn = !!settings.softReminder?.enabled;
    const dailyOn = !!settings.dailyLimit?.enabled;
    const softMin = settings.softReminder?.intervalMinutes || 30;
    const dailyMin = typeof IYT_Policy !== 'undefined' && IYT_Policy.effectiveLimitMinutes
      ? IYT_Policy.effectiveLimitMinutes(settings, isProActive)
      : (settings.dailyLimit?.limitMinutes || 60);
    const isLeisureCap = !!(isProActive && settings.exemptStudyChannels && settings.leisureLimitMinutes > 0 && dailyMin !== (settings.dailyLimit?.limitMinutes || 60));

    if (softOn && dailyOn) {
      timeBadge.textContent = '2 Active';
      timeBadge.className = 'focus-card-badge badge-active';
      timeCard?.classList.add('is-active');
    } else if (softOn) {
      timeBadge.textContent = `Every ${softMin}m`;
      timeBadge.className = 'focus-card-badge badge-active';
      timeCard?.classList.add('is-active');
    } else if (dailyOn) {
      timeBadge.textContent = isLeisureCap ? `${dailyMin}m Leisure` : `Limit ${dailyMin}m`;
      timeBadge.className = 'focus-card-badge badge-active';
      timeCard?.classList.add('is-active');
    } else {
      timeBadge.textContent = t('status_off') || 'Off';
      timeBadge.className = 'focus-card-badge';
      timeCard?.classList.remove('is-active');
    }
  }

  // 2. Focus Lock Card
  const lockBadge = $('badge-focus-lock');
  const lockCard = $('card-focus-lock');
  if (lockBadge) {
    const lockOn = !!settings.focusLock?.enabled;
    const cooldown = settings.focusLock?.cooldownMinutes || 10;
    if (lockOn) {
      lockBadge.textContent = `${cooldown}m Delay`;
      lockBadge.className = 'focus-card-badge badge-warning';
      lockCard?.classList.add('is-active');
    } else {
      lockBadge.textContent = t('status_off') || 'Off';
      lockBadge.className = 'focus-card-badge';
      lockCard?.classList.remove('is-active');
    }
  }

  // 3. Scheduled Blocking Card
  const schedBadge = $('badge-focus-schedule');
  const schedCard = $('card-focus-schedule');
  if (schedBadge) {
    const schedOn = !!settings.scheduledBlocking?.enabled;
    const schedules = settings.scheduledBlocking?.schedules || [];
    const activeScheds = schedules.filter(x => x.enabled);

    if (schedOn) {
      schedBadge.textContent = activeScheds.length > 0 ? `${activeScheds.length} Active` : 'Enabled';
      schedBadge.className = 'focus-card-badge badge-active';
      schedCard?.classList.add('is-active');
    } else {
      schedBadge.textContent = schedules.length > 0 ? `${schedules.length} Saved` : (t('status_off') || 'Off');
      schedBadge.className = 'focus-card-badge';
      schedCard?.classList.remove('is-active');
    }
  }
}

async function toggleFocusCard(cardName) {
  const cardEl = $(`card-focus-${cardName}`);
  if (!cardEl) return;
  const isCollapsed = cardEl.classList.toggle('collapsed');
  const header = cardEl.querySelector('.focus-card-header');
  if (header) {
    header.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
  }
  await saveFocusCardState();
}

async function saveFocusCardState() {
  const state = {};
  for (const name of FOCUS_CARD_NAMES) {
    const cardEl = $(`card-focus-${name}`);
    if (cardEl) {
      state[name] = cardEl.classList.contains('collapsed');
    }
  }
  try {
    await browser.storage.local.set({ focusCardsCollapsed: state });
  } catch (err) {
    console.warn('[IYT] Failed to save focusCardsCollapsed state:', err);
  }
}

function restoreFocusCardState(storedState) {
  const state = storedState || {};
  for (const name of FOCUS_CARD_NAMES) {
    const cardEl = $(`card-focus-${name}`);
    if (cardEl && state[name]) {
      cardEl.classList.add('collapsed');
      const header = cardEl.querySelector('.focus-card-header');
      if (header) header.setAttribute('aria-expanded', 'false');
    }
  }
}

/* ── Quick Modes / Presets & Quick Strip ───────────────── */

function detectActivePreset(s) {
  const settings = s || _s;
  if (!settings) return 'custom';
  for (const [name, def] of Object.entries(PRESET_DEFINITIONS)) {
    let match = true;
    for (const [k, v] of Object.entries(def)) {
      if (Boolean(settings[k]) !== Boolean(v)) {
        match = false;
        break;
      }
    }
    if (match) return name;
  }
  return 'custom';
}

function updatePresetUI(s) {
  // Option A: preset dropdown is a one-shot 'load' action, not a state mirror.
  // We never sync selectPreset.value to current settings — the placeholder always
  // shows, eliminating the dual-state confusion between the dropdown and the toggles.
  const selectPreset = $('select-preset');
  if (selectPreset && selectPreset.value !== '') {
    // Reset to placeholder after any external renderAll (e.g. storage sync)
    selectPreset.value = '';
  }
  // Icon and tooltip are static — they describe the action, not current state.
}

function getPresetRelaxedKeys(targetPreset) {
  if (!_s) return [];
  const relaxed = [];
  for (const [key, val] of Object.entries(targetPreset)) {
    if (_s[key] === true && val === false) {
      relaxed.push(key);
    }
  }
  return relaxed;
}

async function doApplyPreset(preset, presetName) {
  const updated = await StorageManager.applyPreset(presetName, preset);
  await dismissWelcomeCard();
  _s = updated;
  broadcastSettingsToTabs(updated);
  renderAll(updated);
  // Reset dropdown to placeholder — it's a one-shot loader, not a state mirror
  const selectPreset = $('select-preset');
  if (selectPreset) selectPreset.value = '';
  const pLabel = getPresetLabel(presetName);
  showToast(t('preset_applied', [pLabel]) || `Switched to ${pLabel} mode`);
}

async function applyPreset(presetName) {
  // '' is the placeholder option — nothing to do
  if (!presetName) return;

  const targetPreset = PRESET_DEFINITIONS[presetName];
  if (!targetPreset) return;

  if (detectActivePreset(_s) === presetName) return;

  const relaxedKeys = getPresetRelaxedKeys(targetPreset);
  if (isFocusLockActive() && relaxedKeys.length > 0) {
    await interceptSettingChange(
      `preset:${presetName}`,
      presetName,
      () => { updatePresetUI(_s); },
      async () => {
        await doApplyPreset(targetPreset, presetName);
      }
    );
  } else {
    await doApplyPreset(targetPreset, presetName);
  }
}

/* ── 1st-Run Welcome Card ──────────────────────────────── */

function initializeWelcomeSetup(s) {
  $('setup-hide-shorts').checked = !!s.blockShorts;
  $('setup-hide-home').checked = !!s.blockHomeFeed;
  $('setup-hide-recommended').checked = !!s.blockRecommended;
  const select = $('setup-daily-limit');
  const minutes = s.dailyLimit?.enabled ? s.dailyLimit.limitMinutes : 0;
  if (![...select.options].some(option => option.value === String(minutes))) {
    const option = document.createElement('option');
    option.value = String(minutes);
    option.textContent = t('time_option_minutes', [String(minutes)]) || `${minutes} min`;
    select.append(option);
  }
  select.value = String(minutes);
}

async function saveWelcomeSetup(event) {
  event.preventDefault();
  const button = $('btn-save-setup');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const minutes = Number($('setup-daily-limit').value);
    const fresh = await StorageManager.getSettings();
    const updates = {
      blockShorts: $('setup-hide-shorts').checked,
      blockHomeFeed: $('setup-hide-home').checked,
      blockRecommended: $('setup-hide-recommended').checked,
      dailyLimit: { ...fresh.dailyLimit, enabled: minutes > 0, limitMinutes: minutes || fresh.dailyLimit.limitMinutes }
    };
    if (updates.blockHomeFeed) updates.limitHomeFeed = false;
    // Send only changed values through the shared, Focus Lock-protected writer.
    for (const key of Object.keys(updates)) {
      if (JSON.stringify(updates[key]) === JSON.stringify(fresh[key])) delete updates[key];
    }
    const updated = Object.keys(updates).length ? await StorageManager.updateSettings(updates) : fresh;
    _s = updated;
    renderAll(updated);
    broadcastSettingsToTabs(updated);
    await dismissWelcomeCard();
    showToast(t('setup_saved') || 'Your starting settings are saved.');
    $('toggle-blockShorts')?.focus();
  } catch (error) {
    if (error.code !== 'IYT_DEFERRED') showToast(t('setup_save_failed') || 'Could not save. Please try again.');
  } finally {
    button.disabled = false;
  }
}

async function closeOpenWelcomeTabs() {
  try {
    const url = browser?.runtime?.getURL?.('ui/welcome.html');
    if (!url || !browser?.tabs?.query || !browser?.tabs?.remove) return;
    const tabs = await browser.tabs.query({ url });
    const ids = tabs.map(tab => tab.id).filter(Number.isInteger);
    if (ids.length > 0) {
      await browser.tabs.remove(ids);
    }
  } catch (_) {}
}

async function dismissWelcomeCard() {
  const card = $('welcome-card');
  if (card && card.style.display !== 'none') {
    card.style.transition = 'opacity 0.2s ease, max-height 0.25s ease, margin 0.25s ease, padding 0.25s ease';
    card.style.opacity = '0';
    card.style.maxHeight = '0';
    card.style.padding = '0 12px';
    card.style.margin = '0 12px';
    setTimeout(() => { card.style.display = 'none'; }, 260);
  }
  try {
    await browser.storage.local.set({ welcomeDismissed: true });
  } catch (e) {}
  await closeOpenWelcomeTabs();
}
