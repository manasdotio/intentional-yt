import test from 'node:test'
import assert from 'node:assert/strict'
import { report } from './report.mjs'

test('uses consecutive 28-day windows and filters both reports to the blog', async () => {
  const calls = []
  const client = { async request({ url, data }) {
    if (!data) return { data: { siteEntry: [{ siteUrl: 'sc-domain:intentionalyt.me', permissionLevel: 'siteRestrictedUser' }] } }
    assert.match(url, /sites\/sc-domain%3Aintentionalyt\.me\/searchAnalytics\/query$/)
    const filter = data.dimensionFilterGroups[0].filters[0]
    assert.equal(filter.dimension, 'page')
    const re = new RegExp(filter.expression)
    assert.ok(re.test('https://www.intentionalyt.me/blog/check-youtube-watch-time-on-pc'))
    assert.ok(!re.test('https://www.intentionalyt.me/blog'))
    assert.ok(!re.test('https://www.intentionalyt.me/tools/'))
    if (data.dataState === 'all') return { data: { metadata: { first_incomplete_date: '2026-12-29' } } }
    assert.equal(data.dataState, 'final')
    calls.push(data.dimensions)
    if (data.dimensions.includes('query')) return { data: {} }
    return { data: { rows: [2, 24].map(impressions => ({
      keys: ['https://www.intentionalyt.me/blog/test-' + impressions], impressions, clicks: 0, ctr: 0, position: 8
    })) } }
  }}
  const { current, previous } = await report(client, new Date('2026-12-31T18:00:00Z'))
  assert.deepEqual([current.startDate, current.endDate], ['2026-12-01', '2026-12-28'])
  assert.deepEqual([previous.startDate, previous.endDate], ['2026-11-03', '2026-11-30'])
  assert.deepEqual(calls, [['page'], ['page','query'], ['page'], ['page','query']])
  assert.equal(current.pages[0].impressions, 24)
  assert.deepEqual(current.queries, [])
})

test('ignores unrelated and unverified properties', async () => {
  const siteEntry = [
    {siteUrl:'sc-domain:other.me', permissionLevel:'siteOwner'},
    {siteUrl:'sc-domain:intentionalyt.me', permissionLevel:'siteUnverifiedUser'}
  ]
  await assert.rejects(report({request:async () => ({ data: { siteEntry } })}), /No accessible/)
})

test('handles empty dates and escapes the full URL-prefix property', async () => {
  const client = { async request({ url, data }) {
    if (!data) return { data: {siteEntry:[{ siteUrl:'https://www.intentionalyt.me/', permissionLevel:'siteOwner' }]} }
    assert.ok(url.includes('https%3A%2F%2Fwww.intentionalyt.me%2F'))
    return { data: {} }
  }}
  const { current } = await report(client, new Date('2026-12-31T02:00:00Z'))
  assert.equal(current.endDate, '2026-12-29')
  assert.deepEqual(current.pages, [])
})
