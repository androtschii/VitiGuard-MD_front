import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import {
  diagnosisImageQueryKey,
  fetchDiagnosisImage,
  useDiagnosisImage,
} from './diagnoses'
import { server } from '@/test/server'

describe('diagnoses API', () => {
  it('формирует правильный queryKey для миниатюры и полного фото', () => {
    expect(diagnosisImageQueryKey('rec-1', 'thumb')).toEqual([
      'diagnoses',
      'rec-1',
      'image',
      'thumb',
    ])
    expect(diagnosisImageQueryKey('rec-1', 'full')).toEqual([
      'diagnoses',
      'rec-1',
      'image',
      'full',
    ])
    expect(diagnosisImageQueryKey('rec-1')).toEqual([
      'diagnoses',
      'rec-1',
      'image',
      'full',
    ])
  })

  it('fetchDiagnosisImage отправляет size только для thumb', async () => {
    const requestedSizes: (string | null)[] = []
    server.use(
      http.get('/api/v1/diagnoses/:id/image', ({ request }) => {
        const url = new URL(request.url)
        requestedSizes.push(url.searchParams.get('size'))
        return HttpResponse.arrayBuffer(
          new Uint8Array([255, 216, 255]).buffer,
          { headers: { 'Content-Type': 'image/jpeg' } },
        )
      }),
    )

    await fetchDiagnosisImage('d-1', 'thumb')
    expect(requestedSizes).toEqual(['thumb'])

    await fetchDiagnosisImage('d-1', 'full')
    expect(requestedSizes).toEqual(['thumb', null])

    await fetchDiagnosisImage('d-1')
    expect(requestedSizes).toEqual(['thumb', null, null])
  })

  it('useDiagnosisImage запрашивает миниатюру через хук', async () => {
    const requestedSizes: (string | null)[] = []
    server.use(
      http.get('/api/v1/diagnoses/:id/image', ({ request }) => {
        const url = new URL(request.url)
        requestedSizes.push(url.searchParams.get('size'))
        return HttpResponse.arrayBuffer(
          new Uint8Array([255, 216, 255]).buffer,
          { headers: { 'Content-Type': 'image/jpeg' } },
        )
      }),
    )

    const queryClient = new QueryClient()
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children)

    const { result } = renderHook(() => useDiagnosisImage('d-2', 'thumb'), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(requestedSizes).toEqual(['thumb'])
    expect(result.current.data).toBeInstanceOf(Blob)
  })
})
