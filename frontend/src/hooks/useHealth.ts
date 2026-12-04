import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { fetchHealth } from '../services/health'
import type { HealthResponse } from '../types/api'

function formatRequestError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const body =
        typeof error.response.data === 'string'
          ? error.response.data
          : JSON.stringify(error.response.data)
      return `HTTP ${error.response.status} · ${body}`
    }
    if (error.code === 'ECONNABORTED') {
      return '请求超时，请确认后端已启动。'
    }
    return `无法连接后端（${error.message}）。请确认 FastAPI 运行在 8000 端口。`
  }
  return error instanceof Error ? error.message : '未知错误'
}

export function useHealth() {
  const [data, setData] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)

  const refresh = useCallback(async () => {
    const current = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const response = await fetchHealth()
      if (current === requestId.current) setData(response)
    } catch (requestError) {
      if (current === requestId.current) {
        setError(formatRequestError(requestError))
        setData(null)
      }
    } finally {
      if (current === requestId.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { data, loading, error, refresh }
}