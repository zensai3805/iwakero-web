import type { APIRoute } from 'astro';
import { extractExcerpt } from '../../../utils/excerpt';
import { generatePostOgImage } from '../../../utils/og-image';
import { getPublishedPosts, type PostEntry } from '../../../utils/posts';

export async function getStaticPaths() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}

interface Props {
  post: PostEntry;
}

export const GET: APIRoute<Props> = async ({ props }) => {
  const { post } = props;
  const excerpt = extractExcerpt(post.body ?? '', 105) || post.data.description || '';
  const png = await generatePostOgImage({
    title: post.data.title,
    excerpt,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
    },
  });
};
