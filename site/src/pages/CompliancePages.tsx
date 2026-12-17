import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  Content,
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
import { ComplianceBlueprint } from '../components/ComplianceBlueprint';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { useApp } from '../lib/context';
import { loadFrameworkPage, loadRegulationRegion } from '../lib/data';
import { strings } from '../strings';
import type { BuiltFrameworkPage, BuiltRegulationRegionPage } from '../types/generated';

const regKindMap: Record<string, string> = strings.enums.regulationKind;

function formatFwVersionLabel(version: string): string {
  return /^(v|\d{4}$)/i.test(version) ? version : `v${version}`;
}

function formatFwHeading(name: string, version: string): string {
  return name.includes(version) ? name : `${name} (${version})`;
}

type AuditorGuidance = NonNullable<BuiltFrameworkPage['auditor_guidance']>;

function AuditorLensCard({ guidance }: { guidance: AuditorGuidance }) {
  const { auditorLens } = strings.frameworksPage;
  return (
    <Card>
      <CardTitle>{auditorLens.heading}</CardTitle>
      <CardBody>
        <Stack hasGutter>
          <StackItem>
            <Content>
              <p style={{ marginBottom: 0 }}>
                <strong>{auditorLens.scopeLabel}:</strong> {guidance.scope_and_isolation}
              </p>
            </Content>
          </StackItem>
          {guidance.dont_say_this.length > 0 && (
            <StackItem>
              <Alert isInline variant="warning" title={auditorLens.dontSayLabel}>
                <List>
                  {guidance.dont_say_this.map((item, i) => (
                    <ListItem key={i}>{item}</ListItem>
                  ))}
                </List>
              </Alert>
            </StackItem>
          )}
          <StackItem>
            <Gallery hasGutter minWidths={{ default: '300px' }}>
              {guidance.what_auditors_ask.length > 0 && (
                <GalleryItem>
                  <Content>
                    <p style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                      <strong>{auditorLens.asksLabel}</strong>
                    </p>
                  </Content>
                  <List>
                    {guidance.what_auditors_ask.map((item, i) => (
                      <ListItem key={i}>{item}</ListItem>
                    ))}
                  </List>
                </GalleryItem>
              )}
              {guidance.evidence_artifacts.length > 0 && (
                <GalleryItem>
                  <Content>
                    <p style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                      <strong>{auditorLens.evidenceLabel}</strong>
                    </p>
                  </Content>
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
      </CardBody>
    </Card>
  );
}

export function FrameworksPage() {
  const { catalog, buildHref } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);
  const [fwPages, setFwPages] = useState<BuiltFrameworkPage[]>([]);
  const [loadingAll, setLoadingAll] = useState(true);
  const [filterText, setFilterText] = useState('');
  const [showAllControls, setShowAllControls] = useState(false);
  const [fwFilter, setFwFilter] = useState('');
  const [hubFilter, setHubFilter] = useState('');
  const [regFilter, setRegFilter] = useState('');

  useEffect(() => {
    if (!catalog) return;
    let active = true;
    setLoadingAll(true);
    Promise.all(catalog.frameworks.map((f) => loadFrameworkPage(f.id)))
      .then((pages) => {
        if (active) {
          setFwPages(pages);
          setLoadingAll(false);
        }
      })
      .catch(() => {
        if (active) setLoadingAll(false);
      });
    return () => {
      active = false;
    };
  }, [catalog]);

  const resLabels = useMemo(
    () => new Map((catalog?.vocab.resolution ?? []).map((r) => [r.key, r.label])),
    [catalog],
  );

  // Build Cross-Framework Hub Overlap Matrix & flat list of all controls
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

    // Seed all hubs from catalog so hubs cited primarily by regulations (e.g. Digital sovereignty, AI governance) appear too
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
        (fw.scannable_by ?? []).some((p) => p.toLowerCase().includes(q)),
    );
  }, [catalog, fwFilter]);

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
        reg.segments.some((s) => s.toLowerCase().includes(q)),
    );
  }, [catalog, regFilter]);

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
                <p>{strings.frameworksPage.subtitle}</p>
              </Content>
            </StackItem>
            <StackItem>
              <Alert isInline isPlain variant="info" title={strings.frameworksPage.disclaimerTitle}>
                {strings.frameworksPage.disclaimerBody}
              </Alert>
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
                <Tab
                  eventKey={3}
                  tabContentId="fw-tab-panel-3"
                  title={
                    <TabTitleText>
                      {strings.frameworksPage.regulationsTab} ({catalog.regulations.length})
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
                <SearchInput
                  aria-label={strings.frameworksPage.filterFrameworksPlaceholder}
                  placeholder={strings.frameworksPage.filterFrameworksPlaceholder}
                  value={fwFilter}
                  onChange={(_e, v) => setFwFilter(v)}
                  onClear={() => setFwFilter('')}
                />
              </StackItem>
              <StackItem>
                {filteredFrameworks.length === 0 ? (
                  <Alert isInline variant="info" title={strings.frameworksPage.noMatches} />
                ) : (
                  <Gallery hasGutter minWidths={{ default: '320px' }}>
                    {filteredFrameworks.map((fw) => (
                      <GalleryItem key={fw.id}>
                        <Card isFullHeight>
                          <CardTitle>
                            <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
                              <FlexItem>
                                <Link to={buildHref(`/framework/${fw.id}`)}>{fw.name}</Link>
                              </FlexItem>
                              <FlexItem>
                                <Label isCompact color="blue">
                                  {fw.control_count} {strings.frameworksPage.controlsCount}
                                </Label>
                              </FlexItem>
                            </Flex>
                          </CardTitle>
                          <CardBody>
                            <Stack hasGutter>
                              <StackItem>
                                <Content>
                                  <p>{fw.publisher} · {formatFwVersionLabel(fw.version)}</p>
                                </Content>
                              </StackItem>
                              {fw.scannable_by && fw.scannable_by.length > 0 && (
                                <StackItem>
                                  <LabelGroup categoryName={strings.frameworksPage.scannableByShort} numLabels={6}>
                                    {fw.scannable_by.map((p) => (
                                      <Label key={p} isCompact color="green">
                                        {p}
                                      </Label>
                                    ))}
                                  </LabelGroup>
                                </StackItem>
                              )}
                              <StackItem>
                                <LabelGroup numLabels={6}>
                                  {fw.aliases.map((a) => (
                                    <Label key={a} isCompact variant="outline">
                                      {a}
                                    </Label>
                                  ))}
                                </LabelGroup>
                              </StackItem>
                            </Stack>
                          </CardBody>
                          <CardFooter>
                            <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }}>
                              <FlexItem>
                                <Link to={buildHref(`/framework/${fw.id}`)}>
                                  {strings.frameworksPage.allControlsTab} →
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
            </Stack>
          )}
          </div>

          <div id="fw-tab-panel-1" role="tabpanel" hidden={activeTab !== 1}>
          {activeTab === 1 && (
            <Stack hasGutter>
              <StackItem>
                <SearchInput
                  aria-label={strings.frameworksPage.filterOverlapPlaceholder}
                  placeholder={strings.frameworksPage.filterOverlapPlaceholder}
                  value={hubFilter}
                  onChange={(_e, v) => setHubFilter(v)}
                  onClear={() => setHubFilter('')}
                />
              </StackItem>
              <StackItem>
                <Card>
                  <CardBody>
                    {loadingAll ? (
                      <Spinner aria-label={strings.loading} />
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
                                <small>{Math.max(row.capabilities.size, row.catalogCapCount)} {strings.frameworksPage.capabilitiesCountSuffix}</small>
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
                              <LabelGroup numLabels={3}>
                                {[...row.regulations.values()].map((r) => (
                                  <Label
                                    key={r.id}
                                    isCompact
                                    color="blue"
                                    onClick={() =>
                                      navigate(buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`))
                                    }
                                  >
                                    {r.name}
                                  </Label>
                                ))}
                              </LabelGroup>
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
                <SearchInput
                  aria-label={strings.frameworksPage.filterControlsPlaceholder}
                  placeholder={strings.frameworksPage.filterControlsPlaceholder}
                  value={filterText}
                  onChange={(_e, v) => setFilterText(v)}
                  onClear={() => setFilterText('')}
                />
              </StackItem>
              <StackItem>
                <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                  <FlexItem>
                    <Content>
                      <p style={{ marginBottom: 0 }}>
                        <small>
                          {strings.frameworksPage.showingCountPrefix} {filteredControls.length} {strings.trackPage.customerStack.ofLabel} {matchingControls.length} {strings.frameworksPage.controlsCount}
                        </small>
                      </p>
                    </Content>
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
                                <Label
                                  isCompact
                                  color={
                                    c.resolution === 'automatic'
                                      ? 'green'
                                      : c.resolution === 'via-product'
                                        ? 'blue'
                                        : 'grey'
                                  }
                                >
                                  {resLabels.get(c.resolution) ?? c.resolution}
                                </Label>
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

          <div id="fw-tab-panel-3" role="tabpanel" hidden={activeTab !== 3}>
          {activeTab === 3 && (
            <Stack hasGutter>
              <StackItem>
                <SearchInput
                  aria-label={strings.frameworksPage.filterRegulationsPlaceholder}
                  placeholder={strings.frameworksPage.filterRegulationsPlaceholder}
                  value={regFilter}
                  onChange={(_e, v) => setRegFilter(v)}
                  onClear={() => setRegFilter('')}
                />
              </StackItem>
              <StackItem>
                {filteredRegulations.length === 0 ? (
                  <Alert isInline variant="info" title={strings.frameworksPage.noMatches} />
                ) : (
                  <Gallery hasGutter minWidths={{ default: '300px' }}>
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
                              {reg.summary && (
                                <StackItem>
                                  <Content>
                                    <p style={{ marginBottom: 0 }}>
                                      <small>{reg.summary}</small>
                                    </p>
                                  </Content>
                                </StackItem>
                              )}
                              <StackItem>
                                <LabelGroup numLabels={10}>
                                  <Label isCompact color="teal">
                                    {reg.region.toUpperCase()}
                                  </Label>
                                  {reg.kind && (
                                    <Label isCompact color="blue">
                                      {regKindMap[reg.kind] ?? reg.kind}
                                    </Label>
                                  )}
                                  {reg.in_force && (
                                    <Label isCompact variant="outline">
                                      {strings.frameworksPage.inForcePrefix}: {reg.in_force}
                                    </Label>
                                  )}
                                  {reg.segments.map((s) => (
                                    <Label key={s} isCompact variant="outline">
                                      {s}
                                    </Label>
                                  ))}
                                </LabelGroup>
                              </StackItem>
                              {reg.enforcement_note && (
                                <StackItem>
                                  <Content>
                                    <p style={{ marginBottom: 0, color: 'var(--pf-t--global--text--color--subtle)' }}>
                                      <small>{reg.enforcement_note}</small>
                                    </p>
                                  </Content>
                                </StackItem>
                              )}
                            </Stack>
                          </CardBody>
                          <CardFooter>
                            <a href={reg.url} target="_blank" rel="noopener noreferrer">
                              {strings.search.officialDocs} <ExternalLinkAltIcon />
                            </a>
                          </CardFooter>
                        </Card>
                      </GalleryItem>
                    ))}
                  </Gallery>
                )}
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
  const { catalog, buildHref } = useApp();
  const [fw, setFw] = useState<BuiltFrameworkPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadFrameworkPage(id)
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
  }, [id]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !fw) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const resLabels = new Map((catalog?.vocab.resolution ?? []).map((r) => [r.key, r.label]));
  const byHub = new Map<string, { hubName: string; items: BuiltFrameworkPage['controls'] }>();
  for (const c of fw.controls) {
    if (!byHub.has(c.hub)) byHub.set(c.hub, { hubName: c.hub_name, items: [] });
    byHub.get(c.hub)!.items.push(c);
  }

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
              <Content>
                <p>
                  {fw.publisher} · {fw.controls.length} controls ·{' '}
                  <a href={fw.url} target="_blank" rel="noopener noreferrer">
                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                  </a>
                </p>
                {fw.license_note && <p>{fw.license_note}</p>}
              </Content>
              {fw.scannable_by && fw.scannable_by.length > 0 && (
                <LabelGroup categoryName={strings.frameworksPage.scannableBy}>
                  {fw.scannable_by.map((p) => (
                    <Label key={p} isCompact color="blue">
                      {p}
                    </Label>
                  ))}
                </LabelGroup>
              )}
              <NodeMetaBar
                file={fw.file}
                owner={fw.owner}
                status={fw.status}
                reviewed={fw.reviewed}
                stale={fw.stale}
              />
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Alert isInline isPlain variant="info" title={strings.frameworksPage.disclaimerTitle}>
                {strings.frameworksPage.disclaimerBody}
              </Alert>
            </StackItem>

            {fw.auditor_guidance && (
              <StackItem>
                <AuditorLensCard guidance={fw.auditor_guidance} />
              </StackItem>
            )}

        {[...byHub.entries()].map(([hubId, group]) => (
          <StackItem key={hubId}>
            <Card>
              <CardTitle>{group.hubName}</CardTitle>
              <CardBody>
                <List>
                  {group.items.map((c) => (
                    <ListItem key={c.id}>
                      <Link to={buildHref(`/control/${fw.id}/${encodeURIComponent(c.key)}`)}>
                        <strong>{c.key}</strong> — {c.title}
                      </Link>{' '}
                      <Label isCompact color={c.resolution === 'automatic' ? 'green' : c.resolution === 'via-product' ? 'blue' : 'grey'}>
                        {resLabels.get(c.resolution) ?? c.resolution}
                      </Label>
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        ))}

        <StackItem>
          <OptionalBlocks node={fw as unknown as Record<string, unknown>} />
        </StackItem>
      </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function ControlDetailPage() {
  const { frameworkId = '', key = '' } = useParams();
  const { catalog, buildHref } = useApp();
  const navigate = useNavigate();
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

  if (loading) {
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
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const resEntry = catalog?.vocab.resolution.find((r) => r.key === control.resolution);

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar
                parentPath={`/framework/${fw.id}`}
                parentLabel={fw.name}
                currentLabel={control.key}
              />
            </StackItem>

            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {formatFwHeading(fw.name, fw.version)} · {control.key}
              </Title>
              <Content>
                <p>{control.title}</p>
              </Content>
              <LabelGroup>
                <Label color={control.resolution === 'automatic' ? 'green' : control.resolution === 'via-product' ? 'blue' : 'grey'}>
                  {strings.frameworksPage.resolutionLabel}: {resEntry?.label ?? control.resolution}
                </Label>
                <Label variant="outline">
                  {strings.frameworksPage.hubLabel}: {control.hub_name}
                </Label>
                <Label variant="outline">
                  {strings.frameworksPage.relationLabel}: {strings.enums.relation[control.relation]}
                </Label>
              </LabelGroup>
              <Content>
                <p style={{ marginTop: 'var(--pf-t--global--spacer--xs)', marginBottom: 0, color: 'var(--pf-t--global--text--color--subtle)' }}>
                  <small>
                    {resEntry?.description ? `${resEntry.description} ` : ''}
                    {strings.enums.relationDescription[control.relation]}
                  </small>
                </p>
              </Content>
              {control.stub && (
                <Alert isInline variant="warning" title={strings.frameworksPage.stubNotice} />
              )}
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Alert isInline isPlain variant="info" title={strings.frameworksPage.disclaimerTitle}>
                {strings.frameworksPage.disclaimerBody}
              </Alert>
            </StackItem>

            {control.resolution === 'process' && (
              <StackItem>
                <Alert isInline variant="warning" title={strings.frameworksPage.processControlTitle}>
                  {control.resolution_note ?? strings.frameworksPage.processControlBody}
                </Alert>
              </StackItem>
            )}

            {control.resolution !== 'process' && control.resolution_note && (
              <StackItem>
                <Alert isInline variant="info" title={strings.frameworksPage.auditorScopeNoteTitle}>
                  {control.resolution_note}
                </Alert>
              </StackItem>
            )}

        {(control.other_controls.length > 0 || control.regulations.length > 0) && (
          <StackItem>
            <Card>
              <CardTitle>{strings.frameworksPage.sameRequirementElsewhere}</CardTitle>
              <CardBody>
                <LabelGroup>
                  {control.other_controls.map((oc) => (
                    <Label
                      key={oc.id}
                      variant="outline"
                      onClick={() => navigate(buildHref(`/control/${oc.framework}/${encodeURIComponent(oc.key)}`))}
                    >
                      {oc.framework_name} {oc.key}
                    </Label>
                  ))}
                  {control.regulations.map((reg) => (
                    <Label
                      key={reg.id}
                      color="blue"
                      onClick={() => navigate(buildHref(`/regulation/${reg.region}/${reg.id.split('/')[1]}`))}
                    >
                      {reg.name}
                    </Label>
                  ))}
                </LabelGroup>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {control.rules.length > 0 && (
          <StackItem>
            <Card>
              <CardTitle>{strings.frameworksPage.coRulesHeading}</CardTitle>
              <CardBody>
                <List>
                  {control.rules.map((r) => (
                    <ListItem key={r.name}>
                      <strong>{r.name}</strong> — {r.title}{' '}
                      <Label isCompact color={r.manual ? 'orange' : 'green'}>
                        {r.manual ? strings.frameworksPage.ruleManual : strings.frameworksPage.ruleAutomatic}
                      </Label>{' '}
                      ({r.profiles.join(', ')})
                      {r.manual_resolution && <div>{r.manual_resolution.note}</div>}
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {control.capabilities.length > 0 && (
          <StackItem>
            <Card>
              <CardTitle>{strings.frameworksPage.capabilitiesHeading}</CardTitle>
              <CardBody>
                <Stack hasGutter>
                  {control.compliance_blueprint && (
                    <StackItem>
                      <ComplianceBlueprint blueprint={control.compliance_blueprint} mode="full" />
                    </StackItem>
                  )}
                  <StackItem>
                    <List>
                      {control.capabilities.map((cap) => (
                        <ListItem key={cap.id}>
                          <Link to={buildHref(`/capability/${cap.id}`)}>
                            <strong>{cap.name}</strong>
                          </Link>
                          {cap.coverage_note && (
                            <div style={{ marginTop: 'var(--pf-t--global--spacer--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                              <small>{cap.coverage_note}</small>
                            </div>
                          )}
                        </ListItem>
                      ))}
                    </List>
                  </StackItem>
                </Stack>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {control.questions.length > 0 && (
          <StackItem>
            <Card>
              <CardTitle>{strings.frameworksPage.questionsHeading}</CardTitle>
              <CardBody>
                <List>
                  {control.questions.map((q) => (
                    <ListItem key={q.id}>
                      <Link to={buildHref(`/track/${q.track}`, { q: q.slug })}>{q.text}</Link>
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}
      </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function RegulationDetailPage() {
  const { region = '', id = '' } = useParams();
  const { buildHref } = useApp();
  const navigate = useNavigate();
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

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  const fullId = `${region}/${id}`;
  const reg = regionData?.regulations.find((r) => r.id === fullId);
  if (error || !reg) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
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
              <BackNavBar parentPath="/frameworks" parentLabel={strings.nav.frameworks} currentLabel={reg.name} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {reg.name}
              </Title>
              {reg.summary && (
                <Content>
                  <p>{reg.summary}</p>
                </Content>
              )}
              <LabelGroup numLabels={12}>
                <Label color="teal">{reg.region.toUpperCase()}</Label>
                {reg.kind && (
                  <Label color="blue">{regKindMap[reg.kind] ?? reg.kind}</Label>
                )}
                <Label color="grey">{strings.frameworksPage.resolutionProcessBadge}</Label>
                {reg.in_force && (
                  <Label variant="outline">
                    {strings.frameworksPage.inForcePrefix}: {reg.in_force}
                  </Label>
                )}
                {reg.segments.map((s) => (
                  <Label key={s} variant="outline">
                    {s}
                  </Label>
                ))}
              </LabelGroup>
              {reg.enforcement_note && (
                <Content>
                  <p style={{ marginTop: 'var(--pf-t--global--spacer--xs)', marginBottom: 0 }}>
                    <strong>{reg.enforcement_note}</strong>
                  </p>
                </Content>
              )}
              <Content>
                <p>
                  <a href={reg.url} target="_blank" rel="noopener noreferrer">
                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                  </a>
                </p>
              </Content>
              <NodeMetaBar
                file={reg.file}
                owner={reg.owner}
                status={reg.status}
                reviewed={reg.reviewed}
                stale={reg.stale}
              />
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Alert isInline isPlain variant="info" title={strings.frameworksPage.disclaimerTitle}>
                {strings.frameworksPage.disclaimerBody}
              </Alert>
            </StackItem>

            {reg.auditor_guidance && (
              <StackItem>
                <AuditorLensCard guidance={reg.auditor_guidance} />
              </StackItem>
            )}

        {reg.hub_details.map((h) => (
          <StackItem key={h.id}>
            <Card>
              <CardTitle>{h.name}</CardTitle>
              <CardBody>
                <Content>
                  <p>{h.summary}</p>
                </Content>
                {h.compliance_blueprint && (
                  <div style={{ marginBlock: 'var(--pf-t--global--spacer--sm)' }}>
                    <ComplianceBlueprint blueprint={h.compliance_blueprint} mode="full" />
                  </div>
                )}
                {h.controls.length > 0 && (
                  <LabelGroup>
                    {h.controls.map((c) => (
                      <Label
                        key={c.id}
                        variant="outline"
                        onClick={() => navigate(buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`))}
                      >
                        {c.framework_name} {c.key}
                      </Label>
                    ))}
                  </LabelGroup>
                )}
              </CardBody>
            </Card>
          </StackItem>
        ))}

        <StackItem>
          <OptionalBlocks node={reg as unknown as Record<string, unknown>} />
        </StackItem>
      </Stack>
        </div>
      </PageSection>
    </>
  );
}
