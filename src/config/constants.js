/**
 * Global App Constants & Configuration
 * Single source of truth for versioning, links, and metadata.
 */
const dodoEnvironment =
  process.env.NEXT_PUBLIC_DODO_ENVIRONMENT === 'live_mode' ? 'live_mode' : 'test_mode'
const dodoProductId = process.env.NEXT_PUBLIC_DODO_PRODUCT_ID || ''
const dodoCheckoutBaseUrl =
  process.env.NEXT_PUBLIC_DODO_CHECKOUT_URL ||
  (dodoProductId
    ? `https://${dodoEnvironment === 'live_mode' ? '' : 'test.'}checkout.dodopayments.com/buy/${dodoProductId}`
    : '')

export const APP_CONFIG = {
  name: 'Intentional YT - Block YouTube Shorts, Recommendations & Set Time Limits',
  shortName: 'Intentional YT',
  version: '3.0.1',
  versionShort: 'v3.0.1',
  description: 'Hide Shorts and recommendations, or set a daily watch limit. Keep YouTube search, subscriptions, and the videos you came for.',
  chromeWebStoreUrl: 'https://chromewebstore.google.com/detail/intentional-yt/plhapakjiekkfhpjmhmjaplnbckpndbg',
  edgeAddonUrl: 'https://microsoftedge.microsoft.com/addons/detail/intentional-yt-youtube-/jjgijacfockomgkhljkhalhapnloonbb',
  firefoxAddonUrl: 'https://addons.mozilla.org/en-US/firefox/addon/intentional-yt/',
  liveWebsiteUrl: 'https://www.intentionalyt.me/',
  proUrl: 'https://www.intentionalyt.me/pro',
  dodoEnvironment,
  dodoProductId,
  dodoCheckoutBaseUrl,
  dodoSuccessPath: '/pro/success',
  feedbackFormUrl: 'https://forms.gle/EFixUed5F5bmVvFX7',
  kofiUrl: 'https://ko-fi.com/manasio',
  uninstallUrl: 'https://www.intentionalyt.me/uninstall',
  uninstallFeedbackFormUrl: 'https://forms.gle/f3gpgv98ZrgfZPYdA',
  uninstallFeedbackConfig: {
    formUrl: 'https://forms.gle/f3gpgv98ZrgfZPYdA',
    formActionUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScZ0nuuKLw2LsQny80f2lHtGaW0uv3n9OErJEdyzWhokiyq_A/formResponse',
    reasonEntryId: 'entry.193768948',
    fallbackFormUrl: 'https://forms.gle/f3gpgv98ZrgfZPYdA'
  }
}

// Temporarily forced false for Open Pro Preview; restore env-based check when launching live checkout:
// Boolean(dodoCheckoutBaseUrl) && dodoEnvironment === 'live_mode'
export const IS_LIVE_PRO_CHECKOUT = false

export function getDodoCheckoutUrl() {
  if (!APP_CONFIG.dodoCheckoutBaseUrl) return ''
  try {
    const url = new URL(APP_CONFIG.dodoCheckoutBaseUrl)
    if (!url.searchParams.has('quantity')) {
      url.searchParams.set('quantity', '1')
    }
    if (!url.searchParams.has('redirect_url')) {
      const base = (process.env.NEXT_PUBLIC_APP_URL || APP_CONFIG.liveWebsiteUrl).replace(/\/$/, '')
      url.searchParams.set('redirect_url', `${base}${APP_CONFIG.dodoSuccessPath}`)
    }
    return url.toString()
  } catch {
    return APP_CONFIG.dodoCheckoutBaseUrl
  }
}

export const UNINSTALL_FEEDBACK_CONFIG = APP_CONFIG.uninstallFeedbackConfig
