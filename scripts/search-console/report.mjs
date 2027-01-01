// Google reports dates in Pacific time. Use UTC only for arithmetic on calendar dates.
function shift(day, days) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export async function report(client, now = new Date()) {
  const base = 'https://searchconsole.googleapis.com/webmasters/v3/sites'
  const { data } = await client.request({ url: base })
  const property = ['https://www.intentionalyt.me/', 'sc-domain:intentionalyt.me'].find(url =>
    data.siteEntry?.some(s => s.siteUrl === url && s.permissionLevel !== 'siteUnverifiedUser'))
  if (!property) throw new Error('No accessible intentionalyt.me property. Check the Google account and property permissions.')

  const url = base + '/' + encodeURIComponent(property) + '/searchAnalytics/query'
  const query = async params => (await client.request({
    url, method: 'POST', data: {
      type: 'web', dataState: 'final',
      dimensionFilterGroups: [{ filters: [{
        dimension: 'page', operator: 'includingRegex',
        expression: '^https://www\\.intentionalyt\\.me/blog/'
      }] }],
      ...params
    }
  })).data

  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(now)
  const recent = await query({
    startDate: shift(today, -14), endDate: today, dimensions: ['date'], dataState: 'all'
  })
  const partial = recent.metadata?.first_incomplete_date ?? recent.metadata?.firstIncompleteDate
  const end = partial && partial <= today ? shift(partial, -1) : shift(today, -1)

  async function period(endDate) {
    const range = { startDate: shift(endDate, -27), endDate }
    async function rows(dimensions) {
      const result = []
      const rowLimit = 25000
      while (true) {
        const page = await query({ ...range, dimensions, startRow: result.length, rowLimit })
        result.push(...(page.rows || []))
        if (page.rows?.length !== rowLimit) break
      }
      return result.map(({ keys, clicks, impressions, ctr, position }) => ({
        page: keys[0], query: keys[1], clicks, impressions, ctr, position
      })).sort((a, b) => b.impressions - a.impressions)
    }
    // Page totals include traffic from anonymized queries omitted from the detailed rows.
    return { ...range, pages: await rows(['page']), queries: await rows(['page', 'query']) }
  }

  return { property, current: await period(end), previous: await period(shift(end, -28)) }
}
