import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { truncateText } from './excerpt.ts';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

function resolveFontPath(filename: string): string {
  const fromCwd = path.resolve(process.cwd(), 'src/assets/fonts', filename);
  if (existsSync(fromCwd)) return fromCwd;
  const fromModule = fileURLToPath(new URL(`../assets/fonts/${filename}`, import.meta.url));
  if (existsSync(fromModule)) return fromModule;
  throw new Error(`OG font file not found: ${filename}`);
}

const JP_FONT_PATH = resolveFontPath('NotoSansJP.ttf');
const LATIN_FONT_PATH = resolveFontPath('PlusJakartaSans.ttf');

const SITE_COLOR = '#78736a';
const TITLE_COLOR = '#1f1d1a';
const EXCERPT_COLOR = '#5c5852';
const DIVIDER_COLOR = '#d5d1c8';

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
  if (vlen <= 64) return 34;
  return 29;
}

export interface PostOgOptions {
  title: string;
  excerpt?: string;
  siteName?: string;
}

export async function generatePostOgImage(options: PostOgOptions): Promise<Buffer> {
  const siteName = options.siteName ?? 'iwakero.com';
  const title = truncateText(options.title.trim(), 90);
  const excerpt = options.excerpt ? truncateText(options.excerpt.trim(), 125) : '';

  const siteLabel = await sharp({
    text: {
      text: `<span foreground="${SITE_COLOR}" font_weight="500">${escapePangoMarkup(siteName)}</span>`,
      font: 'Plus Jakarta Sans 20',
      fontfile: LATIN_FONT_PATH,
      rgba: true,
      dpi: 96,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });

  const titleFontSize = chooseTitleFontSize(title);
  const titleWidth = 960;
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
  const titleTop = titleHeight <= 75 ? 180 : titleHeight <= 145 ? 148 : 124;
  const titleLeft = Math.round((OG_WIDTH - titleBlock.info.width) / 2);

  const composites: sharp.OverlayOptions[] = [
    { input: siteLabel.data, left: 72, top: 52 },
    { input: titleBlock.data, left: titleLeft, top: titleTop },
  ];

  if (excerpt) {
    const dividerTop = titleTop + titleHeight + 36;
    const dividerSvg = Buffer.from(
      `<svg width="48" height="2" xmlns="http://www.w3.org/2000/svg"><rect width="48" height="2" rx="1" fill="${DIVIDER_COLOR}"/></svg>`,
    );
    composites.push({
      input: dividerSvg,
      left: Math.round((OG_WIDTH - 48) / 2),
      top: dividerTop,
    });

    const excerptTop = dividerTop + 36;
    const maxExcerptHeight = OG_HEIGHT - 64 - excerptTop;

    if (maxExcerptHeight > 40) {
      const excerptWidth = 920;
      const excerptRendered = await sharp({
        text: {
          text: `<span foreground="${EXCERPT_COLOR}" font_weight="400">${escapePangoMarkup(excerpt)}</span>`,
          font: 'Noto Sans JP 19',
          fontfile: JP_FONT_PATH,
          width: excerptWidth,
          align: 'left',
          rgba: true,
          dpi: 96,
          spacing: 13,
        },
      })
        .png()
        .toBuffer({ resolveWithObject: true });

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

      const isSingleLine = excerptRendered.info.height <= 45;
      const excerptLeft = isSingleLine
        ? Math.round((OG_WIDTH - excerptRendered.info.width) / 2)
        : Math.round((OG_WIDTH - excerptWidth) / 2);

      composites.push({
        input: excerptData,
        left: excerptLeft,
        top: excerptTop,
      });
    }
  }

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
