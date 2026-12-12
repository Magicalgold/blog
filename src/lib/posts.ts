import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

export async function getSortedPosts() {
  // Never export a protected post as plain HTML or include it in the search index.
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.password);
  return posts.sort((a, b) =>
    Number(b.data.pinned) - Number(a.data.pinned) ||
    b.data.published.getTime() - a.data.published.getTime()
  );
}

export const postUrl = ({ id }: Post) => '/posts/' + id.split('/').map(encodeURIComponent).join('/') + '/';
export const dateOf = (post: Post) => post.data.published.toISOString().slice(0, 10);
export const categoryOf = (post: Post) => post.data.category || '未分类';
export const archiveUrl = (key: 'category' | 'tag', name: string) =>
  '/archive/?' + key + '=' + encodeURIComponent(name);

export function groupCounts(posts: Post[], key: 'tag' | 'category') {
  const counts = new Map<string, number>();
  for (const post of posts) {
    const labels = key === 'tag' ? post.data.tags : [categoryOf(post)];
    for (const label of new Set(labels)) counts.set(label, (counts.get(label) || 0) + 1);
  }
  return Array.from(counts);
}
