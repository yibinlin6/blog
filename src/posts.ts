import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

export async function sortedPosts() {
	return (await getCollection('blog')).sort((a, b) => +b.data.pubDate - +a.data.pubDate);
}

export function minutesToRead(post: Post) {
	const body = (post.body ?? '').replace(/!\[[^\]]*\]\([^)]*\)/g, '');
	const words = body.match(/\p{Script=Han}|[a-zA-Z0-9]+|\p{L}/gu);
	return Math.max(1, Math.ceil((words?.length ?? 0) / 350));
}
