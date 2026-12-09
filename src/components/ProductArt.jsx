import { SlidersHorizontal, Check, Search } from 'lucide-react'

export default function ProductArt({ kind = 'feed' }) {
  return (
    <div className={`product-art product-art-${kind}`} aria-hidden="true">
      {kind === 'feed' && (
        <div className="art-browser">
          <div className="art-browser-bar">
            <i /><i /><i />
            <span>youtube.com</span>
          </div>
          <div className="art-search">
            <Search size={14} />
            <span>Find what you came for</span>
          </div>
          <div className="art-stamp">
            <Check size={14} />
            <span>12 distraction surfaces mapped</span>
          </div>
        </div>
      )}

      {kind === 'time' && (
        <div className="art-budget-ledger">
          <div className="art-budget-head">
            <span>PLAYBACK BUDGET</span>
            <strong>45 min cap</strong>
          </div>
          <div className="art-budget-bar">
            <span style={{ width: '78%' }} />
          </div>
          <div className="art-budget-rows">
            <span>Watched today</span>
            <strong>35 / 45m</strong>
          </div>
        </div>
      )}

      {kind === 'filters' && (
        <div className="art-filter-panel">
          <div>
            <SlidersHorizontal size={18} />
            <strong>Local Filter Rules</strong>
          </div>
          <span className="art-filter-chip">
            <span>@examplecreator</span>
            <span>×</span>
          </span>
          <span className="art-filter-chip">
            <span>spoiler</span>
            <span>×</span>
          </span>
        </div>
      )}

      {kind === 'compare' && (
        <div className="art-compare-matrix">
          <div className="art-compare-row art-compare-head">
            <span>Surface</span>
            <span>Execution</span>
          </div>
          <div className="art-compare-row">
            <span>Shorts shelves</span>
            <code>document_start</code>
          </div>
          <div className="art-compare-row">
            <span>Home feed cap</span>
            <code>15 videos</code>
          </div>
          <div className="art-compare-row">
            <span>Timers &amp; PIN lock</span>
            <code>local only</code>
          </div>
        </div>
      )}
    </div>
  )
}
