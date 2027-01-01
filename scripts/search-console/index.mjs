import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { OAuth2Client } from 'google-auth-library'
import open from 'open'
import { report } from './report.mjs'

const dir = join(homedir(), '.intentional-yt', 'search-console')
const credentials = join(dir, 'client.json')
const saved = join(dir, 'token.json')
const scope = 'https://www.googleapis.com/auth/webmasters.readonly'
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const save = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2), { mode: 0o600 })

async function authorize(client, clientId) {
  const state = randomUUID()
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync()
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const redirect = 'http://127.0.0.1:' + server.address().port + '/oauth2callback'
  let timeout
  try {
    const grant = new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(new Error('Sign-in timed out. Run npm run gsc again.')), 180000)
      server.on('request', (req, res) => {
        const url = new URL(req.url, redirect)
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        if (url.pathname !== '/oauth2callback' || url.searchParams.get('state') !== state) {
          res.writeHead(400).end('Invalid callback.')
          return
        }
        const code = url.searchParams.get('code')
        if (!code) {
          res.end('Access declined. You can close this tab.')
          reject(new Error('Google sign-in was not completed.'))
          return
        }
        res.end('Sign-in received. Return to the terminal for the report.')
        resolve(code)
      })
    })
    const url = client.generateAuthUrl({
      redirect_uri: redirect, access_type: 'offline', prompt: 'consent', scope: [scope],
      state, code_challenge: codeChallenge, code_challenge_method: 'S256'
    })
    console.log('Approve read-only Search Console access in your browser.')
    const [code] = await Promise.all([grant, open(url)])
    const { tokens } = await client.getToken({ code, codeVerifier, redirect_uri: redirect })
    if (!tokens.refresh_token) throw new Error('No refresh token returned. Reconnect with npm run gsc -- --connect.')
    client.setCredentials(tokens)
    save(saved, { client_id: clientId, refresh_token: tokens.refresh_token })
  } finally {
    clearTimeout(timeout)
    server.close()
  }
}

async function main() {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  if (!existsSync(credentials)) {
    console.log('Setup required. Save the Google Desktop OAuth client JSON at ' + credentials)
    console.log('See scripts/search-console/README.md. Never paste credentials into chat.')
    process.exitCode = 1
    return
  }
  const keys = read(credentials).installed
  if (!keys?.client_id || !keys.client_secret) throw new Error('Expected a Google Desktop app OAuth client file.')
  const client = new OAuth2Client({ clientId: keys.client_id, clientSecret: keys.client_secret })
  const cache = existsSync(saved) ? read(saved) : null
  if (cache?.client_id === keys.client_id && cache.refresh_token && !process.argv.includes('--connect')) {
    client.setCredentials({ refresh_token: cache.refresh_token })
  } else {
    await authorize(client, keys.client_id)
  }
  const data = await report(client)
  const file = join(dir, 'blog-report.json')
  save(file, data)
  console.log('Saved ' + file)
  for (const { startDate, endDate, pages, queries } of [data.current, data.previous]) {
    console.log(startDate, 'to', endDate, pages.length, 'pages,', queries.length, 'page/query pairs')
    console.table(pages.slice(0, 10).map(p => ({
      page: new URL(p.page).pathname, clicks: p.clicks, impressions: p.impressions,
      CTR: (p.ctr * 100).toFixed(2) + '%', position: p.position.toFixed(1)
    })))
  }
}

// Do not print OAuth responses, request headers or secrets on errors.
main().catch(error => {
  if (error.response?.data?.error === 'invalid_grant') console.error('Reconnect with npm run gsc -- --connect.')
  else if (error.response) console.error('Google API error ' + error.response.status + '. Check API activation and property permissions.')
  else if (error.constructor === Error) console.error(error.message)
  else console.error('Check your local JSON files, browser and network connection.')
  process.exitCode = 1
})
