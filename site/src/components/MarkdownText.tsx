import { Button, Content, Popover } from '@patternfly/react-core';
import { Fragment, useMemo, useRef, type ReactNode } from 'react';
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

function GlossaryTermPopover({
  entry,
  matched,
  href,
}: {
  entry: TermEntry;
  matched: string;
  href: string;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={triggerRef} type="button" className="spk-glossary-trigger">
        {matched}
      </button>
      <Popover
        triggerRef={triggerRef}
        headerContent={entry.term}
        bodyContent={
          <>
            <p>{entry.definition}</p>
            <Button
              variant="link"
              isInline
              component={(props) => <Link {...props} to={href} />}
            >
              {entry.term}
            </Button>
          </>
        }
      />
    </>
  );
}

function GlossaryHighlight({ text, entries }: { text: string; entries: TermEntry[] }) {
  const { buildHref } = useApp();

  const parts = useMemo(() => {
    if (!text || entries.length === 0) return [text];
    const pattern = entries.map((e) => escapeRegex(e.matchText)).join('|');
    const re = new RegExp(`(?<![A-Za-z0-9_]|[A-Za-z0-9]-)(${pattern})(?![A-Za-z0-9_]|-[A-Za-z0-9])`, 'gi');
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
      // Do not partially highlight bare ALL-CAPS acronyms immediately preceding a multi-digit standard number
      // (e.g. a different numbered standard not matched by a longer explicit alias).
      if (
        entry.caseSensitive &&
        /^[A-Z]{2,}$/.test(entry.matchText) &&
        /^\s+\d{2,}/.test(text.slice(match.index + matched.length))
      ) {
        continue;
      }
      if (match.index > lastIndex) {
        out.push(text.slice(lastIndex, match.index));
      }
      out.push(
        <GlossaryTermPopover
          key={`g-${key++}`}
          entry={entry}
          matched={matched}
          href={buildHref(`/glossary/${entry.id}`)}
        />,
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
  demoteHeadings = false,
}: {
  text: string;
  highlightGlossary?: boolean;
  demoteHeadings?: boolean;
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
          caseSensitive: trimmed.length < 4 || (/^[A-Z0-9-]{2,}$/.test(trimmed) && /[A-Z]/.test(trimmed)),
        });
      }
    }
    // Longest matches first so multi-word aliases match before short acronyms
    return list.sort((a, b) => b.matchText.length - a.matchText.length);
  }, [glossary, highlightGlossary]);

  return (
    <Content className="spk-md-content">
      <ReactMarkdown
        skipHtml
        components={{
          p: ({ children }) => <p>{highlightChildren(children, entries)}</p>,
          li: ({ children }) => <li>{highlightChildren(children, entries)}</li>,
          strong: ({ children }) => <strong>{highlightChildren(children, entries)}</strong>,
          em: ({ children }) => <em>{highlightChildren(children, entries)}</em>,
          pre: ({ children }) => (
            <pre tabIndex={0} className="spk-md-pre">
              {children}
            </pre>
          ),
          a: ({ href, children }) =>
            href && /^https?:\/\//i.test(href) ? (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ) : (
              <a href={href}>{children}</a>
            ),
          ...(demoteHeadings
            ? {
                h1: ({ children }: { children?: ReactNode }) => <h2>{children}</h2>,
                h2: ({ children }: { children?: ReactNode }) => <h3>{children}</h3>,
                h3: ({ children }: { children?: ReactNode }) => <h4>{children}</h4>,
                h4: ({ children }: { children?: ReactNode }) => <h5>{children}</h5>,
              }
            : {}),
        }}
      >
        {text}
      </ReactMarkdown>
    </Content>
  );
}
