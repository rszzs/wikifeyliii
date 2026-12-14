import React from 'react';
import { WikiArticle, WikiReference, WikiSection } from '../types/wiki';
import { handleSpaLinkClick, routeToUrl } from './seoManager';

export function normalizeWikiSlug(title: string): string {
  return title.trim().replace(/\s+/g, '_');
}

export function articleToWikitext(article: WikiArticle): string {
  const parts: string[] = [];
  article.leadParagraphs.forEach((p) => parts.push(p));
  article.sections.forEach((sec) => {
    const eq = sec.level === 2 ? '==' : '===';
    parts.push(`\n${eq} ${sec.title} ${eq}`);
    sec.paragraphs.forEach((p) => parts.push(p));
    if (sec.bullets && sec.bullets.length > 0) {
      sec.bullets.forEach((b) => parts.push(`* ${b}`));
    }
  });
  return parts.join('\n\n').trim();
}

export function wikitextToLeadAndSections(
  wikitext: string
): { leadParagraphs: string[]; sections: WikiSection[] } {
  const lines = wikitext.split(/\r?\n/);
  const leadParagraphs: string[] = [];
  const sections: WikiSection[] = [];
  let currentSection: WikiSection | null = null;
  let currentParagraphLines: string[] = [];

  const flushParagraph = () => {
    const joined = currentParagraphLines.join(' ').trim();
    if (!joined) {
      currentParagraphLines = [];
      return;
    }
    if (currentSection) {
      currentSection.paragraphs.push(joined);
    } else {
      leadParagraphs.push(joined);
    }
    currentParagraphLines = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      return;
    }

    const h3Match = line.match(/^===\s*(.+?)\s*===$/);
    const h2Match = !h3Match ? line.match(/^==\s*(.+?)\s*==$/) : null;

    if (h3Match || h2Match) {
      flushParagraph();
      const title = (h3Match ? h3Match[1] : h2Match![1]).trim();
      const level: 2 | 3 = h3Match ? 3 : 2;
      currentSection = {
        id: `sec_${index}_${normalizeWikiSlug(title)}`,
        title,
        level,
        paragraphs: [],
        bullets: [],
      };
      sections.push(currentSection);
      return;
    }

    if (line.startsWith('* ')) {
      flushParagraph();
      const bulletText = line.slice(2).trim();
      if (currentSection) {
        if (!currentSection.bullets) currentSection.bullets = [];
        currentSection.bullets.push(bulletText);
      } else {
        leadParagraphs.push(`• ${bulletText}`);
      }
      return;
    }

    currentParagraphLines.push(line);
  });

  flushParagraph();

  return {
    leadParagraphs: leadParagraphs.length > 0 ? leadParagraphs : [''],
    sections,
  };
}

export function estimateBytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

export interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

export function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText.split('\n').filter((l) => l.trim().length > 0);
  const newLines = newText.split('\n').filter((l) => l.trim().length > 0);
  const result: DiffLine[] = [];

  const oldSet = new Set(oldLines);
  const newSet = new Set(newLines);

  let i = 0;
  let j = 0;
  while (i < oldLines.length || j < newLines.length) {
    if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
      result.push({ type: 'same', text: oldLines[i] });
      i++;
      j++;
    } else if (i < oldLines.length && !newSet.has(oldLines[i])) {
      result.push({ type: 'removed', text: oldLines[i] });
      i++;
    } else if (j < newLines.length && !oldSet.has(newLines[j])) {
      result.push({ type: 'added', text: newLines[j] });
      j++;
    } else if (i < oldLines.length) {
      result.push({ type: 'removed', text: oldLines[i] });
      i++;
    } else if (j < newLines.length) {
      result.push({ type: 'added', text: newLines[j] });
      j++;
    }
  }

  return result;
}

interface InlineWikiTextProps {
  text: string;
  articleLookup: Map<string, WikiArticle>;
  references?: WikiReference[];
  onNavigateArticle: (slug: string) => void;
  onCreateRedLink: (title: string) => void;
  onReferenceHover?: (ref: WikiReference | null, anchorEl: HTMLElement | null) => void;
  onReferenceClick?: (refId: number) => void;
  disableLinks?: boolean;
  depth?: number;
}

