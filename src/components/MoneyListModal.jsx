import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { localDate } from '../lib/localDate'
import { useLanguage } from '../context/LanguageContext'
import Skeleton from './ui/Skeleton'

const money = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`
const chip = (on) =>
  `rounded-lg border px-4 text-[15px] font-medium ${on ? 'border-accent bg-accent text-white' : 'border-border bg-surface'}`

// Read-only lists behind the money cards.
//   kind="collected": which retailers paid, today or all time.
//   kind="udhar": who still owes, all together or one marketing member at a time.
export default function MoneyListModal({ kind, customers, onClose }) {
  const { t } = useLanguage()
  const [tab, setTab] = useState(kind === 'udhar' ? 'all' : 'today')
  const [payments, setPayments] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (kind !== 'collected') return
    supabase
      .from('customer_transactions')
      .select('customer_id, amount')
      .eq('type', 'payment')
      .eq('transaction_date', localDate())
      .then(({ data, error }) => (error ? setFailed(true) : setPayments(data ?? [])))
  }, [kind])

  const memberOf = (c) => c.assigned_to || 'none'
  let rows = []
  let members = []
  if (kind === 'udhar') {
    const owing = customers.filter((c) => c.balance > 0)
    members = [...new Map(owing.map((c) => [memberOf(c), c.assigned_profile?.full_name || t('lists.unassigned')]))]
    rows = owing
      .filter((c) => tab === 'all' || memberOf(c) === tab)
      .map((c) => ({ c, amount: c.balance, note: c.assigned_profile?.full_name || t('lists.unassigned') }))
  } else if (tab === 'all') {
    rows = customers.filter((c) => c.total_payment > 0).map((c) => ({ c, amount: c.total_payment }))
  } else {
    const paid = new Map()
    for (const p of payments ?? []) paid.set(p.customer_id, (paid.get(p.customer_id) ?? 0) + Number(p.amount))
    rows = customers.filter((c) => paid.has(c.id)).map((c) => ({ c, amount: paid.get(c.id) }))
  }
  rows.sort((a, b) => b.amount - a.amount)

  const loading = kind === 'collected' && tab === 'today' && !payments && !failed
  const tabs = kind === 'udhar' ? [['all', t('lists.all')], ...members] : [['today', t('lists.today')], ['all', t('lists.allTime')]]
  const ink = kind === 'udhar' ? 'text-danger' : 'text-success'

  return createPortal(
    <div onMouseDown={onClose} className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(`lists.${kind}`)}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full flex-col rounded-t-2xl bg-surface shadow-card-hover sm:max-w-[520px] sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
          <h2 className="text-[18px] font-semibold">{t(`lists.${kind}`)}</h2>
          <button type="button" autoFocus onClick={onClose} aria-label={t('common.close')}><X size={22} /></button>
        </div>
        <div className="flex flex-wrap gap-2 px-5 py-3">
          {tabs.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={chip(tab === key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="min-h-0 overflow-y-auto px-5">
          {failed && tab === 'today' ? (
            <p role="alert" className="py-6 text-danger">{t('lists.failed')}</p>
          ) : loading ? (
            <Skeleton rows={3} />
          ) : rows.length === 0 ? (
            <p className="py-6 text-muted">{t('lists.none')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {rows.map(({ c, amount, note }) => (
                <li key={c.id}>
                  <Link to={`/customers/${c.id}`} onClick={onClose} className="flex min-h-[56px] items-center justify-between gap-3 py-2">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{c.name}</span>
                      {note && <span className="block text-[14px] text-muted">{note}</span>}
                    </span>
                    <span className={`shrink-0 font-semibold tabular-nums ${ink}`}>{money(amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex justify-between border-t border-border px-5 py-4 text-[17px] font-semibold">
          <span>{t('lists.total')} ({rows.length})</span>
          <span className="tabular-nums">{loading ? '…' : money(rows.reduce((s, r) => s + r.amount, 0))}</span>
        </div>
      </div>
    </div>,
    document.body
  )
}
