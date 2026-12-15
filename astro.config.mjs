import { defineConfig } from 'astro/config';

// GitHub Pages: SITE ve BASE iş akışında ortam değişkeniyle verilir.
export default defineConfig({
  site: process.env.SITE || 'http://localhost:4321',
  base: process.env.BASE || '/',
});
