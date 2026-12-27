const TONE_ICON = {
  accent: 'text-muted',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

export default function StatCard({ icon: Icon, label, value, hint, tone = 'accent', className = '' }) {
  return (
    <div className={`rounded-lg border border-border bg-surface p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[15px] text-muted">{label}</span>
        <Icon size={16} className={`shrink-0 ${TONE_ICON[tone]}`} />
      </div>
      <div className="text-metric mt-2 truncate text-[24px] leading-none">{value}</div>
      {hint && <div className="mt-2 truncate text-[14px] text-muted">{hint}</div>}
    </div>
  )
}
