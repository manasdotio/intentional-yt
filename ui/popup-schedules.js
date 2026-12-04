/**
 * popup-schedules.js — Scheduled Blocking form, schedule cards, and Pro schedule profiles.
 * Loaded before ui/popup.js; relies on shared popup state/helpers (_s, $, t, StorageManager).
 */

'use strict';

/* ── Scheduled Blocking Form & Cards ─────────────────── */

function formatScheduleDays(days) {
  if (!days || days.length === 0) return '';
  if (days.length === 7) return t('schedule_days_all') || 'Every day';
  const isWeekdays = days.length === 5 && [1, 2, 3, 4, 5].every(d => days.includes(d));
  if (isWeekdays) return t('schedule_days_weekdays') || 'Mon-Fri';
  const isWeekends = days.length === 2 && days.includes(0) && days.includes(6);
  if (isWeekends) return t('schedule_days_weekends') || 'Sun, Sat';

  const dayNames = {
    0: t('day_sun') || 'Sun',
    1: t('day_mon') || 'Mon',
    2: t('day_tue') || 'Tue',
    3: t('day_wed') || 'Wed',
    4: t('day_thu') || 'Thu',
    5: t('day_fri') || 'Fri',
    6: t('day_sat') || 'Sat'
  };
  const sorted = [...days].sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b));
  return sorted.map(d => dayNames[d]).join(', ');
}

function renderSchedulesList(s) {
  if (typeof _dirtyTabs !== 'undefined') _dirtyTabs.delete('focus');
  renderScheduleProfiles(s);
  const container = $('schedules-list');
  if (!container) return;
  container.innerHTML = '';

  const schedules = s.scheduledBlocking?.schedules || [];
  const pausedHint = $('schedules-paused-hint');
  if (pausedHint) {
    pausedHint.style.display = (schedules.length > 0 && !s.scheduledBlocking?.enabled) ? 'block' : 'none';
  }
  if (schedules.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'schedules-empty-card';
    empty.innerHTML = `
      <div class="schedules-empty-bubble">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      </div>
      <div class="empty-text-wrap">
        <span class="empty-title"></span>
        <span class="empty-subtitle"></span>
      </div>
    `;
    empty.querySelector('.empty-title').textContent = t('scheduled_blocking_no_schedules') || 'No active schedules';
    empty.querySelector('.empty-subtitle').textContent = t('scheduled_blocking_empty_sub') || 'Automate distraction-free study blocks or quiet hours.';
    container.appendChild(empty);
    return;
  }

  schedules.forEach(item => {
    const card = document.createElement('div');
    card.className = `schedule-card${item.enabled ? '' : ' schedule-disabled'}`;

    const modeBadgeClass = item.mode === 'full'
      ? 'badge-full'
      : item.mode === 'study_allowlist' ? 'badge-allowlist' : 'badge-strict';
    const isProActive = typeof _currentIsPro === 'boolean' ? _currentIsPro : true;
    const isProPaused = item.mode === 'study_allowlist' && !isProActive;
    if (isProPaused) card.classList.add('schedule-pro-paused');
    const modeBadgeText = item.mode === 'full'
      ? (t('tab_block') || 'Full Block')
      : item.mode === 'study_allowlist'
        ? (isProPaused ? 'Study Allowlist (Pro · Paused)' : 'Study Allowlist')
        : (t('tab_focus') || 'Strict Focus');

    card.innerHTML = `
      <div class="schedule-card-top">
        <span class="schedule-card-label"></span>
        <input type="checkbox"  class="chk schedule-card-toggle"   />
      </div>
      <div class="schedule-card-middle">
        <span class="schedule-card-time-info">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span class="schedule-time-label"></span>
        </span>
        <span class="schedule-mode-badge"></span>
      </div>
      <div class="schedule-card-bottom">
        <button type="button" class="btn-card-action btn-edit" >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          <span></span>
        </button>
        <button type="button" class="btn-card-action btn-delete" >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          <span></span>
        </button>
      </div>
    `;

    card.querySelector('.schedule-card-label').textContent = item.label || 'Schedule';
    card.querySelector('.schedule-time-label').textContent = formatScheduleDays(item.days) + ' / ' + item.startTime + ' - ' + item.endTime;
    const modeBadge = card.querySelector('.schedule-mode-badge');
    modeBadge.classList.add(modeBadgeClass); modeBadge.textContent = modeBadgeText;
    card.querySelector('.btn-edit span').textContent = t('schedule_card_edit') || 'Edit';
    card.querySelector('.btn-delete span').textContent = t('schedule_card_delete') || 'Delete';
    // Toggle individual schedule
    const toggle = card.querySelector('.schedule-card-toggle');
    toggle.checked = item.enabled;
    toggle.setAttribute('aria-label', item.label);
    toggle.addEventListener('change', async () => {
      const willEnable = toggle.checked;
      if (!willEnable && isFocusLockActive()) {
        interceptSettingChange(
          `schedule.toggle:${item.id}`,
          false,
          () => { toggle.checked = true; },
          async () => {
            await updateSingleScheduleEnabled(item.id, false);
          }
        );
      } else {
        await updateSingleScheduleEnabled(item.id, willEnable);
      }
    });

    // Edit schedule
    card.querySelector('.btn-edit').addEventListener('click', () => {
      openScheduleForm(item);
    });

    // Delete schedule
    card.querySelector('.btn-delete').addEventListener('click', () => {
      if (isFocusLockActive()) {
        interceptSettingChange(
          `schedule.delete:${item.id}`,
          null,
          null,
          async () => {
            await deleteSchedule(item.id);
          }
        );
      } else {
        deleteSchedule(item.id);
      }
    });

    container.appendChild(card);
  });
}

