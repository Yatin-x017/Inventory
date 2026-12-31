// YYYY-MM-DD in the device's own time zone. toISOString() gives the UTC date,
// which in India is still "yesterday" until 5:30 AM.
export function localDate(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
