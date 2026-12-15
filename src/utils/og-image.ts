import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { truncateText } from './excerpt.ts';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

function resolveRepoAsset(relativePath: string, fallbackRelativeToModule: string): string {
  const fromCwd = path.resolve(process.cwd(), relativePath);
  if (existsSync(fromCwd)) return fromCwd;
  const fromModule = fileURLToPath(new URL(fallbackRelativeToModule, import.meta.url));
  if (existsSync(fromModule)) return fromModule;
  throw new Error(`OG asset file not found: ${relativePath}`);
}

const JP_FONT_PATH = resolveRepoAsset(
  'src/assets/fonts/NotoSansJP.ttf',
  '../assets/fonts/NotoSansJP.ttf',
);
const LATIN_FONT_PATH = resolveRepoAsset(
  'src/assets/fonts/PlusJakartaSans.ttf',
  '../assets/fonts/PlusJakartaSans.ttf',
);
const AVATAR_PATH = path.resolve(process.cwd(), 'public/images/avatar.webp');

const FRAME_BORDER_COLOR = '#eceae5';
const TITLE_COLOR = '#1f1d1a';
const EXCERPT_COLOR = '#5c5852';
const SITE_COLOR = '#5c5852';

const AVATAR_SIZE = 32;
const MAX_FOOTER_CENTER_Y = OG_HEIGHT - 84;

