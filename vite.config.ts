import { defineConfig } from 'vite'

export default defineConfig({
  build: { assetsInlineLimit: 1024 },
  server: {
    watch: { ignored: ['**/qa/**', '**/test-results/**', '**/docs/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**'] },
  },
})
