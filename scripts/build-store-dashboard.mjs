// Run with node scripts/build-store-dashboard.mjs. No network or npm packages.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createZip } from './package.cjs'

const root = new URL('../', import.meta.url)
const path = name => fileURLToPath(new URL(name, root))
const read = name => readFileSync(path(name), 'utf8').replaceAll('\r\n', '\n').trim()
const embed = name => readFileSync(path(name)).toString('base64')
const display = new Intl.DisplayNames(['en'], { type: 'language' })
const labels = { zh_CN: 'Chinese (Simplified)', zh_TW: 'Chinese (Traditional)' }
const languages = readdirSync(path('_locales'), { withFileTypes: true }).filter(d => d.isDirectory())
const searchTerms = JSON.parse(read('marketing/edge-search-terms.json'))
const firefoxTitles = JSON.parse(read('marketing/firefox-titles.json'))
assert.deepEqual(Object.keys(firefoxTitles).sort(), languages.map(d => d.name).sort(), 'Firefox title locales')
assert.deepEqual(Object.keys(searchTerms).sort(), languages.map(d => d.name).sort(), 'Edge search term locales')
function validateTerms(tag, terms) {
  assert(Array.isArray(terms) && terms.length > 0 && terms.length <= 7, tag + ' Edge term count')
  const segmenter = new Intl.Segmenter(tag, { granularity: 'word' })
  let words = 0
  for (const term of terms) {
    assert(term && term === term.trim() && term.length <= 30 && !/[\r\n]/.test(term), tag + ' invalid term ' + term)
    const segments = Array.from(segmenter.segment(term)).filter(s => s.isWordLike)
    words += Math.max(segments.length, term.split(/\s+/).length)
  }
  assert(words <= 21, tag + ' Edge word count ' + words)
  assert.equal(new Set(terms.map(t => t.toLocaleLowerCase(tag))).size, terms.length, tag + ' duplicate Edge term')
}
const links = read('marketing/store-listing-description.txt').match(/^https:\/\/.+$/gm)
assert.equal(links?.length, 3, 'Check the English footer')
const listings = languages.map(({ name: code }) => {
  const tag = code.replace('_', '-')
  validateTerms(tag, searchTerms[code])
  const catalog = JSON.parse(read('_locales/' + code + '/messages.json'))
  const title = catalog.extensionName.message
  const firefoxTitle = firefoxTitles[code]
  assert(firefoxTitle.trim() && firefoxTitle.length <= 50, code + ' Firefox title length')
  const summary = catalog.extensionDescription.message
  const description = read(code === 'en' ? 'marketing/store-listing-description.txt' :
    'marketing/store-descriptions/' + code + '.txt')
  assert(title.length && title.length <= 75 && summary.length && summary.length <= 132, code + ' manifest copy')
  assert(description.length >= 250 && description.length <= 10000, code + ' description length')
  assert.deepEqual(description.match(/^https:\/\/.+$/gm), links, code + ' links')
  assert(!description.includes('\uFFFD'), code + ' damaged text')
  for (const part of ['Intentional YT', 'Anti-Shorts', 'Focus Lock', 'Pro', catalog.preset_balanced.message, catalog.preset_zen.message]) {
    assert(description.includes(part), code + ' missing ' + part)
  }
  return {
    code, tag, language: labels[code] || display.of(tag),
    native: new Intl.DisplayNames([tag], { type: 'language' }).of(tag),
    title, firefoxTitle, summary, description, terms: searchTerms[code]
  }
}).sort((a, b) => Number(b.code === 'en') - Number(a.code === 'en') || a.language.localeCompare(b.language, 'en'))

const assets = {
  listings: JSON.stringify(listings).replaceAll('<', '\\u003c'),
  logo: embed('icons/icon-128.png'),
  chrome: embed('public/icons/chrome.svg'),
  edge: embed('public/icons/edge.svg'),
  firefox: embed('public/icons/firefox.svg'),
  regular: embed('fonts/Inter-Regular.woff2'),
  bold: embed('fonts/Inter-SemiBold.woff2')
}
const html = read('marketing/store-dashboard.html.in').replace(/\{\{(\w+)\}\}/g, (_, key) => {
  assert(Object.hasOwn(assets, key), 'Unknown template asset ' + key)
  return assets[key]
})
mkdirSync(path('dist'), { recursive: true })
writeFileSync(path('dist/store-localization.html'), html)
createZip([
  { name: 'store-localization.html', data: Buffer.from(html) },
  { name: 'firefox-titles.txt', data: Buffer.from(listings.map(l =>
    l.language + ' (' + l.code + ')\n' + l.firefoxTitle).join('\n\n') + '\n') },
  { name: 'edge-search-terms.txt', data: Buffer.from(listings.map(l =>
    [l.language + ' (' + l.code + ')', ...l.terms].join('\n')).join('\n\n') + '\n') },
  ...listings.map(({ code, description }) => ({
    name: 'descriptions/' + code + '.txt', data: Buffer.from(description + '\n')
  }))
], path('dist/store-localization.zip'))
console.log('Built dist/store-localization.html and .zip for ' + listings.length + ' languages.')
