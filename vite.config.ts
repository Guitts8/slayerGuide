import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Strict policy for the built page only: the dev server injects inline
// scripts for hot reload, which this policy would block.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "manifest-src 'self'",
  "worker-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
  };
}

function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).map((file) => `./${file}`);
      const statics = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
      const id = Object.keys(bundle).sort().join('|');
      let hash = 0;
      for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
      const source = readFileSync(new URL('./sw/sw.js', import.meta.url), 'utf8')
        .replace('__CACHE__', `slayer-guide-${(hash >>> 0).toString(36)}`)
        .replace('__PRECACHE__', JSON.stringify([...statics, ...built]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative base so the same build works at any GitHub Pages path.
  base: './',
  plugins: [react(), contentSecurityPolicy(), serviceWorker()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
