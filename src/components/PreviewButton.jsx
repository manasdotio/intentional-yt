'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function PreviewButton({ content, className, children }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <PreviewDialog content={content} onClose={() => setOpen(false)} />}
    </>
  )
}

function PreviewDialog({ content, onClose }) {
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  const { theme } = useTheme()
  const walkthrough = content === 'walkthrough'
  const image = content === 'limit' ? 'product-limits' : 'hero-extension'
  return (
    <dialog className="sim-dialog" ref={dialog} aria-labelledby="preview-title" onClose={onClose}>
      <div className="sim-dialog-header">
        <h3 id="preview-title">{walkthrough ? 'Intentional YT walkthrough' : 'Extension settings'}</h3>
        <button type="button" aria-label="Close preview" onClick={() => dialog.current.close()}><X size={20} /></button>
      </div>
      {walkthrough ? (
        <video src="/video/showcase.mp4" poster="/video/showcase-poster.jpg" controls autoPlay playsInline
          aria-label="Intentional YT walkthrough with audio" />
      ) : (
        <img src={`/screenshots/${image}-${theme === 'dark' ? 'dark' : 'light'}.webp`}
          alt={content === 'limit' ? 'Daily watch limit settings' : 'Block settings and focus presets'} />
      )}
    </dialog>
  )
}
