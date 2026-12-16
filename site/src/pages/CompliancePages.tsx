import {
  Alert,
  Breadcrumb,
  BreadcrumbItem,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  Content,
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
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { useApp } from '../lib/context';
import { loadFrameworkPage, loadRegulationRegion } from '../lib/data';
import { strings } from '../strings';
import type { BuiltFrameworkPage, BuiltRegulationRegionPage } from '../types/generated';

export function FrameworksPage() {
  const { catalog, buildHref } = useApp();
  if (!catalog) return null;

  return (
    <PageSection>
      <Stack hasGutter>
        <StackItem>
          <Title headingLevel="h1" size="2xl">
            {strings.frameworksPage.heading}
          </Title>
        </StackItem>

        <StackItem>
          <Title headingLevel="h2" size="xl">
            {strings.frameworksPage.frameworksTab}
          </Title>
          <Gallery hasGutter minWidths={{ default: '280px' }}>
            {catalog.frameworks.map((fw) => (
              <GalleryItem key={fw.id}>
                <Card isFullHeight>
                  <CardTitle>
                    <Link to={buildHref(`/framework/${fw.id}`)}>{fw.name}</Link>
                  </CardTitle>
                  <CardBody>
                    <Content>
                      <p>{fw.publisher}</p>
                      <LabelGroup>
                        <Label isCompact color="blue">
                          {fw.control_count} {strings.frameworksPage.controlsCount}
                        </Label>
                        {fw.aliases.map((a) => (
                          <Label key={a} isCompact variant="outline">
                            {a}
                          </Label>
                        ))}
                      </LabelGroup>
                    </Content>
                  </CardBody>
                  <CardFooter>
                    <a href={fw.url} target="_blank" rel="noopener noreferrer">
                      {strings.search.officialDocs} <ExternalLinkAltIcon />
                    </a>
                  </CardFooter>
                </Card>
              </GalleryItem>
            ))}
          </Gallery>
        </StackItem>

        <StackItem>
          <Title headingLevel="h2" size="xl">
            {strings.frameworksPage.regulationsTab}
          </Title>
          <Gallery hasGutter minWidths={{ default: '280px' }}>
            {catalog.regulations.map((reg) => (
              <GalleryItem key={reg.id}>
                <Card isFullHeight>
                  <CardTitle>
                    <Link to={buildHref(`/regulation/${reg.region}/${reg.id.split('/')[1]}`)}>
                      {reg.name}
                    </Link>
                  </CardTitle>
                  <CardBody>
                    <LabelGroup>
                      <Label isCompact color="teal">
                        {reg.region.toUpperCase()}
                      </Label>
                      {reg.segments.map((s) => (
                        <Label key={s} isCompact variant="outline">
                          {s}
                        </Label>
                      ))}
                    </LabelGroup>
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
        </StackItem>
      </Stack>
    </PageSection>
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
    <PageSection>
      <Stack hasGutter>
        <StackItem>
          <Breadcrumb>
            <BreadcrumbItem>
              <Link to={buildHref('/frameworks')}>{strings.nav.frameworks}</Link>
            </BreadcrumbItem>
            <BreadcrumbItem isActive>{fw.name}</BreadcrumbItem>
          </Breadcrumb>
        </StackItem>
        <StackItem>
          <Title headingLevel="h1" size="2xl">
            {fw.name} ({fw.version})
          </Title>
          <Content>
            <p>
              {fw.publisher} ·{' '}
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
    </PageSection>
  );
}

export function ControlDetailPage() {
  const { frameworkId = '', key = '' } = useParams();
  const decodedKey = decodeURIComponent(key);
  const { catalog, buildHref } = useApp();
  const navigate = useNavigate();
  const [fw, setFw] = useState<BuiltFrameworkPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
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
  const control = fw?.controls.find((c) => c.key === decodedKey);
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
    <PageSection>
      <Stack hasGutter>
        <StackItem>
          <Breadcrumb>
            <BreadcrumbItem>
              <Link to={buildHref('/frameworks')}>{strings.nav.frameworks}</Link>
            </BreadcrumbItem>
            <BreadcrumbItem>
              <Link to={buildHref(`/framework/${fw.id}`)}>{fw.name}</Link>
            </BreadcrumbItem>
            <BreadcrumbItem isActive>{control.key}</BreadcrumbItem>
          </Breadcrumb>
        </StackItem>

        <StackItem>
          <Title headingLevel="h1" size="2xl">
            {fw.name} ({fw.version}) · {control.key}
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
          {control.stub && (
            <Alert isInline variant="warning" title={strings.frameworksPage.stubNotice} />
          )}
        </StackItem>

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
                        {r.manual ? 'Manual' : 'Automatic'}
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
                <List>
                  {control.capabilities.map((cap) => (
                    <ListItem key={cap.id}>
                      <Link to={buildHref(`/capability/${cap.id}`)}>{cap.name}</Link>{' '}
                      <Label isCompact variant="outline">
                        {strings.enums.coverage[cap.coverage]}
                      </Label>
                    </ListItem>
                  ))}
                </List>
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
    </PageSection>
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
    <PageSection>
      <Stack hasGutter>
        <StackItem>
          <Breadcrumb>
            <BreadcrumbItem>
              <Link to={buildHref('/frameworks')}>{strings.nav.frameworks}</Link>
            </BreadcrumbItem>
            <BreadcrumbItem isActive>{reg.name}</BreadcrumbItem>
          </Breadcrumb>
        </StackItem>
        <StackItem>
          <Title headingLevel="h1" size="2xl">
            {reg.name}
          </Title>
          <LabelGroup>
            <Label color="teal">{reg.region.toUpperCase()}</Label>
            {reg.segments.map((s) => (
              <Label key={s} variant="outline">
                {s}
              </Label>
            ))}
            {reg.in_force && <Label variant="outline">{reg.in_force}</Label>}
          </LabelGroup>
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

        {reg.hub_details.map((h) => (
          <StackItem key={h.id}>
            <Card>
              <CardTitle>{h.name}</CardTitle>
              <CardBody>
                <Content>
                  <p>{h.summary}</p>
                </Content>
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
                {h.capabilities.length > 0 && (
                  <List>
                    {h.capabilities.map((cap) => (
                      <ListItem key={cap.id}>
                        <Link to={buildHref(`/capability/${cap.id}`)}>{cap.name}</Link>
                      </ListItem>
                    ))}
                  </List>
                )}
              </CardBody>
            </Card>
          </StackItem>
        ))}

        <StackItem>
          <OptionalBlocks node={reg as unknown as Record<string, unknown>} />
        </StackItem>
      </Stack>
    </PageSection>
  );
}
