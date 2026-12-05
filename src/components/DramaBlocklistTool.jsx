'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import { Check, Copy, Download, ExternalLink, Search, X } from 'lucide-react'
import { CURATED_PACKS } from '../data/curatedPacks'

const DRAMA_CATEGORIES = [
  { id: 'all', label: 'All Channels (80)' },
  { id: 'commentary', label: 'Commentary & Gossip' },
  { id: 'streamers', label: 'Streamer Ragebait' },
  { id: 'mills', label: 'Content Mills & Farms' },
  { id: 'pranks', label: 'Manufactured Pranks' },
  { id: 'kids', label: 'Algorithmic Kids Farms' }
]

const CHANNEL_DETAILS = [
  { handle: '@DramaAlert', category: 'commentary', note: 'Sensational internet feud coverage' },
  { handle: '@Keemstar', category: 'commentary', note: 'Conflict and gossip aggregation' },
  { handle: '@TMZ', category: 'commentary', note: 'Celebrity tabloid paparazzi clips' },
  { handle: '@TheShadeRoom', category: 'commentary', note: 'Social media drama reports' },
  { handle: '@SpillSesh', category: 'commentary', note: 'Influencer controversy updates' },
  { handle: '@NickiSwift', category: 'commentary', note: 'Celebrity downfall retrospectives' },
  { handle: '@PerezHilton', category: 'commentary', note: 'Tabloid gossip commentary' },
  { handle: '@TeaSpill', category: 'commentary', note: 'Beauty community and creator drama' },
  { handle: '@PopCulture', category: 'commentary', note: 'Speculative Hollywood news' },
  { handle: '@GossipBae', category: 'commentary', note: 'Creator rumor channels' },
  { handle: '@ReactionTime', category: 'commentary', note: 'Low-effort reaction clips' },
  { handle: '@HollywoodLife', category: 'commentary', note: 'Celebrity rumors and gossip' },
  { handle: '@DefNoodles', category: 'commentary', note: 'Internet court and debate clips' },
  { handle: '@SloanBella', category: 'commentary', note: 'Celebrity speculation videos' },
  { handle: '@KiannaNaomi', category: 'commentary', note: 'Lifestyle controversy analysis' },
  { handle: '@SunnyV2', category: 'commentary', note: 'Creator downfall video essays' },
  { handle: '@Moon-Real', category: 'commentary', note: 'Dystopian doom essays' },
  { handle: '@InternetAnarchist', category: 'commentary', note: 'Sensational scandal deep-dives' },
  { handle: '@ApertureThinking', category: 'commentary', note: 'Existential crisis clickbait' },
  { handle: '@PatrickCc', category: 'commentary', note: 'Rap and influencer feud essays' },
  { handle: '@MagnatesMedia', category: 'commentary', note: 'Over-dramatized corporate bios' },
  { handle: '@MoreSidemen', category: 'commentary', note: 'Reaction highlights and banter' },
  { handle: '@BillionaireLifestyles', category: 'commentary', note: 'Wealth flex compilation reels' },
  { handle: '@IShowSpeed', category: 'streamers', note: 'High-decibel rage reactions' },
  { handle: '@SpeedLive', category: 'streamers', note: 'Stream scream cutdowns' },
  { handle: '@AdinLive', category: 'streamers', note: 'Controversial streamer interviews' },
  { handle: '@AdinRossHighlights', category: 'streamers', note: 'Stream drama compilations' },
  { handle: '@KaiCenat', category: 'streamers', note: 'High-stimulation stream shorts' },
  { handle: '@xQcOW', category: 'streamers', note: 'Rapid commentary and debate cuts' },
  { handle: '@Sssniperwolf', category: 'streamers', note: 'Uncredited TikTok reactions' },
  { handle: '@SSSniperWolfClips', category: 'streamers', note: 'Shorts clip reuploads' },
  { handle: '@Sneako', category: 'streamers', note: 'Provocative culture war commentary' },
  { handle: '@FreshandFit', category: 'streamers', note: 'Confrontational podcast debates' },
  { handle: '@Neon', category: 'streamers', note: 'IRL streamer argument clips' },
  { handle: '@HasanAbiClips', category: 'streamers', note: 'Heated political livestream cuts' },
  { handle: '@MizkifClips', category: 'streamers', note: 'Twitch interpersonal drama' },
  { handle: '@AsmongoldClips', category: 'streamers', note: 'Outrage farming stream clips' },
  { handle: '@ValkyraeClips', category: 'streamers', note: 'Creator gossip and stream highlights' },
  { handle: '@DharMann', category: 'pranks', note: 'Manufactured moral melodrama' },
  { handle: '@BrentRivera', category: 'pranks', note: 'Staged relational prank shorts' },
  { handle: '@BenAzelart', category: 'pranks', note: 'Extreme stunt challenge loops' },
  { handle: '@StokesTwins', category: 'pranks', note: 'Clickbait identical twin setups' },
  { handle: '@StevenHe', category: 'pranks', note: 'Repetitive emotional damage skits' },
  { handle: '@TsurikiShow', category: 'pranks', note: 'Sensory prank shorts' },
  { handle: '@SmilesFamily', category: 'pranks', note: 'Staged family argument sketches' },
  { handle: '@CollinsKey', category: 'pranks', note: 'Hyper-kinetic DIY challenges' },
  { handle: '@Airrack', category: 'pranks', note: 'Extreme retention-engineered stunts' },
  { handle: '@TopperGuild', category: 'pranks', note: 'Food wasting challenge shorts' },
  { handle: '@AlanChikinChow', category: 'pranks', note: 'High-speed character skit loops' },
  { handle: '@MrBeast2', category: 'pranks', note: 'Secondary retention test shorts' },
  { handle: '@BeastReacts', category: 'pranks', note: 'Reaction speedrun content' },
  { handle: '@ZackDFilms', category: 'mills', note: 'Uncanny 3D medical animation reels' },
  { handle: '@MasterGoo', category: 'mills', note: 'Sensory kinetic slime reels' },
  { handle: '@WatchMojo', category: 'mills', note: 'Repetitive top 10 list filler' },
  { handle: '@MsMojo', category: 'mills', note: 'Pop culture countdown lists' },
  { handle: '@DailyMail', category: 'mills', note: 'Sensational tabloid video feed' },
  { handle: '@TheSun', category: 'mills', note: 'Clickbait newspaper clips' },
  { handle: '@BuzzFeedVideo', category: 'mills', note: 'Low-information lifestyle tests' },
  { handle: '@TroomTroom', category: 'mills', note: 'Impractical life hack compilations' },
  { handle: '@5MinuteCrafts', category: 'mills', note: 'Algorithmic DIY content mill' },
  { handle: '@123GO', category: 'mills', note: 'Brightly colored school prank reels' },
  { handle: '@BrightSide', category: 'mills', note: 'Speculative curiosity listicles' },
  { handle: '@ActuallyHappen', category: 'mills', note: 'Manufactured animated stories' },
  { handle: '@Truly', category: 'mills', note: 'Sensational human curiosity stories' },
  { handle: '@BoredPanda', category: 'mills', note: 'Reddit post voiceover scrapes' },
  { handle: '@LADbibleTV', category: 'mills', note: 'Viral reupload clips' },
  { handle: '@UNILAD', category: 'mills', note: 'Viral social media cuts' },
  { handle: '@VT', category: 'mills', note: 'Social aggregation content mill' },
  { handle: '@JungleBeat', category: 'mills', note: 'Repetitive slapstick animation loops' },
  { handle: '@Wengie', category: 'mills', note: 'Slime and makeup DIY shorts' },
  { handle: '@CraftySlimeCreator', category: 'mills', note: 'Infinite kinetic slime reels' },
  { handle: '@LankyBox', category: 'kids', note: 'Over-stimulating scream gaming' },
  { handle: '@LankyBoxWorld', category: 'kids', note: 'Secondary hyperactive clip feed' },
  { handle: '@Cocomelon', category: 'kids', note: 'Hyper-stimulating nursery loop' },
  { handle: '@RyanWorld', category: 'kids', note: 'Toy unboxing consumerism reels' },
  { handle: '@VladandNiki', category: 'kids', note: 'Fast-cut toy advertisement videos' },
  { handle: '@DianaandRoma', category: 'kids', note: 'Repetitive toddler sketch loops' },
  { handle: '@KidsDianaShow', category: 'kids', note: 'Infinite loop sensory shorts' },
  { handle: '@LikeNastya', category: 'kids', note: 'Consumer lifestyle kid videos' },
  { handle: '@BabyBus', category: 'kids', note: 'Automated 2D preschool factory' }
]

