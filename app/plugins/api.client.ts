import type { ApiResponse } from '@@/shared/types/api'

interface ApiOptions {
  toast?: boolean // default true
  headers?: Record<string, string>
  signal?: AbortSignal
}

interface RequestOptions extends ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: any
  query?: Record<string, any>
}

export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig()
  const toast = useToast()
  const router = useRouter()

  const getToken = () => {
    if (import.meta.server) return null
    try { return localStorage.getItem('auth_token') } catch { return null }
  }
  const getRefreshToken = () => {
    if (import.meta.server) return null
    try { return localStorage.getItem('auth_refresh_token') } catch { return null }
  }

  const baseURL = config.public?.apiBaseUrl || ''

  async function coreFetch<T>(url: string, opts: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query, toast: doToast = true, headers = {}, signal } = opts

    // Process query parameters
    let finalUrl = url
    if (query && Object.keys(query).length > 0) {
      const searchParams = new URLSearchParams()
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value))
        }
      })
      const queryString = searchParams.toString()
      if (queryString) {
        finalUrl = `${url}${url.includes('?') ? '&' : '?'}${queryString}`
      }
    }

    const token = getToken()
    const res = await fetch(withBase(finalUrl), {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers
      },
      body: method === 'GET' ? null : (body != null ? JSON.stringify(body) : null),
      signal: signal ?? null
    })
    //console.log('res:', res)
    if (res.status === 401 && url!='/api/user/profile') {
      // 保存当前页面路径作为登录后的重定向地址
      const currentRoute = router.currentRoute.value
      const redirectPath = currentRoute.fullPath
      // 如果当前已经在登录页面，不需要保存重定向路径
      if (redirectPath !== '/auth/login' && redirectPath !== '/auth/register') {
        if (import.meta.client) {
          sessionStorage.setItem('auth_redirect', redirectPath)
        }
      }

      // 跳转到登录页
      router.push('/auth/login')
      // 终止流程
      throw createError({ statusCode: res.status, statusMessage: res.statusText })
    }
    if (res.status !== 200) {
      if (doToast) toast.add({ title: 'Error', description: res.statusText || 'Request failed', color: 'error' })

      throw createError({ statusCode: res.status, statusMessage: res.statusText })
    }
    const json = await res.json() as ApiResponse<T>

    if (json.code !== 200) {
      if (doToast) toast.add({ title: 'Error', description: json.message || 'Request failed', color: 'error' })

      throw createError({ statusCode: json.code, statusMessage: json.message || 'Request failed' })
    }

    return json.data as T
  }

  function withBase(url: string) {
    if (url.startsWith('http')) return url
    return `${baseURL}${url}`
  }

  async function tryRefresh(): Promise<boolean> {
    const refreshToken = getRefreshToken()
    if (!refreshToken) return false
    try {
      const res = await fetch(withBase('/api/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      })
      const json = await res.json() as ApiResponse<{ user: any; tokens: { accessToken: string; refreshToken: string; expiresIn: number } }>
      if (json.code === 200 && json.data?.tokens?.accessToken) {
        if (import.meta.client) {
          localStorage.setItem('auth_token', json.data.tokens.accessToken)
          localStorage.setItem('auth_refresh_token', json.data.tokens.refreshToken)
          localStorage.setItem('auth_user', JSON.stringify(json.data.user))
          localStorage.setItem('auth_token_expires_at', (Date.now() + (json.data.tokens.expiresIn * 1000)).toString())
        }
        return true
      }
    } catch { }
    return false
  }

  const $api = {
    get<T>(url: string, options: ApiOptions & { query?: Record<string, any> } = {}) {
      return coreFetch<T>(url, { ...options, method: 'GET' })
    },
    post<T>(url: string, body?: any, options: ApiOptions = {}) {
      return coreFetch<T>(url, { ...options, method: 'POST', body })
    },
    put<T>(url: string, body?: any, options: ApiOptions = {}) {
      return coreFetch<T>(url, { ...options, method: 'PUT', body })
    },
    patch<T>(url: string, body?: any, options: ApiOptions = {}) {
      return coreFetch<T>(url, { ...options, method: 'PATCH', body })
    },
    delete<T>(url: string, options: ApiOptions = {}) {
      return coreFetch<T>(url, { ...options, method: 'DELETE' })
    }
  }

  return { provide: { api: $api } }
})
