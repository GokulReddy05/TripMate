import process from 'node:process'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],
  server: {
    // The app and API share one address, so login cookies stay same-site
    proxy: {
      '/api': {
        target: process.env.API_URL ?? 'http://localhost:4000',
        // Tells the backend which address Google login should return to
        changeOrigin: false,
      },
    },
  },
})
