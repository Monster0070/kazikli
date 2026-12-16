import type { APIRoute } from 'astro';
import { loadAll } from '../lib/data';
import { visibleProducts } from '../lib/view';

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const url = (p: string) => new URL(`${base}${p}`, site).href;
  const paths = ['/', '/yontem/', ...visibleProducts(loadAll()).map(p => `/urun/${p.id}/`)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(p => `  <url><loc>${url(p)}</loc></url>`).join('\n')}
</urlset>`;
  return new Response(body, { headers: { 'content-type': 'application/xml' } });
};
