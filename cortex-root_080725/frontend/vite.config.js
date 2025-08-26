import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@admin': path.resolve(__dirname, './modules/admin/src'),
      '@crm': path.resolve(__dirname, './modules/crm/src'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@email_marketing': path.resolve(__dirname, './modules/email_marketing/src'),
      '@masters': path.resolve(__dirname, './modules/masters/src'),
      '@emailTemplate': path.resolve(__dirname, './shared/emailTemplate/src'),
      '@modules': path.resolve(__dirname, 'modules'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      usePolling: true
    },
    fs: {
      allow: [
        './src',
        './modules'
      ],
    }
  },
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
      },
    }
  }
}) 