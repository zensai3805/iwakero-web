import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { truncateText } from './excerpt.ts';
import { escapePangoMarkup, OG_HEIGHT, OG_WIDTH } from './og-image.ts';

const JP_FONT = path.resolve(process.cwd(), 'src/assets/fonts/NotoSansJP.ttf');
const LATIN_FONT = path.resolve(process.cwd(), 'src/assets/fonts/PlusJakartaSans.ttf');
const AVATAR_PATH = path.resolve(process.cwd(), 'public/images/avatar.webp');

export type OgVariantId = 'a' | 'b' | 'c' | 'd' | 'e';

export interface OgVariantMeta {
  id: OgVariantId;
  label: string;
  subtitle: string;
  description: string;
}

export const OG_VARIANTS: OgVariantMeta[] = [
  {
    id: 'a',
    label: 'Pattern A — ミニマル中央対称',
    subtitle: 'タイトル中央上 / 冒頭文 / 下部中央 iwakero.com',
    description:
      '装飾を最小限に抑え、中央軸だけで美しく整えた王道構成。白の余白そのものをデザインとして見せます。',
  },
  {
    id: 'b',
    label: 'Pattern B — 静かな枠とフェード',
    subtitle: '極細フレーム / 冒頭文フェード / 下部中央 iwakero.com',
    description:
      '記事の1ページ目を覗き見るように、冒頭文の3行目を白へ優しく溶かします。極細の角丸枠で X の白タイムライン上でも輪郭が締まります。',
  },
  {
    id: 'c',
    label: 'Pattern C — 書籍の扉（自分の推し①）',
    subtitle: '上部アクセント線 / タイトル中央上 / 下部中央 colophon 風',
    description:
      '印刷物の扉ページを意識。上部にサイト色の極細アクセント線、タイトルと冒頭文の間に細い全幅水平線、下端中央に広めの字間で iwakero.com を置きます。',
  },
  {
    id: 'd',
    label: 'Pattern D — エディトリアル左揃え（自分の推し②）',
    subtitle: '左軸グリッド / レンガ色アクセント / 右下 iwakero.com',
    description:
      'iwakero.com の記事ページと完全に地続きの左揃えグリッド。日英混在の長いタイトルでも行頭が揃い、タイポグラフィとして最も破綻しにくい構成です。',
  },
  {
    id: 'e',
    label: 'Pattern E — アバター署名（自分の推し③）',
    subtitle: 'タイトル中央上 / 冒頭文 / 下部中央 アバター + iwakero.com',
    description:
      '白背景のミニマルさはそのままに、下部中央の iwakero.com の横に小さな丸アバターを添えます。X のタイムラインで「自分の記事だ」と一瞬で伝わるバランスです。',
  },
];

function visualLength(text: string): number {
  let len = 0;
  for (const ch of text) {
    len += ch.codePointAt(0)! > 0xff ? 2 : 1;
  }
  return len;
}

function titleFontSize(title: string): number {
  const vlen = visualLength(title);
  if (vlen <= 36) return 38;
  if (vlen <= 64) return 33;
  return 28;
}

async function renderText(
  markup: string,
  font: string,
  fontfile: string,
  opts: Partial<sharp.CreateText> = {},
) {
  return sharp({
    text: {
      text: markup,
      font,
      fontfile,
      rgba: true,
      dpi: 96,
      ...opts,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
}

async function renderCircularAvatar(size: number): Promise<Buffer | null> {
  if (!existsSync(AVATAR_PATH)) return null;
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
  );
  const ring = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 0.75}" fill="none" stroke="#eceae5" stroke-width="1.5"/></svg>`,
  );
  const clipped = await sharp(AVATAR_PATH)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
  return sharp(clipped)
    .composite([{ input: ring }])
    .png()
    .toBuffer();
}

export interface VariantRenderInput {
  variant: OgVariantId;
  title: string;
  excerpt: string;
  date?: string;
}