const SCHEDULE_PROFILES = {
  work: {
    id: 'profile_deep_work',
    label: '💼 Deep Work',
    days: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '17:00',
    mode: 'strict'
  },
  evening: {
    id: 'profile_evening',
    label: '🌅 Evening Wind-Down',
    days: [0, 1, 2, 3, 4, 5, 6],
    startTime: '19:00',
    endTime: '22:00',
    mode: 'strict'
  },
  night: {
    id: 'profile_night',
    label: '🌙 Night Lockdown',
    days: [0, 1, 2, 3, 4, 5, 6],
    startTime: '23:00',
    endTime: '07:00',
    mode: 'full'
  }
};

function renderScheduleProfiles(s) {
  const schedules = s?.scheduledBlocking?.schedules || [];
  const schedEnabled = Boolean(s?.scheduledBlocking?.enabled);

  ['work', 'evening', 'night'].forEach(key => {
    const btn = $(`btn-profile-${key}`);
    const card = $(`profile-card-${key}`);
    const prof = SCHEDULE_PROFILES[key];
    if (!btn || !prof) return;

    const existing = schedules.find(x => x.id === prof.id || x.label === prof.label);
    const isActive = schedEnabled && existing && existing.enabled;

    btn.textContent = isActive ? 'Active' : 'Enable';
    btn.classList.toggle('is-active', Boolean(isActive));
    if (card) card.classList.toggle('is-active', Boolean(isActive));
  });
}

async function toggleScheduleProfile(profileKey) {
  const prof = SCHEDULE_PROFILES[profileKey];
  if (!prof) return;

  const current = await StorageManager.getSettings();
  const schedBlocking = current.scheduledBlocking ? { ...current.scheduledBlocking } : { enabled: false, schedules: [] };
  const schedules = Array.isArray(schedBlocking.schedules) ? [...schedBlocking.schedules] : [];

  const existingIdx = schedules.findIndex(x => x.id === prof.id || x.label === prof.label);
  let targetEnabled = true;

  if (existingIdx >= 0) {
    const updatedRule = { ...schedules[existingIdx], enabled: !schedules[existingIdx].enabled };
    schedules[existingIdx] = updatedRule;
    targetEnabled = updatedRule.enabled;
    if (updatedRule.enabled) schedBlocking.enabled = true;
  } else {
    schedules.push({
      id: prof.id,
      label: prof.label,
      days: [...prof.days],
      startTime: prof.startTime,
      endTime: prof.endTime,
      mode: prof.mode,
      enabled: true
    });
    schedBlocking.enabled = true;
  }

  schedBlocking.schedules = schedules;
  try {
    const nextSettings = await StorageManager.updateSettings({ scheduledBlocking: schedBlocking });
    if (nextSettings) {
      _s = nextSettings;
      renderSchedulesList(_s);
      if (typeof showToast === 'function') {
        showToast(existingIdx >= 0
          ? (targetEnabled ? `${prof.label} enabled` : `${prof.label} paused`)
          : `${prof.label} profile activated`);
      }
    }
  } catch (err) {
    if (err?.code !== 'IYT_DEFERRED') throw err;
  }
}

async function updateSingleScheduleEnabled(id, enabled) {
  _s = await StorageManager.setScheduleEnabled(id, enabled);
  renderSchedulesList(_s);
}
async function deleteSchedule(id) {
  _s = await StorageManager.deleteSchedule(id);
  renderSchedulesList(_s);
}

function openScheduleForm(scheduleToEdit = null) {
  const formWrap = $('schedule-form-wrap');
  const title = $('schedule-form-title');
  const errorEl = $('schedule-form-error');
  errorEl.style.display = 'none';

  if (scheduleToEdit) {
    title.textContent = t('schedule_form_title_edit') || 'Edit Schedule';
    $('schedule-edit-id').value = scheduleToEdit.id;
    $('schedule-input-label').value = scheduleToEdit.label || '';
    $('schedule-input-start').value = scheduleToEdit.startTime || '09:00';
    $('schedule-input-end').value = scheduleToEdit.endTime || '17:00';

    const radios = document.getElementsByName('schedule-mode');
    radios.forEach(r => { r.checked = (r.value === scheduleToEdit.mode); });

    document.querySelectorAll('#schedule-day-chips .day-chip').forEach(chip => {
      const d = parseInt(chip.getAttribute('data-day'), 10);
      chip.classList.toggle('active', (scheduleToEdit.days || []).includes(d));
    });
  } else {
    title.textContent = t('schedule_form_title_add') || 'New Schedule';
    $('schedule-edit-id').value = '';
    $('schedule-input-label').value = '';
    $('schedule-input-start').value = '09:00';
    $('schedule-input-end').value = '17:00';

    const radios = document.getElementsByName('schedule-mode');
    if (radios.length > 0) radios[0].checked = true;

    // Default weekdays
    document.querySelectorAll('#schedule-day-chips .day-chip').forEach(chip => {
      const d = parseInt(chip.getAttribute('data-day'), 10);
      chip.classList.toggle('active', [1, 2, 3, 4, 5].includes(d));
    });
  }

  formWrap.style.display = 'flex';
  $('schedule-input-label').focus();
}

function closeScheduleForm() {
  $('schedule-form-wrap').style.display = 'none';
  $('schedule-edit-id').value = '';
}
