import Banners, { BannerVideo } from '../components/Banners'
import heroDevices from '../assets/hero-devices.png'
import MoneyListModal from '../components/MoneyListModal'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, Users as UsersIcon, AlertTriangle, Boxes, Wallet, Receipt, PlusCircle, FilePlus, ClipboardList, ChevronRight, CircleCheck, Tag as TagIcon } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useCustomerStore } from '../store/useCustomerStore'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { supabase } from '../lib/supabase'
import { getGreetingKey } from '../lib/greeting'
import SearchBar from '../components/SearchBar'
import ItemCard from '../components/ItemCard'
import ItemDetailModal from '../components/ItemDetailModal'
import AddItemModal from '../components/AddItemModal'
import StatCard from '../components/ui/StatCard'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import { CategoryPieChart, LocationBarChart } from '../components/charts/Charts'

const PALETTE = ['#0071E3', '#10B981', '#F97316', '#8B5CF6', '#06B6D4', '#EC4899', '#EF4444', '#84CC16']
const LOW_STOCK_THRESHOLD = 2

const PANEL = 'rounded-2xl border border-border bg-surface p-5 shadow-card'
const ACTION = 'flex min-h-[84px] items-center gap-3 rounded-xl border px-4 text-left text-[16px] font-semibold shadow-card'
const ACTION_PLAIN = `${ACTION} border-border bg-surface hover:border-accent`

const TONES = {
  plain: { card: 'border-border bg-surface', ink: 'text-warning', note: 'text-muted' },
  red: { card: 'border-danger bg-danger-soft', ink: 'text-danger', note: 'font-semibold text-danger' },
  green: { card: 'border-success bg-success-soft', ink: 'text-success', note: 'font-semibold text-success' },
}

