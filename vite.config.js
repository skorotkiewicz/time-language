import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/time-language/',
  plugins: [preact({ devToolsEnabled: false })],
  server: {
    proxy: {
      '/v1': process.env.TIME_LANGUAGE_API_URL ?? 'http://127.0.0.1:8000',
    },
  },
})
