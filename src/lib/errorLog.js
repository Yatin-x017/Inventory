import { toast } from 'sonner'

// Errors are kept in this browser only (no database changes). Newest first.
const KEY = 'dr-error-log'
const MAX = 200
const listeners = new Set()

export function readErrors() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* storage full or blocked */ }
  listeners.forEach((fn) => fn(list))
}

export function subscribeErrors(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export const clearErrors = () => write([])

export function logError(source, error, detail = '') {
  const message = String(error?.message ?? error ?? 'Unknown error').slice(0, 500)
  const now = Date.now()
  const list = readErrors()
  const last = list[0]
  if (last && last.message === message && last.source === source && now - last.at < 2000) return
  write([
    { id: `${now}-${Math.random().toString(36).slice(2, 7)}`, at: now, source, message,
      detail: String(detail || error?.stack || '').slice(0, 1500), page: window.location.pathname },
    ...list,
  ].slice(0, MAX))
}

// Wraps fetch for the database client. It only observes: the request and the
// response are passed through unchanged. Request bodies and query strings are
// never logged, since they can hold passwords and phone numbers.
export async function loggingFetch(input, init) {
  const url = new URL(typeof input === 'string' ? input : input.url ?? String(input))
  const what = `${init?.method ?? input.method ?? 'GET'} ${url.pathname}`
  try {
    const res = await fetch(input, init)
    if (res.status >= 400) {
      res.clone().json()
        .then((b) => logError('Server', b.message || b.msg || b.error_description || b.error || res.statusText, `${what} (${res.status})`))
        .catch(() => logError('Server', `Request failed (${res.status})`, what))
      window.dispatchEvent(new CustomEvent('dr-request-failed'))
    }
    return res
  } catch (err) {
    if (err.name !== 'AbortError') {
      logError('Network', err, what)
      window.dispatchEvent(new CustomEvent('dr-request-failed'))
    }
    throw err
  }
}

export function installErrorHandlers() {
  window.addEventListener('error', (e) => logError('App', e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => logError('App', e.reason))

  const consoleError = console.error.bind(console)
  console.error = (...args) => {
    const err = args.find((a) => a instanceof Error)
    logError('Console', args.filter((a) => typeof a === 'string').join(' ') || err, err?.stack)
    consoleError(...args)
  }

  // Every red message shown to staff is also recorded.
  const showError = toast.error
  toast.error = (message, options) => {
    if (typeof message === 'string') logError('Shown to user', message)
    return showError(message, options)
  }
}
