// @ts-check
import { defineConfig, envField, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import vue from '@astrojs/vue';

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  site: 'https://scrumday.ng',
  // Pages stay prerendered; only routes with `export const prerender = false` (ticket checkout)
  // run as Vercel functions.
  adapter: vercel(),
  env: {
    schema: {
      // Paystack secret key (sk_test_... / sk_live_...). Set it in Vercel > Settings > Environment
      // Variables, never in the repo. Unset = checkout responds "payments unavailable".
      PAYSTACK_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  // Guessable URLs for an event site — send them somewhere useful instead of the 404.
  redirects: {
    '/tickets': '/#tickets',
    '/register': '/#tickets',
    '/agenda': '/schedule',
  },
  // Fetch a page when someone hovers or touches a link to it, so it opens without a wait.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Downloaded at build time and served from our own domain.
  // latin-ext carries the naira sign.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      weights: ['300 900'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      optimizedFallbacks: false, // measured from the widest cut, so it would oversize Arial by 30%
      options: { experimental: { variableAxis: { wdth: [['62', '125']] } } },
    },
    {
      provider: fontProviders.google(),
      name: 'Source Serif 4',
      cssVariable: '--font-source-serif',
      weights: [400],
      styles: ['italic'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['Georgia', 'serif'],
      // Just the display cut (optical size 60): the italic is only ever set large, and one cut is a
      // fraction of the full variable file.
      options: { experimental: { variableAxis: { opsz: ['60'] } } },
    },
  ],
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [vue(), mdx(), sitemap()]
});