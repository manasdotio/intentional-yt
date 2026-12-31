# Store upload assets

## Version 3.0.1

Use [the new artwork](store-assets-v2/) or extract `marketing/intentional-yt-store-assets-v2.zip`. [Preview the five screenshots and thumbnail](store-assets-v2-preview.jpg).

Upload the five 1280 × 800 PNGs in filename order, followed by the 440 × 280 promo tile and 1400 × 560 marquee in their separate fields. Use `video-thumbnail-1280x720.jpg` for the linked video in YouTube Studio. The original generated thumbnail PNG is kept separately in the artwork folder.

The first screenshot compares the same signed-out YouTube search with Shorts visible and hidden. The second shows the expanded player with suggestions hidden. The remaining screenshots use the packaged extension in a temporary Chromium profile with example settings. The 45-minute dialog uses sample watch time. The feed banner comes from running the extension against a controlled grid of 17 items and verifying that 15 remained visible.

## Previous artwork

The upload files are in `marketing/store-assets/`.

## Screenshots (upload in this order)

1. `screenshots/01-calmer-youtube.png` — Shorts and recommendation controls.
2. `screenshots/02-channel-keyword-filters.png` — Example channel and title keyword filters.
3. `screenshots/03-daily-watch-limit.png` — A 45-minute daily playback budget and 30-minute reminders.
4. `screenshots/04-scheduled-focus.png` — An example weekday study schedule.
5. `screenshots/05-focus-lock.png` — Focus Lock with a 10-minute cooldown, in dark mode.

All five are exactly **1280 × 800 pixels**, **24-bit RGB PNG**, **no alpha**.
The interface is captured from the real extension in a temporary profile.
Names and settings are examples; no personal account or usage data is included.

## Small promo tile

`promo-tile-440x280.png` is exactly **440 × 280 pixels**, **24-bit RGB PNG**, **no alpha**.
Upload it in the small promotional tile field, separately from the five screenshots.

## Marquee image

`marquee-1400x560.png` is exactly **1400 × 560 pixels**, **24-bit RGB PNG**, **no alpha**.
It combines the updated logo, an illustrated watch page, and the real extension interface.

## Regenerate

Run `node scripts/generate-store-assets.mjs` with `IYT_PLAYWRIGHT_MODULE`
set to an external Playwright or playwright-core module directory. Chromium must
be available to that installation. Sharp comes from the existing project tooling.
The script checks dimensions, channel count, transparency, and the PNG's
8-bit-per-channel truecolor header before saving each final image.

Run `node scripts/generate-marquee.mjs` with the same environment to regenerate the marquee.

The downloadable archive is `marketing/intentional-yt-store-assets.zip`.

## October 14 license/copy update

The local screenshot set, promo tile and marquee have been regenerated without the old open-source claim. Use the refreshed archive. Published store assets and descriptions still need replacement. Current source is available for inspection under LICENSE, with earlier MIT permissions preserved.
