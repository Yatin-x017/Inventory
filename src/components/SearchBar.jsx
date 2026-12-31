import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Mic, Volume2, MicOff } from 'lucide-react'
import { toast } from 'sonner'
import { findVoiceMatches, fieldsOf } from '../lib/voiceMatch'

function pluralize(name) {
  return /s$/i.test(name) ? name : `${name}s`
}

// Builds the plain-language label + stock line for a catalog entry, shared
// by the spoken answer and the typed suggestion list.
function labelOf(entry) {
  return fieldsOf(entry).name
}

function stockLine(entry) {
  if (entry.kind === 'serialized') {
    const units = entry.units ?? []
    const inStock = units.filter((u) => u.status === 'in_stock').length
    if (inStock === 0) return 'इसकी अभी कोई यूनिट स्टॉक में नहीं है।'
    const byLocation = new Map()
    for (const u of units) {
      if (u.status !== 'in_stock') continue
      const label = u.locations?.label || 'अज्ञात जगह'
      byLocation.set(label, (byLocation.get(label) || 0) + 1)
    }
    const parts = [...byLocation.entries()].map(([label, qty]) => `${label} पर ${qty}`)
    return `यह ${parts.join(', और ')} मौजूद है। कुल ${inStock} यूनिट उपलब्ध हैं।`
  }
  const item = entry.item ?? entry
  const locs = item.item_locations ?? []
  const total = locs.reduce((s, l) => s + (l.quantity || 0), 0)
  if (locs.length === 0) return 'इसकी अभी कोई लोकेशन दर्ज नहीं है।'
  const parts = locs.map((l) => `${l.locations?.label || 'अज्ञात जगह'} पर ${l.quantity}`)
  return `यह ${parts.join(', और ')} मौजूद है। कुल ${total} यूनिट उपलब्ध हैं।`
}

function buildSpokenAnswer(query, matches) {
  if (matches.length === 0) {
    return `माफ़ कीजिए, "${query}" से मिलता-जुलता कुछ नहीं मिला।`
  }
  const top = matches[0]
  const topName = labelOf(top)

  const intro =
    matches.length === 1
      ? `${topName}.`
      : `"${query}" से मिलते-जुलते ${matches.length} आइटम मिले। सबसे करीबी मैच है ${topName}.`

  return `${intro} ${stockLine(top)}`
}

// `items` is the legacy items table; `products`/`inventoryUnits` are the
// serialized (IMEI/serial-tracked) catalog. Both are searched together —
// callers get back a mixed list of { kind: 'legacy', item } and
// { kind: 'serialized', product, units } and should branch on `kind`
// when rendering (see ItemCard / ItemDetailModal).
export default function SearchBar({ items, products = [], inventoryUnits = [], query, setQuery, onPickResult }) {
  const [focused, setFocused] = useState(false)
  const [voiceState, setVoiceState] = useState('idle') // idle | listening | speaking
  const recognitionRef = useRef(null)
  const supportsVoice = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)

  const catalogEntries = useMemo(() => {
    const legacy = items.map((item) => ({ kind: 'legacy', item }))
    const serialized = products.map((product) => ({
      kind: 'serialized',
      product,
      units: inventoryUnits.filter((u) => u.product_id === product.id),
    }))
    return [...legacy, ...serialized]
  }, [items, products, inventoryUnits])

  const suggestions = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return catalogEntries.filter((e) => labelOf(e).toLowerCase().includes(q)).slice(0, 6)
  }, [query, catalogEntries])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  function speak(text) {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'hi-IN'
    utterance.rate = 0.98
    utterance.onend = () => setVoiceState('idle')
    utterance.onerror = () => setVoiceState('idle')
    setVoiceState('speaking')
    window.speechSynthesis.speak(utterance)
  }

  function handleVoiceQuery(transcript) {
    const matches = findVoiceMatches(transcript, catalogEntries)
    // Resolve to the matched entry's real (English) name so the rest of the
    // app's plain substring search — the results grid, suggestions list —
    // also finds it, instead of leaving the raw Hindi transcript in the box.
    setQuery(matches.length > 0 ? labelOf(matches[0]) : transcript)
    speak(buildSpokenAnswer(transcript, matches))
  }

  function startListening() {
    if (!supportsVoice) {
      toast.error('इस ब्राउज़र में वॉइस सर्च सपोर्ट नहीं है। Chrome या Edge आज़माएँ।')
      return
    }
    if (voiceState === 'listening') {
      recognitionRef.current?.stop()
      setVoiceState('idle')
      return
    }
    if (voiceState === 'speaking') {
      window.speechSynthesis?.cancel()
      setVoiceState('idle')
      return
    }

    const SpeechRecognitionImpl = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognitionImpl()
    recognition.lang = 'hi-IN'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => setVoiceState('listening')
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      handleVoiceQuery(transcript)
    }
    recognition.onerror = () => {
      setVoiceState('idle')
      toast.error('सुन नहीं पाया — दोबारा कोशिश करें।')
    }
    recognition.onend = () => {
      setVoiceState((s) => (s === 'listening' ? 'idle' : s))
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  return (
    <div className="relative">
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
      <input
        id="global-find"
        type="text"
        placeholder={voiceState === 'listening' ? 'सुन रहा हूँ…' : 'Search inventory by name, SKU, brand, or IMEI…'}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        className={`w-full rounded-xl border bg-surface py-3 pl-10 pr-11 text-[15px] text-text shadow-card outline-none transition-colors placeholder:text-muted focus:border-accent sm:py-2.5 ${
          voiceState === 'listening' ? 'border-accent' : 'border-border'
        }`}
      />
      <button
        type="button"
        onClick={startListening}
        title={
          !supportsVoice
            ? 'इस ब्राउज़र में वॉइस सर्च सपोर्ट नहीं है'
            : voiceState === 'listening'
            ? 'सुनना बंद करें'
            : voiceState === 'speaking'
            ? 'बोलना रोकें'
            : 'आवाज़ से खोजें'
        }
        className={`absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg transition-colors sm:right-2.5 sm:h-7 sm:w-7 ${
          voiceState === 'listening'
            ? 'animate-pulse bg-danger text-white'
            : voiceState === 'speaking'
            ? 'bg-accent text-white'
            : 'text-muted hover:bg-accent-soft hover:text-accent'
        } ${!supportsVoice ? 'cursor-not-allowed opacity-40' : ''}`}
      >
        {voiceState === 'listening' ? (
          <MicOff size={15} />
        ) : voiceState === 'speaking' ? (
          <Volume2 size={15} />
        ) : (
          <Mic size={15} />
        )}
      </button>
      {focused && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-10 mt-1.5 overflow-hidden rounded-xl border border-border bg-surface p-1.5 shadow-card-hover animate-fade-in">
          {suggestions.map((entry, i) => (
            <li
              key={entry.kind === 'legacy' ? `legacy-${entry.item.id}` : `product-${entry.product.id}`}
              onMouseDown={() => {
                setQuery(labelOf(entry))
                onPickResult?.(entry)
              }}
              className="cursor-pointer rounded-lg px-3 py-2 text-[15px] transition-colors hover:bg-accent-soft hover:text-accent"
            >
              {labelOf(entry)}
              {entry.kind === 'serialized' && <span className="ml-1.5 text-[14px] text-muted">IMEI tracked</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
