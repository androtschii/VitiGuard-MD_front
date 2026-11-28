import { http, HttpResponse } from 'msw'
import type { AccessToken } from '@/api/auth'
import type {
  PhenologyEstimate,
  TerroirBioclimaticProfile,
} from '@/api/bioclimatic'
import type { Diagnosis } from '@/api/diagnosis'
import type { ApiInfo } from '@/api/info'
import type { VineResult } from '@/api/vine'

export const apiInfo: ApiInfo = {
  name: 'VitiGuard MD API',
  version: '0.1.0',
  environment: 'test',
}

export const tokens: AccessToken = {
  access_token: 'access',
  token_type: 'bearer',
}

export const diagnosis: Diagnosis = {
  model: 'efficientnet_b0',
  disease: 'powdery_mildew',
  confidence: 0.9312,
  low_confidence: false,
  top: [
    { disease: 'powdery_mildew', probability: 0.9312 },
    { disease: 'downy_mildew', probability: 0.0411 },
    { disease: 'healthy', probability: 0.0156 },
    { disease: 'leaf_blight', probability: 0.0067 },
    { disease: 'esca', probability: 0.0034 },
    { disease: 'black_rot', probability: 0.002 },
  ],
  heatmap: 'data:image/png;base64,aGVhdG1hcA==',
  lesion: { mask: 'data:image/png;base64,bWFzaw==', severity: 0.18 },
}

export const vine: VineResult = {
  model: 'vine_yolo11n',
  version: '3f1c9a0b7d2e4f60',
  image_width: 1280,
  image_height: 720,
  trunks: 2,
  bunches: 1,
  detections: [
    { label: 'trunk', confidence: 0.81, box: [0.14, 0.68, 0.19, 1] },
    { label: 'bunch', confidence: 0.74, box: [0.77, 0.27, 0.82, 0.33] },
    { label: 'trunk', confidence: 0.3, box: [0.94, 0.8, 1, 1] },
  ],
}

export const phenologyEstimate: PhenologyEstimate = {
  current_bbch: 75,
  current_stage_name: 'Смыкание ягод (размер «горошина»)',
  accumulated_gdd: 820.5,
  next_bbch: 81,
  next_stage_name: 'Начало созревания (веaison)',
  gdd_to_next: 160.0,
  progress_percentage: 45.2,
  is_season_complete: false,
  variety_name: 'feteasca_regala',
}

export const terroirIndices: TerroirBioclimaticProfile = {
  winkler: {
    gdd_sum: 1720.5,
    region_class: 'Region III',
    region_title: 'Тёплый климат (Warm)',
    suitable_varieties: [
      'Cabernet Sauvignon',
      'Merlot',
      'Fetească Neagră',
      'Rară Neagră',
      'Syrah',
    ],
  },
  huglin: {
    hi_value: 2140.0,
    thermal_class: 'HI-4 (Тёплый)',
    thermal_description:
      'Отлично вызревают позднеспелые красные сорта: Fetească Neagră, Cabernet Sauvignon, Rară Neagră.',
  },
  cool_night: {
    ci_temperature: 13.2,
    night_class: 'CI+1 (Прохладные ночи)',
    aroma_color_potential:
      'Прекрасный баланс созревания сахаров, фенолов и ароматических предшественников.',
  },
  selyaninov: {
    htc_value: 0.85,
    moisture_class: 'Слабозасушливая зона (умеренный дефицит)',
    irrigation_need:
      'Оптимальный лёгкий водный стресс для качества красных сортов; орошение по датчикам влажности почвы.',
  },
}

