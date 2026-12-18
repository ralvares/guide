import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  Checkbox,
  CodeBlock,
  CodeBlockAction,
  CodeBlockCode,
  Content,
  EmptyState,
  EmptyStateActions,
  EmptyStateBody,
  EmptyStateFooter,
  Flex,
  FlexItem,
  Gallery,
  GalleryItem,
  Label,
  LabelGroup,
  PageSection,
  Progress,
  ProgressSize,
  SearchInput,
  Spinner,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { CopyIcon, ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { BackNavBar } from '../components/BackNavBar';
import { MarkdownText } from '../components/MarkdownText';
import { useApp } from '../lib/context';
import { loadLabs } from '../lib/data';
import { strings } from '../strings';
import type { BuiltLabs } from '../types/generated';

export function LabsIndexPage() {
  const { buildHref } = useApp();
  const [data, setData] = useState<BuiltLabs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [levelFilter, setLevelFilter] = useState('');

  useEffect(() => {
    let active = true;
    loadLabs()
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

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return (data?.labs ?? []).filter((l) => {
      if (levelFilter && l.level !== levelFilter) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        (l.summary ?? '').toLowerCase().includes(q) ||
        (l.goal ?? '').toLowerCase().includes(q)
      );
    });
  }, [data, filterText, levelFilter]);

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

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.labsPage.heading}
              </Title>
              <Content>
                <p>{strings.labsPage.subtitle}</p>
              </Content>
            </StackItem>
            <StackItem>
              <Flex spaceItems={{ default: 'spaceItemsMd' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                <FlexItem className="spk-hero-search" style={{ flex: '1 1 320px' }}>
                  <SearchInput
                    aria-label={strings.labsPage.filterPlaceholder}
                    placeholder={strings.labsPage.filterPlaceholder}
                    value={filterText}
                    onChange={(_e, v) => setFilterText(v)}
                    onClear={() => setFilterText('')}
                  />
                </FlexItem>
                <FlexItem>
                  <LabelGroup numLabels={10}>
                    {(['', 'basic', 'intermediate', 'advanced'] as const).map((lvl) => (
                      <Label
                        key={lvl || 'all'}
                        color={levelFilter === lvl ? 'blue' : 'grey'}
                        onClick={() => setLevelFilter(lvl)}
                      >
                        {lvl ? strings.enums.level[lvl] : strings.common.all}
                      </Label>
                    ))}
                  </LabelGroup>
                </FlexItem>
              </Flex>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          {filtered.length === 0 ? (
            <EmptyState titleText={strings.labsPage.noMatches} headingLevel="h2">
              <EmptyStateBody>{strings.labsPage.subtitle}</EmptyStateBody>
              <EmptyStateFooter>
                <EmptyStateActions>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setFilterText('');
                      setLevelFilter('');
                    }}
                  >
                    {strings.labsPage.clearFilters}
                  </Button>
                </EmptyStateActions>
              </EmptyStateFooter>
            </EmptyState>
          ) : (
            <Gallery hasGutter minWidths={{ default: '100%', sm: '310px' }}>
              {filtered.map((l) => (
                <GalleryItem key={l.key}>
                  <Card isFullHeight>
                    <CardTitle>
                      <Link to={buildHref(`/lab/${l.key}`)}>{l.title}</Link>
                    </CardTitle>
                    <CardBody>
                      <Stack hasGutter>
                        {l.summary && (
                          <StackItem>
                            <Content>
                              <p>{l.summary}</p>
                            </Content>
                          </StackItem>
                        )}
                        <StackItem>
                          <div className="spk-meta-line">
                            <span>{strings.enums.level[l.level]}</span>
                            {l.minutes && (
                              <span className="spk-meta-dot">
                                {l.minutes} {strings.common.minutesShort}
                              </span>
                            )}
                            {l.steps && (
                              <span className="spk-meta-dot">
                                {l.steps.length} {strings.demo.steps.toLowerCase()}
                              </span>
                            )}
                          </div>
                        </StackItem>
                      </Stack>
                    </CardBody>
                    <CardFooter>
                      <Link to={buildHref(`/lab/${l.key}`)}>{strings.labsPage.openLab} →</Link>
                    </CardFooter>
                  </Card>
                </GalleryItem>
              ))}
            </Gallery>
          )}
        </div>
      </PageSection>
    </>
  );
}