export function escapePangoMarkup(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Estimate visual character weight (CJK ~2, ASCII ~1) for adaptive title sizing.
 */
function visualLength(text: string): number {
  let len = 0;
  for (const ch of text) {
    len += ch.codePointAt(0)! > 0xff ? 2 : 1;
  }
  return len;
}

function chooseTitleFontSize(title: string): number {
  const vlen = visualLength(title);
  if (vlen <= 36) return 38;
  if (vlen <= 64) return 33;
  return 28;
}

let cachedAvatarPromise: Promise<Buffer | null> | null = null;

function getCircularAvatar(): Promise<Buffer | null> {
  if (!cachedAvatarPromise) {
    cachedAvatarPromise = (async () => {
      if (!existsSync(AVATAR_PATH)) return null;
      const mask = Buffer.from(
        `<svg width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" xmlns="http://www.w3.org/2000/svg"><circle cx="${AVATAR_SIZE / 2}" cy="${AVATAR_SIZE / 2}" r="${AVATAR_SIZE / 2}" fill="#fff"/></svg>`,
      );
      const ring = Buffer.from(
        `<svg width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" xmlns="http://www.w3.org/2000/svg"><circle cx="${AVATAR_SIZE / 2}" cy="${AVATAR_SIZE / 2}" r="${AVATAR_SIZE / 2 - 0.75}" fill="none" stroke="${FRAME_BORDER_COLOR}" stroke-width="1.5"/></svg>`,
      );
      const clipped = await sharp(AVATAR_PATH)
        .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
        .composite([{ input: mask, blend: 'dest-in' }])
        .png()
        .toBuffer();
      return sharp(clipped)
        .composite([{ input: ring }])
        .png()
        .toBuffer();
    })();
  }
  return cachedAvatarPromise;
}

export interface PostOgOptions {
  title: string;
  excerpt?: string;
  siteName?: string;
}

export async function generatePostOgImage(options: PostOgOptions): Promise<Buffer> {
  const siteName = options.siteName ?? 'iwakero.com';
  const title = truncateText(options.title.trim(), 90);
  const excerpt = options.excerpt ? truncateText(options.excerpt.trim(), 145) : '';

  const bgFrameSvg = Buffer.from(`<svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="#ffffff"/>
    <rect x="28" y="28" width="${OG_WIDTH - 56}" height="${OG_HEIGHT - 56}" rx="12" fill="#ffffff" stroke="${FRAME_BORDER_COLOR}" stroke-width="2"/>
  </svg>`);

  const titleFontSize = chooseTitleFontSize(title);
  const titleWidth = 940;
  const titleBlock = await sharp({
    text: {
      text: `<span foreground="${TITLE_COLOR}" font_weight="600">${escapePangoMarkup(title)}</span>`,
      font: `Noto Sans JP ${titleFontSize}`,
      fontfile: JP_FONT_PATH,
      width: titleWidth,
      align: 'centre',
      rgba: true,
      dpi: 96,
      spacing: 14,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });

  const titleHeight = titleBlock.info.height;
  const titleTop = titleHeight <= 75 ? 148 : titleHeight <= 145 ? 116 : 96;
  const titleLeft = Math.round((OG_WIDTH - titleBlock.info.width) / 2);

  const composites: sharp.OverlayOptions[] = [
    { input: titleBlock.data, left: titleLeft, top: titleTop },
  ];

  let contentBottom = titleTop + titleHeight;

  if (excerpt) {
    const excerptTop = titleTop + titleHeight + 44;
    const footerSafeTop = MAX_FOOTER_CENTER_Y - AVATAR_SIZE / 2 - 44;
    const maxExcerptHeight = Math.floor(footerSafeTop - excerptTop);

    if (maxExcerptHeight > 40) {
      const excerptWidth = 880;
      const excerptRendered = await sharp({
        text: {
          text: `<span foreground="${EXCERPT_COLOR}" font_weight="400">${escapePangoMarkup(excerpt)}</span>`,
          font: 'Noto Sans JP 19',
          fontfile: JP_FONT_PATH,
          width: excerptWidth,
          align: 'left',
          rgba: true,
          dpi: 96,
          spacing: 14,
        },
      })
        .png()
        .toBuffer({ resolveWithObject: true });

      const renderedHeight = Math.min(excerptRendered.info.height, maxExcerptHeight);
      let excerptData = excerptRendered.data;
      if (excerptRendered.info.height > maxExcerptHeight) {
        excerptData = await sharp(excerptRendered.data)
          .extract({
            left: 0,
            top: 0,
            width: excerptRendered.info.width,
            height: maxExcerptHeight,
          })
          .png()
          .toBuffer();
      }

      const isSingleLine = renderedHeight <= 45;
      const excerptLeft = isSingleLine
        ? Math.round((OG_WIDTH - excerptRendered.info.width) / 2)
        : Math.round((OG_WIDTH - excerptWidth) / 2);

      composites.push({
        input: excerptData,
        left: excerptLeft,
        top: excerptTop,
      });

      contentBottom = excerptTop + renderedHeight;

      // Gently fade the bottom of multi-line excerpts into white
      if (!isSingleLine) {
        const fadeHeight = Math.min(84, Math.round(renderedHeight * 0.6));
        const fadeWidth = excerptWidth + 20;
        const fadeSvg = Buffer.from(`<svg width="${fadeWidth}" height="${fadeHeight}" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.92"/>
          </linearGradient></defs>
          <rect width="${fadeWidth}" height="${fadeHeight}" fill="url(#fade)"/>
        </svg>`);

        composites.push({
          input: fadeSvg,
          left: Math.round((OG_WIDTH - fadeWidth) / 2),
          top: excerptTop + Math.max(0, renderedHeight - fadeHeight + 8),
        });
      }
    }
  }

  const [siteLabel, avatar] = await Promise.all([
    sharp({
      text: {
        text: `<span foreground="${SITE_COLOR}" font_weight="500">${escapePangoMarkup(siteName)}</span>`,
        font: 'Plus Jakarta Sans 18',
        fontfile: LATIN_FONT_PATH,
        rgba: true,
        dpi: 96,
      },
    })
      .png()
      .toBuffer({ resolveWithObject: true }),
    getCircularAvatar(),
  ]);

  const gap = 12;
  const footerWidth = (avatar ? AVATAR_SIZE + gap : 0) + siteLabel.info.width;
  const footerLeft = Math.round((OG_WIDTH - footerWidth) / 2);
  const footerCenterY = Math.min(
    MAX_FOOTER_CENTER_Y,
    Math.max(contentBottom + 64, 440),
  );

  if (avatar) {
    composites.push({
      input: avatar,
      left: footerLeft,
      top: Math.round(footerCenterY - AVATAR_SIZE / 2),
    });
  }
  composites.push({
    input: siteLabel.data,
    left: footerLeft + (avatar ? AVATAR_SIZE + gap : 0),
    top: Math.round(footerCenterY - siteLabel.info.height / 2),
  });

  return sharp(bgFrameSvg)
    .composite(composites)
    .png({ compressionLevel: 9 })
    .toBuffer();
}
