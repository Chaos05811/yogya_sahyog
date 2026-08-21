import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { fonts } from '../theme/typography';

export type RichSegment = {
  text: string;
  bold?: boolean;
  italic?: boolean;
};

type BlockKind = 'heading1' | 'heading2' | 'heading3' | 'bullet' | 'paragraph';

type RichBlock = {
  kind: BlockKind;
  segments: RichSegment[];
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

/** Plain preview for list cards — no markdown markers. */
export function stripMarkdownMarkers(input: string | undefined | null): string {
  let text = sanitizeKnowledgeText(input);
  if (!text) {
    return '';
  }
  text = text.replace(/^#{1,6}\s+/gm, '');
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
  text = text.replace(/__([^_]+)__/g, '$1');
  text = text.replace(/\*([^*]+)\*/g, '$1');
  text = text.replace(/_([^_]+)_/g, '$1');
  text = text.replace(/`([^`]+)`/g, '$1');
  text = text.replace(/^\s*[-*•]\s+/gm, '• ');
  text = text.replace(/[#*_`~]+/g, '');
  text = text.replace(/[ \t]{2,}/g, ' ');
  return text.trim();
}

function scrubLeftoverMarkers(text: string): string {
  return text
    .replace(/#{1,6}/g, '')
    .replace(/\*+/g, '')
    .replace(/_{2,}/g, '')
    .replace(/`+/g, '')
    .replace(/~{2,}/g, '');
}

/** Parse inline markdown into styled segments (no raw ** / * left). */
export function parseInlineMarkdown(input: string): RichSegment[] {
  const segments: RichSegment[] = [];
  // Order matters: bold before italic
  const pattern = /(\*\*[^*]+?\*\*|__[^_]+?__|\*[^*]+?\*|_[^_]+?_|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const source = String(input || '');

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: scrubLeftoverMarkers(source.slice(lastIndex, match.index)) });
    }
    const token = match[0];
    if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      segments.push({ text: scrubLeftoverMarkers(token.slice(2, -2)), bold: true });
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      segments.push({ text: scrubLeftoverMarkers(token.slice(1, -1)), italic: true });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      segments.push({ text: scrubLeftoverMarkers(token.slice(1, -1)), bold: true });
    } else {
      segments.push({ text: scrubLeftoverMarkers(token) });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < source.length) {
    segments.push({ text: scrubLeftoverMarkers(source.slice(lastIndex)) });
  }

  const cleaned = (segments.length ? segments : [{ text: scrubLeftoverMarkers(source) }]).filter(
    (seg) => seg.text.length > 0,
  );
  return cleaned.length ? cleaned : [{ text: '' }];
}

/** Split sanitized markdown into heading / bullet / paragraph blocks. */
export function parseKnowledgeBlocks(input: string | undefined | null): RichBlock[] {
  const text = sanitizeKnowledgeText(input);
  if (!text) {
    return [];
  }

  const lines = text.split(/\n/);
  const blocks: RichBlock[] = [];
  let paragraphBuf: string[] = [];

  const flushParagraph = () => {
    const joined = paragraphBuf.join(' ').trim();
    paragraphBuf = [];
    if (!joined) {
      return;
    }
    blocks.push({ kind: 'paragraph', segments: parseInlineMarkdown(joined) });
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    if (headingMatch) {
      flushParagraph();
      const level = headingMatch[1].length;
      const kind: BlockKind =
        level <= 1 ? 'heading1' : level === 2 ? 'heading2' : 'heading3';
      blocks.push({
        kind,
        segments: parseInlineMarkdown(headingMatch[2]),
      });
      continue;
    }

    const bulletMatch = /^(?:[-*•]|\d+[.)])\s+(.+)$/.exec(line);
    if (bulletMatch) {
      flushParagraph();
      blocks.push({
        kind: 'bullet',
        segments: parseInlineMarkdown(bulletMatch[1]),
      });
      continue;
    }

    paragraphBuf.push(line);
  }
  flushParagraph();
  return blocks;
}

type RichTextProps = {
  text: string;
  style?: StyleProp<TextStyle>;
  boldStyle?: StyleProp<TextStyle>;
  italicStyle?: StyleProp<TextStyle>;
};

function InlineSegments({
  segments,
  style,
  boldStyle,
  italicStyle,
}: {
  segments: RichSegment[];
  style?: StyleProp<TextStyle>;
  boldStyle?: StyleProp<TextStyle>;
  italicStyle?: StyleProp<TextStyle>;
}) {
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

/** Render sanitized RAG/LLM text with headings, bold, italic — never raw ## or **. */
export function RichKnowledgeText({ text, style, boldStyle, italicStyle }: RichTextProps) {
  const blocks = parseKnowledgeBlocks(text);
  if (!blocks.length) {
    return null;
  }

  return (
    <View style={styles.blockList}>
      {blocks.map((block, index) => {
        if (block.kind === 'heading1') {
          return (
            <InlineSegments
              key={`h1-${index}`}
              segments={block.segments}
              style={[styles.heading1, style]}
              boldStyle={boldStyle}
              italicStyle={italicStyle}
            />
          );
        }
        if (block.kind === 'heading2') {
          return (
            <InlineSegments
              key={`h2-${index}`}
              segments={block.segments}
              style={[styles.heading2, style]}
              boldStyle={boldStyle}
              italicStyle={italicStyle}
            />
          );
        }
        if (block.kind === 'heading3') {
          return (
            <InlineSegments
              key={`h3-${index}`}
              segments={block.segments}
              style={[styles.heading3, style]}
              boldStyle={boldStyle}
              italicStyle={italicStyle}
            />
          );
        }
        if (block.kind === 'bullet') {
          return (
            <View key={`bu-${index}`} style={styles.bulletRow}>
              <Text style={[styles.bulletMark, style]}>•</Text>
              <View style={styles.bulletBody}>
                <InlineSegments
                  segments={block.segments}
                  style={[styles.paragraph, style]}
                  boldStyle={boldStyle}
                  italicStyle={italicStyle}
                />
              </View>
            </View>
          );
        }
        return (
          <InlineSegments
            key={`p-${index}`}
            segments={block.segments}
            style={[styles.paragraph, style]}
            boldStyle={boldStyle}
            italicStyle={italicStyle}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  blockList: {
    gap: 8,
  },
  heading1: {
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 26,
  },
  heading2: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 24,
  },
  heading3: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
  },
  paragraph: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 24,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletMark: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    width: 14,
  },
  bulletBody: {
    flex: 1,
    minWidth: 0,
  },
  bold: {
    fontFamily: fonts.bold,
  },
  italic: {
    fontFamily: fonts.medium,
    fontStyle: 'italic',
  },
});
