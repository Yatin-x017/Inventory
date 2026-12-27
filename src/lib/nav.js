import { LayoutDashboard, PackageSearch, ClipboardList, Users, Wallet, Receipt, Clock, History, DatabaseBackup, Wrench, Truck, TriangleAlert } from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/', group: 'overview', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/billing', group: 'sales', labelKey: 'nav.billing', icon: Receipt },
  { to: '/bill-logs', group: 'sales', labelKey: 'nav.billLogs', icon: History },
  { to: '/manage', group: 'inventory', labelKey: 'nav.inventory', icon: PackageSearch, requireManage: true },
  { to: '/missing', group: 'inventory', labelKey: 'nav.missingItems', icon: ClipboardList },
  { to: '/repairs', group: 'inventory', labelKey: 'nav.repairs', icon: Wrench },
  { to: '/suppliers', group: 'people', labelKey: 'nav.suppliers', icon: Truck, requireManage: true },
  { to: '/customers', group: 'people', labelKey: 'nav.customers', icon: Wallet, requireCustomers: true },
  { to: '/pay-later', group: 'sales', labelKey: 'nav.payLater', icon: Clock, requireCustomers: true },
  { to: '/users', group: 'people', labelKey: 'nav.staff', icon: Users, requireOwner: true },
  { to: '/backups', group: 'admin', labelKey: 'nav.backups', icon: DatabaseBackup, requireOwner: true },
  { to: '/errors', group: 'admin', labelKey: 'nav.errors', icon: TriangleAlert, requireManage: true },
]

export const NAV_GROUPS = ['overview', 'sales', 'inventory', 'people', 'admin']
