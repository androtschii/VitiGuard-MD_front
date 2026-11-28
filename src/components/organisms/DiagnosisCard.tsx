import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  diagnosisImageQueryKey,
  fetchDiagnosisImage,
  useDeleteDiagnosis,
  useDiagnosisImage,
  type DiagnosisRecord,
} from '@/api/diagnoses'
import { useMe } from '@/api/users'
import { Button } from '@/components/atoms/Button'
import { DownloadButton } from '@/components/molecules/DownloadButton'
import { ReviewDialog } from '@/components/organisms/ReviewDialog'
import { cn } from '@/lib/cn'
import { useDiagnosisExport, type ExportAction } from '@/lib/useDiagnosisExport'
import { useObjectUrl } from '@/lib/useObjectUrl'

type DiagnosisCardProps = {
  record: DiagnosisRecord
}

// Проверка в галерее истории (pr-045): фото, диагноз, участок и дата
export function DiagnosisCard({ record }: DiagnosisCardProps) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const image = useDiagnosisImage(record.id, 'thumb')
  const photoUrl = useObjectUrl(image.data)
  const remove = useDeleteDiagnosis()
  const [isConfirming, setIsConfirming] = useState(false)
  const [isReviewing, setIsReviewing] = useState(false)
  const [photoError, setPhotoError] = useState<ExportAction | null>(null)
  const [fetchingPhoto, setFetchingPhoto] = useState<ExportAction | null>(null)
  const { busy, failed, isCopied, run } = useDiagnosisExport(record)

  const handleExport = async (action: ExportAction) => {
    setFetchingPhoto(action)
    setPhotoError(null)
    try {
      const fullPhoto = await queryClient.fetchQuery({
        queryKey: diagnosisImageQueryKey(record.id, 'full'),
        queryFn: () => fetchDiagnosisImage(record.id, 'full'),
        staleTime: Infinity,
      })
      await run(action, fullPhoto)
    } catch {
      setPhotoError(action)
    } finally {
      setFetchingPhoto(null)
    }
  }

  const exportFailed = failed ?? photoError
  const isBusy = (action: ExportAction) =>
    busy === action || fetchingPhoto === action
  const isAnyBusy = busy !== null || fetchingPhoto !== null
  // Заключение дают агроном и администратор (pr-044)
  const { data: me } = useMe()
  const canReview = me?.role === 'agronomist' || me?.role === 'admin'
  const review = record.review
  const percent = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'percent',
    maximumFractionDigits: 0,
  })
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const isHealthy = record.disease === 'healthy'
  const photo = image.data

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
      <div className="aspect-square bg-muted">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={t('history.photo', {
              disease: t(`diseases.${record.disease}`),
            })}
            className="size-full object-cover"
          />
        ) : (
          <p className="flex size-full items-center justify-center p-3 text-center text-xs text-ink-subtle">
            {image.isError ? t('history.photoMissing') : t('common.loading')}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 text-sm">
        <h3
          className={cn(
            'font-semibold',
            isHealthy
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-danger',
          )}
        >
          {t(`diseases.${record.disease}`)}
        </h3>
        <p className="text-ink-muted">
          {t('diagnosis.confidence', {
            value: percent.format(record.confidence),
          })}
        </p>
        {record.owner_name && (
          <p className="text-ink">
            {t('reviewQueue.owner', { name: record.owner_name })}
          </p>
        )}
        <p className="text-ink-soft">
          {record.vineyard_name ?? t('history.noPlot')}
        </p>
        <p className="text-xs text-ink-subtle">
          <time dateTime={record.created_at}>
            {date.format(new Date(record.created_at))}
          </time>
        </p>
        {review && (
          <div className="mt-1 rounded-md border border-line bg-muted/40 p-2 text-xs text-ink-soft">
            <p className="font-medium text-ink">
              {review.disease === record.disease
                ? t('review.confirmed', {
                    reviewer: review.reviewer ?? t('review.expert'),
                  })
                : t('review.corrected', {
                    reviewer: review.reviewer ?? t('review.expert'),
                    disease: t(`diseases.${review.disease}`),
                  })}
            </p>
            {review.comment && <p>{review.comment}</p>}
          </div>
        )}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {isConfirming ? (
            <>
              <Button
                size="sm"
                variant="danger"
                isLoading={remove.isPending}
                onClick={() => remove.mutate(record.id)}
              >
                {t('history.confirmDelete')}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setIsConfirming(false)}
              >
                {t('history.cancel')}
              </Button>
            </>
          ) : (
            <>
              {canReview && (
                <Button size="sm" onClick={() => setIsReviewing(true)}>
                  {t('review.open')}
                </Button>
              )}
              {photo && (
                <>
                  <DownloadButton
                    size="sm"
                    variant="secondary"
                    aria-label={t('report.save')}
                    className="px-2.5"
                    isLoading={isBusy('pdf')}
                    failed={exportFailed === 'pdf'}
                    disabled={isAnyBusy}
                    onClick={() => void handleExport('pdf')}
                  >
                    {/* На телефоне карточка узкая: подпись прячется, значок
                        и название для диктора остаются, кнопки помещаются в строку */}
                    <span className="hidden sm:inline">PDF</span>
                  </DownloadButton>
                  <Button
                    size="sm"
                    variant="secondary"
                    title={t('share.open')}
                    className="px-2.5"
                    isLoading={isBusy('share')}
                    disabled={isAnyBusy}
                    onClick={() => void handleExport('share')}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
                    </svg>
                    <span className="sr-only">{t('share.open')}</span>
                  </Button>
                </>
              )}
              {/* Чужую проверку из очереди агронома удалить нельзя */}
              {!record.owner_name && (
                <Button
                  size="sm"
                  variant="secondary"
                  title={t('history.delete')}
                  className="px-2.5"
                  onClick={() => setIsConfirming(true)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" />
                  </svg>
                  <span className="sr-only">{t('history.delete')}</span>
                </Button>
              )}
            </>
          )}
        </div>
        {remove.isError && (
          <p role="alert" className="text-xs text-danger">
            {t('history.deleteFailed')}
          </p>
        )}
        {exportFailed && (
          <p role="alert" className="text-xs text-danger">
            {t(exportFailed === 'pdf' ? 'report.failed' : 'share.failed')}
          </p>
        )}
        <p role="status" className="text-xs text-accent empty:hidden">
          {isCopied ? t('share.copied') : ''}
        </p>
      </div>
      {/* Окно — только открытым: при каждом открытии оно начинается с текущего
          заключения */}
      {isReviewing && (
        <ReviewDialog
          record={record}
          open
          onClose={() => setIsReviewing(false)}
        />
      )}
    </article>
  )
}
