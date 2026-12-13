import { getCollection, type CollectionEntry } from 'astro:content';

export type PostEntry = CollectionEntry<'posts'>;

export async function getPublishedPosts(): Promise<PostEntry[]> {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMonthDay(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}-${d}`;
}

export function groupPostsByYear(posts: PostEntry[]): Array<{ year: number; posts: PostEntry[] }> {
  const map = new Map<number, PostEntry[]>();
  for (const post of posts) {
    const year = post.data.date.getFullYear();
    const list = map.get(year);
    if (list) {
      list.push(post);
    } else {
      map.set(year, [post]);
    }
  }
  return Array.from(map.entries()).map(([year, groupedPosts]) => ({ year, posts: groupedPosts }));
}

export function toTagSlug(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, '-');
}
