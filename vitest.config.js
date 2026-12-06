import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

// Component and unit tests run with Vitest in a simulated browser (jsdom).
// The older dependency-free tests in test/ still run with `node --test`.
export default mergeConfig(viteConfig, defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{js,jsx}'],
    setupFiles: ['./src/test/setup.js'],
  },
}))
