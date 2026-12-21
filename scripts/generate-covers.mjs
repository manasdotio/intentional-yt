import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  Timer, ListFilter, PictureInPicture, MessageSquareOff, TextSearch,
  ListVideo, MousePointer2, EyeOff, ListMusic, PanelsTopLeft
} from 'lucide-react'

const OUTPUT_DIR = path.join(process.cwd(), 'public', 'screenshots')

const PALETTES = {
  sage: {
    bg: '#eef3ef',
    wash: '#dfe9e2',
    orbit: 'rgba(69, 102, 83, 0.16)',
    ink: '#18261f',
    muted: '#4d6156',
    accent: '#456653',
    accentSoft: '#dce8df',
    border: '#cfdbd3'
  },
  warm: {
    bg: '#f6f2ea',
    wash: '#ece4d4',
    orbit: 'rgba(130, 102, 62, 0.16)',
    ink: '#241f18',
    muted: '#61574a',
    accent: '#8a6538',
    accentSoft: '#ede3d2',
    border: '#ddd4c4'
  },
  slate: {
    bg: '#eef2f6',
    wash: '#dfe7f0',
    orbit: 'rgba(37, 99, 235, 0.14)',
    ink: '#16202e',
    muted: '#4b5b70',
    accent: '#2563eb',
    accentSoft: '#dbeafe',
    border: '#cfd9e5'
  }
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Clean vector illustrations for the right-side card (no emojis, no dense text). */
function renderVisual(kind, p) {
  const card = (inner) => `
    <g transform="translate(650, 96)">
      <rect x="6" y="12" width="470" height="438" rx="22" fill="rgba(24, 38, 31, 0.06)"/>
      <rect x="0" y="0" width="470" height="438" rx="22" fill="#ffffff" stroke="${p.border}" stroke-width="1.5"/>
      ${inner}
    </g>
  `

  if (kind.icon) {
    const icon = renderToStaticMarkup(createElement(kind.icon, { size: 88, color: p.accent, strokeWidth: 1.5 }))
    return card(`
      <circle cx="235" cy="110" r="76" fill="${p.accentSoft}"/>
      <g transform="translate(191,66)">${icon}</g>
      <g font-family="Segoe UI, Arial, sans-serif">
        <text x="235" y="231" text-anchor="middle" font-size="24" font-weight="700" fill="${p.ink}">${esc(kind.heading)}</text>
        ${kind.rows.map(([label, value], i) => `
          <g transform="translate(30, ${260 + i*77})">
            <rect width="410" height="64" rx="14" fill="${i === 0 ? p.bg : p.accentSoft}" stroke="${p.border}"/>
            <text x="18" y="40" font-size="19" fill="${p.ink}">${esc(label)}</text>
            <text x="390" y="40" font-size="19" font-weight="700" text-anchor="end" fill="${p.accent}">${esc(value)}</text>
          </g>
        `).join('')}
      </g>
    `)
  }

  switch (kind) {
    case 'compare3':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">FEATURE CHECK</text>
        <g transform="translate(32, 76)">
          <rect width="406" height="86" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
          <circle cx="38" cy="43" r="16" fill="${p.accent}"/>
          <path d="M31 43l5 5 10-10" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="72" y="38" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="${p.ink}">Intentional YT</text>
          <text x="72" y="63" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">15-video cap · Daily limits · PIN lock</text>
        </g>
        <g transform="translate(32, 180)">
          <rect width="406" height="86" rx="14" fill="#f8faf9" stroke="${p.border}"/>
          <circle cx="38" cy="43" r="16" fill="#e2e8f0"/>
          <rect x="30" y="41" width="16" height="4" rx="2" fill="#64748b"/>
          <text x="72" y="38" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="19" font-weight="600" fill="${p.ink}">Unhook</text>
          <text x="72" y="63" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">Feed toggles only · No timers</text>
        </g>
        <g transform="translate(32, 284)">
          <rect width="406" height="86" rx="14" fill="#f8faf9" stroke="${p.border}"/>
          <circle cx="38" cy="43" r="16" fill="#e2e8f0"/>
          <rect x="30" y="41" width="16" height="4" rx="2" fill="#64748b"/>
          <text x="72" y="38" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="19" font-weight="600" fill="${p.ink}">UnTrap</text>
          <text x="72" y="63" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">200+ toggles · Paid PRO tier</text>
        </g>
      `)

    case 'alternatives':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">WHAT UNHOOK MISSES</text>
        ${[
          ['15-video homepage cap', 'Stop scroll without blanking'],
          ['Daily watch-time limit', 'Auto-pause when time ends'],
          ['Channel &amp; keyword filters', 'Works in search &amp; guest mode'],
          ['PIN + cooldown lock', 'No 2-click impulsive bypass']
        ].map(([t, sub], idx) => `
          <g transform="translate(32, ${78 + idx * 84})">
            <rect width="406" height="68" rx="12" fill="${idx === 0 ? p.accentSoft : '#f8faf9'}" stroke="${p.border}"/>
            <circle cx="32" cy="34" r="13" fill="${p.accent}"/>
            <path d="M26 34l4 4 8-8" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <text x="60" y="31" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${p.ink}">${t}</text>
            <text x="60" y="51" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" fill="${p.muted}">${sub}</text>
          </g>
        `).join('')}
      `)

    case 'surfaces':
      return card(`
        <rect x="28" y="28" width="414" height="38" rx="10" fill="#f3f6f4" stroke="${p.border}"/>
        <circle cx="48" cy="47" r="5" fill="#d97777"/>
        <circle cx="64" cy="47" r="5" fill="#d9b877"/>
        <circle cx="80" cy="47" r="5" fill="#7fb58e"/>
        <text x="235" y="52" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" font-weight="600" fill="${p.muted}" text-anchor="middle">youtube.com · 12 mapped surfaces</text>
        <rect x="28" y="84" width="76" height="320" rx="10" fill="${p.accentSoft}" stroke="${p.border}" stroke-dasharray="4 4"/>
        <text x="66" y="246" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${p.accent}" text-anchor="middle">NAV</text>
        <rect x="120" y="84" width="212" height="148" rx="12" fill="#f3f6f4" stroke="${p.border}"/>
        <polygon points="216,142 216,174 244,158" fill="${p.accent}"/>
        <rect x="120" y="248" width="212" height="156" rx="12" fill="${p.accentSoft}" stroke="${p.border}" stroke-dasharray="4 4"/>
        <text x="226" y="330" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${p.accent}" text-anchor="middle">SHORTS + COMMENTS</text>
        <rect x="348" y="84" width="94" height="320" rx="10" fill="${p.accentSoft}" stroke="${p.border}" stroke-dasharray="4 4"/>
        <text x="395" y="246" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${p.accent}" text-anchor="middle">UP NEXT</text>
      `)

    case 'privacy':
      return card(`
        <g transform="translate(175, 48)">
          <path d="M60 8 L108 26 V64 C108 98 60 120 60 120 C60 120 12 98 12 64 V26 Z" fill="${p.accentSoft}" stroke="${p.accent}" stroke-width="3"/>
          <path d="M42 62 l12 12 26-28" fill="none" stroke="${p.accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <text x="235" y="205" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="24" font-weight="800" fill="${p.ink}" text-anchor="middle">0% Telemetry</text>
        <text x="235" y="232" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" fill="${p.muted}" text-anchor="middle">Auditable code · Local browser storage</text>
        <g transform="translate(36, 266)">
          <rect width="398" height="58" rx="12" fill="#f8faf9" stroke="${p.border}"/>
          <text x="20" y="35" font-family="Consolas, monospace" font-size="14" font-weight="600" fill="${p.ink}">manifest.json · minimal permissions</text>
        </g>
        <g transform="translate(36, 338)">
          <rect width="398" height="58" rx="12" fill="#f8faf9" stroke="${p.border}"/>
          <text x="20" y="35" font-family="Consolas, monospace" font-size="14" font-weight="600" fill="${p.ink}">Network tab · 0 tracking beacons</text>
        </g>
      `)

    case 'unified':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">1 EXTENSION INSTEAD OF 2</text>
        <rect x="32" y="76" width="190" height="80" rx="12" fill="#f8faf9" stroke="${p.border}"/>
        <text x="127" y="112" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${p.muted}" text-anchor="middle">Player Tweaks</text>
        <text x="127" y="135" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" fill="${p.muted}" text-anchor="middle">Observer A</text>
        <rect x="248" y="76" width="190" height="80" rx="12" fill="#f8faf9" stroke="${p.border}"/>
        <text x="343" y="112" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${p.muted}" text-anchor="middle">Feed Blocker</text>
        <text x="343" y="135" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" fill="${p.muted}" text-anchor="middle">Observer B</text>
        <path d="M235 172 v32 m-10 -10 l10 10 10-10" fill="none" stroke="${p.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="32" y="220" width="406" height="176" rx="16" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.4"/>
        <text x="235" y="272" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="22" font-weight="800" fill="${p.ink}" text-anchor="middle">Single Zero-Flash Engine</text>
        <text x="235" y="308" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" fill="${p.muted}" text-anchor="middle">Expanded Player + Shorts &amp; Feed Blocking</text>
        <text x="235" y="340" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" fill="${p.muted}" text-anchor="middle">+ Daily Watch Limits &amp; Focus Lock</text>
      `)

    case 'thumbnails':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">ON-DEVICE SWAP</text>
        <rect x="32" y="74" width="406" height="140" rx="14" fill="#fdf2f2" stroke="#e5b9b9"/>
        <rect x="52" y="96" width="128" height="94" rx="8" fill="#f5d5d5"/>
        <text x="116" y="150" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="22" font-weight="800" fill="#991b1b" text-anchor="middle">!!!</text>
        <text x="200" y="128" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="#7f1d1d">Custom Clickbait Art</text>
        <text x="200" y="156" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="#991b1b">hqdefault.jpg · Loud bait</text>
        <rect x="32" y="242" width="406" height="154" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.4"/>
        <rect x="52" y="266" width="128" height="106" rx="8" fill="#ffffff" stroke="${p.border}"/>
        <polygon points="104,304 104,334 130,319" fill="${p.accent}"/>
        <text x="200" y="305" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="${p.ink}">Neutral Video Frame</text>
        <text x="200" y="333" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">hq2.jpg · Midpoint snapshot</text>
        <text x="200" y="357" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" font-weight="600" fill="${p.accent}">Zero external API calls</text>
      `)

    case 'searchfilter':
      return card(`
        <rect x="32" y="34" width="406" height="46" rx="23" fill="#f3f6f4" stroke="${p.border}"/>
        <circle cx="62" cy="57" r="9" fill="none" stroke="${p.muted}" stroke-width="2"/>
        <line x1="69" y1="64" x2="75" y2="70" stroke="${p.muted}" stroke-width="2" stroke-linecap="round"/>
        <text x="90" y="62" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" fill="${p.ink}">rust tutorial</text>
        <rect x="32" y="106" width="406" height="90" rx="14" fill="#fdf2f2" stroke="#e5b9b9" stroke-dasharray="5 5"/>
        <text x="54" y="144" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="#991b1b">Blocked channel hidden</text>
        <text x="54" y="170" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="#7f1d1d">@clickbait-farm removed from search</text>
        <rect x="32" y="216" width="406" height="180" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
        <rect x="54" y="242" width="128" height="84" rx="10" fill="#ffffff" stroke="${p.border}"/>
        <polygon points="110,270 110,298 134,284" fill="${p.accent}"/>
        <text x="202" y="274" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="${p.ink}">Clean Tutorial Result</text>
        <text x="202" y="302" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">Stays visible at the top</text>
        <text x="54" y="366" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="600" fill="${p.accent}">Matches @handles locally in browser</text>
      `)

    case 'guest':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">GUEST &amp; PRIVATE WINDOWS</text>
        <rect x="32" y="76" width="406" height="104" rx="14" fill="#f8faf9" stroke="${p.border}"/>
        <text x="56" y="118" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="${p.ink}">Signed out · No Google account</text>
        <text x="56" y="146" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">YouTube hides "Don't recommend channel"</text>
        <rect x="32" y="202" width="406" height="194" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.4"/>
        <circle cx="72" cy="250" r="18" fill="${p.accent}"/>
        <path d="M64 250l5 5 11-11" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="106" y="246" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="${p.ink}">Local Storage Blocklist</text>
        <text x="106" y="270" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">Saved in browser.storage.local</text>
        <rect x="56" y="304" width="166" height="44" rx="10" fill="#ffffff" stroke="${p.border}"/>
        <text x="139" y="331" font-family="Consolas, monospace" font-size="14" fill="${p.ink}" text-anchor="middle">@channel ×</text>
        <rect x="238" y="304" width="176" height="44" rx="10" fill="#ffffff" stroke="${p.border}"/>
        <text x="326" y="331" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="600" fill="${p.accent}" text-anchor="middle">Incognito ready</text>
      `)

    case 'schedule':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">SCHEDULED FOCUS</text>
        <rect x="32" y="78" width="406" height="132" rx="16" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
        <text x="58" y="122" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="18" font-weight="700" fill="${p.ink}">Work &amp; Study Hours</text>
        <text x="58" y="160" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="32" font-weight="800" fill="${p.accent}">09:00 – 17:00</text>
        <text x="58" y="190" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">Monday through Friday · Local clock</text>
        <g transform="translate(32, 238)">
          ${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => `
            <rect x="${i * 59}" y="0" width="50" height="50" rx="12" fill="${i < 5 ? p.accent : '#f3f6f4'}" stroke="${p.border}"/>
            <text x="${i * 59 + 25}" y="31" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${i < 5 ? '#ffffff' : p.muted}" text-anchor="middle">${d}</text>
          `).join('')}
        </g>
        <rect x="32" y="316" width="406" height="74" rx="14" fill="#f8faf9" stroke="${p.border}"/>
        <text x="56" y="359" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" font-weight="600" fill="${p.ink}">Block YouTube or Force All Protections</text>
      `)

    case 'hideshorts':
      return card(`
        <rect x="28" y="28" width="414" height="44" rx="22" fill="#f3f6f4" stroke="${p.border}"/>
        <text x="56" y="55" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" fill="${p.muted}">Search YouTube intentionally...</text>
        <g transform="translate(28, 96)">
          <rect width="414" height="68" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
          <circle cx="34" cy="34" r="14" fill="${p.accent}"/>
          <path d="M27 34l5 5 9-9" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="64" y="40" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="${p.ink}">Home Feed Hidden</text>
        </g>
        <g transform="translate(28, 180)">
          <rect width="414" height="68" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
          <circle cx="34" cy="34" r="14" fill="${p.accent}"/>
          <path d="M27 34l5 5 9-9" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="64" y="40" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="${p.ink}">Shorts Shelves Hidden</text>
        </g>
        <g transform="translate(28, 264)">
          <rect width="414" height="68" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
          <circle cx="34" cy="34" r="14" fill="${p.accent}"/>
          <path d="M27 34l5 5 9-9" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="64" y="40" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="${p.ink}">Up Next Sidebar Hidden</text>
        </g>
        <text x="235" y="382" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" font-weight="600" fill="${p.muted}" text-anchor="middle">Search &amp; Subscriptions stay intact</text>
      `)

    case 'keywords':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">KEYWORD BLOCKLIST</text>
        <g transform="translate(32, 78)">
          <rect width="190" height="46" rx="10" fill="${p.accentSoft}" stroke="${p.border}"/>
          <text x="95" y="29" font-family="Consolas, monospace" font-size="15" font-weight="600" fill="${p.ink}" text-anchor="middle">season finale ×</text>
          <rect x="206" width="150" height="46" rx="10" fill="${p.accentSoft}" stroke="${p.border}"/>
          <text x="281" y="29" font-family="Consolas, monospace" font-size="15" font-weight="600" fill="${p.ink}" text-anchor="middle">spoiler ×</text>
        </g>
        <g transform="translate(32, 140)">
          <rect width="160" height="46" rx="10" fill="${p.accentSoft}" stroke="${p.border}"/>
          <text x="80" y="29" font-family="Consolas, monospace" font-size="15" font-weight="600" fill="${p.ink}" text-anchor="middle">reaction ×</text>
          <rect x="176" width="180" height="46" rx="10" fill="${p.accentSoft}" stroke="${p.border}"/>
          <text x="266" y="29" font-family="Consolas, monospace" font-size="15" font-weight="600" fill="${p.ink}" text-anchor="middle">exposed ×</text>
        </g>
        <rect x="32" y="220" width="406" height="170" rx="16" fill="#f8faf9" stroke="${p.border}"/>
        <text x="58" y="266" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="${p.ink}">Case-insensitive title matching</text>
        <text x="58" y="298" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">Short words (&lt;=3 chars) match word boundaries</text>
        <text x="58" y="330" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">Hides cards in Home, Search &amp; Watch sidebar</text>
      `)

    case 'cap15':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">NEWSPAPER MODE</text>
        <g transform="translate(32, 74)">
          ${[0, 1, 2, 3, 4, 5].map(i => {
            const col = i % 3
            const row = Math.floor(i / 3)
            return `<rect x="${col * 140}" y="${row * 96}" width="126" height="82" rx="10" fill="#f3f6f4" stroke="${p.border}"/>
                    <rect x="${col * 140 + 12}" y="${row * 96 + 56}" width="84" height="8" rx="4" fill="${p.border}"/>`
          }).join('')}
        </g>
        <rect x="32" y="286" width="406" height="106" rx="16" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.4"/>
        <text x="235" y="332" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="20" font-weight="800" fill="${p.ink}" text-anchor="middle">15 / 15 Videos Shown</text>
        <text x="235" y="362" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="600" fill="${p.accent}" text-anchor="middle">You're all caught up · Infinite scroll stopped</text>
      `)

    case 'focuslock':
      return card(`
        <g transform="translate(185, 52)">
          <rect x="18" y="44" width="64" height="52" rx="12" fill="${p.accent}"/>
          <path d="M32 44 V30 A18 18 0 0 1 68 30 V44" fill="none" stroke="${p.accent}" stroke-width="7" stroke-linecap="round"/>
          <circle cx="50" cy="70" r="6" fill="#ffffff"/>
        </g>
        <text x="235" y="190" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="22" font-weight="800" fill="${p.ink}" text-anchor="middle">PIN + Cooldown Active</text>
        <g transform="translate(115, 218)">
          ${[0, 1, 2, 3].map(i => `
            <rect x="${i * 62}" y="0" width="52" height="56" rx="12" fill="#f8faf9" stroke="${p.border}"/>
            <circle cx="${i * 62 + 26}" cy="28" r="6" fill="${p.ink}"/>
          `).join('')}
        </g>
        <rect x="52" y="308" width="366" height="76" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
        <text x="235" y="352" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="${p.accent}" text-anchor="middle">Unlocks in 10:00 · Cancel anytime</text>
      `)

    case 'timelimit':
      return card(`
        <g transform="translate(145, 42)">
          <circle cx="90" cy="90" r="76" fill="none" stroke="${p.accentSoft}" stroke-width="14"/>
          <circle cx="90" cy="90" r="76" fill="none" stroke="${p.accent}" stroke-width="14" stroke-dasharray="360 480" stroke-linecap="round" transform="rotate(-90 90 90)"/>
          <text x="90" y="92" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="40" font-weight="800" fill="${p.ink}" text-anchor="middle">45m</text>
          <text x="90" y="118" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${p.muted}" text-anchor="middle">DAILY LIMIT</text>
        </g>
        <rect x="42" y="256" width="386" height="62" rx="14" fill="${p.accentSoft}" stroke="${p.border}"/>
        <text x="235" y="293" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${p.ink}" text-anchor="middle">Playback pauses when budget ends</text>
        <rect x="42" y="332" width="386" height="62" rx="14" fill="#f8faf9" stroke="${p.border}"/>
        <text x="235" y="369" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" fill="${p.muted}" text-anchor="middle">Counts active video playback only</text>
      `)

    case 'study':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">STUDY WORKSPACE</text>
        <rect x="32" y="76" width="256" height="174" rx="14" fill="#eef3ef" stroke="${p.border}"/>
        <polygon points="146,144 146,184 180,164" fill="${p.accent}"/>
        <rect x="304" y="76" width="134" height="174" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
        <text x="371" y="116" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.ink}" text-anchor="middle">Course</text>
        <text x="371" y="138" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.ink}" text-anchor="middle">Playlist</text>
        <rect x="322" y="162" width="98" height="12" rx="6" fill="#ffffff"/>
        <rect x="322" y="186" width="98" height="12" rx="6" fill="#ffffff"/>
        <rect x="322" y="210" width="98" height="12" rx="6" fill="#ffffff"/>
        <rect x="32" y="276" width="406" height="114" rx="14" fill="#f8faf9" stroke="${p.border}"/>
        <text x="56" y="320" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${p.ink}">Lectures &amp; playlists stay open</text>
        <text x="56" y="352" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" fill="${p.muted}">Home feed, Shorts &amp; Up Next stay hidden</text>
      `)

    case 'allowlist':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">ALLOWLIST MODE</text>
        ${['@3blue1brown', '@mitocw', '@khanacademy'].map((ch, idx) => `
          <g transform="translate(32, ${78 + idx * 78})">
            <rect width="406" height="62" rx="12" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
            <circle cx="34" cy="31" r="13" fill="${p.accent}"/>
            <path d="M28 31l4 4 8-8" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <text x="64" y="37" font-family="Consolas, monospace" font-size="17" font-weight="700" fill="${p.ink}">${ch}</text>
            <text x="380" y="36" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${p.accent}" text-anchor="end">ALLOWED</text>
          </g>
        `).join('')}
        <rect x="32" y="324" width="406" height="68" rx="12" fill="#f8faf9" stroke="${p.border}"/>
        <text x="235" y="364" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" font-weight="600" fill="${p.muted}" text-anchor="middle">All other channels hidden or dimmed</text>
      `)

    case 'dramapack':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">CURATED BLOCKLIST PACK</text>
        <text x="32" y="106" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="44" font-weight="800" fill="${p.ink}">75+ Channels</text>
        <text x="32" y="138" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" fill="${p.muted}">Commentary, reaction clips &amp; content mills</text>
        <g transform="translate(32, 174)">
          <rect width="194" height="44" rx="10" fill="#fdf2f2" stroke="#e5b9b9"/>
          <text x="97" y="28" font-family="Consolas, monospace" font-size="14" fill="#991b1b" text-anchor="middle">@DramaAlert</text>
          <rect x="210" width="196" height="44" rx="10" fill="#fdf2f2" stroke="#e5b9b9"/>
          <text x="308" y="28" font-family="Consolas, monospace" font-size="14" fill="#991b1b" text-anchor="middle">@WatchMojo</text>
          <rect y="58" width="194" height="44" rx="10" fill="#fdf2f2" stroke="#e5b9b9"/>
          <text x="97" y="86" font-family="Consolas, monospace" font-size="14" fill="#991b1b" text-anchor="middle">@5MinuteCrafts</text>
          <rect x="210" y="58" width="196" height="44" rx="10" fill="#fdf2f2" stroke="#e5b9b9"/>
          <text x="308" y="86" font-family="Consolas, monospace" font-size="14" fill="#991b1b" text-anchor="middle">@SunnyV2</text>
        </g>
        <rect x="32" y="318" width="406" height="72" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
        <text x="235" y="360" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${p.accent}" text-anchor="middle">1-Click Setup Code + Plain Text Export</text>
      `)

    case 'calculator':
      return card(`
        <text x="32" y="48" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="${p.muted}" letter-spacing="1.2">ANNUAL SCREEN-TIME AUDIT</text>
        <text x="32" y="114" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="48" font-weight="800" fill="${p.ink}">356 Hours</text>
        <text x="32" y="146" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="16" fill="${p.muted}">Lost per year to algorithmic recommendations</text>
        <rect x="32" y="184" width="192" height="114" rx="14" fill="#f8faf9" stroke="${p.border}"/>
        <text x="52" y="222" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${p.muted}">BOOKS UNREAD</text>
        <text x="52" y="268" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="32" font-weight="800" fill="${p.ink}">71</text>
        <rect x="246" y="184" width="192" height="114" rx="14" fill="${p.accentSoft}" stroke="${p.accent}" stroke-opacity="0.35"/>
        <text x="266" y="222" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${p.accent}">RECLAIMED / YR</text>
        <text x="266" y="268" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="32" font-weight="800" fill="${p.accent}">+395 hrs</text>
        <text x="235" y="362" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="15" font-weight="600" fill="${p.muted}" text-anchor="middle">Interactive calculator + shareable PNG card</text>
      `)

    default:
      return ''
  }
}

function renderCoverSvg({ eyebrow, titleLine1, titleLine2, subtitle, palette, kind }) {
  const p = PALETTES[palette]
  return `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${p.bg}"/>
  <circle cx="1010" cy="140" r="340" fill="${p.wash}" opacity="0.85"/>
  <circle cx="220" cy="590" r="280" fill="${p.wash}" opacity="0.65"/>
  <ellipse cx="900" cy="315" rx="370" ry="260" fill="none" stroke="${p.orbit}" stroke-width="1.5" transform="rotate(-10 900 315)"/>

  <g transform="translate(68, 86)">
    <rect x="0" y="0" width="220" height="36" rx="18" fill="${p.accentSoft}" stroke="${p.border}"/>
    <circle cx="20" cy="18" r="5" fill="${p.accent}"/>
    <text x="36" y="23" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12.5" font-weight="700" fill="${p.accent}" letter-spacing="1.2">${esc(eyebrow)}</text>

    <text x="0" y="138" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="50" font-weight="800" fill="${p.ink}" letter-spacing="-1.4">${esc(titleLine1)}</text>
    <text x="0" y="200" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="48" font-weight="400" fill="${p.accent}" letter-spacing="-0.8">${esc(titleLine2)}</text>

    <text x="0" y="274" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="20" font-weight="400" fill="${p.muted}">${esc(subtitle)}</text>
  </g>

  <g transform="translate(68, 536)">
    <circle cx="16" cy="16" r="14" fill="${p.ink}"/>
    <polygon points="12,10 12,22 23,16" fill="#ffffff"/>
    <text x="42" y="22" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="18" font-weight="700" fill="${p.ink}">Intentional YT</text>
    <text x="182" y="22" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" fill="${p.muted}">· 100% local · Zero telemetry</text>
  </g>

  ${renderVisual(kind, p)}
