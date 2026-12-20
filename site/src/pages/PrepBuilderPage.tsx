import {
  Alert,
  Button,
  Card,
  CardBody,
  CardTitle,
  Checkbox,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  ExpandableSection,
  Flex,
  FlexItem,
  Gallery,
  GalleryItem,
  Label,
  LabelGroup,
  List,
  ListItem,
  PageSection,
  Spinner,
  Stack,
  StackItem,
  Title,
  Tooltip,
} from '@patternfly/react-core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { BackNavBar } from '../components/BackNavBar';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { ProductBreakdown, type ModularFeature } from '../components/ProductBreakdown';
import { SolutionLayersCard, type SolutionLayers } from '../components/SolutionLayersCard';
import { copyTextToClipboard } from '../lib/clipboard';
import { useApp } from '../lib/context';
import { loadTrackPage } from '../lib/data';
import {
  computeExcludedProductSet,
  filterDemosForAudiences,
  filterLabsForAudiences,
  filterQuestionsForSegment,
  filterRegulations,
  formatVersionLabel,
  isAddonTier,
  isCapabilityAllowedForStack,
  isDemoAllowedForStack,
  isEffectiveSegment,
  isLabAllowedForStack,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';

export function PrepBuilderPage() {
  const {
    catalog,
    portfolio,
    filters,
    setSegment,
    setAudiences,
    toggleAudience,
    setStackAll,
    setStackIncludedOnly,
    toggleExcludedProduct: toggleCtxExcludedProduct,
    buildHref,
  } = useApp();
  const [selectedTracks, setSelectedTracks] = useState<string[]>([]);
  const [loadedTracks, setLoadedTracks] = useState<BuiltTrackPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const copyGenRef = useRef(0);

  useEffect(
    () => () => {
      copyGenRef.current += 1;
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );
  const [setupExpanded, setSetupExpanded] = useState(true);
  const [showStackFilter, setShowStackFilter] = useState(false);
  const [expandedOutcomes, setExpandedOutcomes] = useState<Record<string, boolean>>({});
  const [expandedControls, setExpandedControls] = useState<Record<string, boolean>>({});

  const toggleTrack = (id: string) => {
    setSelectedTracks((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  useEffect(() => {
    let active = true;
    if (selectedTracks.length === 0) {
      setLoadedTracks([]);
      setLoadError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    Promise.all(selectedTracks.map((id) => loadTrackPage(id)))
      .then((pages) => {
        if (active) {
          setLoadedTracks(pages);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedTracks]);

  const audienceMap = useMemo(
    () => new Map((catalog?.audiences ?? []).map((a) => [a.id, a])),
    [catalog],
  );
  const maturityMap = useMemo(
    () => new Map((catalog?.vocab.maturity ?? []).map((m) => [m.key, m])),
    [catalog],
  );

  // Unique products across selected tracks for live Customer Stack filtering
  const stackProducts = useMemo(() => {
    const map = new Map<string, StackProductMeta>();
    for (const tr of loadedTracks) {
      for (const q of tr.questions) {
        for (const f of q.features) {
          if (!map.has(f.product)) {
            map.set(f.product, {
              id: f.product,
              short: f.product_short,
              name: f.product_name,
              tier: f.product_tier ?? 'add-on-product',
              docs: f.docs_url,
            });
          }
        }
      }
    }
    const rank: Record<string, number> = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2, 'partner-ecosystem': 3 };
    return [...map.values()].sort((a, b) => (rank[a.tier] ?? 9) - (rank[b.tier] ?? 9) || a.short.localeCompare(b.short));
  }, [loadedTracks]);

  const effectiveExcludedProducts = useMemo(
    () => computeExcludedProductSet(stackProducts, filters.stackMode, filters.excludedProducts),
    [stackProducts, filters.stackMode, filters.excludedProducts],
  );
  const stackProductById = useMemo(
    () => new Map(stackProducts.map((p) => [p.id, p])),
    [stackProducts],
  );
  const isIncludedOnlyActive =
    filters.stackMode === 'included-only' && filters.excludedProducts.length === 0;

  if (!catalog) return null;

  const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const segObj = effSeg ? catalog.segments.find((s) => s.id === effSeg) : undefined;
  const audiencesByGroup = {
    executive: catalog.audiences.filter((a) => a.group === 'executive'),
    manager: catalog.audiences.filter((a) => a.group === 'manager'),
    practitioner: catalog.audiences.filter((a) => a.group === 'practitioner'),
  };

  const applyPreset = (ids: string[]) => {
    setAudiences(ids.filter((id) => audienceMap.has(id)));
  };

  const toggleExcludedProduct = (prodId: string) => {
    toggleCtxExcludedProduct(prodId, stackProducts);
  };

  // Helper to synthesize rich per-track battlecard data directly from single-source-of-truth BuiltTrackPage
  const buildTrackBrief = (t: BuiltTrackPage) => {
    const questions = filterQuestionsForSegment(t.questions, effSeg);
    const activeQuestions = questions.filter(
      (q) => q.features.length === 0 || q.features.some((f) => !effectiveExcludedProducts.has(f.product)),
    );
    const regulations = filterRegulations(t.regulations, effSeg, filters.region);

    const capProductsMap = new Map<string, string[]>();
    const labProductsMap = new Map<string, string[]>();
    for (const q of questions) {
      for (const cd of q.capability_details) {
        const cProds = [...new Set((cd.features ?? []).map((fid) => fid.split('/')[0]))];
        capProductsMap.set(cd.id, cProds);
        for (const lk of cd.labs ?? []) {
          const prev = labProductsMap.get(lk) ?? [];
          labProductsMap.set(lk, [...new Set([...prev, ...cProds])]);
        }
      }
    }
    const capHasActiveAddon = (capId: string) => {
      const prods = capProductsMap.get(capId) ?? [];
      const addons = prods.filter((pid) => isAddonTier(stackProductById.get(pid)?.tier));
      return addons.length > 0 && addons.some((pid) => !effectiveExcludedProducts.has(pid));
    };
    const capHasActivePlatform = (capId: string) => {
      const prods = capProductsMap.get(capId) ?? [];
      const plats = prods.filter((pid) => !isAddonTier(stackProductById.get(pid)?.tier));
      if (plats.length > 0) return plats.some((pid) => !effectiveExcludedProducts.has(pid));
      const coreProds = stackProducts.filter((p) => p.tier === 'core-platform');
      return coreProds.length === 0 || coreProds.some((p) => !effectiveExcludedProducts.has(p.id));
    };

    // Synthesize 4-layer solution breakdown strictly from stack-active questions
    const layers: SolutionLayers = {};
    const collectors: Record<keyof SolutionLayers, Set<string>> = {
      process: new Set(),
      architecture: new Set(),
      platform: new Set(),
      products: new Set(),
      partners: new Set(),
    };
    const capMap = new Map<string, BuiltTrackPage['questions'][number]['capability_details'][number]>();
    const featMap = new Map<string, BuiltTrackPage['questions'][number]['features'][number]>();
    const demoMap = new Map<string, BuiltTrackPage['questions'][number]['demos'][number]>();
    const labMap = new Map<string, BuiltTrackPage['labs'][number]>();
    const controlMap = new Map<string, BuiltTrackPage['questions'][number]['controls'][number]>();
    const gapMap = new Map<string, BuiltTrackPage['gaps'][number]>();

    for (const g of t.gaps) gapMap.set(g.id, g);
    for (const l of t.labs) {
      if (isLabAllowedForStack(l, labProductsMap, effectiveExcludedProducts, stackProducts)) {
        labMap.set(l.key, l);
      }
    }

    for (const q of activeQuestions) {
      for (const g of q.gaps) gapMap.set(g.id, g);
      for (const c of q.controls) controlMap.set(c.id, c);
      for (const f of q.features) {
        if (!effectiveExcludedProducts.has(f.product)) featMap.set(f.id, f);
      }
      for (const d of filterDemosForAudiences(q.demos, filters.audiences, audienceMap)) {
        if (isDemoAllowedForStack(d, capProductsMap, effectiveExcludedProducts, stackProducts)) {
          demoMap.set(d.id, d);
        }
      }
      for (const cap of q.capability_details) {
        if (!isCapabilityAllowedForStack(cap.id, capProductsMap, effectiveExcludedProducts)) continue;
        capMap.set(cap.id, cap);
        const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
        if (!sl) continue;
        for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
          if (k === 'products' && !capHasActiveAddon(cap.id)) continue;
          if (k === 'platform' && !capHasActivePlatform(cap.id)) continue;
          if (sl[k] && collectors[k].size < 2) collectors[k].add(sl[k]!);
        }
      }
    }
    for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
      if (collectors[k].size > 0) layers[k] = [...collectors[k]].join(' ');
    }

    // Audience-specific executive outcomes & question framing when roles are selected
    const selectedAuds = filters.audiences
      .map((aid) => audienceMap.get(aid))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
    const hasExecOrMgr = selectedAuds.some((a) => a.group === 'executive' || a.group === 'manager');
    const outcomes = [...capMap.values()]
      .filter((c) => Boolean(c.outcomes))
      .map((c) => ({ capName: c.name, ...c.outcomes! }));

    // Filter objections: if audiences selected, prioritize matching objections first
    const objections = [...(t.objections ?? [])].sort((a, b) => {
      const am = a.audiences?.some((x) => filters.audiences.includes(x)) ? 0 : 1;
      const bm = b.audiences?.some((x) => filters.audiences.includes(x)) ? 0 : 1;
      return am - bm;
    });

    const allFeatures = [...featMap.values()];
    const nonGaFeatures = allFeatures.filter((f) => f.maturity !== 'ga');

    return {
      questions,
      activeQuestions,
      regulations,
      layers,
      features: allFeatures,
      nonGaFeatures,
      demos: [...demoMap.values()],
      labs: filterLabsForAudiences([...labMap.values()], filters.audiences),
      controls: [...controlMap.values()],
      gaps: [...gapMap.values()],
      selectedAuds,
      hasExecOrMgr,
      outcomes,
      objections,
    };
  };

  const portfolioNameById = new Map((portfolio?.products ?? []).map((p) => [p.id, p.name]));
  const extraExcludedNames = filters.excludedProducts.map(
    (id) => stackProductById.get(id)?.name ?? portfolioNameById.get(id) ?? id,
  );
  const excludedNames =
    extraExcludedNames.length > 0
      ? extraExcludedNames
      : stackProducts.filter((p) => effectiveExcludedProducts.has(p.id)).map((p) => p.name);
  const globalExcludedCount = Math.max(effectiveExcludedProducts.size, filters.excludedProducts.length);

  const buildMarkdown = () => {
    const audNames = filters.audiences.map((id) => audienceMap.get(id)?.name ?? id);
    const lines: string[] = [
      `# ${strings.prepBuilder.heading}${segObj ? ` — ${segObj.name}` : ''}`,
      ...(audNames.length > 0 ? [`**In the room:** ${audNames.join(', ')}`] : []),
      ...(isIncludedOnlyActive
        ? [`**${strings.trackPage.customerStack.label}:** ${strings.trackPage.customerStack.includedOnly}`]
        : filters.stackMode === 'included-only' && extraExcludedNames.length > 0
          ? [
              `**${strings.trackPage.customerStack.label}:** ${strings.trackPage.customerStack.includedOnly} (also excluded: ${extraExcludedNames.join(', ')})`,
            ]
          : excludedNames.length > 0
            ? [`**${strings.trackPage.customerStack.label} (excluded):** ${excludedNames.join(', ')}`]
            : []),
      '',
    ];
    for (const t of loadedTracks) {
      const b = buildTrackBrief(t);
      lines.push(`## ${t.name}`, `> ${t.quote}`, '');
      if (t.primer) {
        lines.push(`### The Core Idea`, t.primer, '');
      }
      if (effSeg && t.segment_notes?.[effSeg]) {
        lines.push(`**${segObj?.name ?? effSeg} focus:** ${t.segment_notes[effSeg]}`, '');
      }
      if (t.story) {
        lines.push(
          `### 30-Second Story`,
          `**${t.story.headline}**`,
          `- **Today:** ${t.story.today}`,
          `- **If nothing changes:** ${t.story.if_nothing_changes}`,
          `- **After:** ${t.story.after}`,
          '',
        );
      }
      if (Object.keys(b.layers).length > 0) {
        lines.push(`### 4-Layer Solution Breakdown`);
        if (b.layers.process) lines.push(`- **1. People & Process:** ${b.layers.process}`);
        if (b.layers.architecture) lines.push(`- **2. Architecture & Segmentation:** ${b.layers.architecture}`);
        if (b.layers.platform) lines.push(`- **3. ${strings.solutionLayers.platform}:** ${b.layers.platform}`);
        if (b.layers.products) lines.push(`- **4. Add-on Products:** ${b.layers.products}`);
        if (b.layers.partners) lines.push(`- **Partners:** ${b.layers.partners}`);
        lines.push('');
      }
      if (b.hasExecOrMgr && b.outcomes.length > 0) {
        lines.push('### Executive Outcomes & Business Framing');
        for (const o of b.outcomes) {
          lines.push(`- **${o.capName}:** ${o.risk} — _Metric:_ ${o.metric} — _Effort:_ ${o.effort} — _Value:_ ${o.money}`);
        }
        lines.push('');
      }
      if (t.discovery?.length) {
        lines.push('### Discovery Questions');
        for (const d of t.discovery) lines.push(`- **Ask:** ${d.ask} _(Listen for: ${d.listen_for})_`);
        lines.push('');
      }
      if (b.objections.length) {
        lines.push('### Top Objections & Replies');
        for (const o of b.objections) lines.push(`- **They say:** "${o.they_say}" → **Reply:** ${o.reply}`);
        lines.push('');
      }
      const activeQuestions = b.questions.filter(
        (q) => q.features.length === 0 || q.features.some((f) => !effectiveExcludedProducts.has(f.product)),
      );
      if (activeQuestions.length) {
        lines.push('### Customer Q&A Cheat Sheet');
        for (const q of activeQuestions) {
          lines.push(`- **${q.text}**`);
          if (q.why_they_ask) lines.push(`  - *The pain:* ${q.why_they_ask}`);
          if (q.say_it_like_this) lines.push(`  - *Say it like this:* ${q.say_it_like_this}`);
          if (effSeg && q.segment_notes?.[effSeg]) {
            lines.push(`  - *${segObj?.name ?? effSeg} note:* ${q.segment_notes[effSeg]}`);
          }
          for (const aid of filters.audiences) {
            if (q.audiences?.[aid]) {
              lines.push(`  - *${audienceMap.get(aid)?.name ?? aid}:* ${q.audiences[aid]}`);
            }
          }
          lines.push(`  - ${q.answer}`);
        }
        lines.push('');
      }
      if (b.demos.length || b.labs.length) {
        lines.push('### What to Show & Prove');
        for (const d of b.demos) lines.push(`- **Demo:** ${d.title}${d.minutes ? ` (${d.minutes} min)` : ''} — ${d.proof}`);
        for (const l of b.labs) lines.push(`- **Hands-on Lab:** ${l.title} (${strings.enums.level[l.level]})`);
        lines.push('');
      }
      if (b.controls.length || b.regulations.length) {
        lines.push(`### ${strings.prepSheet.frameworksHeading}`);
        const resLabels = new Map((catalog?.vocab.resolution ?? []).map((r) => [r.key, r.label]));
        const byFw = new Map<string, typeof b.controls>();
        for (const c of b.controls) {
          const list = byFw.get(c.framework_name) ?? [];
          list.push(c);
          byFw.set(c.framework_name, list);
        }
        for (const [fwName, items] of [...byFw.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
          const list = items.map((c) => `${c.key} (${resLabels.get(c.resolution) ?? c.resolution})`).join(', ');
          lines.push(`- **${fwName}** (${items.length}): ${list}`);
        }
        if (b.regulations.length) {
          lines.push(`- **Applicable Regulations:** ${b.regulations.map((r) => `${r.region.toUpperCase()} · ${r.aliases?.[0] ?? r.name}`).join(', ')}`);
        }
        lines.push('');
      }
      if (b.gaps.length || b.nonGaFeatures.length) {
        lines.push('### Honest Boundaries');
        for (const g of b.gaps) lines.push(`- **${g.name}:** ${g.statement}${g.mitigation ? ` (${g.mitigation})` : ''}`);
        for (const f of b.nonGaFeatures) {
          const m = maturityMap.get(f.maturity);
          const sinceTxt = f.since ? ` (Since ${formatVersionLabel(f.since)})` : '';
          const supportTxt = f.support ? ` — Verified scope & limits: ${f.support}` : '';
          lines.push(`- **${f.product_name} — ${f.name}${sinceTxt}** (${m?.label ?? f.maturity}): ${m?.guidance ?? ''}${supportTxt}`);
        }
        lines.push('');
      }
    }
    return lines.join('\n');
  };

  const handleCopy = () => {
    const gen = ++copyGenRef.current;
    void copyTextToClipboard(buildMarkdown()).then((ok) => {
      if (!ok || gen !== copyGenRef.current) return;
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        if (gen === copyGenRef.current) setCopied(false);
      }, 1500);
    });
  };

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/tracks" parentLabel={strings.nav.tracks} currentLabel={strings.prepBuilder.heading} />
            </StackItem>
            <StackItem>
              <Flex
                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                alignItems={{ default: 'alignItemsFlexStart' }}
                flexWrap={{ default: 'wrap' }}
                spaceItems={{ default: 'spaceItemsMd' }}
              >
            <FlexItem>
              <Title headingLevel="h1" size="2xl">
                {strings.prepBuilder.heading}
              </Title>
              <Content>
                <p>{strings.prepBuilder.subtitle}</p>
              </Content>
              {(isIncludedOnlyActive ||
                (filters.stackMode === 'included-only' && extraExcludedNames.length > 0) ||
                excludedNames.length > 0) && (
                <div className="spk-meta-line" style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                  {isIncludedOnlyActive ? (
                    <span>
                      {strings.trackPage.customerStack.label}: {strings.trackPage.customerStack.includedOnly}
                    </span>
                  ) : filters.stackMode === 'included-only' && extraExcludedNames.length > 0 ? (
                    <span>
                      {strings.trackPage.customerStack.label}: {strings.trackPage.customerStack.includedOnly} (also
                      excluded: {extraExcludedNames.join(', ')})
                    </span>
                  ) : (
                    <span>
                      {strings.trackPage.customerStack.label} (excluded): {excludedNames.join(', ')}
                    </span>
                  )}
                </div>
              )}
            </FlexItem>
            {loadedTracks.length > 0 && (
              <FlexItem className="spk-no-print">
                <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                  <FlexItem>
                    <Button
                      variant="tertiary"
                      onClick={() => setSetupExpanded((v) => !v)}
                    >
                      {setupExpanded ? 'Hide setup' : 'Edit setup'}
                    </Button>
                  </FlexItem>
                  <FlexItem>
                    <Button variant="primary" onClick={() => window.print()}>
                      {strings.common.print}
                    </Button>
                  </FlexItem>
                  <FlexItem>
                    <Button variant="secondary" onClick={handleCopy}>
                      {copied ? strings.common.copied : strings.common.copyAsMarkdown}
                    </Button>
                  </FlexItem>
                </Flex>
              </FlexItem>
            )}
          </Flex>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {loadError && (
              <StackItem>
                <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
                  {loadError}
                </Alert>
              </StackItem>
            )}
            <StackItem className="spk-no-print">
              {!setupExpanded && loadedTracks.length > 0 ? (
                <Card isCompact>
                  <CardBody>
                    <Flex
                      justifyContent={{ default: 'justifyContentSpaceBetween' }}
                      alignItems={{ default: 'alignItemsCenter' }}
                      flexWrap={{ default: 'wrap' }}
                      spaceItems={{ default: 'spaceItemsSm' }}
                    >
                      <FlexItem>
                        <LabelGroup numLabels={10}>
                          <Label color="blue" isCompact>
                            {segObj?.name ?? strings.search.allSegments}
                          </Label>
                          {filters.audiences.map((aid) => (
                            <Label key={aid} color="teal" isCompact>
                              {audienceMap.get(aid)?.name ?? aid}
                            </Label>
                          ))}
                          {loadedTracks.map((lt) => (
                            <Label key={lt.id} variant="outline" isCompact>
                              {lt.name}
                            </Label>
                          ))}
                        </LabelGroup>
                      </FlexItem>
                      <FlexItem>
                        <Button size="sm" variant="secondary" onClick={() => setSetupExpanded(true)}>
                          Edit setup
                        </Button>
                      </FlexItem>
                    </Flex>
                  </CardBody>
                </Card>
              ) : (
                <Card>
                  <CardBody>
                    <Stack hasGutter>
                      {loadedTracks.length > 0 && (
                        <StackItem>
                          <Alert
                            component="div"
                            isInline
                            variant="success"
                            title={`Battlecard ready below for ${loadedTracks.map((lt) => lt.name).join(', ')}`}
                            actionLinks={
                              <Button
                                variant="link"
                                isInline
                                onClick={() => setSetupExpanded(false)}
                              >
                                Focus on battlecard (hide setup) ↓
                              </Button>
                            }
                          />
                        </StackItem>
                      )}
                    <StackItem>
                      <Title headingLevel="h2" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                        {strings.prepBuilder.step1}
                      </Title>
                      <LabelGroup numLabels={10}>
                        {catalog.segments.map((s) => {
                          const isSelected = (!effSeg && s.id === 'cross-industry') || effSeg === s.id;
                          return (
                            <Label
                              key={s.id}
                              color={isSelected ? 'blue' : 'grey'}
                              onClick={() => setSegment(s.id === 'cross-industry' ? '' : s.id)}
                            >
                              {s.name}
                            </Label>
                          );
                        })}
                      </LabelGroup>
                    </StackItem>

                    <StackItem>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        flexWrap={{ default: 'wrap' }}
                        spaceItems={{ default: 'spaceItemsSm' }}
                        style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}
                      >
                        <FlexItem>
                          <Title headingLevel="h2" size="lg">
                            {strings.prepBuilder.step2}
                          </Title>
                        </FlexItem>
                        <FlexItem>
                          <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                            <FlexItem>
                              <Button size="sm" variant="tertiary" onClick={() => applyPreset(audiencesByGroup.executive.map((a) => a.id))}>
                                {strings.enums.audienceGroup.executive}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button size="sm" variant="tertiary" onClick={() => applyPreset(audiencesByGroup.manager.map((a) => a.id))}>
                                {strings.enums.audienceGroup.manager}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button size="sm" variant="tertiary" onClick={() => applyPreset(audiencesByGroup.practitioner.map((a) => a.id))}>
                                {strings.enums.audienceGroup.practitioner}
                              </Button>
                            </FlexItem>
                            {filters.audiences.length > 0 && (
                              <FlexItem>
                                <Button size="sm" variant="link" onClick={() => setAudiences([])}>
                                  {strings.trackTabs.clearAudience}
                                </Button>
                              </FlexItem>
                            )}
                          </Flex>
                        </FlexItem>
                      </Flex>
                      <div className="spk-role-groups">
                        {(['executive', 'manager', 'practitioner'] as const).map((grp) => (
                          <div key={grp} className="spk-role-row">
                            <span className="spk-role-row-label">{strings.enums.audienceGroup[grp]}</span>
                            {audiencesByGroup[grp].map((aud) => {
                              const selected = filters.audiences.includes(aud.id);
                              return (
                                <Tooltip key={aud.id} content={`${strings.trackPage.caresAbout}: ${aud.cares_about.join(' · ')}`}>
                                  <Button
                                    id={`prep-aud-${aud.id}`}
                                    size="sm"
                                    variant={selected ? 'primary' : 'secondary'}
                                    aria-pressed={selected}
                                    onClick={() => toggleAudience(aud.id)}
                                  >
                                    {aud.name}
                                  </Button>
                                </Tooltip>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </StackItem>

                    <StackItem>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}
                      >
                        <FlexItem>
                          <Title headingLevel="h2" size="lg">
                            {strings.prepBuilder.step3}
                          </Title>
                        </FlexItem>
                        <FlexItem>
                          <Label color="blue" isCompact>
                            {selectedTracks.length} / 3 {strings.prepBuilder.selectedCount}
                          </Label>
                        </FlexItem>
                      </Flex>
                      <Gallery hasGutter minWidths={{ default: '100%', sm: '260px' }}>
                        {catalog.tracks.map((t) => {
                          const checked = selectedTracks.includes(t.id);
                          const featured = effSeg && t.featured_for?.includes(effSeg);
                          return (
                            <GalleryItem key={t.id}>
                              <div className={`spk-tier-block ${checked ? 'spk-segment-selected' : ''}`} style={{ height: '100%' }}>
                                <Checkbox
                                  id={`prep-track-${t.id}`}
                                  label={`${t.name} (${t.question_count})`}
                                  isChecked={checked}
                                  onChange={() => toggleTrack(t.id)}
                                />
                                <p style={{ margin: '6px 0 0 0', fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)', lineHeight: 1.45 }}>
                                  &ldquo;{t.quote}&rdquo;
                                </p>
                                {featured && (
                                  <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--xs)' }}>
                                    <strong>{strings.tracks.featuredBadge}</strong>
                                  </div>
                                )}
                              </div>
                            </GalleryItem>
                          );
                        })}
                      </Gallery>
                    </StackItem>
                  </Stack>
                </CardBody>
              </Card>
              )}
            </StackItem>

            {selectedTracks.length === 0 && (
              <StackItem>
                <Alert component="div" isInline variant="info" title={strings.prepBuilder.emptyTracksNote} />
              </StackItem>
            )}

            {loading && (
              <StackItem>
                <Spinner aria-label={strings.loading} />
              </StackItem>
            )}

            {loadedTracks.length > 0 && stackProducts.length > 1 && (
              <StackItem className="spk-no-print">
                <Card isCompact>
                  <CardBody>
                    <ExpandableSection
                      toggleText={`${strings.trackPage.customerStack.label}${
                        isIncludedOnlyActive
                          ? ` (${strings.trackPage.customerStack.includedOnly})`
                          : filters.stackMode === 'included-only' && filters.excludedProducts.length > 0
                            ? ` (${strings.trackPage.customerStack.includedOnly}, +${filters.excludedProducts.length} excluded)`
                            : globalExcludedCount > 0
                              ? ` (${globalExcludedCount} excluded)`
                              : ''
                      }`}
                      isExpanded={showStackFilter}
                      onToggle={(_e, exp) => setShowStackFilter(exp)}
                    >
                      <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                        <StackItem>
                          <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                            <FlexItem>
                              <Button
                                size="sm"
                                variant={
                                  filters.stackMode === 'all' &&
                                  effectiveExcludedProducts.size === 0 &&
                                  filters.excludedProducts.length === 0
                                    ? 'primary'
                                    : 'secondary'
                                }
                                onClick={setStackAll}
                              >
                                {strings.trackPage.customerStack.allStack}
                              </Button>
                            </FlexItem>
                            {(stackProducts.some((p) => isAddonTier(p.tier)) || filters.stackMode === 'included-only') && (
                              <FlexItem>
                                <Button
                                  size="sm"
                                  variant={isIncludedOnlyActive ? 'primary' : 'secondary'}
                                  onClick={setStackIncludedOnly}
                                >
                                  {strings.trackPage.customerStack.includedOnly}
                                </Button>
                              </FlexItem>
                            )}
                          </Flex>
                        </StackItem>
                        <StackItem>
                          <LabelGroup numLabels={24}>
                            {stackProducts.map((p) => {
                              const ex = effectiveExcludedProducts.has(p.id);
                              return (
                                <Label
                                  key={p.id}
                                  isCompact
                                  color={ex ? 'grey' : 'blue'}
                                  variant={ex ? 'outline' : 'filled'}
                                  onClick={() => toggleExcludedProduct(p.id)}
                                >
                                  {ex ? `✕ ${p.name}` : `✓ ${p.name}`}
                                </Label>
                              );
                            })}
                          </LabelGroup>
                        </StackItem>
                      </Stack>
                    </ExpandableSection>
                  </CardBody>
                </Card>
              </StackItem>
            )}

            {loadedTracks.map((t) => {
              const brief = buildTrackBrief(t);
              return (
                <StackItem key={t.id}>
                  <Card className="spk-hero-card">
                    <CardTitle>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        flexWrap={{ default: 'wrap' }}
                        spaceItems={{ default: 'spaceItemsSm' }}
                      >
                        <FlexItem>
                          <Title headingLevel="h2" size="2xl">
                            <Link to={buildHref(`/track/${t.id}`)}>{t.name}</Link>
                          </Title>
                          <small>&ldquo;{t.quote}&rdquo;</small>
                        </FlexItem>
                        <FlexItem className="spk-no-print">
                          <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                            <FlexItem>
                              <Button
                                size="sm"
                                variant="secondary"
                                component={(props) => <Link {...props} to={buildHref(`/track/${t.id}`)} />}
                              >
                                {strings.common.openFullAnswer} →
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button
                                size="sm"
                                variant="link"
                                component={(props) => <Link {...props} to={buildHref(`/prep/${t.id}`)} />}
                              >
                                {strings.prepSheet.heading} →
                              </Button>
                            </FlexItem>
                          </Flex>
                        </FlexItem>
                      </Flex>
                    </CardTitle>
                    <CardBody>
                      <Stack hasGutter>
                        {/* 1. Industry angle & Applicable regulations */}
                        {((effSeg && t.segment_notes?.[effSeg]) || brief.regulations.length > 0) && (
                          <StackItem>
                            <div className="spk-callout">
                              <Stack hasGutter>
                                {effSeg && t.segment_notes?.[effSeg] && (
                                  <StackItem>
                                    <strong>{segObj?.name}:</strong>
                                    <div className="spk-prose" style={{ marginTop: '4px' }}>
                                      <MarkdownText text={t.segment_notes[effSeg]} />
                                    </div>
                                  </StackItem>
                                )}
                                {brief.regulations.length > 0 && (
                                  <StackItem>
                                    <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                      <strong>{strings.trackPage.segmentRegulations}:</strong>{' '}
                                      {brief.regulations.map((r, idx) => (
                                        <span key={r.id}>
                                          {idx > 0 ? ' · ' : ''}
                                          <Link to={buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`)}>
                                            {r.aliases?.[0] ?? r.name}
                                          </Link>
                                        </span>
                                      ))}
                                    </div>
                                  </StackItem>
                                )}
                              </Stack>
                            </div>
                          </StackItem>
                        )}

                        {/* 2. Why this matters — Pain & Risk first, Concept & Outcome second */}
                        {t.story && (
                          <StackItem>
                            <div className="spk-why-box">
                              <div className="spk-step-label">{strings.labsPage.whyLabel}</div>
                              <p className="spk-prose" style={{ margin: '0 0 6px 0' }}>
                                <strong>{t.story.headline}</strong>
                              </p>
                              <List isPlain>
                                <ListItem className="spk-prose">
                                  <strong>{strings.prepSheet.storyToday}:</strong> {t.story.today}
                                </ListItem>
                                <ListItem className="spk-prose">
                                  <strong>{strings.prepSheet.storyIfNothingChanges}:</strong> {t.story.if_nothing_changes}
                                </ListItem>
                              </List>
                            </div>
                          </StackItem>
                        )}

                        {(t.primer || t.story?.after) && (
                          <StackItem>
                            <div className="spk-prose">
                              {t.primer && (
                                <>
                                  <div className="spk-step-label">{strings.trackPage.primerHeading}</div>
                                  <MarkdownText text={t.primer} />
                                </>
                              )}
                              {t.story?.after && (
                                <div className="spk-callout spk-prose" style={{ marginTop: t.primer ? 'var(--pf-t--global--spacer--sm)' : 0 }}>
                                  <strong>{strings.prepSheet.storyAfter}:</strong> {t.story.after}
                                </div>
                              )}
                            </div>
                          </StackItem>
                        )}

                        {/* 3. 4-Layer Use-Case-First Solution Breakdown */}
                        {Object.keys(brief.layers).length > 0 && (
                          <StackItem>
                            <SolutionLayersCard layers={brief.layers} flat />
                          </StackItem>
                        )}

                        {/* 4. Audience-Tailored Framing & Executive Outcomes (when roles selected!) */}
                        {brief.selectedAuds.length > 0 && (
                          <StackItem>
                            <div className="spk-audience-panel">
                              <div className="spk-step-label">
                                {strings.prepSheet.audienceFramingHeading}: {brief.selectedAuds.map((a) => a.name).join(', ')}
                              </div>
                              <Stack hasGutter>
                                <StackItem>
                                  <List isPlain>
                                    {brief.selectedAuds.map((a) => (
                                      <ListItem key={a.id} className="spk-prose">
                                        <strong>{a.name}</strong> ({strings.trackPage.caresAbout.toLowerCase()}): {a.cares_about.join(' · ')}
                                      </ListItem>
                                    ))}
                                  </List>
                                </StackItem>
                                {brief.hasExecOrMgr && brief.outcomes.length > 0 && (
                                  <StackItem>
                                    <DescriptionList isCompact orientation={{ md: 'horizontal' }}>
                                      {(expandedOutcomes[t.id] ? brief.outcomes : brief.outcomes.slice(0, 4)).map((o) => (
                                        <DescriptionListGroup key={o.capName}>
                                          <DescriptionListTerm>{o.capName}</DescriptionListTerm>
                                          <DescriptionListDescription>
                                            <strong>{strings.trackPage.outcomes.risk}:</strong> {o.risk} ·{' '}
                                            <strong>{strings.trackPage.outcomes.metric}:</strong> {o.metric} ·{' '}
                                            <strong>{strings.trackPage.outcomes.effort}:</strong> {o.effort} ·{' '}
                                            <strong>{strings.trackPage.outcomes.money}:</strong> {o.money}
                                          </DescriptionListDescription>
                                        </DescriptionListGroup>
                                      ))}
                                    </DescriptionList>
                                    {brief.outcomes.length > 4 && (
                                      <Button
                                        variant="link"
                                        isInline
                                        onClick={() => setExpandedOutcomes((prev) => ({ ...prev, [t.id]: !prev[t.id] }))}
                                        style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}
                                      >
                                        {expandedOutcomes[t.id]
                                          ? 'Show fewer outcomes'
                                          : `Show all ${brief.outcomes.length} outcomes (+${brief.outcomes.length - 4} more)`}
                                      </Button>
                                    )}
                                  </StackItem>
                                )}
                              </Stack>
                            </div>
                          </StackItem>
                        )}

                        {/* 5. Discovery Questions */}
                        {t.discovery && t.discovery.length > 0 && (
                          <StackItem>
                            <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              {strings.trackPage.discoveryHeading} ({t.discovery.length})
                            </Title>
                            <List>
                              {t.discovery.map((d, i) => (
                                <ListItem key={i}>
                                  <strong>{d.ask}</strong> — <em>{strings.trackPage.discoveryListenFor}:</em> {d.listen_for}
                                </ListItem>
                              ))}
                            </List>
                          </StackItem>
                        )}

                        {/* 6. Objections & Crisp Replies — flattened, zero nested cards */}
                        {brief.objections.length > 0 && (
                          <StackItem>
                            <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              {strings.trackPage.objectionsHeading} ({brief.objections.length})
                            </Title>
                            <div className="spk-flat-list">
                              {brief.objections.map((o, i) => (
                                <div key={i} className="spk-flat-item spk-prose">
                                  <div>
                                    <strong>&ldquo;{o.they_say}&rdquo;</strong>
                                  </div>
                                  <div style={{ marginTop: '4px', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                    {o.reply}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </StackItem>
                        )}

                        {/* 7. Customer Q&A Cheat Sheet — Why first, flattened, no redundant feature dump */}
                        {(() => {
                          const activeQuestions = brief.activeQuestions;
                          return (
                            <StackItem>
                              <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                {strings.prepSheet.questionsHeading} ({activeQuestions.length}
                                {activeQuestions.length !== brief.questions.length ? ` / ${brief.questions.length}` : ''})
                              </Title>
                              {activeQuestions.length === 0 ? (
                                <Alert
                                  component="div"
                                  isInline
                                  variant="info"
                                  title={strings.trackPage.allQuestionsExcludedStack}
                                >
                                  <Button variant="link" isInline onClick={setStackAll}>
                                    {strings.trackPage.customerStack.allStack}
                                  </Button>
                                </Alert>
                              ) : (
                              <div className="spk-flat-list">
                                {activeQuestions.map((q) => {
                                  const audOverrides = filters.audiences.filter((aid) => Boolean(q.audiences?.[aid]));
                                  return (
                                    <div key={q.id} className="spk-flat-item">
                                      <Stack hasGutter>
                                        <StackItem>
                                          <Title headingLevel="h4" size="md">
                                            <Link to={buildHref(`/track/${t.id}`, { q: q.slug })}>
                                              {q.text}
                                            </Link>
                                          </Title>
                                        </StackItem>
                                        {q.why_they_ask && (
                                          <StackItem>
                                            <p className="spk-prose" style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                              <strong>{strings.trackPage.qaPainLabel}:</strong> {q.why_they_ask}
                                            </p>
                                          </StackItem>
                                        )}
                                        {effSeg && q.segment_notes?.[effSeg] && (
                                          <StackItem>
                                            <div className="spk-callout spk-prose">
                                              <strong>{segObj?.name ?? effSeg} note:</strong> {q.segment_notes[effSeg]}
                                            </div>
                                          </StackItem>
                                        )}
                                        {q.say_it_like_this && (
                                          <StackItem>
                                            <div className="spk-callout spk-prose">
                                              <strong>{strings.trackPage.sayItLikeThis}:</strong> {q.say_it_like_this}
                                            </div>
                                          </StackItem>
                                        )}
                                        {audOverrides.map((aid) => (
                                          <StackItem key={aid}>
                                            <div className="spk-audience-panel spk-prose">
                                              <strong>{audienceMap.get(aid)?.name ?? aid}:</strong>{' '}
                                              <MarkdownText text={q.audiences![aid]} highlightGlossary={false} />
                                            </div>
                                          </StackItem>
                                        ))}
                                        {q.features.length > 0 && (
                                          <StackItem>
                                            <ProductBreakdown
                                              features={q.features as ModularFeature[]}
                                              excludedProducts={effectiveExcludedProducts}
                                              headingLevel="h5"
                                            />
                                          </StackItem>
                                        )}
                                      </Stack>
                                    </div>
                                  );
                                })}
                              </div>
                              )}
                            </StackItem>
                          );
                        })()}

                        {/* 9. What to Show & Prove (Demos & Hands-on Labs) */}
                        {(brief.demos.length > 0 || brief.labs.length > 0) && (
                          <StackItem>
                            <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              {strings.prepSheet.whatToShowHeading}
                            </Title>
                            <List>
                              {brief.demos.map((d) => (
                                <ListItem key={d.id}>
                                  <Link to={buildHref(`/demo/${d.id}`)}>
                                    <strong>{d.title}</strong>
                                  </Link>
                                  {d.minutes ? ` (${d.minutes} ${strings.common.minutesShort})` : ''} — {d.proof}
                                </ListItem>
                              ))}
                              {brief.labs.map((l) => (
                                <ListItem key={l.key}>
                                  <Link to={buildHref(`/lab/${l.key}`)}>
                                    <strong>{strings.labsPage.heading}: {l.title}</strong>
                                  </Link>{' '}
                                  <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                    ({strings.enums.level[l.level]})
                                  </span>
                                </ListItem>
                              ))}
                            </List>
                          </StackItem>
                        )}

                        {/* 10. Compliance Controls Mapped — clean inline links */}
                        {brief.controls.length > 0 && (
                          <StackItem>
                            <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                              <strong>{strings.prepSheet.frameworksHeading} ({brief.controls.length}):</strong>{' '}
                              {(expandedControls[t.id] ? brief.controls : brief.controls.slice(0, 12)).map((c, idx) => (
                                <span key={c.id}>
                                  {idx > 0 ? ' · ' : ''}
                                  <Link to={buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`)}>
                                    {c.framework_name} {c.key}
                                  </Link>
                                </span>
                              ))}
                              {brief.controls.length > 12 && (
                                <>
                                  {' · '}
                                  <Button
                                    variant="link"
                                    isInline
                                    onClick={() => setExpandedControls((prev) => ({ ...prev, [t.id]: !prev[t.id] }))}
                                  >
                                    {expandedControls[t.id]
                                      ? 'Show fewer controls'
                                      : `Show all ${brief.controls.length} controls (+${brief.controls.length - 12} more)`}
                                  </Button>
                                </>
                              )}
                            </div>
                          </StackItem>
                        )}

                        {/* 11. Honest Boundaries & Gaps */}
                        {(brief.gaps.length > 0 || brief.nonGaFeatures.length > 0) && (
                          <StackItem>
                            <Alert component="div" isInline variant="warning" title={strings.prepSheet.sayItHonestlyHeading}>
                              <List>
                                {brief.gaps.map((g) => (
                                  <ListItem key={g.id}>
                                    <strong>{g.name}:</strong> {g.statement}
                                    {g.mitigation && <span> ({g.mitigation})</span>}
                                  </ListItem>
                                ))}
                                {brief.nonGaFeatures.map((f) => {
                                  const m = maturityMap.get(f.maturity);
                                  return (
                                    <ListItem key={f.id}>
                                      <strong>
                                        {f.product_name} — {f.name}
                                      </strong>
                                      {f.since && (
                                        <span style={{ color: 'var(--pf-t--global--text--color--subtle)', marginInlineStart: '6px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                          (Since {formatVersionLabel(f.since)})
                                        </span>
                                      )}{' '}
                                      <MaturityLabel maturityKey={f.maturity} support={f.support} /> {m?.guidance}
                                      {f.support && (
                                        <div
                                          style={{
                                            marginTop: '3px',
                                            fontSize: 'var(--pf-t--global--font--size--sm)',
                                            color: 'var(--pf-t--global--text--color--subtle)',
                                          }}
                                        >
                                          <strong>Verified scope &amp; limits:</strong> {f.support}
                                        </div>
                                      )}
                                    </ListItem>
                                  );
                                })}
                              </List>
                            </Alert>
                          </StackItem>
                        )}
                      </Stack>
                    </CardBody>
                  </Card>
                </StackItem>
              );
            })}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
