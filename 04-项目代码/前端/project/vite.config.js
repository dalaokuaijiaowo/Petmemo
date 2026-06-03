import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
  ],
  server: {
    host: "0.0.0.0",
    port: "3001",
    allowedHosts: [
      'iykprtbusjbu.sealoshzh.site',
      'vlqzmhfqfhwh.sealoshzh.site',
      'xviipsklzgxv.sealoshzh.site',
      'djopyeonmvbq.sealoshzh.site',
      'krdefijpwinf.sealoshzh.site'
    ]
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
