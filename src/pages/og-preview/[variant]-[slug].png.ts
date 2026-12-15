import type { APIRoute } from 'astro';
import { extractExcerpt } from '../../utils/excerpt';
import { OG_VARIANTS, renderVariantOgImage, type OgVariantId } from '../../utils/og-preview-variants';
import { getPublishedPosts, type PostEntry } from '../../utils/posts';

const SAMPLE_SLUGS = ['20200430', '20210915'];

export async function getStaticPaths() {
  const posts = await getPublishedPosts();
  const samplePosts = SAMPLE_SLUGS.map((slug) => posts.find((p) => p.id === slug)).filter(
    (p): p is PostEntry => Boolean(p),
  );

  return OG_VARIANTS.flatMap((variant) =>
    samplePosts.map((post) => ({
      params: { variant: variant.id, slug: post.id },
      props: { variant: variant.id, post },
    })),
  );
}

interface Props {
  variant: OgVariantId;
  post: PostEntry;
}

export const GET: APIRoute<Props> = async ({ props }) => {
  const { variant, post } = props;
  const excerpt = extractExcerpt(post.body ?? '', 108) || post.data.description || '';
  const png = await renderVariantOgImage({
    variant,
    title: post.data.title,
    excerpt,
  });

  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
