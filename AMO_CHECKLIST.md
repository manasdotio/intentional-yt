# AMO Submission Checklist

## Ready in Repository
- [x] WebExtension Manifest V3 configured in `manifest.json` with Gecko ID (`intentional-yt@intentional-yt.local`).
- [x] No remote code loading, analytics, or telemetry. While `PRO_PREVIEW_OPEN` is enabled in `utils/licensing.js`, zero external network requests are made. (When paid licensing launches later, optional user-initiated Pro license verification uses `https://live.dodopayments.com/licenses/*`.)
- [x] Firefox `data_collection_permissions` declares `"required": ["none"]` during Open Pro Preview (flip to `["authenticationInfo"]` when Dodo license key activation is enabled).
- [x] No eval or inline script execution.
- [x] Complete local storage privacy policy in `PRIVACY.md` (publicly accessible at https://raw.githubusercontent.com/manasdotio/intentional-yt/main/PRIVACY.md).
- [x] Full icon set provided in `icons/` (16, 32, 48, 128, 512px).

## Submission Steps for addons.mozilla.org (AMO)
1. **Open the existing listing** in the [AMO Developer Hub](https://addons.mozilla.org/developers/). Choose Intentional YT and edit its listing. For a new extension version, run `npm run package` and upload `intentional-yt-firefox.zip` to the same add-on.
2. **Prepare translations** with `node scripts/build-store-dashboard.mjs`. Open `dist/store-localization.html` and use the Firefox title, short description and long description for each matching language. [Mozilla stores names up to 50 characters](https://github.com/mozilla/addons-server/blob/master/src/olympia/addons/models.py). Check the saved text on the public page in each locale.
3. **Store listing details**
   - **English name** — Intentional YT - Block YouTube Shorts & Set Limits
   - **English summary** — Set a daily YouTube time limit, block channels, and keep search and subscriptions. Hide the home feed or cap it at 15 videos.
   - **Detailed description**: Use `marketing/store-listing-description.txt` after confirming the listed features are available in the submitted release.
   - **License**: Confirm the license for the submitted release matches the store listing and the repository's `LICENSE` file.
   - **Website**: https://www.intentionalyt.me/
   - **Privacy Policy**: https://raw.githubusercontent.com/manasdotio/intentional-yt/main/PRIVACY.md
   - **Suggested categories** — Photos, Music & Videos and Appearance. These cover the video player and changes to the YouTube interface. [Mozilla recommends up to two categories](https://extensionworkshop.com/documentation/develop/create-an-appealing-listing/).
   - **Suggested tags** — `youtube`, `content blocker`, `streaming`. Remove `music` and `user scripts`. The extension excludes YouTube Music and does not manage scripts. Review [available tags](https://addons.mozilla.org/api/v5/addons/tags/) if the feature set changes.
   - **Support site** — https://forms.gle/EFixUed5F5bmVvFX7
   - **Reviewer notes**:
     - *Only executes on `youtube.com` and `m.youtube.com`, explicitly excluding `music.youtube.com`.*
     - *All user settings and daily watch-time metrics are stored strictly in `browser.storage.local` with zero telemetry and zero external network requests during Open Pro Preview.*

## License transition

For the next release, select a custom license and use the current LICENSE text. Do not label newly covered changes as MIT or open source. Keep historical MIT and third-party notices. Update the listing description and upload the refreshed marketing assets; local edits do not change published store metadata.
