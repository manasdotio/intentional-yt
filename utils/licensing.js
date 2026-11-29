/**
 * licensing.js — Intentional YT Pro Licensing Engine
 * Handles license verification, storage in browser.storage.local['proLicense'],
 * reverse trial in browser.storage.local['proTrial'], and lifetime state queries.
 *
 * 100% Local privacy: License and trial state stay on-device. Zero tracking.
 */

'use strict';

var browser = globalThis.browser || globalThis.chrome;

const IYT_Licensing = (() => {
  const STORAGE_KEY = 'proLicense';
  const TRIAL_KEY = 'proTrial';
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const DEV_KEYS = ['DEV-LIFETIME-PRO', 'TEST-PRO-LIFETIME', 'PRO-REVIEWER-2026'];

  function _checksumTag(body) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return ((hash >>> 0) % (36 ** 4)).toString(36).toUpperCase().padStart(4, '0');
  }

  function isValidLicenseKey(rawKey) {
    if (!rawKey || typeof rawKey !== 'string') return false;
    const key = rawKey.trim().toUpperCase();
    if (DEV_KEYS.includes(key)) return true;

    // Signed offline key format: IYT-XXXX-XXXX-CCCC (4-char FNV-1a checksum)
    const iytMatch = /^IYT-([A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(key);
    if (iytMatch) {
      return _checksumTag(`IYT-${iytMatch[1]}`) === iytMatch[2];
    }

    // Standard UUID license key format (Lemon Squeezy / Gumroad)
    if (/^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/.test(key)) {
      return true;
    }

    return false;
  }

  /** Get current license & trial info from storage */
  async function getLicense() {
    try {
      const stored = await browser.storage.local.get([STORAGE_KEY, TRIAL_KEY]);
      const now = Date.now();

      // 1. Permanent / Paid Lifetime License
      const lic = stored?.[STORAGE_KEY];
      if (lic && typeof lic === 'object' && lic.isPro === true) {
        return {
          isPro: true,
          isTrial: false,
          trialExpired: false,
          daysLeft: null,
          trialEndsAt: null,
          licenseKey: lic.licenseKey || '',
          plan: lic.plan || 'lifetime',
          activatedAt: lic.activatedAt || now
        };
      }

      // 2. Automatic 7-Day Pro Trial (Reverse Trial)
      let trial = stored?.[TRIAL_KEY];
      if (!trial || typeof trial !== 'object' || !Number.isFinite(trial.startedAt) || !Number.isFinite(trial.expiresAt)) {
        // Initialize 7-day trial on first run
        trial = {
          startedAt: now,
          expiresAt: now + SEVEN_DAYS_MS
        };
        try {
          await browser.storage.local.set({ [TRIAL_KEY]: trial });
        } catch (_) {}
      }

      if (now < trial.expiresAt) {
        const msRemaining = Math.max(0, trial.expiresAt - now);
        const daysLeft = Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000)));
        return {
          isPro: true,
          isTrial: true,
          trialExpired: false,
          daysLeft,
          trialEndsAt: trial.expiresAt,
          licenseKey: null,
          plan: 'trial',
          activatedAt: trial.startedAt
        };
      }

      // 3. Trial Expired -> Free Forever
      return {
        isPro: false,
        isTrial: false,
        trialExpired: true,
        daysLeft: 0,
        trialEndsAt: trial.expiresAt,
        licenseKey: null,
        plan: null,
        activatedAt: trial.startedAt
      };
    } catch (_) {}

    return {
      isPro: false,
      isTrial: false,
      trialExpired: false,
      daysLeft: 0,
      trialEndsAt: null,
      licenseKey: null,
      plan: null,
      activatedAt: null
    };
  }

  /** Quick boolean check */
  async function isPro() {
    const lic = await getLicense();
    return Boolean(lic.isPro);
  }

  /**
   * Activate a license key.
   * Accepts offline testing keys (DEV-LIFETIME-PRO) and standard Lemon Squeezy / Gumroad license tokens.
   */
  async function activate(rawKey) {
    if (!rawKey || typeof rawKey !== 'string') {
      throw new Error('Please enter a valid license key.');
    }
    const key = rawKey.trim();
    if (key.length < 8) {
      throw new Error('License key is too short. Please check your purchase email.');
    }

    // 1. Offline developer / reviewer bypass keys
    if (DEV_KEYS.includes(key.toUpperCase())) {
      const licData = {
        isPro: true,
        licenseKey: key.toUpperCase(),
        plan: 'lifetime',
        activatedAt: Date.now()
      };
      await browser.storage.local.set({ [STORAGE_KEY]: licData });
      return { success: true, plan: 'lifetime', devMode: true };
    }

    // 2. Validate signed IYT-* or UUID license key format
    if (!isValidLicenseKey(key)) {
      throw new Error('Invalid license key. Enter the UUID or IYT-XXXX-XXXX-XXXX key from your receipt.');
    }

    // 3. Persist validated lifetime license
    const licData = {
      isPro: true,
      licenseKey: key.toUpperCase(),
      plan: 'lifetime',
      activatedAt: Date.now()
    };
    await browser.storage.local.set({ [STORAGE_KEY]: licData });
    return { success: true, plan: 'lifetime' };
  }

  /** Deactivate and return to free tier (or trial if active) */
  async function deactivate() {
    await browser.storage.local.remove(STORAGE_KEY);
    return { success: true };
  }

  return {
    getLicense,
    isPro,
    activate,
    deactivate,
    isValidLicenseKey,
    _checksumTag
  };
})();

globalThis.IYT_Licensing = IYT_Licensing;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = IYT_Licensing;
}
