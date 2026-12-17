import { Button, Content, Popover } from '@patternfly/react-core';
import { Fragment, useMemo, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router';
import { useApp } from '../lib/context';

interface TermEntry {
  id: string;
  term: string;
  definition: string;
  matchText: string;
  caseSensitive: boolean;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function GlossaryHighlight({ text, entries }: { text: string; entries: TermEntry[] }) {
  const { buildHref } = useApp();

  const parts = useMemo(() => {
    if (!text || entries.length === 0) return [text];
    const pattern = entries.map((e) => escapeRegex(e.matchText)).join('|');
    const re = new RegExp(`(?<![A-Za-z0-9_])(${pattern})(?![A-Za-z0-9_])`, 'gi');
    const out: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;

    while ((match = re.exec(text)) !== null) {
      const matched = match[0];
      const entry = entries.find((e) =>
        e.caseSensitive ? e.matchText === matched : e.matchText.toLowerCase() === matched.toLowerCase(),
      );
      if (!entry) continue;
      if (match.index > lastIndex) {
        out.push(text.slice(lastIndex, match.index));
      }
      out.push(
        <Popover
          key={`g-${key++}`}
          headerContent={entry.term}
          bodyContent={
            <>
              <p>{entry.definition}</p>
              <Button
                variant="link"
                isInline
                component={(props) => <Link {...props} to={buildHref(`/glossary/${entry.id}`)} />}
              >
                {entry.term}
              </Button>
            </>
          }
        >
          <button type="button" className="spk-glossary-trigger">
            {matched}
          </button>
        </Popover>,
      );
      lastIndex = match.index + matched.length;
    }
    if (lastIndex < text.length) {
      out.push(text.slice(lastIndex));
    }
    return out;
  }, [text, entries, buildHref]);

  return (
    <>
      {parts.map((part, idx) => (
        <Fragment key={idx}>{part}</Fragment>
      ))}
    </>
  );
}

function highlightChildren(children: ReactNode, entries: TermEntry[]): ReactNode {
  if (typeof children === 'string') {
    return <GlossaryHighlight text={children} entries={entries} />;
  }
  if (Array.isArray(children)) {
    return children.map((child, idx) => (
      <Fragment key={idx}>{typeof child === 'string' ? <GlossaryHighlight text={child} entries={entries} /> : child}</Fragment>
    ));
  }
  return children;
}

export function MarkdownText({
  text,
  highlightGlossary = true,
}: {
  text: string;
  highlightGlossary?: boolean;
}) {
  const { glossary } = useApp();

  const entries = useMemo<TermEntry[]>(() => {
    if (!highlightGlossary || !glossary?.terms.length) return [];
    const list: TermEntry[] = [];
    for (const t of glossary.terms) {
      const variants = [t.term, ...(t.aliases ?? [])];
      for (const v of variants) {
        const trimmed = v.trim();
        if (!trimmed) continue;
        list.push({
          id: t.id,
          term: t.term,
          definition: t.definition,
          matchText: trimmed,
          caseSensitive: trimmed.length < 4,
        });
      }
    }
    // Longest matches first so multi-word aliases match before short acronyms
    return list.sort((a, b) => b.matchText.length - a.matchText.length);
  }, [glossary, highlightGlossary]);

  return (
    <Content>
      <ReactMarkdown
        skipHtml
        components={{
          p: ({ children }) => <p>{highlightChildren(children, entries)}</p>,
          li: ({ children }) => <li>{highlightChildren(children, entries)}</li>,
          strong: ({ children }) => <strong>{highlightChildren(children, entries)}</strong>,
          em: ({ children }) => <em>{highlightChildren(children, entries)}</em>,
        }}
      >
        {text}
      </ReactMarkdown>
    </Content>
  );
}
