import { useEffect, useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { Search, Bell } from 'lucide-react'
import { LANGUAGES } from '../context/LanguageContext'
import Sidebar from './Sidebar'
import MobileTabBar from './MobileTabBar'
import CreateBillModal from './CreateBillModal'
import ReceiptModal from './ReceiptModal'
import { ConnectionBanner, ErrorBoundary } from './ErrorScreens'
import { useLanguage } from '../context/LanguageContext'
import { useStore } from '../store/useStore'
import { useGlobalScanListener } from '../hooks/useScanListener'

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const location = useLocation()
  const { t, language, setLanguage } = useLanguage()
  const navigate = useNavigate()
  const findItem = () => {
    navigate('/')
    setTimeout(() => document.getElementById('global-find')?.focus(), 150)
  }
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        findItem()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const { quickBillOpen, quickBillQuery, quickBillNonce, openQuickBill, closeQuickBill } = useStore()

  // A scan anywhere in the app — dashboard, inventory, wherever, as long as
  // focus isn't already inside some other form — jumps straight into a new
  // bill with the scanned code pre-loaded.
  useGlobalScanListener(openQuickBill)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const scrollY = window.scrollY
    const body = document.body
    const original = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      overflow: body.style.overflow,
      width: body.style.width,
    }
    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.left = '0'
    body.style.right = '0'
    body.style.width = '100%'
    body.style.overflow = 'hidden'
    return () => {
      body.style.position = original.position
      body.style.top = original.top
      body.style.left = original.left
      body.style.right = original.right
      body.style.overflow = original.overflow
      body.style.width = original.width
      window.scrollTo(0, scrollY)
    }
  }, [mobileOpen])

  return (
    <>
    <div className="relative min-h-screen overflow-x-hidden bg-bg text-text print:hidden">
      <aside className="rail fixed inset-y-0 left-0 z-30 hidden w-[256px] p-3 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile topbar — branding only. Navigation lives in the bottom tab
          bar, within thumb reach, instead of behind a corner hamburger. */}
      <header className="glass sticky top-0 z-20 flex items-center border-b border-border px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="text-headline text-sm font-semibold">{t('sidebar.appName')}</span>
        </div>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 overscroll-contain bg-black/40 lg:hidden"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="rail fixed inset-y-0 left-0 z-50 w-[260px] overscroll-contain p-4 shadow-2xl lg:hidden"
            >
              <Sidebar onNavigate={() => setMobileOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="sticky top-0 z-20 hidden items-center gap-4 border-b border-border bg-bg/95 px-8 py-4 lg:ml-[256px] lg:flex">
        <button type="button" onClick={findItem} className="flex w-full max-w-md items-center gap-3 rounded-full border border-border bg-surface px-4 py-2.5 text-left text-muted hover:border-accent">
          <Search size={18} />
          <span className="flex-1">{language === 'hi' ? 'सामान खोजें…' : 'Search products…'}</span>
          <kbd className="text-xs">Ctrl K</kbd>
        </button>
        <div className="ml-auto flex rounded-full border border-border bg-surface p-0.5 text-sm font-semibold">
          {LANGUAGES.map((l) => (
            <button key={l.code} onClick={() => setLanguage(l.code)} className={`rounded-full px-4 py-1.5 ${language === l.code ? 'bg-accent text-white' : 'text-muted'}`}>
              {l.code.toUpperCase()}
            </button>
          ))}
        </div>
        <Link to="/missing" aria-label={t('nav.missingItems')} className="rounded-full p-2 hover:bg-accent-soft"><Bell size={20} /></Link>
      </div>

      <main className="px-4 py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:ml-[256px] lg:px-8 lg:py-8 lg:pb-8">
        <div className="mx-auto max-w-6xl"><ConnectionBanner />
          <ErrorBoundary>{children}</ErrorBoundary>
        </div>
      </main>

      <MobileTabBar onOpenMore={() => setMobileOpen(true)} />

      {quickBillOpen && (
        <CreateBillModal
          key={quickBillNonce}
          initialQuery={quickBillQuery}
          onClose={closeQuickBill}
          onCreated={(sale) => {
            toast.success('Sale completed')
            setReceipt(sale)
          }}
        />
      )}
    </div>

    {receipt && <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />}
    </>
  )
}
