import { defineConfig } from 'astro/config';

export default defineConfig({
  // Set `site` to the public address before launch: social cards need absolute URLs.
  // site: 'https://…',
  devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 800 } },
});
