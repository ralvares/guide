import {
  Alert,
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateBody,
  EmptyStateFooter,
  Masthead,
  MastheadBrand,
  MastheadContent,
  MastheadLogo,
  MastheadMain,
  Nav,
  NavItem,
  NavList,
  Page,
  PageSection,
  SearchInput,
  SkipToContent,
  Spinner,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from '@patternfly/react-core';
import { useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router';
import { AppProvider, useApp } from './lib/context';
import {
  ControlDetailPage,
  FrameworkDetailPage,
  FrameworksPage,
  RegulationDetailPage,
} from './pages/CompliancePages';
import {
  CapabilityDetailPage,
  DemoDetailPage,
  FeatureDetailPage,
  GlossaryPage,
  MarkdownPage,
  ProductDetailPage,
  ResourcesPage,
} from './pages/EntityDetailPages';
import { PrepBuilderPage } from './pages/PrepBuilderPage';
import { PrepSheetPage } from './pages/PrepSheetPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { LabDetailPage, LabsIndexPage } from './pages/LabDetailPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { AllNewsPage } from './pages/AllNewsPage';
import { CvePage, NewsPage, TopicPage } from './pages/PulseDetailPages';
import { SearchPage } from './pages/SearchPage';
import { TodayPage } from './pages/TodayPage';
import { TrackPage } from './pages/TrackPage';
import { TracksPage } from './pages/TracksPage';
import { strings } from './strings';
import redHatLogoSvg from './assets/redhat-logo.svg?raw';

const redHatLogoSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(redHatLogoSvg)}`;

const mainId = 'main-content';

const navItems = [
  { path: '/', label: strings.nav.today },
  { path: '/tracks', label: strings.nav.tracks },
  { path: '/practice', label: strings.nav.practice },
  { path: '/labs', label: strings.nav.labs },
  { path: '/portfolio', label: strings.nav.portfolio },
  { path: '/frameworks', label: strings.nav.frameworks },
  { path: '/glossary', label: strings.nav.glossary },
  { path: '/contribute', label: strings.nav.contribute },
] as const;

function isNavItemActive(itemPath: string, currentPath: string): boolean {
  if (itemPath === '/') return currentPath === '/' || currentPath === '/news' || currentPath.startsWith('/news/');
  if (itemPath === '/tracks') {
    return currentPath === '/tracks' || currentPath.startsWith('/track/') || currentPath.startsWith('/prep');
  }
  if (itemPath === '/labs') {
    return currentPath === '/labs' || currentPath.startsWith('/lab/');
  }
  if (itemPath === '/portfolio') {
    return currentPath === '/portfolio' || currentPath.startsWith('/product/') || currentPath.startsWith('/feature/');
  }
  if (itemPath === '/frameworks') {
    return (
      currentPath === '/frameworks' ||
      currentPath.startsWith('/framework/') ||
      currentPath.startsWith('/control/') ||
      currentPath.startsWith('/regulation/')
    );
  }
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

function AppMasthead() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { buildHref } = useApp();
  const [query, setQuery] = useState('');

  return (
    <Masthead className="spk-masthead">
      <MastheadMain>
        <MastheadBrand>
          <MastheadLogo component="a" href={`#${buildHref('/')}`} className="spk-masthead-brand">
            <img src={redHatLogoSrc} alt="Red Hat" className="spk-masthead-logo" />
            <span className="spk-masthead-divider" aria-hidden="true" />
            <span className="spk-masthead-title">{strings.appName}</span>
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>
      <MastheadContent>
        <Toolbar isFullHeight isStatic>
          <ToolbarContent>
            <ToolbarItem className="spk-masthead-nav-item">
              <Nav variant="horizontal" aria-label={strings.nav.label}>
                <NavList>
                  {navItems.map((item) => (
                    <NavItem
                      key={item.path}
                      itemId={item.path}
                      to={`#${buildHref(item.path)}`}
                      isActive={isNavItemActive(item.path, pathname)}
                    >
                      {item.label}
                    </NavItem>
                  ))}
                </NavList>
              </Nav>
            </ToolbarItem>
            <ToolbarItem align={{ default: 'alignEnd' }} className="spk-masthead-search">
              <SearchInput
                aria-label={strings.search.label}
                placeholder={strings.search.placeholder}
                value={query}
                onChange={(_event, value) => setQuery(value)}
                onClear={() => setQuery('')}
                onSearch={(_event, value) => {
                  const trimmed = value.trim();
                  if (trimmed) {
                    navigate(buildHref('/search', { q: trimmed }));
                  }
                }}
              />
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>
      </MastheadContent>
    </Masthead>
  );
}

