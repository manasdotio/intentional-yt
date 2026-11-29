/**
 * sync-options.cjs — Keeps ui/options.html 100% synchronized with ui/popup.html.
 * Usage:
 *   node scripts/sync-options.cjs          # regenerates ui/options.html from ui/popup.html
 *   node scripts/sync-options.cjs --check  # exits non-zero if ui/options.html has drifted
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const POPUP_PATH = path.join(ROOT, 'ui', 'popup.html');
const OPTIONS_PATH = path.join(ROOT, 'ui', 'options.html');

function buildOptionsHtml(popupHtml) {
  let out = popupHtml;
  const htmlTagRe = /<html lang="en">/;
  const titleRe = /<title[^>]*>[\s\S]*?<\/title>/;
  const bodyTagRe = /<body>/;

  if (!htmlTagRe.test(out) || !titleRe.test(out) || !bodyTagRe.test(out)) {
    throw new Error('ui/popup.html missing expected <html>, <title>, or <body> markers');
  }

  out = out.replace(htmlTagRe, '<html lang="en" class="is-options-page">');
  out = out.replace(titleRe, '<title>Intentional YT - Settings &amp; Focus Options</title>');
  out = out.replace(bodyTagRe, '<body class="is-options-page">');
  return out;
}

if (require.main === module) {
  const popupHtml = fs.readFileSync(POPUP_PATH, 'utf8');
  const expectedOptionsHtml = buildOptionsHtml(popupHtml);

  if (process.argv.includes('--check')) {
    const current = fs.readFileSync(OPTIONS_PATH, 'utf8');
    if (current !== expectedOptionsHtml) {
      console.error('ui/options.html has drifted from ui/popup.html. Run: node scripts/sync-options.cjs');
      process.exit(1);
    }
    console.log('ui/options.html is in sync with ui/popup.html');
  } else {
    fs.writeFileSync(OPTIONS_PATH, expectedOptionsHtml, 'utf8');
    console.log('Synced ui/options.html from ui/popup.html');
  }
}

module.exports = { buildOptionsHtml };
