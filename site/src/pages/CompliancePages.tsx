import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionToggle,
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  Content,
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
  SearchInput,
  Spinner,
  Stack,
  StackItem,
  Tab,
  Tabs,
  TabTitleText,
  Title,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { BackNavBar } from '../components/BackNavBar';
import { ComplianceBlueprint, type BlueprintData } from '../components/ComplianceBlueprint';
import { EvidenceProvenancePanel } from '../components/EvidenceProvenancePanel';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { PageErrorState } from '../components/PageErrorState';
import { useApp } from '../lib/context';
import { loadFrameworkPage, loadRegulationRegion } from '../lib/data';
import { computeExcludedProductSet, formatVersionLabel } from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltFrameworkPage, BuiltRegulationRegionPage } from '../types/generated';

const regKindMap: Record<string, string> = strings.enums.regulationKind;

function formatFwHeading(name: string, version: string): string {
  if (!version || name.includes(version)) return name;
  const revMatch = /^r(\d+)\b/i.exec(version);
  if (revMatch && new RegExp(`\\brev\\.?\\s*${revMatch[1]}\\b`, 'i').test(name)) return name;
  return `${name} (${formatVersionLabel(version)})`;
}

type AuditorGuidance = NonNullable<BuiltFrameworkPage['auditor_guidance']>;

function AuditorLensSection({ guidance }: { guidance: AuditorGuidance }) {
  const [isOpen, setIsOpen] = useState(false);
  const { auditorLens } = strings.frameworksPage;

  return (
    <Card isCompact>
      <CardBody>
        <ExpandableSection
          toggleText={auditorLens.toggleLabel}
          isExpanded={isOpen}
          onToggle={(_e, expanded) => setIsOpen(expanded)}
        >
          <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
            <StackItem>
              <p className="spk-prose" style={{ margin: 0 }}>
                <strong>{auditorLens.scopeLabel}:</strong> {guidance.scope_and_isolation}
              </p>
            </StackItem>
            {guidance.dont_say_this.length > 0 && (
              <StackItem>
                <Alert component="div" isInline variant="warning" title={auditorLens.dontSayLabel}>
                  <List>
                    {guidance.dont_say_this.map((item, i) => (
                      <ListItem key={i}>{item}</ListItem>
                    ))}
                  </List>
                </Alert>
              </StackItem>
            )}
            <StackItem>
              <Gallery hasGutter minWidths={{ default: '100%', sm: '300px' }}>
                {guidance.what_auditors_ask.length > 0 && (
                  <GalleryItem>
                    <p style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                      <strong>{auditorLens.asksLabel}</strong>
                    </p>
                    <List>
                      {guidance.what_auditors_ask.map((item, i) => (
                        <ListItem key={i}>{item}</ListItem>
                      ))}
                    </List>
                  </GalleryItem>
                )}
                {guidance.evidence_artifacts.length > 0 && (
                  <GalleryItem>
                    <p style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                      <strong>{auditorLens.evidenceLabel}</strong>
                    </p>
                    <List>
                      {guidance.evidence_artifacts.map((item, i) => (
                        <ListItem key={i}>{item}</ListItem>
                      ))}
                    </List>
                  </GalleryItem>
                )}
              </Gallery>
            </StackItem>
          </Stack>
        </ExpandableSection>
      </CardBody>
    </Card>
  );
}

function QuietDisclaimer() {
  return (
    <div className="spk-quiet-note">
      <strong>{strings.frameworksPage.disclaimerTitle}:</strong> {strings.frameworksPage.disclaimerBody}
    </div>
  );
}

