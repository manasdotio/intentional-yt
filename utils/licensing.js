/**
 * licensing.js — Intentional YT Pro Licensing Engine
 * Supports an Open Pro Preview toggle (PRO_PREVIEW_OPEN) to unlock Pro guardrails
 * free with zero external requests before pricing launches, plus Dodo Payments
 * license key activation, validation (with 30-day offline grace), deactivation,
 * reverse 7-day local trial in browser.storage.local['proTrial'],
 * and legacy/dev offline license support.
 *
 * Privacy: While PRO_PREVIEW_OPEN is true, zero license network requests occur.
 * When paid licensing is enabled, only user-entered Pro license keys are sent to
 * Dodo Payments (live.dodopayments.com) for activation, validation, or deactivation.
 */

'use strict';

var browser = globalThis.browser || globalThis.chrome;

const IYT_Licensing = (() => {
  // Set to false when Dodo Payments checkout and 7-day reverse trial launch.
  const PRO_PREVIEW_OPEN = true;
  const STORAGE_KEY = 'proLicense';
  const TRIAL_KEY = 'proTrial';
  const ENV_STORAGE_KEY = 'dodoLicenseEnv';
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const REVALIDATE_INTERVAL_MS = 24 * 60 * 60 * 1000;
  const OFFLINE_GRACE_MS = 30 * 24 * 60 * 60 * 1000;
  const DEV_KEYS = ['DEV-LIFETIME-PRO', 'TEST-PRO-LIFETIME', 'PRO-REVIEWER-2026'];
  const ENDPOINTS = {
    live_mode: 'https://live.dodopayments.com',
    test_mode: 'https://test.dodopayments.com'
  };

  let _validateInFlight = null;

  function _checksumTag(body) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return ((hash >>> 0) % (36 ** 4)).toString(36).toUpperCase().padStart(4, '0');
  }

  function _normalizeEnv(env) {
    return env === 'test_mode' ? 'test_mode' : 'live_mode';
  }

  function _getDeviceName() {
    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    if (/Edg\//i.test(ua)) return 'Intentional YT (Edge)';
    if (/Firefox\//i.test(ua)) return 'Intentional YT (Firefox)';
    if (/Chrome\//i.test(ua)) return 'Intentional YT (Chrome)';
    return 'Intentional YT (Browser)';
  }

  function isValidLicenseKey(rawKey) {
    if (!rawKey || typeof rawKey !== 'string') return false;
    const key = rawKey.trim();
    if (key.length < 8 || /\s/.test(key)) return false;
    const upper = key.toUpperCase();
    if (DEV_KEYS.includes(upper)) return true;

    // Signed offline key format: IYT-XXXX-XXXX-CCCC (4-char FNV-1a checksum)
    if (upper.startsWith('IYT-')) {
      const iytMatch = /^IYT-([A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(upper);
      return Boolean(iytMatch && _checksumTag(`IYT-${iytMatch[1]}`) === iytMatch[2]);
    }

    // Reject obvious placeholder strings before contacting Dodo Payments
    if (/^([a-z0-9])\1+$/i.test(key) || ['12345678', 'free-pro'].includes(key.toLowerCase())) {
      return false;
    }

    // Standard UUID or Dodo license key token (>= 8 non-whitespace characters)
    return /^[A-Za-z0-9_-]{8,128}$/.test(key);
  }

  async function getEnvironment() {
    try {
      const stored = await browser.storage.local.get(ENV_STORAGE_KEY);
      return _normalizeEnv(stored?.[ENV_STORAGE_KEY]);
    } catch (_) {
      return 'live_mode';
    }
  }

  async function setEnvironment(env) {
    const normalized = _normalizeEnv(env);
    await browser.storage.local.set({ [ENV_STORAGE_KEY]: normalized });
    return normalized;
  }

  async function _postJson(url, body) {
    if (typeof globalThis.fetch !== 'function') {
      const err = new Error('Fetch API is unavailable in this runtime.');
      err.networkError = true;
      throw err;
    }
    let res;
    try {
      res = await globalThis.fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (cause) {
      const err = new Error(cause?.message || 'Network request failed.');
      err.networkError = true;
      throw err;
    }
    let data = null;
    try {
      data = await res.json();
    } catch (_) {}
    return { ok: res.ok, status: res.status, data };
  }

  /** Get current license & trial info from storage */
  async function getLicense() {
    if (PRO_PREVIEW_OPEN) {
      return {
        isPro: true,
        isTrial: false,
        isPreview: true,
        trialExpired: false,
        graceExpired: false,
        daysLeft: null,
        trialEndsAt: null,
        licenseKey: null,
        instanceId: null,
        provider: 'preview',
        environment: null,
        plan: 'preview',
        activatedAt: null,
        lastValidatedAt: null
      };
    }

    try {
      const stored = await browser.storage.local.get([STORAGE_KEY, TRIAL_KEY]);
      const now = Date.now();

      // 1. Permanent / Paid Lifetime License
      const lic = stored?.[STORAGE_KEY];
      if (lic && typeof lic === 'object' && lic.isPro === true) {
        if (lic.provider === 'dodopayments') {
          const lastValidatedAt = Number.isFinite(lic.lastValidatedAt)
            ? lic.lastValidatedAt
            : (Number.isFinite(lic.activatedAt) ? lic.activatedAt : now);
          if (now - lastValidatedAt > OFFLINE_GRACE_MS) {
            return {
              isPro: false,
              isTrial: false,
              isPreview: false,
              trialExpired: true,
              graceExpired: true,
              daysLeft: 0,
              trialEndsAt: null,
              licenseKey: lic.licenseKey || '',
              instanceId: lic.instanceId || null,
              provider: 'dodopayments',
              environment: _normalizeEnv(lic.environment),
              plan: null,
              activatedAt: lic.activatedAt || now,
              lastValidatedAt
            };
          }
        }

        return {
          isPro: true,
          isTrial: false,
          isPreview: false,
          trialExpired: false,
          graceExpired: false,
          daysLeft: null,
          trialEndsAt: null,
          licenseKey: lic.licenseKey || '',
          instanceId: lic.instanceId || null,
          provider: lic.provider || 'offline',
          environment: lic.environment ? _normalizeEnv(lic.environment) : null,
          plan: lic.plan || 'lifetime',
          activatedAt: lic.activatedAt || now,
          lastValidatedAt: lic.lastValidatedAt || lic.activatedAt || now
        };
      }

      // 2. Automatic 7-Day Pro Trial (Reverse Trial)
      let trial = stored?.[TRIAL_KEY];
      if (!trial || typeof trial !== 'object' || !Number.isFinite(trial.startedAt) || !Number.isFinite(trial.expiresAt)) {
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
          isPreview: false,
          trialExpired: false,
          graceExpired: false,
          daysLeft,
          trialEndsAt: trial.expiresAt,
          licenseKey: null,
          instanceId: null,
          provider: 'trial',
          environment: null,
          plan: 'trial',
          activatedAt: trial.startedAt,
          lastValidatedAt: null
        };
      }

      // 3. Trial Expired -> Free Forever
      return {
        isPro: false,
        isTrial: false,
        isPreview: false,
        trialExpired: true,
        graceExpired: false,
        daysLeft: 0,
        trialEndsAt: trial.expiresAt,
        licenseKey: null,
        instanceId: null,
        provider: null,
        environment: null,
        plan: null,
        activatedAt: trial.startedAt,
        lastValidatedAt: null
      };
    } catch (_) {}

    return {
      isPro: false,
      isTrial: false,
      isPreview: false,
      trialExpired: false,
      graceExpired: false,
      daysLeft: 0,
      trialEndsAt: null,
      licenseKey: null,
      instanceId: null,
      provider: null,
      environment: null,
      plan: null,
      activatedAt: null,
      lastValidatedAt: null
    };
  }

  /** Quick boolean check */
  async function isPro() {
    if (PRO_PREVIEW_OPEN) return true;
    const lic = await getLicense();
    return Boolean(lic.isPro);
  }

  function isPreviewOpen() {
    return PRO_PREVIEW_OPEN;
  }

  /**
   * Activate a license key.
   * Supports Dodo Payments public /licenses/activate, offline signed IYT-* keys,
   * and offline developer/reviewer test keys.
   */
  async function activate(rawKey) {
    if (PRO_PREVIEW_OPEN) {
      throw new Error('All Pro features are unlocked free during Open Preview — no license key required.');
    }
    if (!rawKey || typeof rawKey !== 'string') {
      throw new Error('Please enter a valid license key.');
    }
    const key = rawKey.trim();
    if (key.length < 8) {
      throw new Error('License key is too short. Please check your purchase email.');
    }

    const upper = key.toUpperCase();

    // 1. Offline developer / reviewer bypass keys
    if (DEV_KEYS.includes(upper)) {
      const licData = {
        isPro: true,
        provider: 'dev',
        licenseKey: upper,
        plan: 'lifetime',
        activatedAt: Date.now()
      };
      await browser.storage.local.set({ [STORAGE_KEY]: licData });
      return { success: true, plan: 'lifetime', devMode: true };
    }

    // 2. Legacy offline signed IYT-* checksum tokens
    if (upper.startsWith('IYT-')) {
      if (!isValidLicenseKey(upper)) {
        throw new Error('Invalid license key. Enter the license key from your receipt.');
      }
      const licData = {
        isPro: true,
        provider: 'legacy-iyt',
        licenseKey: upper,
        plan: 'lifetime',
        activatedAt: Date.now()
      };
      await browser.storage.local.set({ [STORAGE_KEY]: licData });
      return { success: true, plan: 'lifetime' };
    }

    // 3. Reject obvious fake/malformed inputs locally
    if (!isValidLicenseKey(key)) {
      throw new Error('Invalid license key. Enter the license key from your receipt.');
    }

    // 4. Activate online via Dodo Payments public License Key endpoint
    if (typeof globalThis.fetch !== 'function') {
      throw new Error('Invalid license key. Enter the license key from your Dodo Payments receipt.');
    }

    const env = await getEnvironment();
    const deviceName = _getDeviceName();
    let res;
    try {
      res = await _postJson(`${ENDPOINTS[env]}/licenses/activate`, {
        license_key: key,
        name: deviceName
      });
    } catch (err) {
      throw new Error('Could not reach Dodo Payments to activate your license. Check your connection and try again.');
    }

    if (res.ok && res.data && res.data.id) {
      const now = Date.now();
      const licData = {
        isPro: true,
        provider: 'dodopayments',
        environment: env,
        licenseKey: key,
        licenseKeyId: res.data.license_key_id || null,
        instanceId: res.data.id,
        deviceName,
        productId: res.data.product?.product_id || null,
        plan: 'lifetime',
        activatedAt: now,
        lastValidatedAt: now
      };
      await browser.storage.local.set({ [STORAGE_KEY]: licData });
      return {
        success: true,
        plan: 'lifetime',
        provider: 'dodopayments',
        environment: env,
        instanceId: res.data.id
      };
    }

    if (res.status === 422) {
      throw new Error(res.data?.message || 'Activation limit reached (5 devices max). Deactivate another browser or device first.');
    }
    if (res.status >= 400 && res.status < 500) {
      throw new Error('Invalid or inactive license key. Check the key from your Dodo Payments receipt.');
    }
    throw new Error('Dodo Payments could not verify your license right now. Please try again shortly.');
  }

  /**
   * Re-validate an active Dodo Payments license against /licenses/validate.
   * Runs at most once per 24h unless force=true, deletes stored license on explicit revocation,
   * and preserves a 30-day offline grace period on network failures.
   */
  async function validate({ force = false } = {}) {
    if (PRO_PREVIEW_OPEN) {
      return { valid: true, skipped: true, preview: true };
    }
    if (_validateInFlight) return _validateInFlight;

    _validateInFlight = (async () => {
      try {
        const stored = await browser.storage.local.get(STORAGE_KEY);
        const lic = stored?.[STORAGE_KEY];
        if (!lic || typeof lic !== 'object' || lic.isPro !== true || lic.provider !== 'dodopayments' || !lic.licenseKey) {
          return { valid: Boolean(lic?.isPro), skipped: true };
        }

        const now = Date.now();
        const lastValidatedAt = Number.isFinite(lic.lastValidatedAt)
          ? lic.lastValidatedAt
          : (Number.isFinite(lic.activatedAt) ? lic.activatedAt : 0);

        if (!force && now - lastValidatedAt < REVALIDATE_INTERVAL_MS) {
          return { valid: true, cached: true };
        }

        if (typeof globalThis.fetch !== 'function') {
          const withinGrace = now - lastValidatedAt < OFFLINE_GRACE_MS;
          return { valid: withinGrace, offlineGrace: withinGrace };
        }

        const env = _normalizeEnv(lic.environment);
        const body = { license_key: lic.licenseKey };
        if (lic.instanceId) body.license_key_instance_id = lic.instanceId;

        try {
          const res = await _postJson(`${ENDPOINTS[env]}/licenses/validate`, body);
          if (res.ok && res.data && res.data.valid === true) {
            await browser.storage.local.set({
              [STORAGE_KEY]: { ...lic, lastValidatedAt: Date.now() }
            });
            return { valid: true };
          }
          if ((res.ok && res.data && res.data.valid === false) || res.status === 404) {
            await browser.storage.local.remove(STORAGE_KEY);
            return { valid: false, revoked: true };
          }
        } catch (_) {}

        const withinGrace = now - lastValidatedAt < OFFLINE_GRACE_MS;
        return { valid: withinGrace, offlineGrace: withinGrace };
      } catch (_) {
        return { valid: false };
      } finally {
        _validateInFlight = null;
      }
    })();

    return _validateInFlight;
  }

  /** Deactivate license (freeing the Dodo Payments device slot when online) */
  async function deactivate({ forceLocal = false } = {}) {
    if (PRO_PREVIEW_OPEN) {
      return { success: true, preview: true };
    }
    let lic = null;
    try {
      const stored = await browser.storage.local.get(STORAGE_KEY);
      lic = stored?.[STORAGE_KEY] || null;
    } catch (_) {}

    if (!forceLocal && lic?.provider === 'dodopayments' && lic.licenseKey && lic.instanceId && typeof globalThis.fetch === 'function') {
      const env = _normalizeEnv(lic.environment);
      let res;
      try {
        res = await _postJson(`${ENDPOINTS[env]}/licenses/deactivate`, {
          license_key: lic.licenseKey,
          license_key_instance_id: lic.instanceId
        });
      } catch (_) {
        throw new Error('Could not reach Dodo Payments to free this device slot. Connect to the internet and try again.');
      }
      if (!res.ok && res.status !== 404) {
        throw new Error('Could not deactivate this device on Dodo Payments. Please try again.');
      }
    }

    await browser.storage.local.remove(STORAGE_KEY);
    return { success: true };
  }

  return {
    getLicense,
    isPro,
    isPreviewOpen,
    activate,
    validate,
    deactivate,
    getEnvironment,
    setEnvironment,
    isValidLicenseKey,
    _checksumTag
  };
})();

globalThis.IYT_Licensing = IYT_Licensing;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = IYT_Licensing;
}
