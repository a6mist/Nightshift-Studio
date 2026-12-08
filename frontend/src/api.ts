const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')
const API_KEY = import.meta.env.VITE_API_KEY?.trim() ?? ''

export type JobStatus = 'working' | 'review' | 'posting' | 'published' | 'rejected'

export type ApiJob = {
  id: number
  topic: string
  length_seconds: number
  budget_cap_usd: number
  cost_usd: number
  platforms: string[]
  status: JobStatus
  stage: number
  revision: number
  reference_url: string | null
  title: string | null
  scenes: string[] | null
  copy: Record<string, string> | null
  video_url: string | null
  notes: string | null
  created_at: number
  logs?: { ts: number; message: string }[]
  approvals?: { decision: string; notes: string | null; decided_at: number }[]
  publish_results?: { platform: string; status: string; url: string | null; error: string | null }[]
  stage_name?: string | null
  role?: string | null
}

export type NewBriefRequest = {
  topic: string
  length_seconds: number
  budget_cap_usd: number
  platforms: string[]
  reference_url: string
}

export type ApiEvent = {
  type: string
  job_id: number
  role?: string | null
  text?: string
  status?: JobStatus
  stage?: number
}

export type StreamStatus = 'connecting' | 'connected' | 'reconnecting'

function errorMessage(payload: unknown): string | undefined {
  if (typeof payload === 'string') return payload || undefined
  if (typeof payload !== 'object' || payload === null) return undefined

  const detail = (payload as Record<string, unknown>).detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const first = detail[0]
    if (typeof first === 'object' && first !== null) {
      const message = (first as Record<string, unknown>).msg
      if (typeof message === 'string') return message
    }
  }
  return undefined
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (API_KEY) headers.set('x-api-key', API_KEY)
  if (init.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }

  const response = await fetch(`${API_URL}${path}`, { ...init, headers })
  const responseText = await response.text()
  let payload: unknown = null
  if (responseText) {
    try {
      payload = JSON.parse(responseText)
    } catch {
      payload = responseText
    }
  }

  if (!response.ok) {
    throw new Error(errorMessage(payload) ?? `Request failed (${response.status}).`)
  }
  return payload as T
}

export function createBrief(brief: NewBriefRequest): Promise<ApiJob> {
  return request<ApiJob>('/briefs', { method: 'POST', body: JSON.stringify(brief) })
}

export function listJobs(): Promise<ApiJob[]> {
  return request<ApiJob[]>('/jobs')
}

export function getJob(id: number): Promise<ApiJob> {
  return request<ApiJob>(`/jobs/${id}`)
}

export function approveJob(id: number): Promise<ApiJob> {
  return request<ApiJob>(`/jobs/${id}/approve`, { method: 'POST' })
}

export function requestJobChanges(id: number, notes: string): Promise<ApiJob> {
  return request<ApiJob>(`/jobs/${id}/request-changes`, {
    method: 'POST',
    body: JSON.stringify({ notes }),
  })
}

export function rejectJob(id: number): Promise<ApiJob> {
  return request<ApiJob>(`/jobs/${id}/reject`, { method: 'POST' })
}

export function connectToEventStream(
  onEvent: (event: ApiEvent) => void,
  onStatus: (status: StreamStatus) => void,
  onError: (error: Error) => void,
): () => void {
  const url = new URL(`${API_URL}/events`)
  if (API_KEY) url.searchParams.set('key', API_KEY)

  onStatus('connecting')
  const source = new EventSource(url)
  source.onopen = () => onStatus('connected')
  source.onerror = () => onStatus('reconnecting')
  source.onmessage = ({ data }) => {
    let parsed: unknown
    try {
      parsed = JSON.parse(data)
    } catch {
      onError(new Error('The backend sent an invalid event.'))
      return
    }

    if (typeof parsed !== 'object' || parsed === null) {
      onError(new Error('The backend sent an invalid event.'))
      return
    }
    const record = parsed as Record<string, unknown>
    if (typeof record.type !== 'string' || typeof record.job_id !== 'number') {
      onError(new Error('The backend sent an invalid event.'))
      return
    }
    onEvent(parsed as ApiEvent)
  }

  return () => source.close()
}
