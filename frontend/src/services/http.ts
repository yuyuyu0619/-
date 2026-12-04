import axios from 'axios'

// 开发环境默认走 Vite 代理 /api -> http://127.0.0.1:8000
// 部署时设置 VITE_API_BASE_URL 指向真实网关。
const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

export const http = axios.create({
  baseURL,
  timeout: 8000,
  headers: { Accept: 'application/json' },
})