function NotFoundScreen() {
  const { buildHref } = useApp();
  return (
    <PageSection className="spk-page-canvas">
      <div className="spk-container">
        <EmptyState headingLevel="h1" titleText={strings.notFound}>
          <EmptyStateBody>{strings.search.emptyBody}</EmptyStateBody>
          <EmptyStateFooter>
            <EmptyStateActions>
              <Button variant="primary" component={(props) => <Link {...props} to={buildHref('/')} />}>
                {strings.nav.today}
              </Button>
              <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/tracks')} />}>
                {strings.nav.tracks}
              </Button>
              <Button variant="link" component={(props) => <Link {...props} to={buildHref('/search')} />}>
                {strings.search.title}
              </Button>
            </EmptyStateActions>
          </EmptyStateFooter>
        </EmptyState>
      </div>
    </PageSection>
  );
}

function AppShell() {
  const { loading, error, schemaMismatch } = useApp();

  return (
    <Page
      masthead={<AppMasthead />}
      mainContainerId={mainId}
      skipToContent={
        <SkipToContent
          href={`#${mainId}`}
          onClick={(event) => {
            event.preventDefault();
            document.getElementById(mainId)?.focus();
          }}
        >
          {strings.skipToContent}
        </SkipToContent>
      }
    >
      {loading ? (
        <PageSection>
          <Spinner aria-label={strings.loading} />
        </PageSection>
      ) : schemaMismatch ? (
        <PageSection>
          <EmptyState titleText={strings.schemaMismatchTitle} headingLevel="h1">
            <EmptyStateBody>{strings.schemaMismatchBody}</EmptyStateBody>
          </EmptyState>
        </PageSection>
      ) : error ? (
        <PageSection>
          <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
            {error}
          </Alert>
        </PageSection>
      ) : (
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/tracks" element={<TracksPage />} />
          <Route path="/track/:trackId" element={<TrackPage />} />
          <Route path="/practice" element={<FlashcardsPage />} />
          <Route path="/labs" element={<LabsIndexPage />} />
          <Route path="/lab/:key" element={<LabDetailPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/prep" element={<PrepBuilderPage />} />
          <Route path="/prep/:trackId" element={<PrepSheetPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/news" element={<AllNewsPage />} />
          <Route path="/news/:id" element={<NewsPage />} />
          <Route path="/cve/:cveId" element={<CvePage />} />
          <Route path="/topic/:id" element={<TopicPage />} />
          <Route path="/frameworks" element={<FrameworksPage />} />
          <Route path="/framework/:id" element={<FrameworkDetailPage />} />
          <Route path="/control/:frameworkId/:key" element={<ControlDetailPage />} />
          <Route path="/regulation/:region/:id" element={<RegulationDetailPage />} />
          <Route path="/capability/:id" element={<CapabilityDetailPage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/feature/:product/:feature" element={<FeatureDetailPage />} />
          <Route path="/demo/:id" element={<DemoDetailPage />} />
          <Route path="/glossary" element={<GlossaryPage />} />
          <Route path="/glossary/:term" element={<GlossaryPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/contribute" element={<MarkdownPage page="contribute" />} />
          <Route path="/journey" element={<MarkdownPage page="journey" />} />
          <Route path="*" element={<NotFoundScreen />} />
        </Routes>
      )}
    </Page>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
