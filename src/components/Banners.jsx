import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ReceiptText, Wrench, Wallet } from 'lucide-react'

// Plays /public/banners/<name>.mp4 if it exists; otherwise renders nothing.
export function BannerVideo({ name, className = '' }) {
  const [state, setState] = useState('loading')
  if (state === 'missing' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  return (
    <video
      src={`/banners/${name}.mp4`}
      autoPlay muted loop playsInline aria-hidden="true"
      onCanPlay={() => setState('ready')}
      onError={() => setState('missing')}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${state === 'ready' ? '' : 'opacity-0'} ${className}`}
    />
  )
}

export default function Banners({ canCustomers, outstanding, hindi }) {
  const L = (en, hi) => (hindi ? hi : en)
  const list = [
    { to: '/billing', video: 'sale', icon: ReceiptText, bg: 'from-blue-700 to-indigo-500', title: L('New sale', 'नई बिक्री'), note: L('Scan, bill and print', 'स्कैन करें, बिल बनाएँ') },
    { to: '/repairs', video: 'repair', icon: Wrench, bg: 'from-emerald-700 to-teal-500', title: L('Repairs', 'मरम्मत'), note: L('Track phones in for service', 'सर्विस वाले फ़ोन देखें') },
    canCustomers && { to: '/pay-later', video: 'payments', icon: Wallet, bg: 'from-orange-700 to-amber-500', title: L('Collect payments', 'भुगतान लें'), note: L(`${outstanding} outstanding`, `${outstanding} बाकी`) },
  ].filter(Boolean)

  return (
    <section className="grid gap-3 md:grid-cols-3">
      {list.map(({ to, video, icon: Icon, bg, title, note }) => (
        <Link key={to} to={to} className={`banner relative flex min-h-[140px] flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br ${bg} p-5 text-white`}>
          <span className="orb -right-8 -top-10 h-36 w-36" />
          <span className="orb right-20 top-10 h-16 w-16 [animation-delay:-3s]" />
          <Icon size={64} className="float absolute right-5 top-5 opacity-80" />
          <BannerVideo name={video} />
          <span className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
          <span className="relative text-[20px] font-bold">{title}</span>
          <span className="relative text-sm">{note}</span>
        </Link>
      ))}
    </section>
  )
}
