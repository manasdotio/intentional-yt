/**
 * contentHub.js — Shared settings hydration & event hub for content scripts.
 * Deduplicates initial StorageManager.getSettings() IPC calls and centralizes
 * storage.onChanged / IYT_APPLY_SETTINGS listeners across all content modules.
 */
'use strict';

(function () {
  const browser = globalThis.browser || globalThis.chrome;

  let _cachedSettings = null;
  let _inflightRead = null;
  let _invalidated = false;
  const _listeners = new Set();

  function isInvalidationError(error) {
    const str = String(error?.stack || error?.message || error || '');
    return error?.code === 'CONTEXT_INVALIDATED'
      || /Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(str)
      || (error instanceof TypeError && /undefined|null|sendMessage/i.test(str));
  }

  function notify(payload) {
    for (const fn of _listeners) {
      try {
        fn(payload);
      } catch (_) {}
    }
  }

  async function refreshSettings() {
    if (_invalidated) {
      const err = new Error('Extension context invalidated. Reload the page.');
      err.code = 'CONTEXT_INVALIDATED';
      throw err;
    }
    if (_inflightRead) return _inflightRead;
    _inflightRead = (async () => {
      try {
        const settings = await StorageManager.getSettings();
        _cachedSettings = settings;
        return settings;
      } catch (error) {
        if (isInvalidationError(error)) _invalidated = true;
        throw error;
      } finally {
        _inflightRead = null;
      }
    })();
    return _inflightRead;
  }

  async function getSettings(forceRefresh = false) {
    if (!forceRefresh && _cachedSettings) return _cachedSettings;
    return refreshSettings();
  }

  function setCachedSettings(settings) {
    if (settings && typeof settings === 'object' && !Array.isArray(settings) && 'extensionEnabled' in settings) {
      _cachedSettings = settings;
    }
  }

  function onUpdate(listener) {
    if (typeof listener !== 'function') return () => {};
    _listeners.add(listener);
    return () => _listeners.delete(listener);
  }

  if (browser?.storage?.onChanged?.addListener) {
    browser.storage.onChanged.addListener((changes) => {
      if (!changes.settings && !changes.usage && !changes.proLicense && !changes.proTrial && !changes.analytics && !changes.intentSession) return;
      if (changes.settings?.newValue) {
        const next = { ...changes.settings.newValue };
        if (changes.usage?.newValue?.stats) next.stats = changes.usage.newValue.stats;
        else if (_cachedSettings?.stats && !next.stats) next.stats = _cachedSettings.stats;
        _cachedSettings = next;
      } else if (changes.usage?.newValue?.stats && _cachedSettings) {
        _cachedSettings = { ..._cachedSettings, stats: changes.usage.newValue.stats };
      }
      notify({
        settings: _cachedSettings,
        oldSettings: changes.settings?.oldValue || null,
        usage: changes.usage?.newValue || null,
        hasSettingsChange: Boolean(changes.settings?.newValue),
        hasUsageChange: Boolean(changes.usage?.newValue),
        changes,
        source: 'storage'
      });
    });
  }

  if (browser?.runtime?.onMessage?.addListener) {
    browser.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === 'IYT_APPLY_SETTINGS' && msg.settings) {
        const prev = _cachedSettings;
        _cachedSettings = msg.settings;
        notify({
          settings: _cachedSettings,
          oldSettings: prev,
          usage: null,
          hasSettingsChange: true,
          hasUsageChange: false,
          source: 'message'
        });
      }
    });
  }

  globalThis.IYT_ContentHub = {
    getSettings,
    refreshSettings,
    setCachedSettings,
    onUpdate
  };
})();
