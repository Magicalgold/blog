import { loadRenderers } from 'astro:container';
import { render } from 'astro:content';
import { getContainerRenderer as getMDXRenderer } from '@astrojs/mdx/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import rss, { type RSSFeedItem } from '@astrojs/rss';
import sanitizeHtml from 'sanitize-html';
import { site } from '../config/site.mjs';
import { getSortedPosts, postUrl } from '../lib/posts';

export async function GET() {
  const posts = await getSortedPosts();
  const renderers = await loadRenderers([getMDXRenderer()]);
  const container = await AstroContainer.create({ renderers });
  const items: RSSFeedItem[] = [];
  for (const post of posts) {
    const { Content } = await render(post);
    const html = await container.renderToString(Content);
    const content = sanitizeHtml(html, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
      transformTags: {
        img: (tagName, attribs) => {
          if (attribs.src?.startsWith('/')) attribs.src = new URL(attribs.src, site.url).href;
          return { tagName, attribs };
        },
      },
    }).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g, '');
    items.push({
      title: post.data.title, link: postUrl(post), pubDate: post.data.published,
      description: post.data.description, categories: post.data.tags, content,
    });
  }
  return rss({ title: site.title, description: site.description, site: site.url, items });
}
