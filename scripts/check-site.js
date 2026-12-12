import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { site } from '../src/config/site.mjs';
import { films, cards } from '../src/config/gallery.mjs';

const read = name => readFileSync(join('dist', name), 'utf8');
const home = read('index.html');
const about = read('about/index.html');
const feed = read('rss.xml');
const posts = JSON.parse(read('api/allPostMeta.json'));
const index = JSON.parse(read('search-index.json'));
assert.equal(posts.length, index.length);
assert.equal((feed.match(/<item>/g) || []).length, posts.length);
for (const post of posts) {
  const route = '/posts/' + post.id + '/';
  assert(index.some(item => decodeURI(item.url) === route), route);
  const encoded = encodeURI(route);
  assert(home.includes('href="' + encoded + '"'), route);
  assert(feed.includes(new URL(encoded, site.url).href), route);
  assert(read(route + 'index.html').includes('id="prose"'), route);
}
const guestbook = read('guestbook/index.html');
const contactPages = [home, about, read('friends/index.html')];
if (site.guestbookEnabled) {
  contactPages.push(guestbook);
} else {
  assert.match(guestbook, /http-equiv="refresh"/i);
  assert(guestbook.includes('content="0;url=/about/"'));
  assert(!guestbook.includes('id="section"'));
  assert(!read('sitemap-0.xml').includes('/guestbook/'));
}
for (const page of contactPages) {
  assert.equal(page.includes('href="/guestbook/"'), site.guestbookEnabled);
  assert(page.includes('data-panel="email"'));
  assert(page.includes(site.email) && page.includes(site.gmail));
  assert(!page.includes('href="/sitemap-index.xml"'));
}
for (const href of [site.github, site.qq, site.previousTheme]) {
  assert(about.includes(href), href);
}
for (const name of ['archive', 'tags', 'categories', 'friends', 'rss', 'search']) {
  assert(read(name + '/index.html').includes('id="section"'), name);
}
for (const file of [site.avatar, ...films.flatMap(f => [f.art, f.thumb]), ...cards.map(c => c[0])]) {
  assert(existsSync(join('dist', file)), file);
}
console.log('Verified ' + posts.length + ' articles, RSS, search, pages, contacts and artwork.');
