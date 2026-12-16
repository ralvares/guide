import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionToggle,
  Button,
  Flex,
  FlexItem,
  Label,
  LabelGroup,
  List,
  ListItem,
  Stack,
  StackItem,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import { Link, useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';
import type { TodayNewsItem } from '../types/generated';
import { MarkdownText } from './MarkdownText';
import { NodeMetaBar } from './NodeMetaBar';

function heatColor(heat: 'high' | 'medium' | 'low'): LabelProps['color'] {
  if (heat === 'high') return 'red';
  if (heat === 'medium') return 'orange';
  return 'grey';
}

export interface NewsAccordionEntry {
  item: TodayNewsItem;
  archived?: boolean;
}

export function NewsAccordionList({
  entries,
  expandedNews,
  onToggle,
  topicMap,
}: {
  entries: NewsAccordionEntry[];
  expandedNews: string;
  onToggle: (id: string) => void;
  topicMap: Map<string, string>;
}) {
  const { filters, buildHref } = useApp();
  const navigate = useNavigate();

  return (
    <Accordion asDefinitionList={false} isBordered displaySize="lg">
      {entries.map(({ item, archived }) => {
        const isOpen = expandedNews === item.id;
        const firstAud = filters.audiences.find((a) => item.audiences?.[a]);
        const talkTrack = firstAud && item.audiences?.[firstAud] ? item.audiences[firstAud] : item.talk_track_30s;
        const firstTopicId = item.topics?.[0];

        return (
          <AccordionItem key={item.id} isExpanded={isOpen}>
            <AccordionToggle id={`news-toggle-${item.id}`} onClick={() => onToggle(isOpen ? '' : item.id)}>
              <Stack hasGutter={false}>
                <StackItem>
                  <LabelGroup numLabels={10}>
                    <Label color={heatColor(item.heat)} isCompact>
                      {strings.enums.heat[item.heat]}
                    </Label>
                    {archived && (
                      <Label color="grey" isCompact variant="outline">
                        {strings.today.archivedBadge}
                      </Label>
                    )}
                    {firstTopicId && (
                      <Label color="blue" isCompact>
                        {topicMap.get(firstTopicId) ?? firstTopicId}
                      </Label>
                    )}
                    {(item.products ?? []).slice(0, 4).map((p) => (
                      <Label
                        key={p.id}
                        isCompact
                        variant="outline"
                        color={p.tier === 'core-platform' ? 'blue' : p.tier === 'included-operator' ? 'green' : 'orange'}
                      >
                        {p.short}
                      </Label>
                    ))}
                    {(item.cves ?? []).map((cid) => (
                      <Label key={cid} color="red" isCompact variant="outline">
                        {cid}
                      </Label>
                    ))}
                    <Label variant="outline" isCompact>
                      {item.date}
                    </Label>
                  </LabelGroup>
                </StackItem>
                <StackItem style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                  <strong>{item.title}</strong>
                </StackItem>
              </Stack>
            </AccordionToggle>
            <AccordionContent id={`news-content-${item.id}`}>
              {isOpen && (
                <Stack hasGutter>
                  <StackItem>
                    <div className="spk-callout">
                      <strong>{strings.trackPage.sayItLikeThis}:</strong>{' '}
                      <MarkdownText text={talkTrack} highlightGlossary={false} />
                    </div>
                  </StackItem>
                  <StackItem>
                    <MarkdownText text={item.what_happened} />
                  </StackItem>
                  <StackItem>
                    <Title headingLevel="h3" size="md">
                      {strings.today.theyWillAsk}
                    </Title>
                    <List>
                      {item.they_will_ask.map((q, idx) => (
                        <ListItem key={idx}>{q}</ListItem>
                      ))}
                    </List>
                  </StackItem>
                  {item.products && item.products.length > 0 && (
                    <StackItem>
                      <Flex
                        alignItems={{ default: 'alignItemsCenter' }}
                        spaceItems={{ default: 'spaceItemsSm' }}
                        flexWrap={{ default: 'wrap' }}
                      >
                        <FlexItem>
                          <strong>{strings.today.productsInvolved}:</strong>
                        </FlexItem>
                        <FlexItem>
                          <LabelGroup numLabels={12}>
                            {item.products.map((p) => (
                              <Label
                                key={p.id}
                                isCompact
                                color={p.tier === 'core-platform' ? 'blue' : p.tier === 'included-operator' ? 'green' : 'orange'}
                                onClick={() => navigate(buildHref(`/product/${p.id}`))}
                              >
                                {p.name} ({p.short})
                              </Label>
                            ))}
                          </LabelGroup>
                        </FlexItem>
                      </Flex>
                    </StackItem>
                  )}
                  {((item.tracks && item.tracks.length > 0) ||
                    (item.quick_questions && item.quick_questions.length > 0)) && (
                    <StackItem>
                      <Title headingLevel="h3" size="md" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                        {strings.today.relatedTracksAndQa}
                      </Title>
                      {item.tracks && item.tracks.length > 0 && (
                        <div style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                          <LabelGroup numLabels={8}>
                            {item.tracks.map((tr) => (
                              <Label
                                key={tr.id}
                                isCompact
                                color="blue"
                                onClick={() => navigate(buildHref(`/track/${tr.id}`))}
                              >
                                {tr.name} →
                              </Label>
                            ))}
                          </LabelGroup>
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
