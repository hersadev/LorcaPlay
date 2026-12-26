import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// Se publica en GitHub Pages bajo /LorcaPlay/ (también en desarrollo, para que coincidan las rutas)
export default defineConfig({
  base: '/LorcaPlay/',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      // La app avisa de las versiones nuevas en lugar de recargarse sola
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      pwaAssets: { config: true },
      manifest: {
        name: 'LorcaPlay',
        short_name: 'LorcaPlay',
        description: 'Colección, contador de lore y tablero para Disney Lorcana',
        lang: 'es',
        theme_color: '#14122b',
        background_color: '#0d0b1f',
        display: 'standalone',
        orientation: 'portrait',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        runtimeCaching: [
          {
            // Datos de cartas (también se guardan en IndexedDB)
            urlPattern: ({ url }) => url.origin === 'https://api.lorcast.com',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'lorcast-api',
              networkTimeoutSeconds: 6,
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Motor y datos del reconocimiento de texto del escáner
            urlPattern: ({ url }) => url.origin === 'https://cdn.jsdelivr.net',
            handler: 'CacheFirst',
            options: {
              cacheName: 'ocr',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 180 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Imágenes: sin CORS (respuestas opacas), así que se limita el número
            urlPattern: ({ url }) => url.origin === 'https://cards.lorcast.io',
            handler: 'CacheFirst',
            options: {
              cacheName: 'lorcast-images',
              expiration: {
                maxEntries: 400,
                maxAgeSeconds: 60 * 60 * 24 * 90,
                purgeOnQuotaError: true,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
