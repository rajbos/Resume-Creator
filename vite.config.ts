import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Resume data never leaves the browser: the policy blocks every other origin.
const csp = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

export default defineConfig({
  // Relative URLs work under any Pages path, including forks and renamed repos.
  base: './',
  plugins: [
    react(),
    {
      name: 'inject-csp',
      apply: 'build',
      transformIndexHtml: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: csp },
          injectTo: 'head-prepend',
        },
      ],
    },
  ],
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
})
