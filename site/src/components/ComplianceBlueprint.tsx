import { Content, Flex, FlexItem, Label, LabelGroup, Stack, StackItem, Title } from '@patternfly/react-core';
import { useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';

export interface BlueprintData {
  platform_capabilities: Array<{ id: string; name: string; products: string[] }>;
  addon_capabilities: Array<{ id: string; name: string; products: string[] }>;
  process_capabilities: Array<{ id: string; name: string }>;
  customer_responsibility?: string;
}

export function ComplianceBlueprint({
  blueprint,
  mode = 'full',
}: {
  blueprint?: BlueprintData;
  mode?: 'full' | 'companions';
}) {
  const navigate = useNavigate();
  const { buildHref } = useApp();

  if (!blueprint) return null;

  const hasPlatform = blueprint.platform_capabilities.length > 0;
  const hasAddons = blueprint.addon_capabilities.length > 0;
  const hasProcess = blueprint.process_capabilities.length > 0;
  const hasCustomer = Boolean(blueprint.customer_responsibility);

  if (!hasPlatform && !hasAddons && !hasProcess && !hasCustomer) return null;

  const bp = strings.complianceBlueprint;

  return (
    <div className="spk-callout" style={{ marginBlock: 'var(--pf-t--global--spacer--xs)' }}>
      <Stack hasGutter>
        <StackItem>
          <Title headingLevel="h4" size="md">
            {mode === 'companions' ? bp.companionsHeading : bp.heading}
          </Title>
          <Content>
            <p style={{ marginBottom: 0 }}>
              <small>{mode === 'companions' ? bp.companionsIntro : bp.intro}</small>
            </p>
          </Content>
        </StackItem>

        {hasPlatform && (
          <StackItem>
            <Flex
              alignItems={{ default: 'alignItemsCenter' }}
              spaceItems={{ default: 'spaceItemsSm' }}
              flexWrap={{ default: 'wrap' }}
            >
              <FlexItem>
                <strong>{bp.platformLayer}:</strong>
              </FlexItem>
              <FlexItem>
                <LabelGroup numLabels={10}>
                  {blueprint.platform_capabilities.map((c) => (
                    <Label
                      key={c.id}
                      isCompact
                      color="green"
                      onClick={() => navigate(buildHref(`/capability/${c.id}`))}
                    >
                      {c.name}
                      {c.products.length > 0 ? ` (${c.products.join(', ')})` : ''}
                    </Label>
                  ))}
                </LabelGroup>
              </FlexItem>
            </Flex>
          </StackItem>
        )}

        {hasAddons && (
          <StackItem>
            <Flex
              alignItems={{ default: 'alignItemsCenter' }}
              spaceItems={{ default: 'spaceItemsSm' }}
              flexWrap={{ default: 'wrap' }}
            >
              <FlexItem>
                <strong>{bp.addonLayer}:</strong>
              </FlexItem>
              <FlexItem>
                <LabelGroup numLabels={10}>
                  {blueprint.addon_capabilities.map((c) => (
                    <Label
                      key={c.id}
                      isCompact
                      color="orange"
                      variant="outline"
                      onClick={() => navigate(buildHref(`/capability/${c.id}`))}
                    >
                      {c.name}
                      {c.products.length > 0 ? ` (${c.products.join(', ')})` : ''}
                    </Label>
                  ))}
                </LabelGroup>
              </FlexItem>
            </Flex>
          </StackItem>
        )}

        {hasProcess && (
          <StackItem>
            <Flex
              alignItems={{ default: 'alignItemsCenter' }}
              spaceItems={{ default: 'spaceItemsSm' }}
              flexWrap={{ default: 'wrap' }}
            >
              <FlexItem>
                <strong>{bp.processLayer}:</strong>
              </FlexItem>
              <FlexItem>
                <LabelGroup numLabels={8}>
                  {blueprint.process_capabilities.map((c) => (
                    <Label
                      key={c.id}
                      isCompact
                      color="blue"
                      variant="outline"
                      onClick={() => navigate(buildHref(`/capability/${c.id}`))}
                    >
                      {c.name}
                    </Label>
                  ))}
                </LabelGroup>
              </FlexItem>
            </Flex>
          </StackItem>
        )}

        {hasCustomer && (
          <StackItem>
            <Content>
              <p style={{ marginBottom: 0 }}>
                <strong>{bp.customerLayer}:</strong> {blueprint.customer_responsibility}
              </p>
            </Content>
          </StackItem>
        )}
      </Stack>
    </div>
  );
}
