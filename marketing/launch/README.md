# Intentional YT outreach

Start with the 15-video limit. The screenshot shows the setting and the point where the feed ends. The first line of the Reddit draft is the post title. Use a community that welcomes developer posts and permits links, or skip that placement. Keep the disclosure that you built the extension.

| Suggested day | Draft | Screenshot | Alt text |
| --- | --- | --- | --- |
| 1 | [Reddit](01-reddit.txt) | 04-feed-limit.png | Intentional YT's home page setting shows only the first 15 videos. A message below the feed says you're caught up. |
| 4 | [X](02-x.txt) | 01-hide-shorts.png | The same watercolor tutorial search shows a Shorts shelf on the left and full-length tutorials on the right. |
| 7 | [LinkedIn](03-linkedin.txt) | 03-daily-limit.png | Example settings show a break reminder every 30 minutes and a daily limit of 45 minutes. A dialog shows what happens at the limit. |

In the repository, find the pictures in [the screenshot folder](../store-assets-v2/screenshots/). The ZIP includes a copy beside each draft. Keep each Chrome link with its post so the campaign labels stay accurate.

## Ask existing users for feedback

Use the [feedback draft](04-feedback.txt) once in an existing user update where feedback requests are welcome. Leave room for criticism. Avoid rewards, requests for a specific rating or choosing recipients based on whether they liked the extension. The popup already asks once after seven days.

When someone reports a problem, acknowledge the specific behavior. Ask for the browser and the affected YouTube page if missing. Keep private details out of public replies. Follow up with the version number once you've verified the fix.

## Read the results

1. Before posting, record the previous 28 complete days in [store-totals.csv](store-totals.csv). Leave unavailable figures blank. Keep one row per store and period.
2. Enter the actual post date and URL in [post-results.csv](post-results.csv). In Chrome Web Store Developer Dashboard, open Analytics → Impressions → Page views. Match the source and campaign to the row. Record the first seven complete days after each post, using the same time zone. [Chrome documents which campaign labels appear in these reports](https://developer.chrome.com/blog/cws-analytics-revamp).
3. At day 28, compare store totals with the previous period. Check for changes in installs and uninstalls alongside new reviews. Record any releases during the period. Keep store impressions separate from listing views, which can include direct visits.

These links use fixed labels shared by everyone who sees the same post. They add no code to the extension. A Chrome campaign page view does not establish an install. Firefox and Edge links are untagged. The three posts use different audiences and features, so a difference in visits alone cannot tell you which feature people prefer.

If one post draws questions and store visits, try a follow-up on the same channel with a short walkthrough. If you get visits but few installs across the store, check that the first screenshot and opening sentence show the benefit promised in the post.
