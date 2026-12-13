import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'production-metadata',
      apply: 'build',
      transformIndexHtml() {
        return [{
          tag: 'meta',
          attrs: { name: 'build-sha', content: process.env.GITHUB_SHA ?? 'local' },
        }, {
          tag: 'meta',
          attrs: {
            'http-equiv': 'Content-Security-Policy',
            content: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'",
          },
          injectTo: 'head-prepend',
        }];
      },
    },
  ],
})
