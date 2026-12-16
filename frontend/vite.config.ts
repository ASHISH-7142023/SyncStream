/// <reference types="vitest" />
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// Primary Vite configuration for the React application
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-syntax', test: /node_modules[\\/](react-syntax-highlighter|refractor|prismjs)[\\/]/ },
            { name: 'vendor-markdown', test: /node_modules[\\/](react-markdown|remark-gfm|unified|remark|rehype|micromark|mdast|hast|vfile|unist)[\\/]/ },
            { name: 'vendor-motion', test: /node_modules[\\/](framer-motion|gsap|motion)[\\/]/ },
            { name: 'vendor-virtuoso', test: /node_modules[\\/]react-virtuoso[\\/]/ },
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})