</svg>`
}

function guide(file, palette, titleLine1, titleLine2, subtitle, icon, heading, ...rows) {
  return {
    file: `cover-${file}.png`, palette, eyebrow: 'YouTube on desktop',
    titleLine1, titleLine2, subtitle, kind: { icon, heading, rows }
  }
}

const COVERS = [
  guide('watch-time', 'slate', 'YouTube watch time', 'on your computer', 'What counts while you play, pause or skip?', Timer,
    'Playback at double speed', ['Video length', '20 min'], ['Time spent watching', '10 min']),
  guide('search-rows', 'sage', 'Remove “People', 'also watched”', 'Keep the results you searched for.', ListFilter,
    'A search for a bike repair', ['Extra rows', 'Hidden'], ['Individual results', 'Visible']),
  guide('end-screens', 'warm', 'Hide YouTube', 'end screens', 'See the last few seconds of a tutorial.', PictureInPicture,
    'Two ways to hide cards', ['Current video', 'Hide button'], ['Across videos', 'Extension']),
  guide('viewer-comments', 'slate', 'Hide comments', 'as a viewer', 'Keep the links in the description.', MessageSquareOff,
    'Watching a lecture', ['Comment thread', 'Hidden'], ['Description', 'Visible']),
  guide('ai-videos', 'warm', 'Reduce AI slop', 'on YouTube', 'Try a short list of phrases before a full pack.', TextSearch,
    'Filtering “reddit stories”', ['Reddit stories to fall asleep to', 'Hidden'], ['Reddit story time', 'Visible']),
  guide('autoplay-off', 'sage', 'Autoplay is off.', 'Why did it play?', 'Find out what queued the next video.', ListVideo,
    'Check the watch link', ['Video ID', 'v='], ['Playlist ID', 'list=']),
  guide('hover-previews', 'slate', 'Stop YouTube', 'hover previews', 'Why thumbnails still move on desktop.', MousePointer2,
    'Two kinds of motion', ['Inline player', 'Full playback'], ['Short preview', '3 seconds']),
  guide('avoid-spoilers', 'sage', 'Avoid spoilers', 'on YouTube', 'Save the replay before the match starts.', EyeOff,
    'Until you catch up', ['Thumbnails', 'Hidden'], ['Saved video link', 'Available']),
  guide('mixes', 'warm', 'Hide YouTube Mixes', 'and keep your playlists', 'Play the song you came for.', ListMusic,
    'Playlist settings', ['Hide mix playlists', 'On'], ['Hide playlist panel', 'Off']),
  guide('subscription-shorts', 'slate', 'Hide Shorts in', 'Subscriptions', 'Keep watching the channels you follow.', PanelsTopLeft,
    'Two uploads, one channel', ['Short', 'Hidden'], ['Regular upload', 'Visible']),
  { file: 'cover-unhook-alternatives.png', palette: 'sage', eyebrow: 'COMPARISON', titleLine1: '7 Unhook', titleLine2: 'Alternatives (2026)', subtitle: 'Timers, 15-video caps & local filters compared.', kind: 'alternatives' },
  { file: 'cover-untrap-alternatives.png', palette: 'warm', eyebrow: 'COMPARISON', titleLine1: '7 UnTrap', titleLine2: 'Alternatives (2026)', subtitle: 'Skip subscription paywalls for CSS toggles.', kind: 'alternatives' },
  { file: 'cover-vs-site-blockers.png', palette: 'slate', eyebrow: 'COMPARISON', titleLine1: 'Surface vs.', titleLine2: 'Whole-Site Blockers', subtitle: 'StayFocusd, Freedom & LeechBlock vs Intentional YT.', kind: 'compare3' },
  { file: 'cover-vs-ublock-filters.png', palette: 'sage', eyebrow: 'COMPARISON', titleLine1: 'Dedicated Blocker vs.', titleLine2: 'uBlock Filters', subtitle: 'Keep uBlock for ads; timers & presets for focus.', kind: 'unified' },
  { file: 'cover-vs-dftube-improvedtube.png', palette: 'slate', eyebrow: 'COMPARISON', titleLine1: 'DF Tube &', titleLine2: 'ImprovedTube (2026)', subtitle: 'MV3 support, customization & daily watch limits.', kind: 'compare3' },
  { file: 'cover-vs-youtube-timers.png', palette: 'warm', eyebrow: 'COMPARISON', titleLine1: 'Native Reminders vs.', titleLine2: 'Enforced Limits', subtitle: 'Why soft "Take a break" alerts fail on desktop.', kind: 'timelimit' },
  { file: 'cover-student-extensions.png', palette: 'sage', eyebrow: 'STUDENT STACK', titleLine1: 'Best YouTube Tools', titleLine2: 'For Studying (2026)', subtitle: 'Allowlists, lecture schedules & zero Shorts.', kind: 'study' },
  { file: 'cover-surfaces-audit.png', palette: 'slate', eyebrow: 'SURFACE AUDIT', titleLine1: '12 YouTube Traps', titleLine2: 'Mapped on Desktop', subtitle: 'Every Shorts & recommendation slot audited.', kind: 'surfaces' },
  { file: 'og-intentional-yt-vs-unhook-vs-untrap.png', palette: 'sage', eyebrow: 'COMPARISON', titleLine1: 'Intentional YT vs', titleLine2: 'Unhook & UnTrap', subtitle: 'Time limits, pricing & local privacy side by side.', kind: 'compare3' },
  { file: 'og-open-source-privacy-extensions.png', palette: 'sage', eyebrow: 'PRIVACY LEDGER', titleLine1: '8 YouTube Tools', titleLine2: 'Checked for Tracking', subtitle: 'Permissions, network calls & licenses audited.', kind: 'privacy' },
  { file: 'og-enhancer-plus-unhook.png', palette: 'slate', eyebrow: 'EXTENSION STACK', titleLine1: 'One Lightweight', titleLine2: 'YouTube Extension', subtitle: 'Wide player + feed blocking without lag.', kind: 'unified' },
  { file: 'og-neutral-thumbnails-declickbait.png', palette: 'warm', eyebrow: 'DECLICKBAIT', titleLine1: 'Replace Clickbait', titleLine2: 'With Real Frames', subtitle: 'On-device thumbnail swaps with zero API calls.', kind: 'thumbnails' },
  { file: 'og-block-search-channels.png', palette: 'warm', eyebrow: 'SEARCH FILTERS', titleLine1: 'Hide Channels', titleLine2: 'In Search Results', subtitle: 'Local @handle blocklists that work everywhere.', kind: 'searchfilter' },
  { file: 'og-block-channels-guest.png', palette: 'slate', eyebrow: 'GUEST MODE', titleLine1: 'Block Channels', titleLine2: 'Without Signing In', subtitle: 'Works logged out and in private windows.', kind: 'guest' },
  { file: 'cover-work-hours-schedule.png', palette: 'sage', eyebrow: 'SCHEDULES', titleLine1: 'Block YouTube', titleLine2: 'During Work Hours', subtitle: 'Weekday focus rules on your local clock.', kind: 'schedule' },
  { file: 'cover-hide-shorts.png', palette: 'sage', eyebrow: 'SHORTS & FEEDS', titleLine1: 'Hide Shorts &', titleLine2: 'Recommendations', subtitle: 'Keep search and subscriptions usable.', kind: 'hideshorts' },
  { file: 'cover-keyword-filters.png', palette: 'warm', eyebrow: 'KEYWORD FILTERS', titleLine1: 'Filter Videos', titleLine2: 'By Title Keyword', subtitle: 'Skip spoilers and clickbait automatically.', kind: 'keywords' },
  { file: 'cover-15-video-cap.png', palette: 'sage', eyebrow: 'ANTI-DOOMSCROLL', titleLine1: 'Cap Home Feed', titleLine2: 'To 15 Videos', subtitle: 'Check uploads with a built-in finish line.', kind: 'cap15' },
  { file: 'cover-focus-lock.png', palette: 'slate', eyebrow: 'FOCUS LOCK', titleLine1: 'PIN + Cooldown', titleLine2: 'For Your Rules', subtitle: 'Stop two-click impulsive unlocks.', kind: 'focuslock' },
  { file: 'cover-daily-time-limit.png', palette: 'warm', eyebrow: 'DAILY LIMITS', titleLine1: 'Set a Daily', titleLine2: 'YouTube Budget', subtitle: 'Auto-pause playback when your limit ends.', kind: 'timelimit' },
  { file: 'cover-study-setup.png', palette: 'sage', eyebrow: 'STUDY SETUP', titleLine1: 'Study on YouTube', titleLine2: 'Without Rabbit Holes', subtitle: 'Keep lectures and playlists, hide distractions.', kind: 'study' },
  { file: 'cover-allowlist-mode.png', palette: 'sage', eyebrow: 'ALLOWLIST MODE', titleLine1: 'Whitelist Trusted', titleLine2: 'Channels Only', subtitle: 'Block or dim algorithmic noise by default.', kind: 'allowlist' },
  { file: 'og-tools-drama-blocklist.png', palette: 'warm', eyebrow: 'TOOLKIT PACK', titleLine1: '75+ Drama', titleLine2: 'Channels Blocked', subtitle: '1-click purge for commentary & content mills.', kind: 'dramapack' },
  { file: 'og-tools-clickbait-keywords.png', palette: 'warm', eyebrow: 'TOOLKIT PACK', titleLine1: '60+ Clickbait', titleLine2: 'Keywords Filtered', subtitle: 'Strip ALL-CAPS hooks & manufactured drama.', kind: 'keywords' },
  { file: 'og-tools-study-allowlist.png', palette: 'sage', eyebrow: 'TOOLKIT PACK', titleLine1: '90+ Study & STEM', titleLine2: 'Allowlist Channels', subtitle: 'CS, math & university lectures only.', kind: 'allowlist' },
  { file: 'og-tools-screentime-calculator.png', palette: 'slate', eyebrow: 'CALCULATOR', titleLine1: 'Audit Your', titleLine2: 'YouTube Hours', subtitle: 'See annual rabbit-hole time & recovery.', kind: 'calculator' }
]

async function run() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  const files = process.argv.slice(2)
  for (const item of COVERS) {
    if (files.length && !files.includes(item.file)) continue
    const svg = renderCoverSvg(item)
    const outPath = path.join(OUTPUT_DIR, item.file)
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outPath)
    console.log('Generated:', item.file)
  }
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