export default function DramaBlocklistTool() {
  const [selectedCat, setSelectedCat] = useState('all')
  const [search, setSearch] = useState('')
  const [copiedHandles, setCopiedHandles] = useState(false)
  const [copiedSingle, setCopiedSingle] = useState(null)

  const dramaPack = CURATED_PACKS.find(p => p.id === 'brainrot-drama-purge') || CURATED_PACKS[0]

  const filteredChannels = useMemo(() => {
    return CHANNEL_DETAILS.filter(item => {
      const matchCat = selectedCat === 'all' || item.category === selectedCat
      const matchSearch = item.handle.toLowerCase().includes(search.toLowerCase()) ||
                          item.note.toLowerCase().includes(search.toLowerCase())
      return matchCat && matchSearch
    })
  }, [selectedCat, search])

  const handleCopyAll = async () => {
    try {
      const text = CHANNEL_DETAILS.map(c => c.handle).join('\n')
      await navigator.clipboard.writeText(text)
      setCopiedHandles(true)
      setTimeout(() => setCopiedHandles(false), 2500)
    } catch (_) {}
  }

  const handleCopySingle = async (handle) => {
    try {
      await navigator.clipboard.writeText(handle)
      setCopiedSingle(handle)
      setTimeout(() => setCopiedSingle(null), 1800)
    } catch (_) {}
  }

  const handleDownloadJson = () => {
    const payload = {
      name: 'Brainrot and Drama Channel Blocklist',
      version: 1,
      generated: new Date().toISOString(),
      channels: CHANNEL_DETAILS.map(c => c.handle)
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'intentional-yt-drama-blocklist.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ margin: '18px 0 28px' }}>
      <div className="utility-panel utility-action-bar" style={{ padding: '14px 18px', marginBottom: '16px' }}>
        <span className="utility-tag utility-tag-danger">
          80 Vetted Handles Included
        </span>

        <div className="utility-action-row" style={{ flex: '0 0 auto' }}>
          <button type="button" onClick={handleCopyAll} className="btn btn-secondary">
            {copiedHandles ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copiedHandles ? 'Copied 80 Handles' : 'Copy All Handles'}</span>
          </button>
          <button type="button" onClick={handleDownloadJson} className="btn btn-secondary">
            <Download size={14} aria-hidden="true" />
            <span>Download .JSON</span>
          </button>
          <Link href={`/setup#s=${dramaPack.code}`} className="btn btn-primary">
            <span>1-Click Extension Setup</span>
            <ExternalLink size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="utility-toolbar">
        <div className="utility-chips">
          {DRAMA_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`utility-chip${selectedCat === cat.id ? ' is-active' : ''}`}
              aria-pressed={selectedCat === cat.id}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="utility-search-wrap" style={{ maxWidth: '300px' }}>
          <label htmlFor="drama-channel-search" className="sr-only">
            Filter blocked channels
          </label>
          <Search size={15} className="utility-search-icon" aria-hidden="true" />
          <input
            id="drama-channel-search"
            type="text"
            spellCheck={false}
            placeholder="Filter channels (e.g. @SunnyV2, gossip)…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="utility-input utility-input-with-icon"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} className="utility-input-clear" aria-label="Clear filter">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="utility-data-table">
        <div className="utility-data-head">
          <div>Handle</div>
          <div>Category</div>
          <div>Why It Is Flagged</div>
          <div style={{ textAlign: 'right' }}>Action</div>
        </div>

        <div className="utility-data-scroll">
          {filteredChannels.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
              No channels match your filter.
            </div>
          ) : (
            filteredChannels.map(item => (
              <div key={item.handle} className="utility-data-row">
                <div className="utility-data-mono">{item.handle}</div>
                <div>
                  <span className="utility-tag" style={{ textTransform: 'capitalize' }}>
                    {item.category}
                  </span>
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>{item.note}</div>
                <div style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    onClick={() => handleCopySingle(item.handle)}
                    className="utility-copy-mini"
                    aria-label={`Copy ${item.handle}`}
                  >
                    {copiedSingle === item.handle ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                    <span>{copiedSingle === item.handle ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
