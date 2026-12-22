import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

const redirected = ['/securite', '/expertises/cybersecurite-pentest', '/solutions/automatisation-ia', '/solutions/saas-logiciels', '/realisations', '/a-propos'];

export default defineConfig({
  site: 'https://atomixia.fr',
  output: 'static',
  redirects: {
    '/securite': { status: 301, destination: '/services/cybersecurity' },
    '/expertises/cybersecurite-pentest': { status: 301, destination: '/services/cybersecurity' },
    '/solutions/automatisation-ia': { status: 301, destination: '/services/intelligence-automation' },
    '/solutions/saas-logiciels': { status: 301, destination: '/services/software-engineering' },
    '/realisations': { status: 301, destination: '/projects' },
    '/a-propos': { status: 301, destination: '/about' },
  },
  security: {
    checkOrigin: false,
  },
  adapter: node({
    mode: 'standalone',
    experimentalStaticHeaders: true,
  }),
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/api/') && !redirected.some((path) => page.endsWith(`${path}/`) || page.endsWith(path)),
    }),
  ],
  experimental: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        "object-src 'none'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
      ],
      styleDirective: {
        resources: ["'self'", "'unsafe-inline'"],
      },
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
