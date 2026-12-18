import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionToggle,
  Button,
  Flex,
  FlexItem,
  Label,
  List,
  ListItem,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { Link } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';
import type { TodayNewsItem } from '../types/generated';
import { MarkdownText } from './MarkdownText';
import { NodeMetaBar } from './NodeMetaBar';

export interface NewsAccordionEntry {
  item: TodayNewsItem;
  archived?: boolean;
}

export function NewsAccordionList({
  entries,
  expandedNews,
  onToggle,
  topicMap,
  headingLevel = 'h3',
}: {
  entries: NewsAccordionEntry[];
  expandedNews: string;
  onToggle: (id: string) => void;
  topicMap: Map<string, string>;
  headingLevel?: 'h2' | 'h3';
}) {
  const { filters, buildHref } = useApp();
  const innerHeadingLevel = headingLevel === 'h2' ? 'h3' : 'h4';

  return (
    <Accordion asDefinitionList={false} headingLevel={headingLevel} isBordered displaySize="lg">
      {entries.map(({ item, archived }) => {
        const isOpen = expandedNews === item.id;
        const firstAud = filters.audiences.find((a) => item.audiences?.[a]);
        const talkTrack = firstAud && item.audiences?.[firstAud] ? item.audiences[firstAud] : item.talk_track_30s;
        const firstTopicId = item.topics?.[0];

        return (
          <AccordionItem key={item.id} isExpanded={isOpen}>
            <AccordionToggle id={`news-toggle-${item.id}`} onClick={() => onToggle(isOpen ? '' : item.id)}>
              <span className="spk-toggle-stack">
                <span className="spk-toggle-stack">
                  <strong>{item.title}</strong>
                </span>
                <span className="spk-meta-line" style={{ marginTop: '4px' }}>
                  <span>{item.date}</span>
                  {firstTopicId && (
                    <span className="spk-meta-dot">{topicMap.get(firstTopicId) ?? firstTopicId}</span>
                  )}
                  {archived && <span className="spk-meta-dot">{strings.today.archivedBadge}</span>}
                  {(item.cves ?? []).map((cid) => (
                    <Label key={cid} color="red" isCompact variant="outline">
                      {cid}
                    </Label>
                  ))}
                </span>
              </span>
            </AccordionToggle>
            <AccordionContent id={`news-content-${item.id}`}>
              {isOpen && (
                <Stack hasGutter>
                  <StackItem>
                    <div className="spk-step-label">1 · {strings.today.whatHappened}</div>
                    <div className="spk-prose">
                      <MarkdownText text={item.what_happened} />
                    </div>
                  </StackItem>
                  {item.why_customers_care && (
                    <StackItem>
                      <div className="spk-why-box">
                        <div className="spk-step-label">2 · {strings.today.whyCustomersCare}</div>
                        <div className="spk-prose">
                          <MarkdownText text={item.why_customers_care} />
                        </div>
                      </div>
                    </StackItem>
                  )}
                  <StackItem>
                    <div className="spk-callout spk-prose">
                      <div className="spk-step-label">
                        {item.why_customers_care ? '3' : '2'} · {strings.today.howToRespond}
                      </div>
                      <MarkdownText text={talkTrack} highlightGlossary={false} />
                    </div>
                  </StackItem>
                  <StackItem>
                    <Title headingLevel={innerHeadingLevel} size="md">
                      {strings.today.theyWillAsk}
                    </Title>
                    <List isPlain>
                      {item.they_will_ask.map((q, idx) => (
                        <ListItem key={idx} style={{ marginBottom: 'var(--pf-t--global--spacer--sm)' }}>
                          {typeof q === 'string' ? (
                            <span className="spk-prose">{q}</span>
                          ) : (
                            <span className="spk-toggle-stack spk-prose">
                              <span className="spk-toggle-stack">
                                <strong>{q.ask}</strong>
                              </span>
                              <span className="spk-toggle-stack" style={{ color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px' }}>
                                {q.answer}
                              </span>
                            </span>
                          )}
                        </ListItem>
                      ))}
                    </List>
                  </StackItem>
                  {item.products && item.products.length > 0 && (
                    <StackItem>
                      <div className="spk-prose" style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                        <strong>{strings.today.productsInvolved}:</strong>{' '}
                        {item.products.map((p, idx) => (
                          <span key={p.id}>
                            {idx > 0 ? ' · ' : ''}
                            <Link to={buildHref(`/product/${p.id}`)}>{p.name}</Link>
                          </span>
                        ))}
                      </div>
                    </StackItem>
                  )}
                  {((item.tracks && item.tracks.length > 0) ||
                    (item.quick_questions && item.quick_questions.length > 0)) && (
                    <StackItem>
                      <Title headingLevel={innerHeadingLevel} size="md" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                        {strings.today.relatedTracksAndQa}
                      </Title>
                      {item.tracks && item.tracks.length > 0 && (
                        <div style={{ marginBottom: 'var(--pf-t--global--spacer--xs)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                          {item.tracks.map((tr, idx) => (
                            <span key={tr.id}>
                              {idx > 0 ? ' · ' : ''}
                              <Link to={buildHref(`/track/${tr.id}`)}>{tr.name} →</Link>
                            </span>
                          ))}
                        </div>
                      )}
                      {item.quick_questions && item.quick_questions.length > 0 && (
                        <List isPlain>
                          {item.quick_questions.map((qq) => (
                            <ListItem key={qq.id}>
                              <Link to={buildHref(`/track/${qq.track}`, { q: qq.slug })}>{qq.text} →</Link>
                            </ListItem>
                          ))}
                        </List>
                      )}
                    </StackItem>
                  )}
                  <StackItem>
                    <Flex spaceItems={{ default: 'spaceItemsMd' }} flexWrap={{ default: 'wrap' }}>
                      <FlexItem>
                        <Button
                          variant="primary"
                          component={(props) => <Link {...props} to={buildHref(`/news/${item.id}`)} />}
                        >
                          {strings.common.openFullAnswer}
                        </Button>
                      </FlexItem>
                      {item.first_demo && (
                        <FlexItem>
                          <Button
                            variant="secondary"
                            component={(props) => <Link {...props} to={buildHref(`/demo/${item.first_demo!.id}`)} />}
                          >
                            {strings.common.showIt}
                            {item.first_demo.minutes !== undefined
                              ? ` (${item.first_demo.minutes} ${strings.common.minutesShort})`
                              : ''}
                          </Button>
                        </FlexItem>
                      )}
                    </Flex>
                  </StackItem>
                  <StackItem>
                    <NodeMetaBar file={item.file} status={item.status} reviewed={item.reviewed} stale={item.stale} />
                  </StackItem>
                </Stack>
              )}
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
