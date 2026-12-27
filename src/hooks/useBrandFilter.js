import { useEffect, useMemo, useState } from 'react'

const keyOf = (brand) => (brand ?? '').trim().toLowerCase()

// Ctrl/Cmd + a brand's first letter shows only that brand. Pressing again
// steps through other brands with the same letter (Oppo → OnePlus → all).
// Alt + letter does the same, for letters the browser keeps for itself
// (Ctrl+N, Ctrl+T, Ctrl+W). View only: nothing is written anywhere.
export function useBrandFilter(records, disabled) {
  const [selected, setSelected] = useState(null)

  const brands = useMemo(() => {
    const found = new Map()
    for (const r of records) {
      const key = keyOf(r.brand)
      if (!key) continue
      const entry = found.get(key) ?? { key, label: r.brand.trim(), count: 0 }
      entry.count += 1
      found.set(key, entry)
    }
    return [...found.values()].sort((a, b) => a.label.localeCompare(b.label))
  }, [records])

  // If the last record of a brand is deleted, fall back to showing everything.
  const active = brands.some((b) => b.key === selected) ? selected : null

  useEffect(() => {
    function onKeyDown(e) {
      if (disabled || e.repeat || e.shiftKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (e.key === 'Escape') return setSelected(null)

      const ctrl = e.ctrlKey || e.metaKey
      if (ctrl === e.altKey) return // need exactly one of them (also skips AltGr)
      if (ctrl && window.getSelection()?.toString()) return // let copy/cut work

      const letter = e.altKey ? e.code.replace(/^Key/, '').toLowerCase() : e.key.toLowerCase()
      if (!/^[a-z]$/.test(letter)) return
      // Biggest brand first, so Ctrl+O lands on Oppo if you stock more of it.
      const matches = brands.filter((b) => b.key.startsWith(letter)).sort((a, b) => b.count - a.count)
      if (matches.length === 0) return // leave the browser shortcut alone

      e.preventDefault()
      setSelected(matches[matches.findIndex((b) => b.key === active) + 1]?.key ?? null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [brands, active, disabled])

  const matchesBrand = (brand) => !active || keyOf(brand) === active
  return { brands, active, setActive: setSelected, matchesBrand }
}
