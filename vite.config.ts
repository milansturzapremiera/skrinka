import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [react(), tailwindcss(), VitePWA({
    registerType: 'prompt',
    includeAssets: ['icon.svg', 'icons/*.png'],
    manifest: {
      name: 'ILUMI INTERIOR — 3D štúdio', short_name: 'ILUMI 3D',
      description: 'Interaktívna prezentácia skrinky', lang: 'sk',
      theme_color: '#eeede8', background_color: '#eeede8', display: 'standalone',
      start_url: '/', scope: '/',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2,glb,hdr,mp3}'],
      maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
      navigateFallbackDenylist: [/^\/models\//, /^\/environments\//],
      cleanupOutdatedCaches: true,
    },
  })],
  build: {
    rollupOptions: { output: { manualChunks: { three: ['three'], 'react-three': ['@react-three/fiber', '@react-three/drei'] } } },
  },
})
