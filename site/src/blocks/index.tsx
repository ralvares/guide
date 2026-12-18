import {
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Label,
  LabelGroup,
  List,
  ListItem,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';

type BlockHeadingLevel = 'h2' | 'h3';
type BlockRenderer = (value: unknown, headingLevel: BlockHeadingLevel) => JSX.Element | null;

function TagsBlock({ value, headingLevel }: { value: unknown; headingLevel: BlockHeadingLevel }) {
  const { catalog, buildHref } = useApp();
  const navigate = useNavigate();
  if (!Array.isArray(value) || value.length === 0) return null;
  const tagMap = new Map((catalog?.vocab.tags ?? []).map((t) => [t.key, t.label]));

  return (
    <div>
      <Title headingLevel={headingLevel} size="md">
        {strings.blocks.tags}
      </Title>
      <LabelGroup>
        {value.map((k) => {
          const key = String(k);
          const label = tagMap.get(key) ?? key;
          return (
            <Label
              key={key}
              isCompact
              onClick={() => navigate(buildHref('/search', { q: key }))}
            >
              {label}
            </Label>
          );
        })}
      </LabelGroup>
    </div>
  );
}

function LinksBlock({ value, headingLevel }: { value: unknown; headingLevel: BlockHeadingLevel }) {
  const { catalog } = useApp();
  if (!Array.isArray(value) || value.length === 0) return null;
  const typeMap = new Map((catalog?.vocab.link_types ?? []).map((t) => [t.key, t.label]));

  return (
    <div>
      <Title headingLevel={headingLevel} size="md">
        {strings.blocks.links}
      </Title>
      <List>
        {value.map((item, idx) => {
          const l = item as { type: string; title: string; url: string };
          return (
            <ListItem key={idx}>
              <Label isCompact variant="outline">
                {typeMap.get(l.type) ?? l.type}
              </Label>{' '}
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                {l.title} <ExternalLinkAltIcon />
              </a>
            </ListItem>
          );
        })}
      </List>
    </div>
  );
}

function SkuBlock({ value, headingLevel }: { value: unknown; headingLevel: BlockHeadingLevel }) {
  if (!value || typeof value !== 'object') return null;
  const sku = value as { offerings?: string[]; sku_ids?: string[]; notes?: string };
  if (!sku.offerings?.length && !sku.sku_ids?.length && !sku.notes) return null;
  return (
    <div>
      <Title headingLevel={headingLevel} size="md">
        {strings.blocks.sku}
      </Title>
      <DescriptionList isCompact orientation={{ md: 'horizontal' }}>
        {sku.offerings && sku.offerings.length > 0 && (
          <DescriptionListGroup>
            <DescriptionListTerm>{strings.blocks.skuOfferings}</DescriptionListTerm>
            <DescriptionListDescription>{sku.offerings.join(', ')}</DescriptionListDescription>
          </DescriptionListGroup>
        )}
        {sku.sku_ids && sku.sku_ids.length > 0 && (
          <DescriptionListGroup>
            <DescriptionListTerm>{strings.blocks.skuIds}</DescriptionListTerm>
            <DescriptionListDescription>{sku.sku_ids.join(', ')}</DescriptionListDescription>
          </DescriptionListGroup>
        )}
        {sku.notes && (
          <DescriptionListGroup>
            <DescriptionListTerm>{strings.blocks.skuNotes}</DescriptionListTerm>
            <DescriptionListDescription>{sku.notes}</DescriptionListDescription>
          </DescriptionListGroup>
        )}
      </DescriptionList>
    </div>
  );
}

function VersionsBlock({ value, headingLevel }: { value: unknown; headingLevel: BlockHeadingLevel }) {
  if (!value || typeof value !== 'object') return null;
  const v = value as { ga_in?: string; deprecated_in?: string; removed_in?: string };
  if (!v.ga_in && !v.deprecated_in && !v.removed_in) return null;
  return (
    <div>
      <Title headingLevel={headingLevel} size="md">
        {strings.blocks.versions}
      </Title>
      <DescriptionList isCompact orientation={{ md: 'horizontal' }}>
        {v.ga_in && (
          <DescriptionListGroup>
            <DescriptionListTerm>{strings.blocks.gaIn}</DescriptionListTerm>
            <DescriptionListDescription>{v.ga_in}</DescriptionListDescription>
          </DescriptionListGroup>
        )}
        {v.deprecated_in && (
          <DescriptionListGroup>
            <DescriptionListTerm>{strings.blocks.deprecatedIn}</DescriptionListTerm>
            <DescriptionListDescription>{v.deprecated_in}</DescriptionListDescription>
          </DescriptionListGroup>
        )}
        {v.removed_in && (
          <DescriptionListGroup>
            <DescriptionListTerm>{strings.blocks.removedIn}</DescriptionListTerm>
            <DescriptionListDescription>{v.removed_in}</DescriptionListDescription>
          </DescriptionListGroup>
        )}
      </DescriptionList>
    </div>
  );
}

function PartnersBlock({ value, headingLevel }: { value: unknown; headingLevel: BlockHeadingLevel }) {
  if (!Array.isArray(value) || value.length === 0) return null;
  return (
    <div>
      <Title headingLevel={headingLevel} size="md">
        {strings.blocks.partners}
      </Title>
      <List>
        {value.map((item, idx) => {
          const p = item as { category: string; name: string; url: string };
          return (
            <ListItem key={idx}>
              <Label isCompact variant="outline">
                {p.category}
              </Label>{' '}
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                {p.name} <ExternalLinkAltIcon />
              </a>
            </ListItem>
          );
        })}
      </List>
    </div>
  );
}

function XFieldsBlock({ entries, headingLevel }: { entries: [string, unknown][]; headingLevel: BlockHeadingLevel }) {
  if (entries.length === 0) return null;
  return (
    <div>
      <Title headingLevel={headingLevel} size="md">
        {strings.blocks.extraFields}
      </Title>
      <DescriptionList isCompact orientation={{ md: 'horizontal' }}>
        {entries.map(([key, val]) => (
          <DescriptionListGroup key={key}>
            <DescriptionListTerm>{key.slice(2)}</DescriptionListTerm>
            <DescriptionListDescription>
              {Array.isArray(val) ? val.join(', ') : String(val)}
            </DescriptionListDescription>
          </DescriptionListGroup>
        ))}
      </DescriptionList>
    </div>
  );
}

const blockRegistry: Record<string, BlockRenderer> = {
  tags: (v, h) => <TagsBlock value={v} headingLevel={h} />,
  links: (v, h) => <LinksBlock value={v} headingLevel={h} />,
  sku: (v, h) => <SkuBlock value={v} headingLevel={h} />,
  versions: (v, h) => <VersionsBlock value={v} headingLevel={h} />,
  partners: (v, h) => <PartnersBlock value={v} headingLevel={h} />,
};

/**
 * Renders every present optional block registered by field name, plus any x-* fields.
 * Absent blocks render nothing.
 */
export function OptionalBlocks({
  node,
  headingLevel = 'h3',
}: {
  node: Record<string, unknown>;
  headingLevel?: BlockHeadingLevel;
}) {
  const rendered: JSX.Element[] = [];

  for (const [field, renderer] of Object.entries(blockRegistry)) {
    if (node[field] !== undefined && node[field] !== null) {
      const el = renderer(node[field], headingLevel);
      if (el) rendered.push(<StackItem key={field}>{el}</StackItem>);
    }
  }

  const xEntries = Object.entries(node).filter(
    ([k, v]) => k.startsWith('x-') && v !== undefined && v !== null,
  );
  if (xEntries.length > 0) {
    rendered.push(
      <StackItem key="x-fields">
        <XFieldsBlock entries={xEntries} headingLevel={headingLevel} />
      </StackItem>,
    );
  }

  if (rendered.length === 0) return null;
  return <Stack hasGutter>{rendered}</Stack>;
}
