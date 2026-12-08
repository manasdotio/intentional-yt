# AMO Submission Checklist

## Ready in Repository
- [x] WebExtension Manifest V3 configured in `manifest.json` with Gecko ID (`intentional-yt@intentional-yt.local`).
- [x] No remote code loading, analytics, or telemetry. While `PRO_PREVIEW_OPEN` is enabled in `utils/licensing.js`, zero external network requests are made. (When paid licensing launches later, optional user-initiated Pro license verification uses `https://live.dodopayments.com/licenses/*`.)
- [x] Firefox `data_collection_permissions` declares `"required": ["none"]` during Open Pro Preview (flip to `["authenticationInfo"]` when Dodo license key activation is enabled).
- [x] No eval or inline script execution.
- [x] Complete local storage privacy policy in `PRIVACY.md` (publicly accessible at https://raw.githubusercontent.com/manasdotio/intentional-yt/main/PRIVACY.md).
- [x] Full icon set provided in `icons/` (16, 32, 48, 128, 512px).

## Submission Steps for addons.mozilla.org (AMO)
1. **Package the add-on**:
   - Run `./package.sh` (creates `intentional-yt.zip` and `intentional-yt-firefox.zip`).
2. **Submit to AMO Developer Hub**:
   - Log into https://addons.mozilla.org/developers/
   - Click **Submit a New Add-on** and upload `intentional-yt-firefox.zip`.
3. **Store Listing Details**:
   - **Name**: Intentional YT - YouTube Distraction Blocker & Daily Time Limit
   - **Summary**: Hide YouTube Shorts and recommendations, set daily watch time limits, and block distracting channels.
   - **Detailed description**: Use `marketing/store-listing-description.txt` after confirming the listed features are available in the submitted release.
   - **License**: Confirm the license for the submitted release matches the store listing and the repository's `LICENSE` file.
   - **Website**: https://www.intentionalyt.me/
   - **Privacy Policy**: https://raw.githubusercontent.com/manasdotio/intentional-yt/main/PRIVACY.md
   - **Category**: Privacy & Security / Photos, Music & Videos / Productivity.
   - **Reviewer notes**:
     - *Only executes on `youtube.com` and `m.youtube.com`, explicitly excluding `music.youtube.com`.*
     - *All user settings and daily watch-time metrics are stored strictly in `browser.storage.local` with zero telemetry and zero external network requests during Open Pro Preview.*

## License transition

For the next release, select a custom license and use the current LICENSE text. Do not label newly covered changes as MIT or open source. Keep historical MIT and third-party notices. Update the listing description and upload the refreshed marketing assets; local edits do not change published store metadata.
