import { queryClient } from './queryClient'

export interface ApiErrorBody {
  error: { code: string; message: string }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null
  }
  const text = await response.text()
  if (!text) {
    return null
  }
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new ApiError(response.status, 'BAD_RESPONSE', 'Respuesta no válida del servidor')
  }
}

function toApiError(status: number, body: unknown): ApiError {
  if (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof (body as ApiErrorBody).error === 'object'
  ) {
    const { code, message } = (body as ApiErrorBody).error
    return new ApiError(status, code, message)
  }
  return new ApiError(status, 'UNKNOWN', `Error ${status} del servidor`)
}

const REQUEST_TIMEOUT_MS = 15_000

// Rutas cuyo 401 es real (credenciales inválidas o refresh token malo):
// nunca deben disparar el flujo de renovación.
const NO_REFRESH_PATHS = new Set(['/api/auth/login', '/api/auth/refresh'])

// Single-flight: todas las peticiones 401 concurrentes comparten un solo
// intento de refresh. Falla => sesión muerta hasta el próximo login OK.
let refreshPromise: Promise<boolean> | null = null
let sessionDead = false

function sessionExpired(): void {
  if (sessionDead) return
  sessionDead = true
  void queryClient.invalidateQueries({ queryKey: ['session'] })
}

function tryRefresh(): Promise<boolean> {
  if (sessionDead) {
    return Promise.resolve(false)
  }
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function request<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body !== undefined && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  let response: Response
  try {
    response = await fetch(path, {
      credentials: 'include',
      ...init,
      headers,
      signal: init.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError(0, 'TIMEOUT', 'El servidor no responde. Inténtalo de nuevo.')
    }
    throw new ApiError(0, 'NETWORK', 'No se pudo conectar con el servidor.')
  }

  if (response.status === 401 && !NO_REFRESH_PATHS.has(path)) {
    if (retried) {
      sessionExpired()
    } else {
      const refreshed = await tryRefresh()
      if (refreshed) {
        return request<T>(path, init, true)
      }
      sessionExpired()
    }
  } else if (response.ok && path === '/api/auth/login') {
    sessionDead = false
  }

  const body = await parseBody(response)
  if (!response.ok) {
    throw toApiError(response.status, body)
  }
  return body as T
}

// Entry point para peticiones con body no-JSON (FormData en subidas).
// Hereda el mismo flujo de refresh-on-401 que `api`.
export function apiRequest<T>(path: string, init: RequestInit): Promise<T> {
  return request<T>(path, init)
}

export const api = {
  get<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'GET' })
  },
  post<T>(path: string, data?: unknown): Promise<T> {
    return request<T>(path, {
      method: 'POST',
      body: data === undefined ? undefined : JSON.stringify(data),
    })
  },
  patch<T>(path: string, data?: unknown): Promise<T> {
    return request<T>(path, {
      method: 'PATCH',
      body: data === undefined ? undefined : JSON.stringify(data),
    })
  },
  put<T>(path: string, data?: unknown): Promise<T> {
    return request<T>(path, {
      method: 'PUT',
      body: data === undefined ? undefined : JSON.stringify(data),
    })
  },
  del<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'DELETE' })
  },
}
