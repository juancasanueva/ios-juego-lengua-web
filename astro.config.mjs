import { defineConfig } from 'astro/config';

export default defineConfig({
  // Social cards and the canonical link need the absolute address.
  site: 'https://ene.juancasanueva.com',
  devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 800 } },
});
