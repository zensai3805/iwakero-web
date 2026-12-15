import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { extractExcerpt, truncateText } from './excerpt.ts';
import { escapePangoMarkup, generatePostOgImage, OG_HEIGHT, OG_WIDTH } from './og-image.ts';

test('extractExcerpt strips headings, images, links, bare URLs, and code blocks', () => {
  const md = [
    '# 見出しタイトル',
    '',
    '![alt](/images/sample.webp)',
    '',
    '明日 [PCAの資格試験](https://example.com) があるのだが、**体調**が悪い。',
    '',
    '> [[AWS][EKS] Zero downtime](https://example.com/eks)',
    '> https://kubernetes.io/ja/docs/',
    '',
    '```ts',
    'const ignored = true;',
    '```',
  ].join('\n');

  const excerpt = extractExcerpt(md, 200);
  assert.equal(
    excerpt,
    '明日 PCAの資格試験 があるのだが、体調が悪い。[AWS][EKS] Zero downtime',
  );
});

test('extractExcerpt falls back to headings when body has only headings', () => {
  assert.equal(extractExcerpt('# はじめに\n## 概要', 100), 'はじめに 概要');
});

test('truncateText appends ellipsis and trims trailing punctuation/spaces', () => {
  assert.equal(truncateText('あいうえお、かきくけこ', 6), 'あいうえお…');
  assert.equal(truncateText('short', 10), 'short');
});

test('escapePangoMarkup escapes XML special characters', () => {
  assert.equal(
    escapePangoMarkup(`A & B <tag attr="1"> 'ok'`),
    'A &amp; B &lt;tag attr=&quot;1&quot;&gt; &apos;ok&apos;',
  );
});

test('generatePostOgImage renders a 1200x630 PNG with white background', async () => {
  const png = await generatePostOgImage({
    title: 'NodeLocal DNSキャッシュ & <仕組み> を見る',
    excerpt: 'NodeLocal DNSキャッシュが何やってるのか分からないので調べた記事。',
  });

  const meta = await sharp(png).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, OG_WIDTH);
  assert.equal(meta.height, OG_HEIGHT);

  // Verify top-right corner pixel is pure white (#ffffff)
  const { data } = await sharp(png)
    .extract({ left: OG_WIDTH - 1, top: 0, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(data[0], 255);
  assert.equal(data[1], 255);
  assert.equal(data[2], 255);
});

test('generatePostOgImage handles very long title and excerpt without overflowing', async () => {
  const png = await generatePostOgImage({
    title: 'aws-load-balancer-controller の readinessGate を考慮した pod 追加の挙動について徹底的に検証してみたメモ'.repeat(2),
    excerpt: 'これは非常に長い冒頭文章のテストです。'.repeat(20),
  });

  const meta = await sharp(png).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, OG_WIDTH);
  assert.equal(meta.height, OG_HEIGHT);
});

test('generatePostOgImage handles empty excerpt cleanly', async () => {
  const png = await generatePostOgImage({
    title: 'Hello',
    excerpt: '',
  });

  const meta = await sharp(png).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, OG_WIDTH);
  assert.equal(meta.height, OG_HEIGHT);
});