export const handlers = [
  http.post('/api/v1/ai/vine/detect', () => HttpResponse.json(vine)),
  http.post('/api/v1/ai/diagnose', () => HttpResponse.json(diagnosis)),
  http.get('/api/v1/varieties', () =>
    HttpResponse.json([
      { id: 'merlot', name: 'Merlot', berry_color: 'red' },
      { id: 'feteasca-neagra', name: 'Fetească Neagră', berry_color: 'red' },
    ]),
  ),
  http.get('/api/v1/vineyards/:id/context', () =>
    HttpResponse.json({
      osm_overlap_ratio: 0.42,
      osm_vineyards_within_1km: 8,
      nearest_osm_distance_m: 27.4,
      district: { iso: 'MD-CU', name: 'Chișinău' },
    }),
  ),
  // Свои данные и удаление аккаунта (закон 195/2024)
  http.get(
    '/api/v1/users/me/export',
    () =>
      new HttpResponse(new Uint8Array([0x7b, 0x7d]), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition':
            'attachment; filename="vitiguard-data-2026-06-10.json"',
        },
      }),
  ),
  http.delete(
    '/api/v1/users/me',
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.get('/api/v1/vineyards/:id/risks', () => HttpResponse.json([])),
  http.get('/api/v1/vineyards/:id/risks/outlook', () =>
    HttpResponse.json({
      members: 40,
      days: [],
      downy_week: null,
      powdery_week: null,
    }),
  ),
  http.get('/api/v1/vineyards/:id/risks/next-day', () =>
    HttpResponse.json(null),
  ),
  http.get('/api/v1/vineyards/:id/bioclimatic/phenology-estimate', () =>
    HttpResponse.json(phenologyEstimate),
  ),
  http.get('/api/v1/vineyards/:id/bioclimatic/indices', () =>
    HttpResponse.json(terroirIndices),
  ),
  http.get('/api/v1/vineyards/:id/treatments', () => HttpResponse.json([])),
  http.get('/api/v1/vineyards/:id/treatments/plan', () =>
    HttpResponse.json({
      today: '2026-06-10',
      protected_until: { downy_mildew: null, powdery_mildew: null },
      recommendations: [],
    }),
  ),
  http.post('/api/v1/vineyards/:id/treatments', async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>
    return HttpResponse.json(
      {
        id: 'treatment-1',
        vineyard_id: params.id,
        created_at: '2026-06-10T09:00:00Z',
        updated_at: '2026-06-10T09:00:00Z',
        ...body,
      },
      { status: 201 },
    )
  }),
  http.delete(
    '/api/v1/vineyards/:id/treatments/:treatmentId',
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.get('/api/v1/vineyards/:id/report.pdf', () => {
    return new HttpResponse(new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition':
          'attachment; filename="vitiguard-report-2026-06-10.pdf"',
      },
    })
  }),
  http.get('/api/v1/vineyards/:id/data', ({ request }) => {
    const url = new URL(request.url)
    const format = url.searchParams.get('format') ?? 'xlsx'
    const ext = format === 'csv' ? 'zip' : 'xlsx'
    const mime =
      format === 'csv'
        ? 'application/zip'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    return new HttpResponse(new Uint8Array([0x50, 0x4b]), {
      headers: {
        'Content-Type': mime,
        'Content-Disposition': `attachment; filename="vitiguard-data-2026-03-01-2026-06-10.${ext}"`,
      },
    })
  }),
  http.get('/api/v1/risks/today', () => HttpResponse.json([])),
  http.get('/api/v1/alerts', () =>
    HttpResponse.json({ items: [], total: 0, page: 1, size: 20, pages: 0 }),
  ),
  http.get('/api/v1/alerts/unread-count', () =>
    HttpResponse.json({ count: 0 }),
  ),
  http.get('/api/v1/users/me/notifications', () =>
    HttpResponse.json({ alert_level: 'high' }),
  ),
  http.get('/api/v1/users/me', () =>
    HttpResponse.json({
      id: 'user-1',
      email: 'ion@example.md',
      full_name: 'Ион',
      role: 'user',
      is_active: true,
      telegram_linked: false,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
    }),
  ),
  http.get('/api/v1/diagnoses', () =>
    HttpResponse.json({ items: [], total: 0, page: 1, size: 12, pages: 0 }),
  ),
  http.get('/api/v1/diagnoses/:id/image', ({ request }) => {
    const url = new URL(request.url)
    const size = url.searchParams.get('size')
    if (size !== null && size !== 'thumb' && size !== 'full') {
      return HttpResponse.json({ detail: 'Неверный размер' }, { status: 400 })
    }
    return HttpResponse.arrayBuffer(new Uint8Array([255, 216, 255]).buffer, {
      headers: { 'Content-Type': 'image/jpeg' },
    })
  }),
  http.get('/api/v1/ai/models/classifier', () =>
    HttpResponse.json({
      name: 'efficientnet_b0',
      classes: [
        'healthy',
        'black_rot',
        'esca',
        'leaf_blight',
        'downy_mildew',
        'powdery_mildew',
      ],
      image_size: 224,
      mean: [0.485, 0.456, 0.406],
      std: [0.229, 0.224, 0.225],
      version: '3f1c9a0b7d2e4f60',
      size_bytes: 16_036_543,
    }),
  ),
  http.get('/api/v1/weather/current', () =>
    HttpResponse.json({
      observed_at: '2026-10-16T14:30:00Z',
      temperature_c: 9.6,
      relative_humidity: 71,
      precipitation_mm: 0,
    }),
  ),
  http.get('/api/v1/osm/vineyards', () =>
    HttpResponse.json({ type: 'FeatureCollection', features: [] }),
  ),
  http.get('/api/v1/vineyards', () =>
    HttpResponse.json({ items: [], total: 0, page: 1, size: 100, pages: 0 }),
  ),
  http.post('/api/v1/vineyards', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    return HttpResponse.json(
      {
        id: 'vineyard-1',
        name: body.name,
        geometry: body.geometry,
        area_ha: 1.69,
        variety: null,
        planting_year: body.planting_year ?? null,
        created_at: '2026-10-12T10:00:00Z',
        updated_at: '2026-10-12T10:00:00Z',
      },
      { status: 201 },
    )
  }),
  http.get('/api/v1/info', () => HttpResponse.json(apiInfo)),
  http.post('/api/v1/auth/login', () => HttpResponse.json(tokens)),
  http.post('/api/v1/auth/refresh', () => HttpResponse.json(tokens)),
  http.post('/api/v1/auth/logout', () =>
    HttpResponse.json(null, { status: 204 }),
  ),
  http.post('/api/v1/auth/password-reset', () =>
    HttpResponse.json(null, { status: 202 }),
  ),
  http.post('/api/v1/auth/password-reset/confirm', () =>
    HttpResponse.json(null, { status: 204 }),
  ),
  http.post('/api/v1/auth/register', async ({ request }) => {
    const body = (await request.json()) as Record<string, string>
    return HttpResponse.json(
      {
        id: 'user-1',
        email: body.email,
        full_name: body.full_name,
        role: body.role,
      },
      { status: 201 },
    )
  }),
]
