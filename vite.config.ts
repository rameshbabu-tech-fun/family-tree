import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Normal build: installable web app in dist/.
// "single" mode: one HTML file in dist-single/ that opens without a server.
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    build: { outDir: single ? 'dist-single' : 'dist', copyPublicDir: !single },
    plugins: [
      react(),
      single
        ? viteSingleFile()
        : VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'script-defer',
            workbox: { globPatterns: ['**/*.{js,css,html,svg,png}'] },
            manifest: {
              name: 'Family Tree',
              short_name: 'Family Tree',
              description: 'Your family tree, kept on your own device',
              display: 'standalone',
              background_color: '#f4f6f3',
              theme_color: '#2f6b4f',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
          }),
    ],
  }
})
