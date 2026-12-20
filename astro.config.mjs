import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/lib/site.ts';

import tailwindcss from '@tailwindcss/vite';

const BLOG_DIRECTORY = process.env.USE_FIXTURE_POSTS ? './src/tests/fixtures/blog' : './src/content/blog';

/** 글 주소 → frontmatter의 date(YYYY-MM-DD). sitemap의 lastmod로 쓴다. */
function readPostDates() {
  const dates = new Map();
  for (const file of readdirSync(BLOG_DIRECTORY).filter((name) => name.endsWith('.md'))) {
    const frontmatter =
      readFileSync(`${BLOG_DIRECTORY}/${file}`, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    const date = frontmatter.match(/^date:\s*['"]?(\d{4}-\d{2}-\d{2})/m)?.[1];
    if (date) dates.set(`${SITE_URL}/posts/${file.replace(/\.md$/, '')}/`, date);
  }
  return dates;
}

const postDates = readPostDates();

export default defineConfig({
  // 도메인 루트(https://youngsoo23.github.io)에 배포하므로 base는 설정하지 않는다.
  site: SITE_URL,

  compressHTML: true,

  markdown: {
    shikiConfig: { theme: 'css-variables' },
  },

  integrations: [
    sitemap({
      serialize(item) {
        const date = postDates.get(item.url);
        return date ? { ...item, lastmod: new Date(date).toISOString() } : item;
      },
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
