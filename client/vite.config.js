import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      injectManifest: {
        // offline.html (in public/) is a plain file in the dist output, so
        // this glob picks it up like any other precached asset — sw.js
        // looks it up via workbox-precaching's matchPrecache, which knows
        // how to resolve the revisioned cache key back to its plain URL.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // brand/ logo-pack files the app never loads (print/one-colour
        // variants, large PNG logos used only by emails, the OG image copy)
        // stay out of the precache; they're still served normally. Each
        // precached file's revision is its content hash, so replaced icons
        // and logos reach installed PWAs automatically on the next update.
        globIgnores: [
          'brand/*-navy.*',
          'brand/*-white.*',
          'brand/kaytech-logo-*.png',
          'brand/kaytech-icon-dark.png',
          'brand/kaytech-icon-light.png',
          'brand/kaytech-app-icon.*',
          'brand/og-image.png',
        ],
      },
      injectRegister: false,
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'favicon.ico',
        'apple-touch-icon.png',
      ],
      manifest: {
        name: 'KayTech Hub',
        short_name: 'KayTech',
        description: 'Practical, job-ready tech courses, business mentorship, and a co-working space in Port Harcourt.',
        theme_color: '#10142B',
        background_color: '#10142B',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          // "any" and "maskable" are separate entries on purpose: one icon
          // marked "any maskable" gets cropped badly in one context or the other.
          { src: '/brand/kaytech-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/brand/kaytech-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/brand/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      devOptions: {
        // Lets `npm run dev` also register a (dev-mode) service worker so
        // install/offline behavior can be poked at without a full build —
        // DevTools throttling/offline still needs `npm run build && npm run
        // preview` for the real precached-asset behavior, see README notes.
        enabled: true,
        type: 'module',
      },
    }),
  ],
})
