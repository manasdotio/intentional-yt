# Read blog performance from Google Search Console

Run this tool from the repository root on a computer with Node 22 or newer. It runs locally, separately from the extension and the public site. Google provides [free Search Console API access within usage limits](https://developers.google.com/webmaster-tools/pricing).

## Connect the first time

1. Choose or create a project in [Google Cloud](https://console.cloud.google.com/projectcreate). Enable the [Search Console API](https://console.cloud.google.com/apis/library/searchconsole.googleapis.com) for that project.
2. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview). Complete the app setup if prompted. For a personal Google account, choose External. If the app is in Testing, add your Search Console account under **Audience → Test users**. Under **Data Access**, add `https://www.googleapis.com/auth/webmasters.readonly` if prompted for scopes.
3. Open [Clients](https://console.cloud.google.com/auth/clients), choose **Create client → Desktop app** and download the client JSON. [Google's instructions](https://developers.google.com/workspace/guides/create-credentials#desktop-app) cover creating desktop credentials.
4. Save the file as `client.json` in `.intentional-yt/search-console` under your user home folder. On Windows, paste `%USERPROFILE%\.intentional-yt\search-console` into File Explorer. Running `npm run gsc` once creates the folder. Keep the JSON and tokens private and outside the project.
5. From the repository root, run `npm run gsc`. Sign in with an account that can view the Intentional YT property. Check the requested permission before granting access. Google returns you to a temporary callback on this computer. The terminal prints the report location.

On a fresh checkout, first install the reporting tool's dependencies with `npm ci --prefix scripts/search-console --ignore-scripts`. The extension and website builds don't need them.

## Refresh or reconnect

Run `npm run gsc` whenever you want new numbers. You can also ask Codex in this workspace to run it. It does not run in the background.

Google grants the read-only scope for the account's accessible Search Console properties. The tool checks the property list, selects `https://www.intentionalyt.me/` or `sc-domain:intentionalyt.me`, and requests only web search data for canonical URLs under `https://www.intentionalyt.me/blog/`.

The local folder contains the OAuth client file, a refresh token in `token.json` and the latest report in `blog-report.json`. The report includes search queries. Keep all three private. Reconnect with `npm run gsc -- --connect` if you change accounts or access expires. [External apps in Testing typically need reauthorization after seven days](https://developers.google.com/identity/protocols/oauth2#expiration). To disconnect, revoke the app under [Google Account connections](https://myaccount.google.com/connections) and remove its local token.

## Interpret the report

The two 28-day windows use Pacific dates. The tool requests finalized results, ending before Google's first incomplete date when provided, otherwise yesterday. If Google omits the incomplete date, the latest days may still have no data. Check the printed dates before comparing.

Use `current.pages` and `previous.pages` for page totals. Each period's `queries` array pairs a page with a search term and its clicks, impressions, CTR as a fraction and average position. [Google may omit some query rows](https://developers.google.com/webmaster-tools/v1/searchanalytics/query). A missing row is unknown. Don't sum the query rows to reconstruct page totals.

Run `node --test scripts/search-console/report.test.mjs` for offline reporting tests.
