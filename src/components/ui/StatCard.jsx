const TONES = {
  accent: ['bg-accent', 'from-accent/10'],
  success: ['bg-success', 'from-success/10'],
  warning: ['bg-warning', 'from-warning/10'],
  danger: ['bg-danger', 'from-danger/10'],
}

export default function StatCard({ icon: Icon, label, value, hint, tone = 'accent', className = '', onClick }) {
  const Card = onClick ? 'button' : 'div'
  return (
    <Card
      {...(onClick ? { type: 'button', onClick } : {})}
      className={`block w-full min-w-0 rounded-xl border border-border bg-gradient-to-t ${TONES[tone][1]} via-surface to-surface p-4 text-left shadow-card ${onClick ? 'cursor-pointer hover:border-accent' : ''} ${className}`}
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${TONES[tone][0]}`}>
          <Icon size={22} />
        </span>
        <div className="min-w-0">
          <div className="truncate text-[15px] text-muted">{label}</div>
          <div className="text-metric mt-1 truncate text-[24px] leading-tight">{value}</div>
          {hint && <div className="mt-1 truncate text-[13px] text-muted">{hint}</div>}
        </div>
      </div>
    </Card>
  )
}
