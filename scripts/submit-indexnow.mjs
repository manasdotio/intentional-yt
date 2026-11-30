#!/usr/bin/env node
/**
 * Submit site URLs to IndexNow (Bing, Yandex, etc.).
 * Usage:
 *   node scripts/submit-indexnow.mjs                # fetches URLs from live sitemap.xml
 *   node scripts/submit-indexnow.mjs /blog /pro     # submits specific paths or full URLs
 */

const HOST = 'www.intentionalyt.me'
const KEY = '292cc2435954469ea9e0db2a5f856b01'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const SITEMAP_URL = `https://${HOST}/sitemap.xml`
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'

async function getUrlsFromSitemap() {
  const res = await fetch(SITEMAP_URL)
  if (!res.ok) {
    throw new Error(`Failed to fetch sitemap (${res.status} ${res.statusText}) from ${SITEMAP_URL}`)
  }
  const xml = await res.text()
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].trim())
  if (urls.length === 0) {
    throw new Error(`No <loc> URLs found in ${SITEMAP_URL}`)
  }
  return urls
}

function normalizeArgToUrl(arg) {
  if (arg.startsWith('http://') || arg.startsWith('https://')) {
    return arg
  }
  const path = arg.startsWith('/') ? arg : `/${arg}`
  return `https://${HOST}${path}`
}

async function main() {
  const cliArgs = process.argv.slice(2)
  const urlList = cliArgs.length > 0
    ? cliArgs.map(normalizeArgToUrl)
    : await getUrlsFromSitemap()

  console.log(`Submitting ${urlList.length} URL(s) to IndexNow for ${HOST}...`)

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList
  }

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  })

  if (res.ok) {
    console.log(`IndexNow accepted submission (HTTP ${res.status}).`)
    return
  }

  const body = await res.text()
  console.error(`IndexNow submission failed (HTTP ${res.status}): ${body}`)
  process.exitCode = 1
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