export async function renderVariantOgImage(input: VariantRenderInput): Promise<Buffer> {
  const title = truncateText(input.title.trim(), 90);
  const excerpt = truncateText(input.excerpt.trim(), 108);
  const tSize = titleFontSize(title);

  if (input.variant === 'a') {
    const titleBlock = await renderText(
      `<span foreground="#1f1d1a" font_weight="600">${escapePangoMarkup(title)}</span>`,
      `Noto Sans JP ${tSize}`,
      JP_FONT,
      { width: 960, align: 'centre', spacing: 14 },
    );
    const excerptBlock = await renderText(
      `<span foreground="#5c5852" font_weight="400">${escapePangoMarkup(excerpt)}</span>`,
      'Noto Sans JP 19',
      JP_FONT,
      { width: 900, align: 'left', spacing: 14 },
    );
    const siteBlock = await renderText(
      `<span foreground="#78736a" font_weight="500">iwakero.com</span>`,
      'Plus Jakarta Sans 18',
      LATIN_FONT,
    );
    const divider = Buffer.from(
      `<svg width="44" height="2" xmlns="http://www.w3.org/2000/svg"><rect width="44" height="2" rx="1" fill="#d5d1c8"/></svg>`,
    );

    const titleTop = titleBlock.info.height <= 75 ? 148 : 116;
    const dividerTop = titleTop + titleBlock.info.height + 36;
    const excerptTop = dividerTop + 36;

    return sharp({
      create: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    })
      .composite([
        { input: titleBlock.data, left: Math.round((OG_WIDTH - titleBlock.info.width) / 2), top: titleTop },
        { input: divider, left: Math.round((OG_WIDTH - 44) / 2), top: dividerTop },
        { input: excerptBlock.data, left: Math.round((OG_WIDTH - 900) / 2), top: excerptTop },
        {
          input: siteBlock.data,
          left: Math.round((OG_WIDTH - siteBlock.info.width) / 2),
          top: OG_HEIGHT - 54 - siteBlock.info.height,
        },
      ])
      .png({ compressionLevel: 9 })
      .toBuffer();
  }

  if (input.variant === 'b') {
    const bgSvg = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="630" fill="#ffffff"/>
      <rect x="28" y="28" width="1144" height="574" rx="12" fill="#ffffff" stroke="#eceae5" stroke-width="2"/>
    </svg>`);

    const titleBlock = await renderText(
      `<span foreground="#1f1d1a" font_weight="600">${escapePangoMarkup(title)}</span>`,
      `Noto Sans JP ${tSize}`,
      JP_FONT,
      { width: 940, align: 'centre', spacing: 14 },
    );
    const excerptBlock = await renderText(
      `<span foreground="#5c5852" font_weight="400">${escapePangoMarkup(excerpt)}</span>`,
      'Noto Sans JP 19',
      JP_FONT,
      { width: 880, align: 'left', spacing: 14 },
    );
    const siteBlock = await renderText(
      `<span foreground="#78736a" font_weight="500">iwakero.com</span>`,
      'Plus Jakarta Sans 18',
      LATIN_FONT,
    );
    const fadeSvg = Buffer.from(`<svg width="900" height="76" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.9"/>
      </linearGradient></defs>
      <rect width="900" height="76" fill="url(#g)"/>
    </svg>`);

    const titleTop = titleBlock.info.height <= 75 ? 142 : 112;
    const excerptTop = titleTop + titleBlock.info.height + 48;

    return sharp(bgSvg)
      .composite([
        { input: titleBlock.data, left: Math.round((OG_WIDTH - titleBlock.info.width) / 2), top: titleTop },
        { input: excerptBlock.data, left: Math.round((OG_WIDTH - 880) / 2), top: excerptTop },
        {
          input: fadeSvg,
          left: Math.round((OG_WIDTH - 900) / 2),
          top: excerptTop + Math.max(0, excerptBlock.info.height - 62),
        },
        {
          input: siteBlock.data,
          left: Math.round((OG_WIDTH - siteBlock.info.width) / 2),
          top: OG_HEIGHT - 64 - siteBlock.info.height,
        },
      ])
      .png({ compressionLevel: 9 })
      .toBuffer();
  }

  if (input.variant === 'c') {
    const bgSvg = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="630" fill="#ffffff"/>
      <rect x="576" y="56" width="48" height="3" rx="1.5" fill="#a64b2a"/>
    </svg>`);

    const titleBlock = await renderText(
      `<span foreground="#1f1d1a" font_weight="600">${escapePangoMarkup(title)}</span>`,
      `Noto Sans JP ${tSize}`,
      JP_FONT,
      { width: 960, align: 'centre', spacing: 14 },
    );
    const excerptBlock = await renderText(
      `<span foreground="#5c5852" font_weight="400">${escapePangoMarkup(excerpt)}</span>`,
      'Noto Sans JP 19',
      JP_FONT,
      { width: 880, align: 'left', spacing: 14 },
    );
    const siteBlock = await renderText(
      `<span foreground="#78736a" font_weight="500" letter_spacing="2048">iwakero.com</span>`,
      'Plus Jakarta Sans 16',
      LATIN_FONT,
    );
    const ruleSvg = Buffer.from(
      `<svg width="880" height="1" xmlns="http://www.w3.org/2000/svg"><rect width="880" height="1" fill="#eceae5"/></svg>`,
    );

    const titleTop = titleBlock.info.height <= 75 ? 140 : 112;
    const ruleTop = titleTop + titleBlock.info.height + 42;
    const excerptTop = ruleTop + 36;

    return sharp(bgSvg)
      .composite([
        { input: titleBlock.data, left: Math.round((OG_WIDTH - titleBlock.info.width) / 2), top: titleTop },
        { input: ruleSvg, left: Math.round((OG_WIDTH - 880) / 2), top: ruleTop },
        { input: excerptBlock.data, left: Math.round((OG_WIDTH - 880) / 2), top: excerptTop },
        {
          input: siteBlock.data,
          left: Math.round((OG_WIDTH - siteBlock.info.width) / 2),
          top: OG_HEIGHT - 54 - siteBlock.info.height,
        },
      ])
      .png({ compressionLevel: 9 })
      .toBuffer();
  }

  if (input.variant === 'd') {
    const margin = 104;
    const contentWidth = OG_WIDTH - margin * 2;
    const titleBlock = await renderText(
      `<span foreground="#1f1d1a" font_weight="600">${escapePangoMarkup(title)}</span>`,
      `Noto Sans JP ${tSize}`,
      JP_FONT,
      { width: contentWidth, align: 'left', spacing: 14 },
    );
    const excerptBlock = await renderText(
      `<span foreground="#5c5852" font_weight="400">${escapePangoMarkup(excerpt)}</span>`,
      'Noto Sans JP 19',
      JP_FONT,
      { width: contentWidth, align: 'left', spacing: 14 },
    );
    const siteBlock = await renderText(
      `<span foreground="#78736a" font_weight="500">iwakero.com</span>`,
      'Plus Jakarta Sans 18',
      LATIN_FONT,
    );
    const accent = Buffer.from(
      `<svg width="44" height="3" xmlns="http://www.w3.org/2000/svg"><rect width="44" height="3" rx="1.5" fill="#a64b2a"/></svg>`,
    );

    const titleTop = titleBlock.info.height <= 75 ? 132 : 106;
    const accentTop = titleTop + titleBlock.info.height + 34;
    const excerptTop = accentTop + 36;

    return sharp({
      create: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    })
      .composite([
        { input: titleBlock.data, left: margin, top: titleTop },
        { input: accent, left: margin, top: accentTop },
        { input: excerptBlock.data, left: margin, top: excerptTop },
        {
          input: siteBlock.data,
          left: OG_WIDTH - margin - siteBlock.info.width,
          top: OG_HEIGHT - 56 - siteBlock.info.height,
        },
      ])
      .png({ compressionLevel: 9 })
      .toBuffer();
  }

  // Pattern E: Centered + Avatar + iwakero.com at bottom center
  const titleBlock = await renderText(
    `<span foreground="#1f1d1a" font_weight="600">${escapePangoMarkup(title)}</span>`,
    `Noto Sans JP ${tSize}`,
    JP_FONT,
    { width: 960, align: 'centre', spacing: 14 },
  );
  const excerptBlock = await renderText(
    `<span foreground="#5c5852" font_weight="400">${escapePangoMarkup(excerpt)}</span>`,
    'Noto Sans JP 19',
    JP_FONT,
    { width: 900, align: 'left', spacing: 14 },
  );
  const siteBlock = await renderText(
    `<span foreground="#5c5852" font_weight="500">iwakero.com</span>`,
    'Plus Jakarta Sans 18',
    LATIN_FONT,
  );
  const divider = Buffer.from(
    `<svg width="44" height="2" xmlns="http://www.w3.org/2000/svg"><rect width="44" height="2" rx="1" fill="#d5d1c8"/></svg>`,
  );
  const avatarSize = 32;
  const avatar = await renderCircularAvatar(avatarSize);

  const titleTop = titleBlock.info.height <= 75 ? 142 : 112;
  const dividerTop = titleTop + titleBlock.info.height + 36;
  const excerptTop = dividerTop + 36;

  const gap = 12;
  const footerWidth = (avatar ? avatarSize + gap : 0) + siteBlock.info.width;
  const footerLeft = Math.round((OG_WIDTH - footerWidth) / 2);
  const footerCenterY = OG_HEIGHT - 64;

  const composites: sharp.OverlayOptions[] = [
    { input: titleBlock.data, left: Math.round((OG_WIDTH - titleBlock.info.width) / 2), top: titleTop },
    { input: divider, left: Math.round((OG_WIDTH - 44) / 2), top: dividerTop },
    { input: excerptBlock.data, left: Math.round((OG_WIDTH - 900) / 2), top: excerptTop },
  ];

  if (avatar) {
    composites.push({
      input: avatar,
      left: footerLeft,
      top: Math.round(footerCenterY - avatarSize / 2),
    });
  }
  composites.push({
    input: siteBlock.data,
    left: footerLeft + (avatar ? avatarSize + gap : 0),
    top: Math.round(footerCenterY - siteBlock.info.height / 2),
  });

  return sharp({
    create: {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite(composites)
    .png({ compressionLevel: 9 })
    .toBuffer();
}
