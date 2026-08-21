import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { fonts } from '../theme/typography';

export type RichSegment = {
  text: string;
  bold?: boolean;
  italic?: boolean;
};

const FILE_PATH_RE =
  /(?:[A-Za-z]:\\|\/)?(?:[\w.-]+[\\/])+[\w.-]+\.(?:pdf|csv|txt|md|json|docx?|xlsx?|html?)\b/gi;
const FILE_NAME_RE = /\b[\w.-]+\.(?:pdf|csv|txt|md|json|docx?|xlsx?|html?)\b/gi;
const SOURCE_LABEL_RE =
  /(?:^|\n)\s*(?:source|file|path|document)\s*[:#\-]\s*[^\n]+/gi;
const WINDOWS_PATH_RE = /[A-Za-z]:\\[^\s"'`]+/g;

/** True if a string looks like a filesystem path or filename leak. */
export function looksLikeFileSource(value: string | undefined | null): boolean {
  const text = String(value || '').trim();
  if (!text) {
    return false;
  }
  if (/[\\/]/.test(text) && /\.\w{2,5}$/.test(text)) {
    return true;
  }
  if (FILE_NAME_RE.test(text)) {
    FILE_NAME_RE.lastIndex = 0;
    return true;
  }
  if (/^(?:data|rag|vectordb|chroma|uploads?|tmp)\b/i.test(text)) {
    return true;
  }
  return false;
}

/** Friendly public title — never a file path. */
export function friendlyKnowledgeTitle(
  hit: { title?: string; type?: string; source?: string },
  index = 0,
): string {
  const type = String(hit.type || '').toLowerCase();
  if (type === 'scheme') {
    return 'Scheme guidance';
  }
  if (type === 'crop_profile') {
    return 'Crop profile';
  }
  if (type === 'schema') {
    return 'Field reference';
  }
  const raw = String(hit.title || hit.source || '').trim();
  if (raw && !looksLikeFileSource(raw) && raw.length < 80 && !/[\\/]/.test(raw)) {
    return raw;
  }
  return `Farm tip ${index + 1}`;
}

/** Strip path/file leaks and noisy source labels from farmer-facing text. */
export function sanitizeKnowledgeText(input: string | undefined | null): string {
  let text = String(input || '');
  if (!text) {
    return '';
  }
  text = text.replace(SOURCE_LABEL_RE, '\n');
  text = text.replace(FILE_PATH_RE, '');
  text = text.replace(WINDOWS_PATH_RE, '');
  text = text.replace(/(?:^|[\s("'])(\/(?:home|Users|var|tmp|opt|data|rag)\/[^\s"'`]+)/g, ' ');
  text = text.replace(FILE_NAME_RE, '');
  text = text.replace(/\((?:src|source|file|path)\s*[:=][^)]+\)/gi, '');
  text = text.replace(/\[\d+\]\s*\([^)]*(?:\.pdf|\.csv|\/)[^)]*\)\s*/gi, '');
  text = text.replace(/[ \t]{2,}/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');
  return text.trim();
}

/**
 * Normalize LLM markdown so stars become structured segments:
 * **bold**, *italic*, ## headings → bold, - / * bullets cleaned.
 */
export function normalizeKnowledgeMarkdown(input: string): string {
  let text = sanitizeKnowledgeText(input);
  if (!text) {
    return '';
  }
  // Headings → plain bold-friendly lines without #
  text = text.replace(/^#{1,6}\s+/gm, '');
  // Bullet markers that leave stray stars: "* item" already fine; "•" keep
  text = text.replace(/^\s*[\*\-]\s+/gm, '• ');
  // Numbered lists keep numbers
  // Remove leftover lone ** or * used as decoration
  text = text.replace(/(^|\s)\*{3,}(\s|$)/g, '$1$2');
  return text.trim();
}

/** Parse light markdown: **bold**, *italic*, and plain text. */
export function parseInlineMarkdown(input: string): RichSegment[] {
  const segments: RichSegment[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const cleaned = normalizeKnowledgeMarkdown(input);

  while ((match = pattern.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: cleaned.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      segments.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      segments.push({ text: token.slice(1, -1), italic: true });
    } else {
      segments.push({ text: token });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < cleaned.length) {
    segments.push({ text: cleaned.slice(lastIndex) });
  }

  // Strip any remaining unpaired stars from plain segments
  return (segments.length ? segments : [{ text: cleaned }]).map((seg) => ({
    ...seg,
    text: seg.text.replace(/\*+/g, ''),
  }));
}

type RichTextProps = {
  text: string;
  style?: StyleProp<TextStyle>;
  boldStyle?: StyleProp<TextStyle>;
  italicStyle?: StyleProp<TextStyle>;
};

/** Render sanitized LLM/RAG text with bold/italic (no raw ** stars). */
export function RichKnowledgeText({ text, style, boldStyle, italicStyle }: RichTextProps) {
  const segments = parseInlineMarkdown(text);
  return (
    <Text style={style}>
      {segments.map((segment, index) => {
        if (segment.bold) {
          return (
            <Text key={`b-${index}`} style={[styles.bold, boldStyle]}>
              {segment.text}
            </Text>
          );
        }
        if (segment.italic) {
          return (
            <Text key={`i-${index}`} style={[styles.italic, italicStyle]}>
              {segment.text}
            </Text>
          );
        }
        return <Text key={`t-${index}`}>{segment.text}</Text>;
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  bold: {
    fontFamily: fonts.semibold,
  },
  italic: {
    fontFamily: fonts.medium,
    fontStyle: 'italic',
  },
});
