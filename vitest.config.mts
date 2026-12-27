import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      // `server-only` throws outside a React Server Component; unit tests load server modules directly.
      'server-only': path('./tests/unit/helpers/server-only.ts'),
      '@': path('.').replace(/\/$/, ''),
    },
  },
  test: { include: ['tests/unit/**/*.test.{ts,tsx}'] },
})
