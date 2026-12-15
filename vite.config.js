import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// base: './' => kisi bhi GitHub repo naam par chal jayega
export default defineConfig({
  build: { rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'], charts: ['recharts'] } } } },
  base: './',
  build: { chunkSizeWarningLimit: 1000 },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'favicon-64.png'],
      manifest: {
        id: './',
        name: 'Kharcha – Daily Expense Tracker',
        short_name: 'Kharcha',
        description: 'Daily expenses, salary balance & reports. Data saved in your Google Drive.',
        theme_color: '#6366f1',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ],
        shortcuts: [
          { name: 'Add expense', short_name: '+ Kharcha', url: './?a=add', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Add income', short_name: '+ Income', url: './?a=income', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'History', short_name: 'History', url: './?a=history', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Reports', short_name: 'Reports', url: './?a=reports', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg}'],
        navigateFallbackDenylist: [/^\/__/]
      }
    })
  ]
})
