import {
  Alert,
  Button,
  Card,
  CardBody,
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
  Title,
} from '@patternfly/react-core';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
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

type DeckFilter = 'fundamentals' | 'compliance' | 'scenario' | 'glossary' | 'objection' | 'question' | 'limit' | 'all';

const DECK_LIST: DeckFilter[] = ['fundamentals', 'compliance', 'scenario', 'glossary', 'objection', 'question', 'limit', 'all'];

export function FlashcardsPage() {
  const { catalog, buildHref } = useApp();
  const { masteredCards, reviewCards, markCard, resetFlashcards } = useReadiness();
  const [data, setData] = useState<BuiltFlashcards | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deck, setDeck] = useState<DeckFilter>('fundamentals');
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
          // Fallback to 'all' if a fixture set has zero fundamentals
          if (!d.cards.some((c) => c.deck === 'fundamentals')) {
            setDeck('all');
          }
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
      fundamentals: cards.filter((c) => c.deck === 'fundamentals').length,
      compliance: cards.filter((c) => c.deck === 'compliance').length,
      scenario: cards.filter((c) => c.deck === 'scenario').length,
      glossary: cards.filter((c) => c.deck === 'glossary').length,
      objection: cards.filter((c) => c.deck === 'objection').length,
      question: cards.filter((c) => c.deck === 'question').length,
      limit: cards.filter((c) => c.deck === 'limit').length,
      all: cards.length,
    };
  }, [data]);

  const viewBaseCards = useMemo(
    () =>
      (data?.cards ?? []).filter((c) => {
        if (deck !== 'all' && c.deck !== deck) return false;
        if (trackFilter && c.track_id !== trackFilter) return false;
        if (difficultyFilter && c.difficulty !== difficultyFilter) return false;
        return true;
      }),
    [data, deck, trackFilter, difficultyFilter],
  );
  const reviewInViewCount = useMemo(
    () => viewBaseCards.filter((c) => reviewCards.includes(c.id)).length,
    [viewBaseCards, reviewCards],
  );

  const filteredCards = useMemo(() => {
    const base = reviewOnly ? viewBaseCards.filter((c) => reviewCards.includes(c.id)) : viewBaseCards;
    if (shuffleSeed === 0) return base;
    const copy = base.slice();
    let seed = shuffleSeed * 9301 + 49297;
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [viewBaseCards, reviewOnly, reviewCards, shuffleSeed]);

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
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
        return;
      }
      if (e.key === 'ArrowRight') {
        goNext();
        return;
      }
      if (e.key === 'ArrowLeft') {
        goPrev();
        return;
      }
      if (
        target &&
        (['BUTTON', 'A'].includes(target.tagName) || Boolean(target.closest?.('[role="button"]')))
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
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
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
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

            {/* Sleek single-row deck switcher so the flashcard sits immediately above the fold */}
            <StackItem>
              <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                {DECK_LIST.map((k) => {
                  const selected = deck === k;
                  return (
                    <FlexItem key={k}>
                      <Button
                        size="sm"
                        variant={selected ? 'primary' : 'secondary'}
                        aria-pressed={selected}
                        onClick={() => {
                          setDeck(k);
                          setTrackFilter('');
                          setDifficultyFilter('');
                        }}
                      >
                        {strings.practice.decks[k]} ({deckCounts[k]})
                      </Button>
                    </FlexItem>
                  );
                })}
              </Flex>
              <p style={{ marginTop: 'var(--pf-t--global--spacer--xs)', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                {strings.practice.deckDescriptions[deck]}
              </p>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {/* Compact Filter + Progress Strip */}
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
                    label={`${strings.practice.reviewOnly} (${reviewInViewCount})`}
                    isChecked={reviewOnly}
                    onChange={(_e, checked) => setReviewOnly(checked)}
                  />
                </FlexItem>
                <FlexItem align={{ default: 'alignRight' }} style={{ minWidth: '240px' }}>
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
                <div className="spk-fc-stage">
                  {/* Real stacked tactile 3D flip flashcard */}
                  <div className="spk-fc-stack">
                    <div
                      className={`spk-fc-scene ${flipped ? 'spk-fc-is-flipped' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => setFlipped((f) => !f)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          setFlipped((f) => !f);
                        }
                      }}
                    >
                      <div className="spk-fc-inner">
                        {/* FRONT FACE */}
                        <div className="spk-fc-face spk-fc-front" aria-hidden={flipped}>
                          <div className="spk-fc-topbar">
                            <div className="spk-meta-line">
                              <span>
                                <strong>{strings.practice.decks[currentCard.deck]}</strong>
                              </span>
                              {currentCard.track_name && (
                                <span className="spk-meta-dot">{currentCard.track_name}</span>
                              )}
                              {masteredCards.includes(currentCard.id) && (
                                <Label color="green" isCompact icon={<CheckCircleIcon />}>
                                  {strings.practice.masteredLabel}
                                </Label>
                              )}
                            </div>
                            <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                              {safeIdx + 1} / {filteredCards.length}
                            </span>
                          </div>

                          <div className="spk-fc-front-center">
                            <span className="spk-fc-eyebrow">{strings.practice.frontLabel}</span>
                            <Title headingLevel="h2" size="3xl" className="spk-fc-question">
                              {currentCard.prompt}
                            </Title>
                            {currentCard.hint && (
                              <p className="spk-fc-hint">{currentCard.hint}</p>
                            )}
                          </div>

                          <div className="spk-fc-footer-cue">
                            <SyncAltIcon /> <span>{strings.practice.tapToFlip}</span>
                          </div>
                        </div>

                        {/* BACK FACE */}
                        <div className="spk-fc-face spk-fc-back" aria-hidden={!flipped}>
                          <div className="spk-fc-topbar">
                            <div className="spk-meta-line">
                              <span>
                                <strong>{strings.practice.backLabel}</strong>
                              </span>
                              <span className="spk-meta-dot">{strings.practice.decks[currentCard.deck]}</span>
                            </div>
                            <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                              {safeIdx + 1} / {filteredCards.length}
                            </span>
                          </div>

                          <div className="spk-fc-back-content">
                            <Stack hasGutter>
                              {currentCard.talk_track && (
                                <StackItem>
                                  <div className="spk-callout">
                                    <strong>
                                      {currentCard.id.startsWith('comp:hub:')
                                        ? strings.practice.sharedResponsibilityLabel
                                        : currentCard.deck === 'scenario'
                                          ? strings.practice.fourLayerLabel
                                          : strings.practice.talkTrackLabel}
                                      :
                                    </strong>{' '}
                                    <MarkdownText text={currentCard.talk_track} highlightGlossary={false} />
                                  </div>
                                </StackItem>
                              )}
                              <StackItem>
                                <div className="spk-fc-answer-text">
                                  <MarkdownText text={currentCard.answer} highlightGlossary={false} />
                                </div>
                              </StackItem>
                              {currentCard.analogy && (
                                <StackItem>
                                  <div className="spk-analogy-box">
                                    <strong>{strings.practice.analogyLabel}:</strong> {currentCard.analogy}
                                  </div>
                                </StackItem>
                              )}
                              {currentCard.layers && currentCard.layers.length > 0 && (
                                <StackItem>
                                  <LabelGroup numLabels={5}>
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
                          </div>

                          <div className="spk-fc-footer-cue">
                            <SyncAltIcon /> <span>{strings.practice.tapToReturn}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clean Study Controls Bar below the card */}
                  <div className="spk-fc-controls">
                    <Flex
                      justifyContent={{ default: 'justifyContentSpaceBetween' }}
                      alignItems={{ default: 'alignItemsCenter' }}
                      flexWrap={{ default: 'wrap' }}
                      spaceItems={{ default: 'spaceItemsSm' }}
                    >
                      <FlexItem>
                        <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                          <FlexItem>
                            <Button variant="secondary" icon={<ArrowLeftIcon />} onClick={goPrev}>
                              {strings.common.previous}
                            </Button>
                          </FlexItem>
                          <FlexItem>
                            <Button
                              id="btn-flip-card"
                              variant="secondary"
                              icon={<SyncAltIcon />}
                              onClick={() => setFlipped((f) => !f)}
                            >
                              {flipped ? strings.practice.showPrompt : strings.practice.flipCard}
                            </Button>
                          </FlexItem>
                          <FlexItem>
                            <Button variant="secondary" icon={<ArrowRightIcon />} iconPosition="end" onClick={goNext}>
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
                                if (reviewOnly) {
                                  setFlipped(false);
                                  setCardIdx((i) => (filteredCards.length <= 1 ? 0 : i >= filteredCards.length - 1 ? 0 : i));
                                } else {
                                  goNext();
                                }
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
                  </div>
                </div>
              </StackItem>
            )}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
