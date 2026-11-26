import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Any request that starts with /api is forwarded to the Express backend.
    // The browser thinks everything comes from one website, so there are no
    // CORS problems in development.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
