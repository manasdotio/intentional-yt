import { IS_LIVE_PRO_CHECKOUT } from '../config/constants'

export const faqItems = [
  [
    'How do I block YouTube Shorts on desktop?',
    'Install Intentional YT for Chrome, Firefox, or Edge, then open or reload YouTube. Open the extension from your toolbar and turn on Hide Shorts. It hides Shorts on supported feeds and pages without blocking ordinary videos.'
  ],
  [
    'Can I hide YouTube recommendations but keep subscriptions?',
    'Yes. In Intentional YT, set Home page videos to Hide all and enable Hide suggested videos beside the player. Leave subscription blocking off to keep your subscriptions feed. You can still search for videos directly.'
  ],
  [
    'Is Intentional YT free, and do I need an account?',
    IS_LIVE_PRO_CHECKOUT
      ? 'Core distraction blockers, filters, custom schedules, and daily limits are free forever with no account required. Every install also starts with an automatic 7-day local Pro trial (no card needed), with an optional one-time Lifetime Pro upgrade ($14.99 via Dodo Payments) for Mindful Intent Gate, Study exemptions, One-Video sessions, and Pro analytics.'
      : 'Core distraction blockers, filters, custom schedules, and daily limits are free forever with no account required. Upcoming Pro tools (Mindful Intent Gate, Study exemptions, One-Video sessions, and Deep Insights) are currently unlocked free during Open Pro Preview with zero external network requests.'
  ],
  [
    'Will this block normal videos too?',
    'Hide Shorts targets Shorts in supported feeds, search results, channels, and the sidebar. It is designed to keep ordinary videos available; YouTube layout changes can affect filtering. You can also hide the home feed and recommended sidebar while keeping your subscriptions.'
  ],
  [
    'What happens when I reach my daily limit?',
    'Playback pauses when you reach the limit you chose. The counter tracks active playback and resets daily at 4:00 AM local time by default (configurable in Focus settings, including midnight). Enable the daily-limit warning for a heads-up near your budget. Break reminders are a separate interval-based setting.'
  ],
  [
    'Does it work on my phone?',
    'Intentional YT supports Chrome, Firefox, Edge, and compatible desktop browsers. It does not change the YouTube phone app. There is no native iOS or Android app.'
  ],
  [
    'Can I change my mind about a setting?',
    'Yes. Open the extension to change a setting or remove a filter. If you turn on Focus Lock, a PIN and cooldown add a delay before protected settings can change. You can still disable or uninstall the extension.'
  ],
  [
    'What if something stops working?',
    'YouTube sometimes changes its layout. Check that the extension is enabled and up to date, then reload the page. If a distraction still appears, use the Feedback & Issue Form link in the footer to tell us which page and browser you used.'
  ]
]

export default function Faq() {
  return (
    <section id="faq" className="faq-section visual-faq" aria-labelledby="faq-title">
      <div className="section-head">
        <h2 id="faq-title" className="section-title">Questions you might be wondering.</h2>
        <p className="section-desc">
          Clear answers about permissions, Free Forever features, daily limits, and supported browsers.
        </p>
      </div>

      <div className="faq-grid">
        {faqItems.map(([question, answer]) => (
          <details className="faq-item" key={question}>
            <summary className="faq-question">
              <span>{question}</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <div className="faq-answer">
              <p>{answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
