export function presetFile(name, settings) {
  return { schemaVersion: 1, name, exportedAt: new Date().toISOString(), settings }
}

export function downloadPreset(id, name, settings) {
  const blob = new Blob([JSON.stringify(presetFile(name, settings), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `intentional-yt-${id}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
