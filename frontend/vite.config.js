import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],
  server: {
    // The app and API share one address, so login cookies stay same-site
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
