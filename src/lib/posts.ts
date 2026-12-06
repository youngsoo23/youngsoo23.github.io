import type { CollectionEntry } from 'astro:content';

export function postSlug(post: CollectionEntry<'blog'>): string {
  return post.id.replace(/\.(md|mdx)$/i, '');
}

export function formatPostDate(date: Date): string {
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** 글 목록 한 페이지에 보여줄 글 수. 테스트에서는 POSTS_PER_PAGE로 줄여 페이징을 검증한다. */
export const POSTS_PER_PAGE: number = Number(process.env.POSTS_PER_PAGE) || 8;

export function postsPageCount(totalPosts: number): number {
  return Math.max(1, Math.ceil(totalPosts / POSTS_PER_PAGE));
}

/** 글 목록의 주소. 1페이지는 /posts/, 나머지는 /posts/page/N/. */
export function postsPagePath(page: number): string {
  return page <= 1 ? '/posts/' : `/posts/page/${page}/`;
}
