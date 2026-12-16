// Interface chrome only. Content comes from YAML under content/ via built JSON (docs/build-spec.md, section 1a).
export const strings = {
  appName: 'Security Prep Kit',
  nav: {
    label: 'Main navigation',
    today: 'Today',
    tracks: 'Tracks',
    frameworks: 'Frameworks',
    glossary: 'Glossary',
    contribute: 'Contribute',
  },
  search: {
    label: 'Search the kit',
    placeholder: 'Search',
    title: 'Search',
  },
  skipToContent: 'Skip to content',
  notFound: 'Page not found',
} as const;
