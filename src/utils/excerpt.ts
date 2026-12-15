/**
 * Extract readable plain-text opening excerpt from a Markdown post body.
 */
function stripInlineMarkdown(line: string): string {
  return (
    line
      // Remove images: ![alt](url)
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      // Convert links (including nested brackets in label): [label](url) -> label
      .replace(/\[((?:[^[\]]|\[[^\]]*\])*)\]\([^)]*\)/g, '$1')
      // Remove HTML tags
      .replace(/<[^>]+>/g, '')
      // Remove bare URLs
      .replace(/https?:\/\/\S+/g, '')
      // Unwrap inline code
      .replace(/`([^`]*)`/g, '$1')
      // Unwrap bold / italic / strikethrough
      .replace(/(\*\*|__|~~)(.*?)\1/g, '$2')
      .replace(/(\*|_)(.*?)\1/g, '$2')
      // Collapse internal whitespace
      .replace(/\s+/g, ' ')
      .trim()
  );
}

function collectText(markdown: string, skipHeadings: boolean): string {
  // Remove fenced code blocks (``` or ~~~)
  const withoutCodeBlocks = markdown.replace(/(```|~~~)[\s\S]*?\1/g, '\n');

  const lines = withoutCodeBlocks.split(/\r?\n/);
  const parts: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Skip reference-style link definitions: [id]: https://...
    if (/^\[[^\]]+\]:\s*\S+/.test(trimmed)) continue;

    // Skip horizontal rules
    if (/^([-*_])(\s*\1){2,}$/.test(trimmed)) continue;

    // Handle ATX headings
    if (/^#{1,6}\s+/.test(trimmed)) {
      if (skipHeadings) continue;
      const headingText = stripInlineMarkdown(trimmed.replace(/^#{1,6}\s+/, ''));
      if (headingText) parts.push(headingText);
      continue;
    }

    // Strip blockquote markers and list prefixes
    const cleaned = trimmed
      .replace(/^(?:>\s*)+/, '')
      .replace(/^(?:[-*+]|\d+\.)\s+/, '');

    const text = stripInlineMarkdown(cleaned);
    if (text) {
      parts.push(text);
    }
  }

  let joined = '';
  for (const part of parts) {
    if (!joined) {
      joined = part;
    } else if (/[。．！？!?」』）)]$/.test(joined)) {
      joined += part;
    } else {
      joined += ` ${part}`;
    }
  }
  return joined;
}

export function truncateText(text: string, maxLength: number): string {
  const chars = Array.from(text.trim());
  if (chars.length <= maxLength) {
    return chars.join('');
  }
  return `${chars.slice(0, maxLength).join('').replace(/[\s、,・]+$/u, '')}…`;
}

export function extractExcerpt(markdown: string, maxLength = 120): string {
  if (!markdown) return '';
  const bodyText = collectText(markdown, true) || collectText(markdown, false);
  if (!bodyText) return '';
  return truncateText(bodyText, maxLength);
}