export function LabDetailPage() {
  const { key = '' } = useParams();
  const { buildHref } = useApp();
  const [data, setData] = useState<BuiltLabs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    loadLabs()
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

  useEffect(() => {
    setDoneSteps([]);
    setCopiedIdx(null);
  }, [key]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  const lab = data?.labs.find((l) => l.key === key);
  if (error || !lab) {
    return (
      <PageSection>
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const allLabs = data?.labs ?? [];
  const labIdx = allLabs.findIndex((l) => l.key === key);
  const prevLab = labIdx > 0 ? allLabs[labIdx - 1] : undefined;
  const nextLab = labIdx >= 0 && labIdx < allLabs.length - 1 ? allLabs[labIdx + 1] : undefined;
  const steps = lab.steps ?? [];
  const pct = steps.length > 0 ? Math.round((doneSteps.length / steps.length) * 100) : 0;

  const toggleStep = (idx: number) => {
    setDoneSteps((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  const copyCommand = (idx: number, cmd: string) => {
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = cmd;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // Ignore clipboard errors in restricted offline views
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(cmd).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx((prev) => (prev === idx ? null : prev)), 1500);
  };

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/labs" parentLabel={strings.labsPage.heading} currentLabel={lab.title} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {lab.title}
              </Title>
              {lab.summary && (
                <Content>
                  <p>{lab.summary}</p>
                </Content>
              )}
              <div className="spk-meta-line" style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                <span>{strings.enums.level[lab.level]}</span>
                {lab.minutes && (
                  <span className="spk-meta-dot">
                    {lab.minutes} {strings.common.minutesShort}
                  </span>
                )}
                <span className="spk-meta-dot">{strings.enums.labStatus[lab.lab_status]}</span>
              </div>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {(lab.goal || lab.analogy) && (
              <StackItem>
                <div className="spk-why-box">
                  <div className="spk-step-label">{strings.labsPage.whyLabel}</div>
                  <Stack hasGutter>
                    {lab.analogy && (
                      <StackItem>
                        <p className="spk-prose" style={{ margin: 0 }}>
                          <strong>{strings.labsPage.analogyLabel}:</strong>{' '}
                        </p>
                        <div className="spk-prose">
                          <MarkdownText text={lab.analogy} highlightGlossary={false} />
                        </div>
                      </StackItem>
                    )}
                    {lab.goal && (
                      <StackItem>
                        <p className="spk-prose" style={{ margin: 0 }}>
                          <strong>{strings.labsPage.goalLabel}:</strong>{' '}
                        </p>
                        <div className="spk-prose">
                          <MarkdownText text={lab.goal} highlightGlossary={false} />
                        </div>
                      </StackItem>
                    )}
                  </Stack>
                </div>
              </StackItem>
            )}

            {steps.length > 0 && (
              <StackItem>
                <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                  <FlexItem>
                    <Title headingLevel="h2" size="xl">
                      {strings.labsPage.stepsHeading}
                    </Title>
                  </FlexItem>
                  <FlexItem style={{ minWidth: '220px' }}>
                    <Progress
                      value={pct}
                      title={`${doneSteps.length} / ${steps.length} ${strings.labsPage.completedLabel}`}
                      size={ProgressSize.sm}
                    />
                  </FlexItem>
                </Flex>
              </StackItem>
            )}

            {steps.map((step, idx) => {
              const checked = doneSteps.includes(idx);
              return (
                <StackItem key={idx}>
                  <Card className={checked ? 'spk-lab-step-done' : undefined}>
                    <CardTitle>
                      <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
                        <FlexItem>
                          <Checkbox
                            id={`lab-step-${idx}`}
                            label={`Step ${idx + 1}: ${step.title}`}
                            isChecked={checked}
                            onChange={() => toggleStep(idx)}
                          />
                        </FlexItem>
                        {checked && (
                          <FlexItem>
                            <Label color="green" isCompact>
                              {strings.labsPage.markStepDone}
                            </Label>
                          </FlexItem>
                        )}
                      </Flex>
                    </CardTitle>
                    <CardBody>
                      <Stack hasGutter>
                        <StackItem>
                          <strong>{strings.labsPage.whyLabel}:</strong>
                          <MarkdownText text={step.why} highlightGlossary={false} />
                        </StackItem>
                        {step.command && (
                          <StackItem>
                            <CodeBlock
                              actions={
                                <CodeBlockAction>
                                  <Button
                                    variant="plain"
                                    aria-label={strings.common.copy}
                                    onClick={() => copyCommand(idx, step.command!)}
                                  >
                                    <CopyIcon /> {copiedIdx === idx ? strings.common.copied : strings.common.copy}
                                  </Button>
                                </CodeBlockAction>
                              }
                            >
                              <CodeBlockCode>{step.command}</CodeBlockCode>
                            </CodeBlock>
                          </StackItem>
                        )}
                        <StackItem>
                          <strong>{strings.labsPage.expectLabel}:</strong>
                          <MarkdownText text={step.expect} highlightGlossary={false} />
                        </StackItem>
                      </Stack>
                    </CardBody>
                  </Card>
                </StackItem>
              );
            })}

            <StackItem>
              <div className="spk-learn-nav">
                <div>
                  {prevLab ? (
                    <Link to={buildHref(`/lab/${prevLab.key}`)}>← {prevLab.title}</Link>
                  ) : (
                    <Link to={buildHref('/labs')}>← {strings.labsPage.allLabsLink}</Link>
                  )}
                </div>
                <Flex spaceItems={{ default: 'spaceItemsMd' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                  <FlexItem>
                    <a href={lab.url} target="_blank" rel="noopener noreferrer">
                      {strings.labsPage.officialRefLabel} <ExternalLinkAltIcon />
                    </a>
                  </FlexItem>
                  {nextLab && (
                    <FlexItem>
                      <Link to={buildHref(`/lab/${nextLab.key}`)}>{nextLab.title} →</Link>
                    </FlexItem>
                  )}
                </Flex>
              </div>
            </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