function Attention({ to, icon: Icon, title, note, tone = 'plain' }) {
  const look = TONES[tone]
  const Row = to ? Link : 'div'
  return (
    <li>
      <Row {...(to ? { to } : {})} className={`flex min-h-[64px] items-center gap-3 rounded-xl border px-3 py-2 ${look.card}`}>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-soft ${look.ink}`}><Icon size={20} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          {note && <span className={`block text-[16px] ${look.note}`}>{note}</span>}
        </span>
        {to && <ChevronRight size={20} className="shrink-0 text-muted" />}
      </Row>
    </li>
  )
}

export default function Dashboard() {
  const { items, products, inventoryUnits, tags, bills, fetchAll, fetchBills, searchItems, loading } = useStore()
  const { customers, fetchCustomers } = useCustomerStore()
  const { profile, isOwner } = useAuth()
  const { t, language } = useLanguage()
  const { canManageInventory, canManageCustomers } = useAuth()
  const openQuickBill = useStore((st) => st.openQuickBill)
  const [adding, setAdding] = useState(false)
  const [showUdhar, setShowUdhar] = useState(false)
  const [query, setQuery] = useState('')
  const [tagFilter, setTagFilter] = useState(null)
  const [staffCount, setStaffCount] = useState(null)
  const [pendingMissing, setPendingMissing] = useState(null)
  const [recentMissing, setRecentMissing] = useState([])
  const [selectedResult, setSelectedResult] = useState(null) // { kind: 'legacy', item } | { kind: 'serialized', product, units }
  const [editingItem, setEditingItem] = useState(null)

  useEffect(() => {
    fetchAll()
    fetchBills().catch(() => {})
    fetchCustomers().catch(() => {})
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .then(({ count }) => setStaffCount(count ?? null))
    supabase
      .from('missing_items')
      .select('id, item_name, status, created_at', { count: 'exact' })
      .eq('status', 'pending')
      .then(({ count }) => setPendingMissing(count ?? null))
    supabase
      .from('missing_items')
      .select('id, item_name, status, created_at')
      .order('created_at', { ascending: false })
      .limit(4)
      .then(({ data }) => setRecentMissing(data ?? []))
  }, [])

  // Tags only exist on the legacy items table, so a tag filter narrows to
  // legacy results only; with no tag filter, serialized products are
  // searched alongside items using the same plain-text query.
  const results = useMemo(() => {
    const legacyResults = searchItems(query, tagFilter).map((item) => ({ kind: 'legacy', item }))
    if (tagFilter) return legacyResults

    const q = query.trim().toLowerCase()
    const serializedResults = products
      .filter((p) => {
        if (!q) return true
        const label = [p.brand, p.model, p.color].filter(Boolean).join(' ').toLowerCase()
        return label.includes(q) || p.sku?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q)
      })
      .map((product) => ({
        kind: 'serialized',
        product,
        units: inventoryUnits.filter((u) => u.product_id === product.id),
      }))

    return [...serializedResults, ...legacyResults]
  }, [items, products, inventoryUnits, query, tagFilter, searchItems])

  // In-stock serialized units (IMEI/serial tracked) — each row is one
  // physical unit, so "quantity" for a product is just how many of its
  // units are still in_stock (unlike legacy items, which carry a
  // quantity per location).
  const inStockUnits = useMemo(
    () => inventoryUnits.filter((u) => u.status === 'in_stock'),
    [inventoryUnits]
  )

  const totalStock = useMemo(() => {
    const legacyStock = items.reduce(
      (sum, item) => sum + (item.item_locations ?? []).reduce((s, l) => s + (l.quantity || 0), 0),
      0
    )
    return legacyStock + inStockUnits.length
  }, [items, inStockUnits])

  const inventoryValue = useMemo(() => {
    const legacyValue = items.reduce((sum, item) => {
      const qty = (item.item_locations ?? []).reduce((s, l) => s + (l.quantity || 0), 0)
      return sum + (item.price || 0) * qty
    }, 0)
    const serializedValue = inStockUnits.reduce((sum, u) => {
      const product = products.find((p) => p.id === u.product_id)
      return sum + (product?.price || 0)
    }, 0)
    return legacyValue + serializedValue
  }, [items, inStockUnits, products])

  // "Unique items tracked" — count both legacy item rows and serialized
  // products (a product with 5 IMEIs in stock is still one catalog entry).
  const totalInventoryCount = items.length + products.length

  const activeBills = useMemo(
    () => bills.filter((b) => b.status !== 'void' && !b.voided),
    [bills]
  )

  const billsToday = useMemo(
    () => activeBills.filter((b) => new Date(b.created_at).toDateString() === new Date().toDateString()),
    [activeBills]
  )

  // Cash actually collected today — sums each bill's paid_amount, not the
  // full sale total. A pay-later sale (e.g. ₹79,899 total, ₹20,031 paid
  // now, ₹59,868 due) should only contribute the ₹20,031 that was
  // actually received, not the whole line-item total.
  const todayRevenue = useMemo(
    () => billsToday.reduce((sum, b) => sum + Number(b.paid_amount ?? b.total ?? 0), 0),
    [billsToday]
  )

  const outstandingTotal = useMemo(
    () => customers.reduce((sum, c) => sum + Math.max(0, c.balance || 0), 0),
    [customers]
  )

  const lowStock = useMemo(() => {
    const legacy = items.map((item) => ({
      key: `i-${item.id}`,
      name: item.name,
      qty: (item.item_locations ?? []).reduce((s, l) => s + (l.quantity || 0), 0),
    }))
    const serialized = products.map((p) => ({
      key: `p-${p.id}`,
      name: [p.brand, p.model, p.color].filter(Boolean).join(' '),
      qty: inStockUnits.filter((u) => u.product_id === p.id).length,
    }))
    return [...serialized, ...legacy]
      .filter((r) => r.qty > 0 && r.qty <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.qty - b.qty)
  }, [items, products, inStockUnits])

  // balance > 0: they owe the shop (red). balance < 0: the shop owes them (green).
  const moneyCards = useMemo(() => {
    const biggest = (list) => list.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)).slice(0, 3)
    return [
      ...biggest(customers.filter((c) => c.balance > 0)),
      ...biggest(customers.filter((c) => c.balance < 0)),
    ]
  }, [customers])

  const tagChartData = useMemo(() => {
    const counts = new Map()
    items.forEach((item) => {
      ;(item.item_tags ?? []).forEach((it) => {
        const name = it.tags?.name
        if (!name) return
        counts.set(name, (counts.get(name) || 0) + 1)
      })
    })
    return [...counts.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
  }, [items])

  const locationChartData = useMemo(() => {
    const counts = new Map()
    items.forEach((item) => {
      ;(item.item_locations ?? []).forEach((l) => {
        const type = l.locations?.type
        if (!type) return
        counts.set(type, (counts.get(type) || 0) + 1)
      })
    })
    return [...counts.entries()]
      .map(([name, value]) => ({ name: name[0].toUpperCase() + name.slice(1), value }))
      .sort((a, b) => b.value - a.value)
  }, [items])

  const recentItems = useMemo(
    () =>
      [...items]
        .filter((i) => i.created_at)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 4),
    [items]
  )

  const activity = useMemo(() => {
    const fromItems = recentItems.map((i) => ({
      key: `item-${i.id}`,
      text: t('dashboard.addedToInventory', { name: i.name }),
      at: i.created_at,
    }))
    const fromMissing = recentMissing.map((m) => ({
      key: `missing-${m.id}`,
      text: t('dashboard.loggedAsMissing', { name: m.item_name }),
      at: m.created_at,
    }))
    const fromBills = activeBills.slice(0, 3).map((b) => ({
      key: `bill-${b.id}`,
      text: t('home.invoice', { name: b.customer_name || t('home.walkIn') }),
      at: b.created_at,
    }))
    return [...fromItems, ...fromMissing, ...fromBills]
      .filter((a) => a.at)
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 5)
  }, [recentItems, recentMissing, activeBills, t])

  const firstName = profile?.full_name?.split(' ')[0] || t('greeting.there')

  const locale = language === 'hi' ? 'hi-IN' : 'en-IN'
  const L = (en, hi) => (language === 'hi' ? hi : en)
  const money = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`
  const today = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const stamp = (at) => new Date(at).toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

  return (
    <div className="flex flex-col gap-6">
      <header className="relative flex min-h-[170px] flex-col justify-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-surface to-accent-soft p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight xl:text-[36px]">{t(getGreetingKey())}, {firstName}!</h1>
          <p className="mt-1 text-[16px] text-muted">{L('Here’s what’s happening at your shop today.', 'आज आपकी दुकान का हाल।')}</p>
          <p className="mt-1 text-sm text-muted">{today}</p>
          <div className="mt-3 h-1 w-14 rounded-full bg-accent" />
        </div>
        <div className="relative z-10 min-w-[220px] rounded-2xl border border-border bg-surface/90 p-5 shadow-card md:ml-auto xl:mr-[230px]">
          <div className="text-muted">{t('home.revenue')}</div>
          <div className="text-[36px] font-bold leading-tight tabular-nums">{money(todayRevenue)}</div>
        </div>
        <img src={heroDevices} alt="" className="absolute bottom-0 right-0 hidden w-[240px] [mask-image:linear-gradient(to_right,transparent,black_25%)] xl:block" />
        <div className="absolute inset-y-0 right-0 hidden w-[240px] [mask-image:linear-gradient(to_right,transparent,black_25%)] xl:block"><BannerVideo name="hero" /></div>
      </header>

      <section aria-label={t('home.quick')} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button type="button" onClick={() => openQuickBill('')} className={`${ACTION} border-accent bg-accent text-white`}>
          <FilePlus size={24} /> {t('home.createBill')}
        </button>
        {canManageInventory && (
          <button type="button" onClick={() => setAdding(true)} className={ACTION_PLAIN}>
            <PlusCircle size={24} className="text-accent" /> {t('home.addInventory')}
          </button>
        )}
        {canManageCustomers && (
          <Link to="/customers" className={ACTION_PLAIN}>
            <UsersIcon size={24} className="text-accent" /> {t('home.viewCustomers')}
          </Link>
        )}
        <Link to="/missing" className={ACTION_PLAIN}>
          <ClipboardList size={24} className="text-accent" /> {t('home.missing')}
        </Link>
      </section>

      <Banners canCustomers={canManageCustomers} outstanding={money(outstandingTotal)} hindi={language === 'hi'} />

      {loading && items.length === 0 ? (
        <Skeleton rows={3} />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Boxes} label={t('home.value')} value={money(inventoryValue)} hint={t('home.valueHint')} />
            <StatCard icon={Package} label={t('dashboard.totalStock')} tone="success" value={totalStock} hint={t('dashboard.totalStockHint')} />
            <StatCard icon={Wallet} label={t('home.outstanding')} onClick={canManageCustomers ? () => setShowUdhar(true) : undefined} value={money(outstandingTotal)} hint={t('home.outstandingHint')} tone="warning" />
            <StatCard icon={AlertTriangle} label={t('home.low')} value={lowStock.length} hint={t('home.lowHint')} tone="danger" />
          </section>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-border bg-surface px-4 py-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              [Receipt, t('home.billsToday'), billsToday.length],
              [Receipt, t('home.allBills'), activeBills.length],
              [Package, t('dashboard.totalInventory'), totalInventoryCount],
              [UsersIcon, t('home.customers'), customers.length],
              [ClipboardList, t('dashboard.missingPending'), pendingMissing ?? t('common.none')],
              isOwner ? [UsersIcon, t('dashboard.staff'), staffCount ?? t('common.none')] : [TagIcon, t('dashboard.tags'), tags.length],
            ].map(([Icon, label, value]) => (
              <div key={label}>
                <dt className="flex items-center gap-1.5 text-[16px] text-muted"><Icon size={16} /> {label}</dt>
                <dd className="text-[20px] font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={PANEL}>
          <h2 className="mb-2 text-[18px] font-semibold">{t('home.attention')}</h2>
          {lowStock.length === 0 && moneyCards.length === 0 && !pendingMissing ? (
            <p className="flex items-center gap-2 py-6 text-muted"><CircleCheck size={20} className="text-success" /> {t('home.allGood')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {pendingMissing > 0 && (
                <Attention to="/missing" icon={ClipboardList} title={t('home.pending', { count: pendingMissing })} />
              )}
              {canManageCustomers && moneyCards.map((c) => (
                <Attention
                  key={c.id}
                  to={`/customers/${c.id}`}
                  icon={Wallet}
                  tone={c.balance > 0 ? 'red' : 'green'}
                  title={c.name}
                  note={t(c.balance > 0 ? 'home.owes' : 'home.due', { amount: money(Math.abs(c.balance)) })}
                />
              ))}
              {lowStock.slice(0, 4).map((r) => (
                <Attention key={r.key} to={canManageInventory ? '/manage' : undefined} icon={AlertTriangle} title={r.name} note={t('home.left', { count: r.qty })} />
              ))}
              {lowStock.length > 4 && <li className="py-3 text-[16px] text-muted">{t('home.moreLow', { count: lowStock.length })}</li>}
            </ul>
          )}
        </section>

        <section className={PANEL}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[18px] font-semibold">{t('dashboard.recentActivity')}</h2>
            <Link to="/bill-logs" className="text-sm font-semibold text-accent">{L('View all', 'सभी देखें')}</Link>
          </div>
          {activity.length === 0 ? (
            <p className="py-6 text-muted">{t('dashboard.nothingYet')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {activity.map((a) => (
                <li key={a.key} className="flex items-center gap-3 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><Receipt size={18} /></span>
                  <p className="min-w-0 flex-1">{a.text}</p>
                  <time dateTime={a.at} className="shrink-0 text-[13px] text-muted">{stamp(a.at)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section id="find">
        <h2 className="mb-3 text-[17px] font-semibold">{t('dashboard.findAnItem')}</h2>
        <SearchBar items={items} products={products} inventoryUnits={inventoryUnits} query={query} setQuery={setQuery} />

        <div className="mb-5 mt-3 flex flex-wrap gap-2">
          <button
            className={`rounded-full border px-3 py-1.5 text-[14px] font-medium transition-colors ${
              !tagFilter
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-border text-muted hover:text-text'
            }`}
            onClick={() => setTagFilter(null)}
          >
            {t('common.all')}
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              className={`rounded-full border px-3 py-1.5 text-[14px] font-medium transition-colors ${
                tagFilter === tag.id
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border text-muted hover:text-text'
              }`}
              onClick={() => setTagFilter(tag.id)}
            >
              {tag.name}
            </button>
          ))}
        </div>

        {loading && <Skeleton />}

        {!loading && results.length === 0 ? (
          <EmptyState
            icon={Package}
            title={t('dashboard.noItemsFound')}
            description={t('dashboard.noItemsFoundDescription')}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((result, i) => {
              const key = result.kind === 'legacy' ? `legacy-${result.item.id}` : `product-${result.product.id}`
              return (
                <div key={key} className="animate-pop-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
                  {result.kind === 'legacy' ? (
                    <ItemCard item={result.item} onClick={() => setSelectedResult(result)} />
                  ) : (
                    <ItemCard product={result.product} units={result.units} onClick={() => setSelectedResult(result)} />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={PANEL}>
          <h2 className="mb-2 text-[18px] font-semibold">{t('dashboard.inventoryByTag')}</h2>
          {tagChartData.length === 0 ? (
            <div className="py-6 text-muted">
              <p>{t('home.noTags')}</p>
              {canManageInventory && <Link to="/manage" className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-accent underline">{t('home.openInventory')}</Link>}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="w-full sm:w-1/2"><CategoryPieChart data={tagChartData} /></div>
              <ul className="flex w-full flex-col gap-2 sm:w-1/2">
                {tagChartData.map((d, i) => (
                  <li key={d.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />
                      {d.name}
                    </span>
                    <span className="font-semibold">{d.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        {locationChartData.length > 0 && (
          <section className={PANEL}>
            <h2 className="mb-2 text-[18px] font-semibold">{t('dashboard.itemsByLocation')}</h2>
            <LocationBarChart data={locationChartData} />
          </section>
        )}
      </div>

      {selectedResult?.kind === 'legacy' && (
        <ItemDetailModal
          item={items.find((i) => i.id === selectedResult.item.id) ?? selectedResult.item}
          onClose={() => setSelectedResult(null)}
          onEdit={() => {
            setEditingItem(selectedResult.item)
            setSelectedResult(null)
          }}
        />
      )}

      {selectedResult?.kind === 'serialized' && (
        <ItemDetailModal
          product={selectedResult.product}
          units={inventoryUnits.filter((u) => u.product_id === selectedResult.product.id)}
          onClose={() => setSelectedResult(null)}
        />
      )}

      {showUdhar && <MoneyListModal kind="udhar" customers={customers} onClose={() => setShowUdhar(false)} />}

      {adding && <AddItemModal onClose={() => setAdding(false)} />}

      {editingItem && (
        <AddItemModal item={editingItem} onClose={() => setEditingItem(null)} />
      )}
    </div>
  )
}
