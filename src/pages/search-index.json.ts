import { dateOf, getSortedPosts, postUrl } from '../lib/posts';

export async function GET() {
  const posts = await getSortedPosts();
  return Response.json(posts.map(post => {
    const { title, description, tags, category } = post.data;
    const date = dateOf(post);
    const text = (post.body ?? '').replace(/!\[[^\]]*\]\([^)]+\)/g, '').replace(/\s+/g, ' ');
    return { title, date, url: postUrl(post),
      search: [title, date, description, category, ...tags, text].join(' ').toLowerCase() };
  }));
}
