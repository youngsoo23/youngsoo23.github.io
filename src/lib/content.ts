import { getCollection, type CollectionEntry } from 'astro:content';

type Project = CollectionEntry<'projects'>;

const byOrder = (a: Project, b: Project): number => a.data.order - b.data.order;

/** 대표 프로젝트(회사)와 사이드 프로젝트(개인) */
export async function getProjectGroups(): Promise<{ flagship: Project[]; side: Project[] }> {
  const projects = await getCollection('projects');
  return {
    flagship: projects.filter((p) => p.data.type === 'flagship').sort(byOrder),
    side: projects.filter((p) => p.data.type === 'personal').sort(byOrder),
  };
}

export function projectName(project: Project): string {
  return project.data.name ?? project.data.title;
}

/** title에서 이름을 뺀 나머지 설명 */
export function projectSubtitle(project: Project): string {
  const prefix = `${projectName(project)} — `;
  return project.data.title.startsWith(prefix) ? project.data.title.slice(prefix.length) : '';
}

export async function getPublishedPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog');
  return posts.filter((post) => !post.data.draft).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** 직접 구현하며 정리한 학습 글에 붙는 태그. 홈의 최근 글에서는 실무 경험 글 뒤로 보낸다. */
export const LEARNING_TAG = '학습';

/** 실무 경험 글을 먼저, 학습 글을 그 뒤에 두고 각각 최신순으로 정렬한다. */
export function sortPostsForHome(posts: CollectionEntry<'blog'>[]): CollectionEntry<'blog'>[] {
  const isLearning = (post: CollectionEntry<'blog'>): boolean => post.data.tags.includes(LEARNING_TAG);
  return [...posts].sort(
    (a, b) => Number(isLearning(a)) - Number(isLearning(b)) || b.data.date.valueOf() - a.data.date.valueOf(),
  );
}

/** 프로젝트를 배경으로 쓴 글 */
export async function getPostsForProject(projectId: string): Promise<CollectionEntry<'blog'>[]> {
  return (await getPublishedPosts()).filter((post) => post.data.projects.includes(projectId));
}

/** 글의 배경이 된 프로젝트. 존재하지 않는 slug는 건너뛴다. */
export async function getProjectsForPost(post: CollectionEntry<'blog'>): Promise<Project[]> {
  const projects = await getCollection('projects');
  return post.data.projects.flatMap((id) => projects.filter((project) => project.id === id));
}
