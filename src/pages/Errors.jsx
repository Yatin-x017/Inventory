import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CircleCheck, Copy, Trash2 } from 'lucide-react'
import { readErrors, subscribeErrors, clearErrors } from '../lib/errorLog'
import { useLanguage } from '../context/LanguageContext'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'

export default function Errors() {
  const { t, language } = useLanguage()
  const [errors, setErrors] = useState(readErrors)
  useEffect(() => subscribeErrors(setErrors), [])
  const when = (at) => new Date(at).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(
        errors.map((e) => `[${new Date(e.at).toISOString()}] ${e.source} on ${e.page}: ${e.message}\n${e.detail}`).join('\n\n')
      )
      toast.success(t('errors.copied'))
    } catch {
      toast.message(t('errors.copyFailed'))
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold">{t('errors.title')}</h1>
          <p className="mt-1 text-muted">{t('errors.subtitle')}</p>
        </div>
        {errors.length > 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={copyAll}><Copy size={16} /> {t('errors.copy')}</Button>
            <Button variant="danger" onClick={() => window.confirm(t('errors.clearConfirm')) && clearErrors()}>
              <Trash2 size={16} /> {t('errors.clear')}
            </Button>
          </div>
        )}
      </div>

      {errors.length === 0 ? (
        <EmptyState icon={CircleCheck} title={t('errors.noneTitle')} description={t('errors.noneBody')} />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {errors.map((e) => (
            <li key={e.id} className="px-4 py-3">
              <p className="break-words text-[17px] font-medium">{e.message}</p>
              <p className="mt-1 text-[16px] text-muted">{when(e.at)}, {e.source}, {e.page}</p>
              {e.detail && (
                <details className="mt-1">
                  <summary className="cursor-pointer py-2 text-[16px] font-medium text-accent">{t('errors.details')}</summary>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-bg p-3 text-[16px]">{e.detail}</pre>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