export function FrameworksPage() {
  const { catalog, portfolio, filters, buildHref } = useApp();
  const navigate = useNavigate();
  const excludedProducts = useMemo(() => {
    const stackProducts = (portfolio?.products ?? []).map((p) => ({
      id: p.id,
      short: p.short,
      name: p.name,
      tier: p.tier,
    }));
    return computeExcludedProductSet(stackProducts, filters.stackMode, filters.excludedProducts);
  }, [portfolio, filters.stackMode, filters.excludedProducts]);
  const scannerExcluded = excludedProducts.has(strings.frameworksPage.scannerProductId);
  const [activeTab, setActiveTab] = useState(0);
  const [fwPages, setFwPages] = useState<BuiltFrameworkPage[]>([]);
  const [loadingAll, setLoadingAll] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [showAllControls, setShowAllControls] = useState(false);
  const [fwFilter, setFwFilter] = useState('');
  const [hubFilter, setHubFilter] = useState('');
  const [regFilter, setRegFilter] = useState('');

  useEffect(() => {
    if (!catalog) return;
    let active = true;
    setLoadingAll(true);
    setLoadError(null);
    Promise.all(catalog.frameworks.map((f) => loadFrameworkPage(f.id)))
      .then((pages) => {
        if (active) {
          setFwPages(pages);
          setLoadingAll(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : String(err));
          setLoadingAll(false);
        }
      });
    return () => {
      active = false;
    };
  }, [catalog]);

  const resLabels = useMemo(
    () => new Map((catalog?.vocab.resolution ?? []).map((r) => [r.key, r.label])),
    [catalog],
  );
  const segLabels = useMemo(
    () => new Map((catalog?.segments ?? []).map((s) => [s.id, s.name])),
    [catalog],
  );

  const { allControls, hubRows } = useMemo(() => {
    const flat: {
      id: string;
      framework: string;
      frameworkName: string;
      key: string;
      title: string;
      hub: string;
      hubName: string;
      resolution: string;
      relation: string;
    }[] = [];
    const hubsMap = new Map<
      string,
      {
        hubId: string;
        hubName: string;
        byFw: Map<string, { key: string; title: string }[]>;
        regulations: Map<string, { id: string; region: string; name: string }>;
        capabilities: Map<string, string>;
        catalogCapCount: number;
      }
    >();

    for (const h of catalog?.hubs ?? []) {
      const regMap = new Map<string, { id: string; region: string; name: string }>();
      for (const r of h.regulations ?? []) {
        regMap.set(r.id, { id: r.id, region: r.region, name: r.aliases?.[0] ?? r.name });
      }
      hubsMap.set(h.id, {
        hubId: h.id,
        hubName: h.name,
        byFw: new Map(),
        regulations: regMap,
        capabilities: new Map(),
        catalogCapCount: h.capabilities_count ?? 0,
      });
    }

    for (const page of fwPages) {
      for (const c of page.controls) {
        flat.push({
          id: c.id,
          framework: page.id,
          frameworkName: page.name,
          key: c.key,
          title: c.title,
          hub: c.hub,
          hubName: c.hub_name,
          resolution: c.resolution,
          relation: c.relation,
        });
        if (!hubsMap.has(c.hub)) {
          hubsMap.set(c.hub, {
            hubId: c.hub,
            hubName: c.hub_name,
            byFw: new Map(),
            regulations: new Map(),
            capabilities: new Map(),
            catalogCapCount: 0,
          });
        }
        const row = hubsMap.get(c.hub)!;
        if (!row.byFw.has(page.id)) row.byFw.set(page.id, []);
        row.byFw.get(page.id)!.push({ key: c.key, title: c.title });
        for (const r of c.regulations) {
          row.regulations.set(r.id, { id: r.id, region: r.region, name: r.aliases?.[0] ?? r.name });
        }
        for (const cap of c.capabilities) {
          row.capabilities.set(cap.id, cap.name);
        }
      }
    }
    return {
      allControls: flat,
      hubRows: [...hubsMap.values()].sort((a, b) => a.hubName.localeCompare(b.hubName)),
    };
  }, [fwPages, catalog]);

  const matchingControls = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return allControls;
    return allControls.filter(
      (c) =>
        c.key.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.frameworkName.toLowerCase().includes(q) ||
        c.hubName.toLowerCase().includes(q) ||
        c.resolution.toLowerCase().includes(q),
    );
  }, [allControls, filterText]);

  const filteredControls = useMemo(() => {
    if (showAllControls || filterText.trim().length > 0) return matchingControls;
    return matchingControls.slice(0, 120);
  }, [matchingControls, showAllControls, filterText]);

  const filteredFrameworks = useMemo(() => {
    const q = fwFilter.trim().toLowerCase();
    if (!q || !catalog) return catalog?.frameworks ?? [];
    return catalog.frameworks.filter(
      (fw) =>
        fw.name.toLowerCase().includes(q) ||
        fw.publisher.toLowerCase().includes(q) ||
        fw.aliases.some((a) => a.toLowerCase().includes(q)) ||
        (!scannerExcluded && (fw.scannable_by ?? []).some((p) => p.toLowerCase().includes(q))),
    );
  }, [catalog, fwFilter, scannerExcluded]);

  const filteredHubRows = useMemo(() => {
    const q = hubFilter.trim().toLowerCase();
    if (!q) return hubRows;
    return hubRows.filter(
      (row) =>
        row.hubName.toLowerCase().includes(q) ||
        [...row.regulations.values()].some((r) => r.name.toLowerCase().includes(q) || r.region.toLowerCase().includes(q)) ||
        [...row.capabilities.values()].some((c) => c.toLowerCase().includes(q)) ||
        [...row.byFw.values()].some((list) => list.some((item) => item.key.toLowerCase().includes(q) || item.title.toLowerCase().includes(q))),
    );
  }, [hubRows, hubFilter]);

  const filteredRegulations = useMemo(() => {
    const q = regFilter.trim().toLowerCase();
    if (!q || !catalog) return catalog?.regulations ?? [];
    return catalog.regulations.filter(
      (reg) =>
        reg.name.toLowerCase().includes(q) ||
        reg.region.toLowerCase().includes(q) ||
        (reg.aliases ?? []).some((a) => a.toLowerCase().includes(q)) ||
        reg.segments.some(
          (s) => s.toLowerCase().includes(q) || (segLabels.get(s) ?? '').toLowerCase().includes(q),
        ),
    );
  }, [catalog, regFilter, segLabels]);

  if (!catalog) return null;

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.frameworksPage.heading}
              </Title>
              <Content>
                <p className="spk-prose">{strings.frameworksPage.subtitle}</p>
              </Content>
            </StackItem>
            <StackItem>
              <Tabs activeKey={activeTab} onSelect={(_e, k) => setActiveTab(Number(k))} aria-label={strings.frameworksPage.heading}>
                <Tab
                  eventKey={0}
                  tabContentId="fw-tab-panel-0"
                  title={
                    <TabTitleText>
                      {strings.frameworksPage.frameworksTab} ({catalog.frameworks.length})
                    </TabTitleText>
                  }
                />
                <Tab
                  eventKey={3}
                  tabContentId="fw-tab-panel-3"
                  title={
                    <TabTitleText>
                      {strings.frameworksPage.regulationsTab} ({catalog.regulations.length})
                    </TabTitleText>
                  }
                />
                <Tab
                  eventKey={1}
                  tabContentId="fw-tab-panel-1"
                  title={
                    <TabTitleText>
                      {strings.frameworksPage.overlapTab} ({hubRows.length})
                    </TabTitleText>
                  }
                />
                <Tab
                  eventKey={2}
                  tabContentId="fw-tab-panel-2"
                  title={
                    <TabTitleText>
                      {strings.frameworksPage.allControlsTab} ({allControls.length})
                    </TabTitleText>
                  }
                />
              </Tabs>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <div id="fw-tab-panel-0" role="tabpanel" hidden={activeTab !== 0}>
            {activeTab === 0 && (
              <Stack hasGutter>
                <StackItem>
                  <div style={{ maxWidth: '480px' }}>
                    <SearchInput
                      aria-label={strings.frameworksPage.filterFrameworksPlaceholder}
                      placeholder={strings.frameworksPage.filterFrameworksPlaceholder}
                      value={fwFilter}
                      onChange={(_e, v) => setFwFilter(v)}
                      onClear={() => setFwFilter('')}
                    />
                  </div>
                </StackItem>
                <StackItem>
                  {filteredFrameworks.length === 0 ? (
                    <Alert component="div" isInline variant="info" title={strings.frameworksPage.noMatches} />
                  ) : (
                    <Gallery hasGutter minWidths={{ default: '100%', sm: '340px' }}>
                      {filteredFrameworks.map((fw) => (
                        <GalleryItem key={fw.id}>
                          <Card isFullHeight>
                            <CardTitle>
                              <Link to={buildHref(`/framework/${fw.id}`)}>{fw.name}</Link>
                            </CardTitle>
                            <CardBody>
                              <Stack hasGutter>
                                <StackItem>
                                  <div className="spk-meta-line">
                                    <span>{fw.publisher}</span>
                                    <span className="spk-meta-dot">{formatVersionLabel(fw.version)}</span>
                                    <span className="spk-meta-dot">
                                      {fw.control_count} {strings.frameworksPage.controlsCount}
                                    </span>
                                  </div>
                                </StackItem>
                                {!scannerExcluded && fw.scannable_by && fw.scannable_by.length > 0 ? (
                                  <StackItem>
                                    <p style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                      {strings.frameworksPage.scannablePlainEnglish} ({fw.scannable_by.length} profiles).{fw.scannable_note ? ` ${fw.scannable_note}` : ''}
                                    </p>
                                  </StackItem>
                                ) : !scannerExcluded && fw.scannable_note ? (
                                  <StackItem>
                                    <p style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                      {fw.scannable_note}
                                    </p>
                                  </StackItem>
                                ) : null}
                              </Stack>
                            </CardBody>
                            <CardFooter>
                              <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }}>
                                <FlexItem>
                                  <Link to={buildHref(`/framework/${fw.id}`)}>
                                    {strings.common.openFullAnswer} →
                                  </Link>
                                </FlexItem>
                                <FlexItem>
                                  <a href={fw.url} target="_blank" rel="noopener noreferrer">
                                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                                  </a>
                                </FlexItem>
                              </Flex>
                            </CardFooter>
                          </Card>
                        </GalleryItem>
                      ))}
                    </Gallery>
                  )}
                </StackItem>
                <StackItem>
                  <QuietDisclaimer />
                </StackItem>
              </Stack>
            )}
          </div>

          <div id="fw-tab-panel-3" role="tabpanel" hidden={activeTab !== 3}>
            {activeTab === 3 && (
              <Stack hasGutter>
                <StackItem>
                  <div style={{ maxWidth: '480px' }}>
                    <SearchInput
                      aria-label={strings.frameworksPage.filterRegulationsPlaceholder}
                      placeholder={strings.frameworksPage.filterRegulationsPlaceholder}
                      value={regFilter}
                      onChange={(_e, v) => setRegFilter(v)}
                      onClear={() => setRegFilter('')}
                    />
                  </div>
                </StackItem>
                <StackItem>
                  {filteredRegulations.length === 0 ? (
                    <Alert component="div" isInline variant="info" title={strings.frameworksPage.noMatches} />
                  ) : (
                    <Gallery hasGutter minWidths={{ default: '100%', sm: '340px' }}>
                      {filteredRegulations.map((reg) => (
                        <GalleryItem key={reg.id}>
                          <Card isFullHeight>
                            <CardTitle>
                              <Link to={buildHref(`/regulation/${reg.region}/${reg.id.split('/')[1]}`)}>
                                {reg.name}
                              </Link>
                            </CardTitle>
                            <CardBody>
                              <Stack hasGutter>
                                <StackItem>
                                  <div className="spk-meta-line">
                                    <span>{reg.region.toUpperCase()}</span>
                                    {reg.kind && (
                                      <span className="spk-meta-dot">{regKindMap[reg.kind] ?? reg.kind}</span>
                                    )}
                                    {reg.in_force && (
                                      <span className="spk-meta-dot">
                                        {strings.frameworksPage.inForcePrefix}: {reg.in_force}
                                      </span>
                                    )}
                                  </div>
                                </StackItem>
                                {reg.summary && (
                                  <StackItem>
                                    <p style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)', lineHeight: 1.55 }}>
                                      {reg.summary}
                                    </p>
                                  </StackItem>
                                )}
                                {reg.segments.length > 0 && (
                                  <StackItem>
                                    <p style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                      {reg.segments.map((s) => segLabels.get(s) ?? s).join(' · ')}
                                    </p>
                                  </StackItem>
                                )}
                              </Stack>
                            </CardBody>
                            <CardFooter>
                              <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }}>
                                <FlexItem>
                                  <Link to={buildHref(`/regulation/${reg.region}/${reg.id.split('/')[1]}`)}>
                                    {strings.common.openFullAnswer} →
                                  </Link>
                                </FlexItem>
                                <FlexItem>
                                  <a href={reg.url} target="_blank" rel="noopener noreferrer">
                                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                                  </a>
                                </FlexItem>
                              </Flex>
                            </CardFooter>
                          </Card>
                        </GalleryItem>
                      ))}
                    </Gallery>
                  )}
                </StackItem>
                <StackItem>
                  <QuietDisclaimer />
                </StackItem>
              </Stack>
            )}
          </div>

          <div id="fw-tab-panel-1" role="tabpanel" hidden={activeTab !== 1}>
            {activeTab === 1 && (
              <Stack hasGutter>
                <StackItem>
                  <div style={{ maxWidth: '480px' }}>
                    <SearchInput
                      aria-label={strings.frameworksPage.filterOverlapPlaceholder}
                      placeholder={strings.frameworksPage.filterOverlapPlaceholder}
                      value={hubFilter}
                      onChange={(_e, v) => setHubFilter(v)}
                      onClear={() => setHubFilter('')}
                    />
                  </div>
                </StackItem>
                <StackItem>
                  <Card>
                    <CardBody>
                      {loadingAll ? (
                        <Spinner aria-label={strings.loading} />
                      ) : loadError ? (
                        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
                          {loadError}
                        </Alert>
                      ) : filteredHubRows.length === 0 ? (
                        <Alert component="div" isInline variant="info" title={strings.frameworksPage.noMatches} />
                      ) : (
                        <div style={{ overflowX: 'auto' }}>
                          <Table variant="compact" aria-label={strings.frameworksPage.overlapTab}>
                            <Thead>
                              <Tr>
                                <Th>{strings.frameworksPage.hubLabel}</Th>
                                {fwPages.map((fw) => (
                                  <Th key={fw.id}>
                                    <Link to={buildHref(`/framework/${fw.id}`)}>{fw.aliases[0] ?? fw.name}</Link>
                                  </Th>
                                ))}
                                <Th>{strings.frameworksPage.regulationsTab}</Th>
                              </Tr>
                            </Thead>
                            <Tbody>
                              {filteredHubRows.map((row) => (
                                <Tr key={row.hubId}>
                                  <Td dataLabel={strings.frameworksPage.hubLabel}>
                                    <strong>{row.hubName}</strong>
                                    <div>
                                      <small style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                                        {Math.max(row.capabilities.size, row.catalogCapCount)} {strings.frameworksPage.capabilitiesCountSuffix}
                                      </small>
                                    </div>
                                  </Td>
                                  {fwPages.map((fw) => {
                                    const items = row.byFw.get(fw.id) ?? [];
                                    return (
                                      <Td key={fw.id} dataLabel={fw.aliases[0] ?? fw.name}>
                                        {items.length === 0 ? (
                                          <span>—</span>
                                        ) : (
                                          <LabelGroup numLabels={3}>
                                            {items.map((c) => (
                                              <Label
                                                key={c.key}
                                                isCompact
                                                variant="outline"
                                                onClick={() =>
                                                  navigate(buildHref(`/control/${fw.id}/${encodeURIComponent(c.key)}`))
                                                }
                                              >
                                                {c.key}
                                              </Label>
                                            ))}
                                          </LabelGroup>
                                        )}
                                      </Td>
                                    );
                                  })}
                                  <Td dataLabel={strings.frameworksPage.regulationsTab}>
                                    <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                      {[...row.regulations.values()].map((r, idx) => (
                                        <span key={r.id}>
                                          {idx > 0 ? ', ' : ''}
                                          <Link to={buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`)}>
                                            {r.name}
                                          </Link>
                                        </span>
                                      ))}
                                    </div>
                                  </Td>
                                </Tr>
                              ))}
                            </Tbody>
                          </Table>
                        </div>
                      )}
                    </CardBody>
                  </Card>
                </StackItem>
              </Stack>
            )}
          </div>

          <div id="fw-tab-panel-2" role="tabpanel" hidden={activeTab !== 2}>
            {activeTab === 2 && (
              <Stack hasGutter>
                <StackItem>
                  <div style={{ maxWidth: '480px' }}>
                    <SearchInput
                      aria-label={strings.frameworksPage.filterControlsPlaceholder}
                      placeholder={strings.frameworksPage.filterControlsPlaceholder}
                      value={filterText}
                      onChange={(_e, v) => setFilterText(v)}
                      onClear={() => setFilterText('')}
                    />
                  </div>
                </StackItem>
                <StackItem>
                  <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                    <FlexItem>
                      <small style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                        {strings.frameworksPage.showingCountPrefix} {filteredControls.length} {strings.trackPage.customerStack.ofLabel} {matchingControls.length} {strings.frameworksPage.controlsCount}
                      </small>
                    </FlexItem>
                    {matchingControls.length > 120 && filterText.trim().length === 0 && (
                      <FlexItem>
                        <Button variant="link" isInline onClick={() => setShowAllControls((prev) => !prev)}>
                          {showAllControls
                            ? strings.frameworksPage.showFewerControls
                            : `${strings.frameworksPage.showAllControls} (${matchingControls.length})`}
                        </Button>
                      </FlexItem>
                    )}
                  </Flex>
                </StackItem>
                <StackItem>
                  <Card>
                    <CardBody>
                      {loadingAll ? (
                        <Spinner aria-label={strings.loading} />
                      ) : loadError ? (
                        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
                          {loadError}
                        </Alert>
                      ) : filteredControls.length === 0 ? (
                        <Alert component="div" isInline variant="info" title={strings.frameworksPage.noMatches} />
                      ) : (
                        <Table variant="compact" aria-label={strings.frameworksPage.allControlsTab}>
                          <Thead>
                            <Tr>
                              <Th>{strings.frameworksPage.frameworksTab}</Th>
                              <Th>{strings.frameworksPage.controlColumn}</Th>
                              <Th>{strings.frameworksPage.hubLabel}</Th>
                              <Th>{strings.frameworksPage.resolutionLabel}</Th>
                            </Tr>
                          </Thead>
                          <Tbody>
                            {filteredControls.map((c) => (
                              <Tr key={c.id}>
                                <Td dataLabel={strings.frameworksPage.frameworksTab}>{c.frameworkName}</Td>
                                <Td dataLabel={strings.frameworksPage.controlColumn}>
                                  <Link to={buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`)}>
                                    <strong>{c.key}</strong> — {c.title}
                                  </Link>
                                </Td>
                                <Td dataLabel={strings.frameworksPage.hubLabel}>{c.hubName}</Td>
                                <Td dataLabel={strings.frameworksPage.resolutionLabel}>
                                  <span style={{ fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                    {resLabels.get(c.resolution) ?? c.resolution}
                                  </span>
                                </Td>
                              </Tr>
                            ))}
                          </Tbody>
                        </Table>
                      )}
                    </CardBody>
                  </Card>
                </StackItem>
              </Stack>
            )}
          </div>
        </div>
      </PageSection>
    </>
  );
}

export function FrameworkDetailPage() {
  const { id = '' } = useParams();
  const { catalog, portfolio, filters, buildHref } = useApp();
  const excludedProducts = useMemo(() => {
    const stackProducts = (portfolio?.products ?? []).map((p) => ({
      id: p.id,
      short: p.short,
      name: p.name,
      tier: p.tier,
    }));
    return computeExcludedProductSet(stackProducts, filters.stackMode, filters.excludedProducts);
  }, [portfolio, filters.stackMode, filters.excludedProducts]);
  const scannerExcluded = excludedProducts.has(strings.frameworksPage.scannerProductId);
  const [fw, setFw] = useState<BuiltFrameworkPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedHubs, setExpandedHubs] = useState<Set<string>>(() => new Set());
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setFilterText('');
    loadFrameworkPage(id)
      .then((d) => {
        if (active) {
          setFw(d);
          const firstHub = d.controls[0]?.hub;
          setExpandedHubs(firstHub ? new Set([firstHub]) : new Set());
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
  }, [id]);

  if (loading || (!error && fw?.id !== id)) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !fw) {
    return <PageErrorState message={error} />;
  }

  const resLabels = new Map((catalog?.vocab.resolution ?? []).map((r) => [r.key, r.label]));
  const byHub = new Map<
    string,
    {
      hubName: string;
      hubSummary?: string;
      blueprint?: BlueprintData;
      items: BuiltFrameworkPage['controls'];
    }
  >();
  for (const c of fw.controls) {
    if (!byHub.has(c.hub)) {
      const hData = fw.hub_data?.[c.hub] as
        | { hub_summary?: string; compliance_blueprint?: BlueprintData }
        | undefined;
      byHub.set(c.hub, {
        hubName: c.hub_name,
        hubSummary: hData?.hub_summary ?? hData?.compliance_blueprint?.hub_summary,
        blueprint: (c.compliance_blueprint ?? hData?.compliance_blueprint) as BlueprintData | undefined,
        items: [],
      });
    }
    byHub.get(c.hub)!.items.push(c);
  }

  const q = filterText.trim().toLowerCase();
  const hubEntries = [...byHub.entries()].filter(([, group]) => {
    if (!q) return true;
    return (
      group.hubName.toLowerCase().includes(q) ||
      (group.hubSummary ?? '').toLowerCase().includes(q) ||
      group.items.some((c) => c.key.toLowerCase().includes(q) || c.title.toLowerCase().includes(q))
    );
  });

  const handleFilterChange = (val: string) => {
    setFilterText(val);
    const trimmed = val.trim().toLowerCase();
    if (trimmed) {
      const matchingIds = [...byHub.entries()]
        .filter(
          ([, group]) =>
            group.hubName.toLowerCase().includes(trimmed) ||
            (group.hubSummary ?? '').toLowerCase().includes(trimmed) ||
            group.items.some(
              (c) => c.key.toLowerCase().includes(trimmed) || c.title.toLowerCase().includes(trimmed),
            ),
        )
        .map(([hid]) => hid);
      setExpandedHubs(new Set(matchingIds));
    }
  };

  const toggleHub = (hid: string) => {
    setExpandedHubs((prev) => {
      const next = new Set(prev);
      if (next.has(hid)) next.delete(hid);
      else next.add(hid);
      return next;
    });
  };
  const allExpanded = hubEntries.length > 0 && hubEntries.every(([hid]) => expandedHubs.has(hid));

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/frameworks" parentLabel={strings.nav.frameworks} currentLabel={fw.name} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {formatFwHeading(fw.name, fw.version)}
              </Title>
              <div className="spk-meta-line" style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                <span>{fw.publisher}</span>
                <span className="spk-meta-dot">
                  {fw.controls.length} {strings.frameworksPage.controlsCount} across {byHub.size} areas
                </span>
                <span className="spk-meta-dot">
                  <a href={fw.url} target="_blank" rel="noopener noreferrer">
                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                  </a>
                </span>
              </div>
              {!scannerExcluded && fw.scannable_by && fw.scannable_by.length > 0 ? (
                <p className="spk-prose" style={{ marginTop: 'var(--pf-t--global--spacer--sm)', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                  <strong>{strings.frameworksPage.scannablePlainEnglish}:</strong> {fw.scannable_by.join(', ')}.{fw.scannable_note ? ` ${fw.scannable_note}` : ''}
                </p>
              ) : !scannerExcluded && fw.scannable_note ? (
                <p className="spk-prose" style={{ marginTop: 'var(--pf-t--global--spacer--sm)', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                  {fw.scannable_note}
                </p>
              ) : null}
              {fw.license_note && (
                <p style={{ marginTop: 'var(--pf-t--global--spacer--xs)', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                  {fw.license_note}
                </p>
              )}
              <NodeMetaBar key={fw.file} file={fw.file} status={fw.status} reviewed={fw.reviewed} stale={fw.stale} />
              <EvidenceProvenancePanel
                key={fw.id}
                trustTier={fw.trust_tier}
                trustNote={fw.trust_note}
                evidence={fw.evidence}
              />
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Flex
                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                alignItems={{ default: 'alignItemsFlexEnd' }}
                flexWrap={{ default: 'wrap' }}
                spaceItems={{ default: 'spaceItemsMd' }}
              >
                <FlexItem>
                  <Title headingLevel="h2" size="xl">
                    {strings.frameworksPage.endToEndPlaybookHeading}
                  </Title>
                  <p className="spk-prose" style={{ marginTop: '4px', marginBottom: 0, color: 'var(--pf-t--global--text--color--subtle)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                    {strings.frameworksPage.endToEndPlaybookIntro}
                  </p>
                </FlexItem>
                <FlexItem>
                  <Flex spaceItems={{ default: 'spaceItemsSm' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                    <FlexItem style={{ width: '260px', maxWidth: '100%' }}>
                      <SearchInput
                        aria-label={strings.frameworksPage.filterControlsPlaceholder}
                        placeholder={strings.frameworksPage.filterControlsPlaceholder}
                        value={filterText}
                        onChange={(_e, v) => handleFilterChange(v)}
                        onClear={() => handleFilterChange('')}
                      />
                    </FlexItem>
                    <FlexItem>
                      <Button
                        variant="link"
                        isInline
                        onClick={() =>
                          setExpandedHubs(allExpanded ? new Set() : new Set(hubEntries.map(([hid]) => hid)))
                        }
                      >
                        {allExpanded ? strings.frameworksPage.collapseAll : strings.frameworksPage.expandAll}
                      </Button>
                    </FlexItem>
                  </Flex>
                </FlexItem>
              </Flex>
            </StackItem>

            <StackItem>
              {hubEntries.length === 0 ? (
                <Alert component="div" isInline variant="info" title={strings.frameworksPage.noMatches} />
              ) : (
                <Accordion asDefinitionList={false} isBordered displaySize="lg">
                  {hubEntries.map(([hubId, group]) => {
                    const isOpen = expandedHubs.has(hubId);
                    const keyPreview = group.items.slice(0, 6).map((c) => c.key).join(', ');
                    const moreCount = group.items.length > 6 ? ` +${group.items.length - 6}` : '';
                    let stepNum = 0;
                    const whyStep = group.hubSummary ? ++stepNum : 0;
                    const howStep = group.blueprint ? ++stepNum : 0;
                    const controlsStep = ++stepNum;
                    return (
                      <AccordionItem key={hubId} isExpanded={isOpen}>
                        <AccordionToggle id={`fw-hub-${hubId}`} onClick={() => toggleHub(hubId)}>
                          <span className="spk-toggle-stack">
                            <span className="spk-toggle-stack">
                              <strong>{group.hubName}</strong>
                            </span>
                            <span className="spk-meta-line" style={{ marginTop: '2px' }}>
                              <span>
                                {group.items.length} {strings.frameworksPage.controlsCount}: {keyPreview}
                                {moreCount}
                              </span>
                            </span>
                          </span>
                        </AccordionToggle>
                        <AccordionContent id={`fw-hub-content-${hubId}`}>
                          {isOpen && (
                            <Stack hasGutter>
                              {group.hubSummary && (
                                <StackItem>
                                  <div className="spk-why-box">
                                    <div className="spk-step-label">
                                      {strings.frameworksPage.whyRequirementExists.replace(/^\d+\s*·/, `${whyStep} ·`)}
                                    </div>
                                    <p className="spk-prose" style={{ margin: 0 }}>
                                      {group.hubSummary}
                                    </p>
                                  </div>
                                </StackItem>
                              )}

                              {group.blueprint && (
                                <StackItem>
                                  <div className="spk-step-label">
                                    {strings.frameworksPage.howToMeetArea.replace(/^\d+\s*·/, `${howStep} ·`)}
                                  </div>
                                  <ComplianceBlueprint blueprint={group.blueprint} mode="full" hideHeader />
                                </StackItem>
                              )}

                              <StackItem>
                                <div className="spk-step-label">
                                  {strings.frameworksPage.controlsInArea.replace(/^\d+\s*·/, `${controlsStep} ·`)} ({group.items.length})
                                </div>
                                <div className="spk-flat-list">
                                  {group.items.map((c) => (
                                    <div key={c.id} className="spk-product-entry">
                                      <Flex
                                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                        alignItems={{ default: 'alignItemsBaseline' }}
                                        flexWrap={{ default: 'wrap' }}
                                        spaceItems={{ default: 'spaceItemsSm' }}
                                      >
                                        <FlexItem>
                                          <Link to={buildHref(`/control/${fw.id}/${encodeURIComponent(c.key)}`)}>
                                            <strong>{c.key}</strong> — {c.title}
                                          </Link>
                                        </FlexItem>
                                        <FlexItem>
                                          <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                            {resLabels.get(c.resolution) ?? c.resolution}
                                          </span>
                                        </FlexItem>
                                      </Flex>
                                    </div>
                                  ))}
                                </div>
                              </StackItem>
                            </Stack>
                          )}
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              )}
            </StackItem>

            {fw.auditor_guidance && (
              <StackItem>
                <AuditorLensSection key={fw.id} guidance={fw.auditor_guidance} />
              </StackItem>
            )}

            <StackItem>
              <QuietDisclaimer />
            </StackItem>

            <StackItem>
              <OptionalBlocks node={fw as unknown as Record<string, unknown>} />
            </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}

function ControlDetailContent({
  fw,
  control,
}: {
  fw: BuiltFrameworkPage;
  control: BuiltFrameworkPage['controls'][number];
}) {
  const { catalog, portfolio, filters, buildHref } = useApp();
  const [showRules, setShowRules] = useState(false);
  const [showRelated, setShowRelated] = useState(false);

  const resEntry = catalog?.vocab.resolution.find((r) => r.key === control.resolution);
  const blueprint = control.compliance_blueprint as BlueprintData | undefined;
  const relatedCount = control.other_controls.length + control.regulations.length;
  const stackProducts = (portfolio?.products ?? []).map((p) => ({
    id: p.id,
    short: p.short,
    name: p.name,
    tier: p.tier,
  }));
  const excludedProducts = computeExcludedProductSet(stackProducts, filters.stackMode, filters.excludedProducts);
  const scannerExcluded = excludedProducts.has(strings.frameworksPage.scannerProductId);
  const visibleControlQuestions = control.questions.filter(
    (q) => !q.products || q.products.length === 0 || q.products.some((pid) => !excludedProducts.has(pid)),
  );

  // Group other controls cleanly by framework name for low-noise display
  const otherByFw = new Map<string, typeof control.other_controls>();
  for (const oc of control.other_controls) {
    if (!otherByFw.has(oc.framework_name)) otherByFw.set(oc.framework_name, []);
    otherByFw.get(oc.framework_name)!.push(oc);
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath={`/framework/${fw.id}`} parentLabel={fw.name} currentLabel={control.key} />
            </StackItem>

            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {formatFwHeading(fw.name, fw.version)} · {control.key}
              </Title>
              <Content>
                <p className="spk-prose" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                  {control.title}
                </p>
              </Content>
              <div className="spk-meta-line">
                <span>
                  <strong>{strings.frameworksPage.resolutionLabel}:</strong> {resEntry?.label ?? control.resolution}
                </span>
                <span className="spk-meta-dot">
                  <strong>{strings.frameworksPage.hubLabel}:</strong> {control.hub_name}
                </span>
                <span className="spk-meta-dot">
                  <strong>{strings.frameworksPage.relationLabel}:</strong> {strings.enums.relation[control.relation]}
                </span>
              </div>
              {!scannerExcluded && fw.scannable_note && (
                <p style={{ marginTop: 'var(--pf-t--global--spacer--xs)', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                  {fw.scannable_note}
                </p>
              )}
              {control.stub && (
                <div style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                  <Alert component="div" isInline variant="warning" title={strings.frameworksPage.stubNotice} />
                </div>
              )}
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {control.resolution === 'process' && (
              <StackItem>
                <Alert component="div" isInline variant="warning" title={strings.frameworksPage.processControlTitle}>
                  {control.resolution_note ?? strings.frameworksPage.processControlBody}
                </Alert>
              </StackItem>
            )}

            {control.resolution !== 'process' && control.resolution_note && (
              <StackItem>
                <div className="spk-callout spk-prose">
                  <strong>{strings.frameworksPage.auditorScopeNoteTitle}:</strong> {control.resolution_note}
                </div>
              </StackItem>
            )}

            {blueprint && (
              <StackItem>
                <Stack hasGutter>
                  {blueprint.hub_summary && (
                    <StackItem>
                      <div className="spk-why-box">
                        <div className="spk-step-label">{strings.frameworksPage.whyRequirementExists}</div>
                        <p className="spk-prose" style={{ margin: 0 }}>
                          {blueprint.hub_summary}
                        </p>
                      </div>
                    </StackItem>
                  )}
                  <StackItem>
                    <Card>
                      <CardTitle>
                        {blueprint.hub_summary
                          ? `2 · ${strings.frameworksPage.howToMeetControl}`
                          : strings.frameworksPage.howToMeetControl}
                      </CardTitle>
                      <CardBody>
                        <ComplianceBlueprint blueprint={blueprint} mode="full" hideHeader />
                      </CardBody>
                    </Card>
                  </StackItem>
                </Stack>
              </StackItem>
            )}

            {visibleControlQuestions.length > 0 && (
              <StackItem>
                <Card isCompact>
                  <CardTitle>{strings.frameworksPage.questionsHeading}</CardTitle>
                  <CardBody>
                    <List isPlain>
                      {visibleControlQuestions.map((q) => (
                        <ListItem key={q.id} style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                          <Link to={buildHref(`/track/${q.track}`, { q: q.slug })}>{q.text} →</Link>
                        </ListItem>
                      ))}
                    </List>
                  </CardBody>
                </Card>
              </StackItem>
            )}

            {!scannerExcluded && control.rules.length > 0 && (
              <StackItem>
                <Card isCompact>
                  <CardBody>
                    <ExpandableSection
                      toggleText={`${strings.frameworksPage.coRulesToggle} (${control.rules.length})`}
                      isExpanded={showRules}
                      onToggle={(_e, expanded) => setShowRules(expanded)}
                    >
                      <List style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                        {control.rules.map((r) => (
                          <ListItem key={r.name}>
                            <strong>{r.name}</strong> — {r.title}{' '}
                            <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                              ({r.manual ? strings.frameworksPage.ruleManual : strings.frameworksPage.ruleAutomatic} · {r.profiles.join(', ')})
                            </span>
                            {r.manual_resolution && (
                              <span className="spk-toggle-stack" style={{ fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                {r.manual_resolution.note}
                              </span>
                            )}
                          </ListItem>
                        ))}
                      </List>
                    </ExpandableSection>
                  </CardBody>
                </Card>
              </StackItem>
            )}

            {relatedCount > 0 && (
              <StackItem>
                <Card isCompact>
                  <CardBody>
                    <ExpandableSection
                      toggleText={`${strings.frameworksPage.sameRequirementElsewhere} (${relatedCount})`}
                      isExpanded={showRelated}
                      onToggle={(_e, expanded) => setShowRelated(expanded)}
                    >
                      <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                        {control.regulations.length > 0 && (
                          <StackItem>
                            <p style={{ margin: '0 0 4px 0', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                              <strong>{strings.frameworksPage.regulationsTab}:</strong>{' '}
                              {control.regulations.map((reg, idx) => (
                                <span key={reg.id}>
                                  {idx > 0 ? ' · ' : ''}
                                  <Link to={buildHref(`/regulation/${reg.region}/${reg.id.split('/')[1]}`)}>
                                    {reg.name}
                                  </Link>
                                </span>
                              ))}
                            </p>
                          </StackItem>
                        )}
                        {[...otherByFw.entries()].map(([fwName, ctrls]) => (
                          <StackItem key={fwName}>
                            <p style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                              <strong>{fwName}:</strong>{' '}
                              {ctrls.map((oc, idx) => (
                                <span key={oc.id}>
                                  {idx > 0 ? ', ' : ''}
                                  <Link to={buildHref(`/control/${oc.framework}/${encodeURIComponent(oc.key)}`)}>
                                    {oc.key}
                                  </Link>
                                </span>
                              ))}
                            </p>
                          </StackItem>
                        ))}
                      </Stack>
                    </ExpandableSection>
                  </CardBody>
                </Card>
              </StackItem>
            )}

            <StackItem>
              <QuietDisclaimer />
            </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function ControlDetailPage() {
  const { frameworkId = '', key = '' } = useParams();
  const [fw, setFw] = useState<BuiltFrameworkPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadFrameworkPage(frameworkId)
      .then((d) => {
        if (active) {
          setFw(d);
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
  }, [frameworkId]);

  if (loading || (!error && fw?.id !== frameworkId)) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  const control = fw?.controls.find((c) => {
    if (c.key === key) return true;
    try {
      return c.key === decodeURIComponent(key);
    } catch {
      return false;
    }
  });
  if (error || !fw || !control) {
    return <PageErrorState message={error} />;
  }

  return <ControlDetailContent key={`${fw.id}:${control.key}`} fw={fw} control={control} />;
}

function RegulationDetailContent({
  reg,
  segLabels,
}: {
  reg: BuiltRegulationRegionPage['regulations'][number];
  segLabels: Map<string, string>;
}) {
  const { buildHref } = useApp();
  const [expandedHubs, setExpandedHubs] = useState<Set<string>>(
    () => new Set((reg.hub_details ?? []).slice(0, 1).map((h) => h.id)),
  );
  const [showControlsByHub, setShowControlsByHub] = useState<Record<string, boolean>>({});

  const toggleHub = (hid: string) => {
    setExpandedHubs((prev) => {
      const next = new Set(prev);
      if (next.has(hid)) next.delete(hid);
      else next.add(hid);
      return next;
    });
  };
  const allExpanded = reg.hub_details.length > 0 && reg.hub_details.every((h) => expandedHubs.has(h.id));

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/frameworks" parentLabel={strings.nav.frameworks} currentLabel={reg.name} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {reg.name}
              </Title>
              {reg.summary && (
                <Content>
                  <p className="spk-prose" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                    {reg.summary}
                  </p>
                </Content>
              )}
              <div className="spk-meta-line">
                <span>{reg.region.toUpperCase()}</span>
                {reg.kind && <span className="spk-meta-dot">{regKindMap[reg.kind] ?? reg.kind}</span>}
                {reg.in_force && (
                  <span className="spk-meta-dot">
                    {strings.frameworksPage.inForcePrefix}: {reg.in_force}
                  </span>
                )}
                {reg.segments.length > 0 && (
                  <span className="spk-meta-dot">
                    {reg.segments.map((s) => segLabels.get(s) ?? s).join(', ')}
                  </span>
                )}
                <span className="spk-meta-dot">
                  <a href={reg.url} target="_blank" rel="noopener noreferrer">
                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                  </a>
                </span>
              </div>
              {reg.enforcement_note && (
                <p style={{ marginTop: 'var(--pf-t--global--spacer--xs)', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                  {reg.enforcement_note}
                </p>
              )}
              <NodeMetaBar key={reg.file} file={reg.file} status={reg.status} reviewed={reg.reviewed} stale={reg.stale} />
              <EvidenceProvenancePanel
                key={reg.id}
                trustTier={reg.trust_tier}
                trustNote={reg.trust_note}
                evidence={reg.evidence}
              />
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Flex
                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                alignItems={{ default: 'alignItemsFlexEnd' }}
                flexWrap={{ default: 'wrap' }}
                spaceItems={{ default: 'spaceItemsMd' }}
              >
                <FlexItem>
                  <Title headingLevel="h2" size="xl">
                    {strings.frameworksPage.endToEndPlaybookHeading} ({reg.hub_details.length})
                  </Title>
                  <p className="spk-prose" style={{ marginTop: '4px', marginBottom: 0, color: 'var(--pf-t--global--text--color--subtle)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                    {strings.frameworksPage.endToEndPlaybookIntro}
                  </p>
                </FlexItem>
                <FlexItem>
                  <Button
                    variant="link"
                    isInline
                    onClick={() =>
                      setExpandedHubs(allExpanded ? new Set() : new Set(reg.hub_details.map((h) => h.id)))
                    }
                  >
                    {allExpanded ? strings.frameworksPage.collapseAll : strings.frameworksPage.expandAll}
                  </Button>
                </FlexItem>
              </Flex>
            </StackItem>

            <StackItem>
              <Accordion asDefinitionList={false} isBordered displaySize="lg">
                {reg.hub_details.map((h) => {
                  const isOpen = expandedHubs.has(h.id);
                  const byFw = new Map<string, typeof h.controls>();
                  for (const c of h.controls) {
                    if (!byFw.has(c.framework_name)) byFw.set(c.framework_name, []);
                    byFw.get(c.framework_name)!.push(c);
                  }
                  let regStep = 0;
                  const regWhyStep = h.summary ? ++regStep : 0;
                  const regHowStep = h.compliance_blueprint ? ++regStep : 0;
                  return (
                    <AccordionItem key={h.id} isExpanded={isOpen}>
                      <AccordionToggle id={`reg-hub-${h.id}`} onClick={() => toggleHub(h.id)}>
                        <span className="spk-toggle-stack">
                          <span className="spk-toggle-stack">
                            <strong>{h.name}</strong>
                          </span>
                          <span className="spk-meta-line" style={{ marginTop: '2px', fontWeight: 'normal' }}>
                            <span>
                              {h.controls.length} {strings.frameworksPage.controlsCount}
                            </span>
                            {byFw.size > 0 && (
                              <span className="spk-meta-dot">
                                {[...byFw.keys()].slice(0, 4).join(', ')}
                                {byFw.size > 4 ? ` +${byFw.size - 4}` : ''}
                              </span>
                            )}
                          </span>
                        </span>
                      </AccordionToggle>
                      <AccordionContent id={`reg-hub-content-${h.id}`}>
                        {isOpen && (
                          <Stack hasGutter>
                            {h.summary && (
                              <StackItem>
                                <div className="spk-why-box">
                                  <div className="spk-step-label">
                                    {strings.frameworksPage.whyRequirementExists.replace(/^\d+\s*·/, `${regWhyStep} ·`)}
                                  </div>
                                  <p className="spk-prose" style={{ margin: 0 }}>
                                    {h.summary}
                                  </p>
                                </div>
                              </StackItem>
                            )}
                            {h.compliance_blueprint && (
                              <StackItem>
                                <div className="spk-step-label">
                                  {strings.frameworksPage.howToMeetArea.replace(/^\d+\s*·/, `${regHowStep} ·`)}
                                </div>
                                <ComplianceBlueprint
                                  blueprint={h.compliance_blueprint as BlueprintData}
                                  mode="full"
                                  hideHeader
                                />
                              </StackItem>
                            )}
                            {h.controls.length > 0 && (
                              <StackItem>
                                <ExpandableSection
                                  toggleText={`${strings.frameworksPage.viewMappedControls} (${h.controls.length})`}
                                  isExpanded={Boolean(showControlsByHub[h.id])}
                                  onToggle={(_e, exp) =>
                                    setShowControlsByHub((prev) => ({ ...prev, [h.id]: exp }))
                                  }
                                >
                                  <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                                    {[...byFw.entries()].map(([fwName, ctrls]) => (
                                      <StackItem key={fwName}>
                                        <p style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                          <strong>{fwName}:</strong>{' '}
                                          {ctrls.map((c, idx) => (
                                            <span key={c.id}>
                                              {idx > 0 ? ', ' : ''}
                                              <Link to={buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`)}>
                                                {c.key}
                                              </Link>
                                            </span>
                                          ))}
                                        </p>
                                      </StackItem>
                                    ))}
                                  </Stack>
                                </ExpandableSection>
                              </StackItem>
                            )}
                          </Stack>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </StackItem>

            {reg.auditor_guidance && (
              <StackItem>
                <AuditorLensSection key={reg.id} guidance={reg.auditor_guidance} />
              </StackItem>
            )}

            <StackItem>
              <QuietDisclaimer />
            </StackItem>

            <StackItem>
              <OptionalBlocks node={reg as unknown as Record<string, unknown>} />
            </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function RegulationDetailPage() {
  const { region = '', id = '' } = useParams();
  const { catalog } = useApp();
  const [regionData, setRegionData] = useState<BuiltRegulationRegionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadRegulationRegion(region)
      .then((d) => {
        if (active) {
          setRegionData(d);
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
  }, [region]);

  if (loading || (!error && regionData?.region !== region)) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  const fullId = `${region}/${id}`;
  const reg = regionData?.regulations.find((r) => r.id === fullId);
  if (error || !reg) {
    return <PageErrorState message={error} />;
  }

  const segLabels = new Map((catalog?.segments ?? []).map((s) => [s.id, s.name]));
  return <RegulationDetailContent key={reg.id} reg={reg} segLabels={segLabels} />;
}
