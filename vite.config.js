import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Real-data backend for `npm run dev`: requests to /api/* are forwarded here.
  // Set VITE_API_PROXY_TARGET in .env.local (e.g. http://localhost:8080). /demo never uses it.
  const apiTarget = env.VITE_API_PROXY_TARGET

  return {
    plugins: [react()],
    server: {
      port: 5177,
      ...(apiTarget && {
        proxy: { '/api': { target: apiTarget, changeOrigin: true } },
      }),
    },
  }
})
