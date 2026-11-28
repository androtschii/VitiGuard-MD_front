import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LazyMount } from './LazyMount'

describe('LazyMount', () => {
  const originalIntersectionObserver = window.IntersectionObserver

  afterEach(() => {
    if (originalIntersectionObserver) {
      window.IntersectionObserver = originalIntersectionObserver
    } else {
      delete (window as unknown as { IntersectionObserver?: unknown })
        .IntersectionObserver
    }
    vi.restoreAllMocks()
  })

  it('без IntersectionObserver монтирует содержимое сразу', () => {
    delete (window as unknown as { IntersectionObserver?: unknown })
      .IntersectionObserver

    render(
      <LazyMount>
        <div>Контент без observer</div>
      </LazyMount>,
    )

    expect(screen.getByText('Контент без observer')).toBeInTheDocument()
  })

  it('с IntersectionObserver монтирует после пересечения и отключает наблюдение', () => {
    let observerCallback: IntersectionObserverCallback | null = null
    const disconnect = vi.fn()
    const observe = vi.fn()

    class MockObserver implements IntersectionObserver {
      readonly root: Element | Document | null = null
      readonly rootMargin: string
      readonly scrollMargin = '0px'
      readonly thresholds: ReadonlyArray<number> = []

      constructor(
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit,
      ) {
        observerCallback = callback
        this.rootMargin = options?.rootMargin ?? '0px'
      }

      disconnect = disconnect
      observe = observe
      takeRecords = vi.fn(() => [])
      unobserve = vi.fn()
    }

    window.IntersectionObserver = MockObserver

    render(
      <LazyMount minHeight={400} rootMargin="150px" className="test-holder">
        <div>Ленивый контент</div>
      </LazyMount>,
    )

    // До пересечения — только заглушка
    expect(screen.queryByText('Ленивый контент')).toBeNull()
    const placeholder = document.querySelector('.test-holder')
    expect(placeholder).toBeInTheDocument()
    expect(placeholder).toHaveStyle({ minHeight: '400px' })
    expect(observe).toHaveBeenCalled()

    // Ложное срабатывание (не пересекает) — контент ещё не появляется
    act(() => {
      if (observerCallback) {
        observerCallback(
          [{ isIntersecting: false } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        )
      }
    })
    expect(screen.queryByText('Ленивый контент')).toBeNull()
    expect(disconnect).not.toHaveBeenCalled()

    // Пересечение — контент монтируется, наблюдение отключается
    act(() => {
      if (observerCallback) {
        observerCallback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        )
      }
    })
    expect(screen.getByText('Ленивый контент')).toBeInTheDocument()
    expect(disconnect).toHaveBeenCalled()
  })

  it('отписывается при размонтировании до пересечения', () => {
    const disconnect = vi.fn()
    const observe = vi.fn()

    class MockObserver implements IntersectionObserver {
      readonly root: Element | Document | null = null
      readonly rootMargin = '0px'
      readonly scrollMargin = '0px'
      readonly thresholds: ReadonlyArray<number> = []

      disconnect = disconnect
      observe = observe
      takeRecords = vi.fn(() => [])
      unobserve = vi.fn()
    }

    window.IntersectionObserver = MockObserver

    const { unmount } = render(
      <LazyMount>
        <div>Ленивый блок</div>
      </LazyMount>,
    )

    expect(observe).toHaveBeenCalled()
    expect(disconnect).not.toHaveBeenCalled()

    unmount()
    expect(disconnect).toHaveBeenCalled()
  })
})
