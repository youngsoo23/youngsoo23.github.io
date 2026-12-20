import { getCollection } from 'astro:content';
import { getPublishedPosts, projectName } from '@/lib/content';
import { withBase } from '@/lib/paths';
import { postSlug } from '@/lib/posts';
import { getPageSearchEntries, type SearchEntry } from '@/lib/search';

// 검색 본문에 SVG·CSS 소스나 마크다운 기호가 섞이지 않도록 평문으로 바꾼다.
function toPlainText(markdown: string): string {
  return markdown
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/^ {0,3}(```|~~~).*$/gm, ' ')
    .replace(/<\/?[a-zA-Z][^>]*>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^ {0,3}#{1,6}\s+/gm, '')
    .replace(/^ {0,3}>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/(\*\*|__|`)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(): Promise<Response> {
  const projects = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order);
  const pageEntries = getPageSearchEntries(
    projects.map((project) => ({ ...project.data, name: projectName(project) })),
  );
  const projectEntries: SearchEntry[] = projects.map((project) => ({
    title: project.data.title,
    description: project.data.summary,
    tags: project.data.tags,
    body: `${project.data.company} ${toPlainText(project.body ?? '')}`,
    url: `/projects/${project.id}/`,
  }));
  const postEntries: SearchEntry[] = (await getPublishedPosts()).map((post) => ({
    title: post.data.title,
    description: post.data.description,
    tags: post.data.tags,
    body: toPlainText(post.body ?? ''),
    url: `/posts/${postSlug(post)}/`,
  }));

  const entries: SearchEntry[] = [...pageEntries, ...projectEntries, ...postEntries].map((entry) => ({
    ...entry,
    url: withBase(entry.url),
  }));

  return new Response(JSON.stringify(entries), {
    headers: { 'Content-Type': 'application/json' },
  });
}
