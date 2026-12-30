import { defineConfig } from 'astro/config';
export default defineConfig({ site: 'https://jeuxbibliques.org', output: 'static', redirects: { '/mg/': '/', '/mg/partenaires/': '/partenaires/' } });
