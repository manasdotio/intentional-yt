// Layout and raster export for the store's 1400 x 560 marquee.
// Uses existing artwork and real extension captures; no runtime dependencies.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.IYT_PLAYWRIGHT_MODULE || 'playwright')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const asset = (filename, type) => 'data:' + type + ';base64,' + fs.readFileSync(path.join(root, filename)).toString('base64')
const logo = asset('icons/icon.svg', 'image/svg+xml')
const landscape = asset('public/screenshots/hero-calm-landscape.webp', 'image/webp')
const controls = asset('public/screenshots/hero-extension-light.webp', 'image/webp')
const regular = asset('fonts/Inter-Regular.woff2', 'font/woff2')
const bold = asset('fonts/Inter-Bold.woff2', 'font/woff2')
const lecture = asset('public/screenshots/thumb-lecture.webp', 'image/webp')
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 560 }, deviceScaleFactor: 1 })
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:Inter;src:url("${regular}");font-weight:400}
    @font-face{font-family:Inter;src:url("${bold}");font-weight:700}
    *{box-sizing:border-box}
    body{margin:0;background:#f5f7f6;font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif;color:#141917}
    main{position:relative;width:1400px;height:560px;overflow:hidden;padding:44px 56px}
    .grid{display:grid;grid-template-columns:560px 1fr;gap:36px;align-items:center;height:100%}
    .brand{display:flex;align-items:center;gap:12px;font-size:19px;font-weight:700;letter-spacing:-0.02em;margin-bottom:26px}
    .brand img{width:40px;height:40px;border-radius:10px}
    .badge{font-size:12px;font-weight:700;color:#145345;background:#e5ece8;border:1px solid rgba(20,83,69,0.28);padding:4px 10px;border-radius:999px;margin-left:8px}
    h1{font-size:56px;letter-spacing:-0.035em;line-height:1.05;margin:0 0 18px;font-weight:700;color:#141917}
    .description{font-size:20px;line-height:1.55;color:#434d48;margin:0 0 28px}
    .trust{display:flex;gap:20px;font-size:13.5px;font-weight:600;color:#145345;padding-top:18px;border-top:1px solid rgba(20,25,23,0.12)}
    .stage{display:grid;grid-template-columns:396px 300px;gap:20px;align-items:center}
    .browser{background:#ffffff;border:1px solid rgba(20,25,23,0.2);border-radius:16px;overflow:hidden}
    .toolbar{height:38px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;background:#e9efec;border-bottom:1px solid rgba(20,25,23,0.1);font-size:12px;color:#434d48;font-weight:600}
    .pill{background:#145345;color:#ffffff;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700}
    .content{padding:14px}
    .video{position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:10px;border:1px solid rgba(20,25,23,0.1)}
    .video img{width:100%;height:100%;object-fit:cover;display:block}
    .bar{position:absolute;inset:auto 0 0 0;padding:18px 12px 9px;background:linear-gradient(transparent,rgba(14,18,17,0.86));color:#ffffff;font-size:12px;display:flex;justify-content:space-between;font-variant-numeric:tabular-nums}
    .video-title{font-size:14px;font-weight:700;margin:10px 2px 6px;color:#141917}
    .chips{display:flex;gap:6px;flex-wrap:wrap}
    .chip{font-size:11px;font-weight:600;color:#145345;background:#e5ece8;padding:3px 9px;border-radius:999px}
    .panel{background:#ffffff;border:1px solid rgba(20,25,23,0.22);border-radius:16px;overflow:hidden}
    .panel img{display:block;width:100%;height:auto}
  </style></head><body><main>
    <div class="grid">
      <div>
        <div class="brand"><img src="${logo}"><span>Intentional YT</span><span class="badge">v3.0.0 BETA</span></div>
        <h1>Keep the videos.<br>Lose the rabbit holes.</h1>
        <p class="description">Hide YouTube Shorts and algorithmic feeds, cap your home feed to 15 videos, and set a daily watch limit.</p>
        <div class="trust"><span>Free core forever</span><span>No account needed</span><span>Zero telemetry · youtube.com only</span></div>
      </div>
      <div class="stage">
        <div class="browser">
          <div class="toolbar"><span>youtube.com/watch</span><span class="pill">✓ Intentional YT ON</span></div>
          <div class="content">
            <div class="video"><img src="${lecture}"><div class="bar"><span>14:22 / 27:40</span><span>Autoplay off</span></div></div>
            <div class="video-title">Linear Algebra: Eigenvalues &amp; Eigenvectors</div>
            <div class="chips"><span class="chip">Shorts blocked</span><span class="chip">Up Next hidden</span></div>
          </div>
        </div>
        <div class="panel"><img src="${controls}"></div>
      </div>
    </div>
  </main></body></html>`)
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())) })
  const png = await sharp(await page.screenshot()).flatten({ background: '#f5f7f6' }).removeAlpha().png({ palette: false, compressionLevel: 9 }).toBuffer()
  const metadata = await sharp(png).metadata()
  assert.equal(metadata.width, 1400)
  assert.equal(metadata.height, 560)
  assert.equal(metadata.channels, 3)
  assert.equal(metadata.hasAlpha, false)
  assert.equal(png[24], 8)
  assert.equal(png[25], 2)
  const storeOutput = path.join(root, 'marketing/store-assets/marquee-1400x560.png')
  const publicOutput = path.join(root, 'public/screenshots/intentional_yt_marquee_1400x560.png')
  fs.mkdirSync(path.dirname(storeOutput), { recursive: true })
  fs.writeFileSync(storeOutput, png)
  fs.writeFileSync(publicOutput, png)
  console.log('Saved and verified: 1400 x 560, 24-bit RGB PNG, no alpha:', storeOutput, publicOutput)
} finally { await browser.close() }
