
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: 'autoUpdate',

      manifest: {
        name: 'CampusShelf - Campus Bookstore',
        short_name: 'CampusShelf',
        description: 'A mobile-first campus bookstore application',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fffaf5',
        theme_color: '#402640',

        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },

      workbox: {
        cleanupOutdatedCaches: true,

        runtimeCaching: [
          {
            // Cache public product catalog only
            urlPattern: ({ url, request }) =>
              request.method === 'GET' &&
              (
                url.pathname === '/api/v1/products' ||
                url.pathname.startsWith('/api/v1/products/')
              ),

            handler: 'NetworkFirst',

            options: {
              cacheName: 'api-cache',
              networkTimeoutSeconds: 5,

              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24
              },

              cacheableResponse: {
                statuses: [200]
              }
            }
          },

          {
            // Cache product and other display images
            urlPattern: ({ request }) =>
              request.method === 'GET' &&
              request.destination === 'image',

            handler: 'CacheFirst',

            options: {
              cacheName: 'image-cache',

              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },

              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ]
})
