import { Component, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { TriangleAlert, WifiOff } from 'lucide-react'
import { logError } from '../lib/errorLog'
import { useLanguage } from '../context/LanguageContext'
import Button from './ui/Button'

function Screen({ title, body, children }) {
  return (
    <div role="alert" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <TriangleAlert size={36} className="text-warning" />
      <h1 className="mt-4 text-[22px] font-semibold">{title}</h1>
      <p className="mt-2 text-[17px] text-muted">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  )
}

function CrashScreen() {
  const { t } = useLanguage()
  return (
    <Screen title={t('errors.crashTitle')} body={t('errors.crashBody')}>
      <Button onClick={() => window.location.reload()}>{t('errors.reload')}</Button>
      <Button variant="secondary" onClick={() => window.location.assign('/')}>{t('errors.home')}</Button>
    </Screen>
  )
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error, info) { logError('Screen crashed', error, info.componentStack) }
  render() { return this.state.failed ? <CrashScreen /> : this.props.children }
}

// Keyed by path so moving to another page clears a crashed one.
export function ErrorBoundary({ children }) {
  const { pathname } = useLocation()
  return <Boundary key={pathname}>{children}</Boundary>
}

export function NotFound() {
  const { t } = useLanguage()
  return (
    <Screen title={t('errors.notFoundTitle')} body={t('errors.notFoundBody')}>
      <Link to="/" className="inline-flex min-h-[48px] items-center rounded-lg bg-accent px-5 font-semibold text-white">
        {t('errors.home')}
      </Link>
    </Screen>
  )
}

// Shown when a request fails, so an empty list is not mistaken for no data.
export function ConnectionBanner() {
  const { t } = useLanguage()
  const { pathname } = useLocation()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const show = () => setFailed(true)
    window.addEventListener('dr-request-failed', show)
    return () => window.removeEventListener('dr-request-failed', show)
  }, [])
  useEffect(() => setFailed(false), [pathname])
  if (!failed) return null
  return (
    <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-warning bg-warning-soft px-4 py-3">
      <WifiOff size={20} className="shrink-0 text-warning" />
      <p className="min-w-0 flex-1">{t('errors.banner')}</p>
      <Button variant="secondary" onClick={() => window.location.reload()}>{t('errors.reload')}</Button>
      <button type="button" onClick={() => setFailed(false)} className="px-2 font-medium underline">{t('common.close')}</button>
    </div>
  )
}
