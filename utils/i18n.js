/**
 * i18n.js — Intentional YT v3
 * Shared internationalization abstraction layer.
 * Supports automatic browser locale detection via browser.i18n.getMessage()
 * and manual userLanguage override with dynamic JSON catalog fetching and
 * full fallback chain to English (_locales/en/messages.json).
 */

'use strict';

var browser = globalThis.browser || globalThis.chrome;
if (typeof globalThis !== 'undefined' && !globalThis.browser && globalThis.chrome) {
  globalThis.browser = globalThis.chrome;
}

const I18N = (() => {
  let _currentLang = 'auto';
  let _languageGeneration = 0;
  let _messageCatalog = null;    // Parsed messages.json for explicit language override
  let _fallbackCatalog = null;   // Parsed _locales/en/messages.json for missing key fallbacks
  const _catalogCache = new Map();
  const _inflightCatalogs = new Map();
  let _contextInvalidated = false;

  // Supported languages sorted alphabetically by native name
  const SUPPORTED_LANGUAGES = [
    { code: 'id', name: 'Bahasa Indonesia' },
    { code: 'cs', name: 'Čeština' },
    { code: 'de', name: 'Deutsch' },
    { code: 'el', name: 'Ελληνικά' },
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
    { code: 'it', name: 'Italiano' },
    { code: 'nl', name: 'Nederlands' },
    { code: 'pl', name: 'Polski' },
    { code: 'pt_BR', name: 'Português (Brasil)' },
    { code: 'ro', name: 'Română' },
    { code: 'sv', name: 'Svenska' },
    { code: 'vi', name: 'Tiếng Việt' },
    { code: 'tr', name: 'Türkçe' },
    { code: 'ru', name: 'Русский' },
    { code: 'uk', name: 'Українська' },
    { code: 'he', name: 'עברית' },
    { code: 'ar', name: 'العربية' },
    { code: 'hi', name: 'हिन्दी' },
    { code: 'bn', name: 'বাংলা' },
    { code: 'th', name: 'ไทย' },
    { code: 'ja', name: '日本語' },
    { code: 'zh_CN', name: '简体中文' },
    { code: 'zh_TW', name: '繁體中文' },
    { code: 'ko', name: '한국어' }
  ];

  /**
   * Fetch and parse a locale's messages.json catalog from extension assets
   */
  async function fetchCatalog(lang) {
    if (_contextInvalidated) return null;
    if (!lang || lang === 'auto') return null;
    if (_catalogCache.has(lang)) {
      return _catalogCache.get(lang);
    }
    if (_inflightCatalogs.has(lang)) {
      return _inflightCatalogs.get(lang);
    }
    const runtime = globalThis.browser?.runtime || globalThis.chrome?.runtime || (typeof browser !== 'undefined' ? browser?.runtime : null);
    if (!runtime?.sendMessage) {
      _contextInvalidated = true;
      return null;
    }
    const pending = (async () => {
      try {
        const res = await runtime.sendMessage({ type: 'IYT_LOCALE', lang });
        if (res?.ok && res.catalog) {
          const json = res.catalog;
          _catalogCache.set(lang, json);
          return json;
        }
      } catch (err) {
        const errStr = String(err?.stack || err?.message || err || '');
        if (/Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(errStr) || err?.code === 'CONTEXT_INVALIDATED' || (err instanceof TypeError) || err?.name === 'TypeError') {
          _contextInvalidated = true;
          return null;
        }
        console.warn(`[IYT] Could not fetch catalog for locale "${lang}":`, err);
      } finally {
        _inflightCatalogs.delete(lang);
      }
      return null;
    })();
    _inflightCatalogs.set(lang, pending);
    return pending;
  }

  function pruneCatalogCache(activeLang) {
    for (const key of _catalogCache.keys()) {
      if (key !== 'en' && key !== activeLang) {
        _catalogCache.delete(key);
      }
    }
  }

  /**
   * Set active language. If 'auto', releases custom catalogs and relies on native browser.i18n.
   * If explicit code, loads that catalog and ensures English fallback catalog is ready.
   */
  async function setLanguage(lang) {
    if (_contextInvalidated) return;
    try {
      const generation = ++_languageGeneration;
      const nextLang = (lang && typeof lang === 'string') ? lang : 'auto';
      if (nextLang === 'auto') {
        _currentLang = 'auto';
        _messageCatalog = null;
        _fallbackCatalog = null;
        _catalogCache.clear();
        return;
      }
      if (nextLang === _currentLang && _messageCatalog && (nextLang === 'en' || _fallbackCatalog)) {
        return;
      }
      _currentLang = nextLang;

      if (nextLang === 'en') {
        const enCat = await fetchCatalog('en');
        if (generation !== _languageGeneration || _contextInvalidated) return;
        pruneCatalogCache('en');
        _messageCatalog = enCat;
        _fallbackCatalog = enCat;
        return;
      }

      const cat = await fetchCatalog(nextLang);
      if (generation !== _languageGeneration || _contextInvalidated) return;
      const enCat = _fallbackCatalog || await fetchCatalog('en');
      if (generation !== _languageGeneration || _contextInvalidated) return;
      pruneCatalogCache(nextLang);
      _messageCatalog = cat;
      if (enCat) _fallbackCatalog = enCat;
    } catch (err) {
      const errStr = String(err?.stack || err?.message || err || '');
      if (/Extension context invalidated|Receiving end does not exist|Could not establish connection|sendMessage/i.test(errStr) || err?.code === 'CONTEXT_INVALIDATED' || (err instanceof TypeError) || err?.name === 'TypeError') {
        _contextInvalidated = true;
      }
    }
  }

  /**
   * Determine text direction ('ltr' or 'rtl') based on resolved language
   */
  function getDirection() {
    if (_currentLang === 'ar' || _currentLang === 'he') {
      return 'rtl';
    }
    if (_currentLang !== 'auto') {
      return 'ltr';
    }
    // In auto mode, check browser's native bidi indicator
    try {
      if (browser?.i18n?.getMessage) {
        const bidi = browser.i18n.getMessage('@@bidi_dir');
        if (bidi === 'rtl') return 'rtl';
      }
    } catch (e) {}
    return 'ltr';
  }

  /**
   * Format message entry with substitution arguments.
   * Handles:
   * 1. Named placeholders from entry.placeholders (e.g. $MINUTES$, $LIMIT$, $PERCENT$, $HOURS$)
   * 2. Positional placeholders ($1, $2)
   * 3. Bare $ placeholders
   */
  function formatMessage(entry, subs) {
    if (!entry) return null;
    const values = Array.isArray(subs) ? subs : subs == null ? [] : [subs];
    const positional = text => text.replace(/\$(\d+)/g, (_, n) => String(values[Number(n) - 1] ?? ''));
    const text = typeof entry === 'string' ? entry : entry.message || '';
    return text.replace(/\$\$|\$([a-zA-Z_][a-zA-Z0-9_]*)\$|\$(\d+)/g, (token, name, index) => {
      if (token === '$$') return '$';
      if (index) return String(values[Number(index) - 1] ?? '');
      const key = Object.keys(entry.placeholders || {}).find(k => k.toLowerCase() === name.toLowerCase());
      return key ? positional(entry.placeholders[key].content || '') : token;
    });
  }

  /**
   * Unified message retrieval function.
   * If auto: uses native browser.i18n.getMessage().
   * If explicit language: checks active catalog -> fallback English catalog -> native getMessage -> fallback string.
   */
  function getMessage(key, subs, fallback) {
    // Mode 1: Auto (match browser)
    if (_currentLang === 'auto') {
      try {
        if (browser?.i18n?.getMessage) {
          const m = browser.i18n.getMessage(key, subs);
          if (m) return m;
        }
      } catch (e) {}
      if (_fallbackCatalog?.[key]) return formatMessage(_fallbackCatalog[key], subs);
      return fallback !== undefined ? fallback : null;
    }

    // Mode 2: Explicit language catalog
    if (_messageCatalog && _messageCatalog[key]) {
      const formatted = formatMessage(_messageCatalog[key], subs);
      if (formatted !== null && formatted !== '') return formatted;
    }

    // Mode 3: Fallback to English catalog if key was missing
    if (_fallbackCatalog && _fallbackCatalog[key]) {
      const formatted = formatMessage(_fallbackCatalog[key], subs);
      if (formatted !== null && formatted !== '') return formatted;
    }

    // Mode 4: Native browser getMessage fallback
    try {
      if (browser?.i18n?.getMessage) {
        const m = browser.i18n.getMessage(key, subs);
        if (m) return m;
      }
    } catch (e) {}

    // Mode 5: Hardcoded fallback string
    return fallback !== undefined ? fallback : null;
  }

  return {
    SUPPORTED_LANGUAGES,
    setLanguage,
    getLanguage: () => _currentLang,
    getDirection,
    getMessage
  };
})();

if (typeof globalThis !== 'undefined') {
  globalThis.I18N = I18N;
}
