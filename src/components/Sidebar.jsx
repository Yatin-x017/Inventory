import { useEffect, useRef } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, X, Languages } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLanguage, LANGUAGES } from '../context/LanguageContext'
import { NAV_ITEMS, NAV_GROUPS } from '../lib/nav'

function Initials({ name }) {
  const initials = (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
      {initials}
    </div>
  )
}

export default function Sidebar({ onNavigate }) {
  const { profile, role, canManageInventory, canManageCustomers, isOwner, signOut } = useAuth()
  const { language, setLanguage, t } = useLanguage()
  const navigate = useNavigate()

  // Keep the current page's link visible on short screens.
  const { pathname } = useLocation()
  const navRef = useRef(null)
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  }, [pathname])

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center justify-between px-2 pb-3 pt-1">
        <div className="flex items-center gap-2.5">
          <div className="min-w-0 leading-tight">
            <div className="text-[34px] font-bold italic leading-none tracking-tighter">D<span className="text-blue-400">R</span></div>
            <div className="text-headline truncate text-[17px] font-semibold">{t('sidebar.appName')}</div>
                      </div>
        </div>
        <button
          onClick={onNavigate}
          className="rounded-md p-2 text-muted hover:bg-accent-soft hover:text-text lg:hidden"
          aria-label={t('sidebar.closeMenu')}
        >
          <X size={20} />
        </button>
      </div>

      <nav ref={navRef} className="flex flex-1 min-h-0 flex-col overflow-y-auto">
        {NAV_GROUPS.map((group) => {
          const links = NAV_ITEMS.filter(
            (item) =>
              item.group === group &&
              (!item.requireManage || canManageInventory) &&
              (!item.requireCustomers || canManageCustomers) &&
              (!item.requireOwner || isOwner)
          )
          if (links.length === 0) return null
          return (
            <div key={group} role="group" aria-label={t(`navGroups.${group}`)} className="mb-1 flex flex-col">
              <div className="px-3 pb-1 pt-2 text-[13px] text-muted">{t(`navGroups.${group}`)}</div>
              {links.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[15px] lg:min-h-[40px] font-medium ${
                        isActive ? 'bg-accent text-white' : 'text-text hover:bg-accent-soft'
                      }`
                    }
                  >
                    <Icon size={20} />
                    {t(item.labelKey)}
                  </NavLink>
                )
              })}
            </div>
          )
        })}
      </nav>

      <div className="mt-2 flex flex-col border-t border-border pt-2">

        <div className="flex items-center justify-between rounded-lg px-3 text-[15px] font-medium text-muted lg:hidden">
          <span className="flex items-center gap-2.5">
            <Languages size={16} />
            {t('sidebar.language')}
          </span>
          <div className="flex overflow-hidden rounded-full border border-border text-[14px] font-semibold">
            {LANGUAGES.map((lng) => (
              <button
                key={lng.code}
                onClick={() => setLanguage(lng.code)}
                className={[
                  'px-2.5 py-1 transition-colors',
                  language === lng.code ? 'bg-accent text-white' : 'text-muted hover:bg-accent-soft hover:text-text',
                ].join(' ')}
              >
                {lng.code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-lg px-3">
          <Initials name={profile?.full_name} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-medium leading-tight">{profile?.full_name || t('common.none')}</div>
            <div className="truncate text-[14px] capitalize leading-tight text-muted">{role}</div>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
            title={t('sidebar.signOut')}
            aria-label={t('sidebar.signOut')}
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
