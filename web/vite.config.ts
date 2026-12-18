import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const mRoot = import.meta.dirname
const mDataDir = path.resolve(mRoot, '../evals/data')

export default defineConfig({
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss()],
  resolve: {
    alias: {
      '@data': mDataDir,
      '@': path.resolve(mRoot, 'src'),
    },
  },
  server: {
    fs: { allow: [mRoot, mDataDir] },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
