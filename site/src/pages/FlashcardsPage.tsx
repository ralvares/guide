import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  Checkbox,
  Content,
  EmptyState,
  EmptyStateBody,
  Flex,
  FlexItem,
  FormSelect,
  FormSelectOption,
  Label,
  LabelGroup,
  PageSection,
  Progress,
  ProgressSize,
  Spinner,
  Stack,
  StackItem,
  Tab,
  Tabs,
  TabTitleText,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import {
  CheckCircleIcon,
  RedoIcon,
  SyncAltIcon,
} from '@patternfly/react-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MarkdownText } from '../components/MarkdownText';
import { useApp } from '../lib/context';
import { loadFlashcards } from '../lib/data';
import { useReadiness } from '../lib/readiness';
import { strings } from '../strings';
import type { BuiltFlashcards } from '../types/generated';

type DeckFilter = 'all' | 'objection' | 'question' | 'glossary' | 'limit';

const DECK_COLOR: Record<'objection' | 'question' | 'glossary' | 'limit', LabelProps['color']> = {
  objection: 'orange',
  question: 'blue',
  glossary: 'teal',
  limit: 'purple',
};

export function FlashcardsPage() {
  const { catalog, buildHref } = useApp();
  const { masteredCards, reviewCards, markCard, resetFlashcards } = useReadiness();
  const [data, setData] = useState<BuiltFlashcards | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deck, setDeck] = useState<DeckFilter>('all');
  const [trackFilter, setTrackFilter] = useState<string>('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [reviewOnly, setReviewOnly] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    let active = true;
    loadFlashcards()
      .then((d) => {
        if (active) {
          setData(d);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const deckCounts = useMemo(() => {
    const cards = data?.cards ?? [];
    return {
      all: cards.length,
      objection: cards.filter((c) => c.deck === 'objection').length,
      question: cards.filter((c) => c.deck === 'question').length,
      glossary: cards.filter((c) => c.deck === 'glossary').length,
      limit: cards.filter((c) => c.deck === 'limit').length,
    };
  }, [data]);

  const filteredCards = useMemo(() => {
    const base = (data?.cards ?? []).filter((c) => {
      if (deck !== 'all' && c.deck !== deck) return false;
      if (trackFilter && c.track_id !== trackFilter) return false;
      if (difficultyFilter && c.difficulty !== difficultyFilter) return false;
      if (reviewOnly && !reviewCards.includes(c.id)) return false;
      return true;
    });
    if (shuffleSeed === 0) return base;
    // Deterministic seeded shuffle so shuffling feels instant and pure
    const copy = base.slice();
    let seed = shuffleSeed * 9301 + 49297;
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [data, deck, trackFilter, difficultyFilter, reviewOnly, reviewCards, shuffleSeed]);

  useEffect(() => {
    setCardIdx(0);
    setFlipped(false);
  }, [deck, trackFilter, difficultyFilter, reviewOnly, shuffleSeed]);

  const safeIdx = filteredCards.length > 0 ? Math.min(cardIdx, filteredCards.length - 1) : 0;
  const currentCard = filteredCards[safeIdx];

  const goNext = useCallback(() => {
    if (filteredCards.length === 0) return;
    setFlipped(false);
    setCardIdx((i) => (i + 1) % filteredCards.length);
  }, [filteredCards.length]);

  const goPrev = useCallback(() => {
    if (filteredCards.length === 0) return;
    setFlipped(false);
    setCardIdx((i) => (i - 1 + filteredCards.length) % filteredCards.length);
  }, [filteredCards.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !data) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const masteredInView = filteredCards.filter((c) => masteredCards.includes(c.id)).length;
  const pct = filteredCards.length > 0 ? Math.round((masteredInView / filteredCards.length) * 100) : 0;

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Flex
                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                alignItems={{ default: 'alignItemsFlexStart' }}
                flexWrap={{ default: 'wrap' }}
                spaceItems={{ default: 'spaceItemsMd' }}
              >
                <FlexItem>
                  <Title headingLevel="h1" size="2xl">
                    {strings.practice.heading}
                  </Title>
                  <Content>
                    <p>{strings.practice.subtitle}</p>
                  </Content>
                </FlexItem>
                <FlexItem>
                  <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                    <FlexItem>
                      <Button
                        variant="secondary"
                        icon={<SyncAltIcon />}
                        onClick={() => setShuffleSeed((s) => s + 1)}
                      >
                        {strings.practice.shuffle}
                      </Button>
                    </FlexItem>
                    {masteredCards.length + reviewCards.length > 0 && (
                      <FlexItem>
                        <Button variant="link" onClick={resetFlashcards}>
                          {strings.common.resetProgress}
                        </Button>
                      </FlexItem>
                    )}
                  </Flex>
                </FlexItem>
              </Flex>
            </StackItem>

            <StackItem>
              <Tabs
                activeKey={deck}
                onSelect={(_e, k) => setDeck(String(k) as DeckFilter)}
                aria-label={strings.practice.heading}
              >
                {(['all', 'objection', 'question', 'glossary', 'limit'] as const).map((k) => (
                  <Tab
                    key={k}
                    eventKey={k}
                    tabContentId="practice-deck-panel"
                    title={
                      <TabTitleText>
                        {strings.practice.decks[k]} ({deckCounts[k]})
                      </TabTitleText>
                    }
                  />
                ))}
              </Tabs>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container" id="practice-deck-panel" role="tabpanel">
          <Stack hasGutter>
            <StackItem>
              <Flex
                alignItems={{ default: 'alignItemsCenter' }}
                spaceItems={{ default: 'spaceItemsMd' }}
                flexWrap={{ default: 'wrap' }}
              >
                {catalog && (deck === 'all' || deck === 'objection' || deck === 'question') && (
                  <FlexItem>
                    <FormSelect
                      aria-label={strings.practice.allTracks}
                      value={trackFilter}
                      onChange={(_e, val) => setTrackFilter(val)}
                    >
                      <FormSelectOption value="" label={strings.practice.allTracks} />
                      {catalog.tracks.map((t) => (
                        <FormSelectOption key={t.id} value={t.id} label={t.name} />
                      ))}
                    </FormSelect>
                  </FlexItem>
                )}
                {(deck === 'all' || deck === 'question') && (
                  <FlexItem>
                    <FormSelect
                      aria-label={strings.trackTabs.difficultyFilter}
                      value={difficultyFilter}
                      onChange={(_e, val) => setDifficultyFilter(val)}
                    >
                      <FormSelectOption value="" label={`${strings.trackTabs.difficultyFilter}: ${strings.common.all}`} />
                      <FormSelectOption value="basic" label={strings.enums.level.basic} />
                      <FormSelectOption value="intermediate" label={strings.enums.level.intermediate} />
                      <FormSelectOption value="advanced" label={strings.enums.level.advanced} />
                    </FormSelect>
                  </FlexItem>
                )}
                <FlexItem>
                  <Checkbox
                    id="practice-review-only"
                    label={`${strings.practice.reviewOnly} (${reviewCards.length})`}
                    isChecked={reviewOnly}
                    onChange={(_e, checked) => setReviewOnly(checked)}
                  />
                </FlexItem>
                <FlexItem align={{ default: 'alignRight' }} style={{ minWidth: '220px' }}>
                  <Progress
                    value={pct}
                    title={`${strings.practice.masteredLabel}: ${masteredInView} / ${filteredCards.length}`}
                    size={ProgressSize.sm}
                  />
                </FlexItem>
              </Flex>
            </StackItem>

            {!currentCard ? (
              <StackItem>
                <Card>
                  <CardBody>
                    <EmptyState titleText={strings.practice.emptyTitle} headingLevel="h2">
                      <EmptyStateBody>{strings.practice.emptyBody}</EmptyStateBody>
                    </EmptyState>
                  </CardBody>
                </Card>
              </StackItem>
            ) : (
              <StackItem>
                <div className="spk-flashcard-wrap">
                  <Card className={`spk-flashcard ${flipped ? 'spk-flashcard-back' : 'spk-flashcard-front'}`}>
                    <CardTitle>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        flexWrap={{ default: 'wrap' }}
                      >
                        <FlexItem>
                          <LabelGroup>
                            <Label color={DECK_COLOR[currentCard.deck]} isCompact>
                              {strings.practice.decks[currentCard.deck]}
                            </Label>
                            {currentCard.track_name && (
                              <Label variant="outline" isCompact>
                                {currentCard.track_name}
                              </Label>
                            )}
                            {currentCard.difficulty && (
                              <Label variant="outline" isCompact>
                                {strings.enums.level[currentCard.difficulty]}
                              </Label>
                            )}
                            {masteredCards.includes(currentCard.id) && (
                              <Label color="green" isCompact icon={<CheckCircleIcon />}>
                                {strings.practice.masteredLabel}
                              </Label>
                            )}
                          </LabelGroup>
                        </FlexItem>
                        <FlexItem>
                          <Label variant="outline" isCompact>
                            {strings.practice.cardCounter} {safeIdx + 1} / {filteredCards.length}
                          </Label>
                        </FlexItem>
                      </Flex>
                    </CardTitle>

                    <CardBody>
                      <div
                        role="button"
                        tabIndex={0}
                        className="spk-flashcard-surface"
                        onClick={() => setFlipped((f) => !f)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setFlipped((f) => !f);
                          }
                        }}
                      >
                        {!flipped ? (
                          <Stack hasGutter>
                            <StackItem>
                              <Label color="grey" isCompact>
                                {strings.practice.frontLabel}
                              </Label>
                            </StackItem>
                            <StackItem>
                              <Title headingLevel="h2" size="2xl" className="spk-flashcard-prompt">
                                {currentCard.prompt}
                              </Title>
                            </StackItem>
                            {currentCard.hint && (
                              <StackItem>
                                <Content>
                                  <p>{currentCard.hint}</p>
                                </Content>
                              </StackItem>
                            )}
                          </Stack>
                        ) : (
                          <Stack hasGutter>
                            <StackItem>
                              <Label color="blue" isCompact>
                                {strings.practice.backLabel}
                              </Label>
                            </StackItem>
                            {currentCard.talk_track && (
                              <StackItem>
                                <div className="spk-callout">
                                  <strong>{strings.practice.talkTrackLabel}:</strong> {currentCard.talk_track}
                                </div>
                              </StackItem>
                            )}
                            <StackItem>
                              <MarkdownText text={currentCard.answer} />
                            </StackItem>
                            {currentCard.layers && currentCard.layers.length > 0 && (
                              <StackItem>
                                <LabelGroup>
                                  {currentCard.layers.map((lk) => {
                                    const labelText =
                                      strings.solutionLayers[lk as keyof typeof strings.solutionLayers];
                                    return (
                                      <Label key={lk} isCompact variant="outline">
                                        {typeof labelText === 'string' ? labelText : lk}
                                      </Label>
                                    );
                                  })}
                                </LabelGroup>
                              </StackItem>
                            )}
                          </Stack>
                        )}
                      </div>
                    </CardBody>

                    <CardFooter>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        flexWrap={{ default: 'wrap' }}
                        spaceItems={{ default: 'spaceItemsSm' }}
                      >
                        <FlexItem>
                          <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                            <FlexItem>
                              <Button variant="secondary" onClick={goPrev}>
                                {strings.common.previous}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button
                                id="btn-flip-card"
                                variant="primary"
                                onClick={() => setFlipped((f) => !f)}
                              >
                                {flipped ? strings.practice.showPrompt : strings.practice.flipCard}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button variant="secondary" onClick={goNext}>
                                {strings.common.next}
                              </Button>
                            </FlexItem>
                          </Flex>
                        </FlexItem>

                        <FlexItem>
                          <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                            <FlexItem>
                              <Button
                                variant="secondary"
                                icon={<RedoIcon />}
                                onClick={() => {
                                  markCard(currentCard.id, 'review');
                                  goNext();
                                }}
                              >
                                {strings.practice.reviewAgain}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button
                                variant="primary"
                                icon={<CheckCircleIcon />}
                                onClick={() => {
                                  markCard(currentCard.id, 'mastered');
                                  goNext();
                                }}
                              >
                                {strings.practice.gotIt}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button
                                variant="link"
                                component={(props) => <Link {...props} to={buildHref(currentCard.route)} />}
                              >
                                {strings.practice.openTopic} →
                              </Button>
                            </FlexItem>
                          </Flex>
                        </FlexItem>
                      </Flex>
                    </CardFooter>
                  </Card>
                </div>
              </StackItem>
            )}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
