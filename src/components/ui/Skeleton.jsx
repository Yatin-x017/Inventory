export default function Skeleton({ rows = 4, className = '' }) {
  return (
    <div role="status" aria-label="Loading" className={`flex flex-col gap-2 py-3 ${className}`}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg border border-border bg-surface motion-reduce:animate-none">
          <div className="m-4 h-3 rounded bg-border" style={{ width: `${65 - (i % 3) * 14}%` }} />
        </div>
      ))}
    </div>
  )
}
