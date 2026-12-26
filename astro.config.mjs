import tailwindcss from '@tailwindcss/vite'
// @ts-check
import { defineConfig } from 'astro/config'

// https://astro.build/config
export default defineConfig({
  site: 'https://shallow90125.dev',
  vite: {
    define: { 'import.meta.vitest': 'undefined' },
    plugins: [tailwindcss()],
  },
})
