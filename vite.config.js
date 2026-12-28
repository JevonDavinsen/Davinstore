import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Server toko ikut jalan bareng npm run dev, jadi cukup satu perintah.
const api = { name: 'davinstore-api', apply: 'serve', async configureServer(s) {
  const { boot, serve } = await import('./server/boot.js'), { app, close } = await boot()
  s.middlewares.use((req, res, next) => (req.url.startsWith('/api/') ? serve(app, req, res) : next())); s.httpServer?.on('close', close)
} }
export default defineConfig({ plugins: [react(), api], server: { watch: { ignored: ['**/data/**', '**/art/**'] } } })
