/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { createApi } from './server/email.js';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const words = require('an-array-of-english-words').filter(word => /^[a-z]{5,6}$/.test(word));

export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: 'challenge-email',
      configureServer(server) {
        server.middlewares.use(createApi({ env: { ...loadEnv(server.config.mode, process.cwd(), ''), ...process.env } }));
      }
    },
    {
      name: 'game-dictionary',
      resolveId(id) { if (id === 'virtual:game-dictionary') return '\0game-dictionary'; },
      load(id) { if (id === '\0game-dictionary') return `export default ${JSON.stringify(words)};`; },
    }
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    include: ['src/wordReveal/**/*.{test,spec}.{js,ts,jsx,tsx}'],
  },
});
