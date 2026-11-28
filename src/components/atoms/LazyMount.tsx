import { useEffect, useState, type ReactNode } from 'react'

export type LazyMountProps = {
  children: ReactNode
  minHeight?: number | string
  rootMargin?: string
  className?: string
}

// Откладывает монтирование тяжёлого блока (и его запросов) до приближения к экрану.
// В старых браузерах и тестовом окружении без IntersectionObserver монтирует сразу
export function LazyMount({
  children,
  minHeight = 320,
  rootMargin = '200px',
  className,
}: LazyMountProps) {
  const [isMounted, setIsMounted] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )
  const [target, setTarget] = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    if (isMounted || !target) return

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry?.isIntersecting) {
          setIsMounted(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )

    observer.observe(target)
    return () => observer.disconnect()
  }, [isMounted, target, rootMargin])

  if (isMounted) {
    return <>{children}</>
  }

  return (
    <div
      ref={setTarget}
      style={{ minHeight }}
      className={className}
      aria-hidden="true"
    />
  )
}