export const InlineWikiText: React.FC<InlineWikiTextProps> = ({
  text,
  articleLookup,
  references = [],
  onNavigateArticle,
  onCreateRedLink,
  onReferenceHover,
  onReferenceClick,
  disableLinks = false,
  depth = 0,
}) => {
  if (!text) return null;
  if (depth > 4) return <>{text}</>;

  // Tokenize [[target|label]], '''''bold+italic''''', '''bold''', ''italic'', and [1] references
  const tokenRegex =
    /(\[\[[^\]]+\]\]|'''''(?:(?!''''').)+'''''|'''(?:(?!''').)+'''|''(?:(?!'').)+''|\[\d+\])/g;
  const tokens = text.split(tokenRegex);

  const renderNested = (inner: string, noLinks = disableLinks) => (
    <InlineWikiText
      text={inner}
      articleLookup={articleLookup}
      references={references}
      onNavigateArticle={onNavigateArticle}
      onCreateRedLink={onCreateRedLink}
      onReferenceHover={onReferenceHover}
      onReferenceClick={onReferenceClick}
      disableLinks={noLinks}
      depth={depth + 1}
    />
  );

  return (
    <>
      {tokens.map((token, idx) => {
        if (!token) return null;

        // Wiki link: [[Target]] or [[Target|Display]]
        if (token.startsWith('[[') && token.endsWith(']]')) {
          const inner = token.slice(2, -2);
          const pipeIdx = inner.indexOf('|');
          const rawTarget = pipeIdx >= 0 ? inner.slice(0, pipeIdx) : inner;
          const rawLabel = pipeIdx >= 0 ? inner.slice(pipeIdx + 1) : rawTarget;
          const targetTitle = rawTarget.trim();
          const label = rawLabel.trim() || targetTitle;

          if (disableLinks) {
            return <React.Fragment key={idx}>{renderNested(label, true)}</React.Fragment>;
          }

          const targetSlug = normalizeWikiSlug(targetTitle);

          // Try slug or exact title match
          let matchedArticle = articleLookup.get(targetSlug);
          if (!matchedArticle) {
            for (const art of articleLookup.values()) {
              if (art.title === targetTitle || art.slug === targetSlug) {
                matchedArticle = art;
                break;
              }
            }
          }

          const renderedLabel =
            label.includes("''") ? renderNested(label, true) : label;

          if (matchedArticle) {
            const href = routeToUrl({
              view: 'article',
              slug: matchedArticle.slug,
            });
            return (
              <a
                key={idx}
                href={href}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigateArticle(matchedArticle!.slug)
                  )
                }
                title={matchedArticle.title}
                className="wiki-link inline font-inherit p-0 m-0 border-0 bg-transparent text-right align-baseline"
              >
                {renderedLabel}
              </a>
            );
          }

          const redHref = routeToUrl({
            view: 'create_article',
            initialTitle: targetTitle,
          });
          return (
            <a
              key={idx}
              href={redHref}
              rel="nofollow"
              onClick={(e) =>
                handleSpaLinkClick(e, () => onCreateRedLink(targetTitle))
              }
              title={`${targetTitle} (الصفحة غير موجودة — انقر لإنشائها)`}
              className="wiki-redlink inline font-inherit p-0 m-0 border-0 bg-transparent text-right align-baseline"
            >
              {renderedLabel}
            </a>
          );
        }

        // Bold + Italic '''''text'''''
        if (token.length > 10 && token.startsWith("'''''") && token.endsWith("'''''")) {
          return (
            <strong key={idx} className="font-semibold text-[#202122] dark:text-[#f8f9fa]">
              <em className="italic">{renderNested(token.slice(5, -5))}</em>
            </strong>
          );
        }

        // Bold '''text'''
        if (token.length > 6 && token.startsWith("'''") && token.endsWith("'''")) {
          return (
            <strong key={idx} className="font-semibold text-[#202122] dark:text-[#f8f9fa]">
              {renderNested(token.slice(3, -3))}
            </strong>
          );
        }

        // Italic ''text''
        if (token.length > 4 && token.startsWith("''") && token.endsWith("''")) {
          return (
            <em key={idx} className="italic">
              {renderNested(token.slice(2, -2))}
            </em>
          );
        }

        // Footnote [1]
        const refMatch = token.match(/^\[(\d+)\]$/);
        if (refMatch) {
          const refId = parseInt(refMatch[1], 10);
          const refObj = references.find((r) => r.id === refId);
          return (
            <sup key={idx} className="mx-0.5 text-[0.75em] leading-none">
              <button
                type="button"
                data-cite-ref={refId}
                onClick={() => onReferenceClick?.(refId)}
                onMouseEnter={(e) => {
                  if (refObj && onReferenceHover) {
                    onReferenceHover(refObj, e.currentTarget);
                  }
                }}
                onMouseLeave={() => onReferenceHover?.(null, null)}
                className="wiki-link p-0 border-0 bg-transparent tabular-nums"
                aria-label={`مرجع رقم ${refId}`}
              >
                [{refId}]
              </button>
            </sup>
          );
        }

        return <React.Fragment key={idx}>{token}</React.Fragment>;
      })}
    </>
  );
};
