/* eslint-disable */
// Auto-generated from schemas/built/*.schema.json by scripts/generate-types.mjs.
// Do not edit manually.

// Source: schemas/built/capability-page.schema.json
export interface BuiltCapabilityPage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  name: string;
  concept: string;
  features: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    product: string;
    product_short: string;
    product_name: string;
    name: string;
    summary: string;
    stages: string[];
    maturity: string;
    since?: string;
    docs_ref?: string;
    docs?: string;
    docs_url: string;
    versions?: {
      ga_in?: string;
      deprecated_in?: string;
      removed_in?: string;
    };
    support?: string;
    sku?: {
      offerings?: string[];
      sku_ids?: string[];
      notes?: string;
    };
    product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
    product_summary?: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          ga_in?: string;
          deprecated_in?: string;
          removed_in?: string;
        }
      | {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        }
      | 'core-platform'
      | 'included-operator'
      | 'add-on-product'
      | 'partner-ecosystem'
      | undefined;
  }[];
  outcomes?: {
    risk: string;
    metric: string;
    effort: string;
    money: string;
  };
  hub_details: {
    id: string;
    name: string;
    coverage: 'full' | 'partial';
    coverage_note?: string;
    compliance_blueprint?: {
      hub_summary?: string;
      platform_capabilities: {
        id: string;
        name: string;
        products: string[];
        concept?: string;
        coverage_note?: string;
        features?: {
          id: string;
          name: string;
          summary: string;
          product_id: string;
          product_short: string;
          product_name: string;
          product_summary?: string;
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          maturity: string;
          docs_url: string;
          since?: string;
          support?: string;
        }[];
      }[];
      addon_capabilities: {
        id: string;
        name: string;
        products: string[];
        concept?: string;
        coverage_note?: string;
        features?: {
          id: string;
          name: string;
          summary: string;
          product_id: string;
          product_short: string;
          product_name: string;
          product_summary?: string;
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          maturity: string;
          docs_url: string;
          since?: string;
          support?: string;
        }[];
      }[];
      process_capabilities: {
        id: string;
        name: string;
        concept?: string;
        coverage_note?: string;
      }[];
      customer_responsibility?: string;
    };
    controls: {
      id: string;
      framework: string;
      framework_name: string;
      key: string;
      title: string;
      hub: string;
      relation: 'equal' | 'subset' | 'superset' | 'intersects';
      resolution: string;
      stub?: boolean;
    }[];
  }[];
  gaps: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name: string;
    statement: string;
    mitigation?: string;
    who_does_it: string;
    partners?: {
      category: string;
      name: string;
      url: string;
    }[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          category: string;
          name: string;
          url: string;
        }[]
      | undefined;
  }[];
  labs: {
    key: string;
    title: string;
    url: string;
    level: 'basic' | 'intermediate' | 'advanced';
    audiences?: string[];
    minutes?: number;
    lab_status: 'ready' | 'wip';
    summary?: string;
    products?: string[];
  }[];
  demos: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    title: string;
    capabilities: string[];
    audiences: string[];
    environment: {
      needs: string;
    };
    steps: {
      say: string;
      do: string;
      show: string;
      expect: string;
    }[];
    proof: string;
    lab?: string;
    lab_info?: {
      key: string;
      title: string;
      url: string;
      level: 'basic' | 'intermediate' | 'advanced';
      audiences?: string[];
      minutes?: number;
      lab_status: 'ready' | 'wip';
      summary?: string;
      products?: string[];
    };
    setup?: string[];
    if_it_fails?: string[];
    cleanup?: string[];
    evidence?: string;
    rehearsed?: string;
    minutes?: number;
    sources?: string[];
    is_demo: boolean;
    earliest_stage?: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          needs: string;
        }
      | {
          say: string;
          do: string;
          show: string;
          expect: string;
        }[]
      | {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
          products?: string[];
        }
      | undefined;
  }[];
  questions: {
    id: string;
    slug: string;
    track: string;
    text: string;
    products?: string[];
  }[];
  news: {
    id: string;
    title: string;
    date: string;
  }[];
  mitigates_details: {
    id: string;
    name: string;
    tactics: string[];
    url: string;
  }[];
  not_applicable?: {
    to: string;
    reason: string;
  }[];
  not_demonstrable?: string;
  sku?: {
    offerings?: string[];
    sku_ids?: string[];
    notes?: string;
  };
  delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
  solution_layers?: {
    process?: string;
    architecture?: string;
    platform?: string;
    products?: string;
    partners?: string;
  };
  /**
   * This interface was referenced by `BuiltCapabilityPage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        product: string;
        product_short: string;
        product_name: string;
        name: string;
        summary: string;
        stages: string[];
        maturity: string;
        since?: string;
        docs_ref?: string;
        docs?: string;
        docs_url: string;
        versions?: {
          ga_in?: string;
          deprecated_in?: string;
          removed_in?: string;
        };
        support?: string;
        sku?: {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        };
        product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
        product_summary?: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              ga_in?: string;
              deprecated_in?: string;
              removed_in?: string;
            }
          | {
              offerings?: string[];
              sku_ids?: string[];
              notes?: string;
            }
          | 'core-platform'
          | 'included-operator'
          | 'add-on-product'
          | 'partner-ecosystem'
          | undefined;
      }[]
    | {
        risk: string;
        metric: string;
        effort: string;
        money: string;
      }
    | {
        id: string;
        name: string;
        coverage: 'full' | 'partial';
        coverage_note?: string;
        compliance_blueprint?: {
          hub_summary?: string;
          platform_capabilities: {
            id: string;
            name: string;
            products: string[];
            concept?: string;
            coverage_note?: string;
            features?: {
              id: string;
              name: string;
              summary: string;
              product_id: string;
              product_short: string;
              product_name: string;
              product_summary?: string;
              product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
              maturity: string;
              docs_url: string;
              since?: string;
              support?: string;
            }[];
          }[];
          addon_capabilities: {
            id: string;
            name: string;
            products: string[];
            concept?: string;
            coverage_note?: string;
            features?: {
              id: string;
              name: string;
              summary: string;
              product_id: string;
              product_short: string;
              product_name: string;
              product_summary?: string;
              product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
              maturity: string;
              docs_url: string;
              since?: string;
              support?: string;
            }[];
          }[];
          process_capabilities: {
            id: string;
            name: string;
            concept?: string;
            coverage_note?: string;
          }[];
          customer_responsibility?: string;
        };
        controls: {
          id: string;
          framework: string;
          framework_name: string;
          key: string;
          title: string;
          hub: string;
          relation: 'equal' | 'subset' | 'superset' | 'intersects';
          resolution: string;
          stub?: boolean;
        }[];
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        name: string;
        statement: string;
        mitigation?: string;
        who_does_it: string;
        partners?: {
          category: string;
          name: string;
          url: string;
        }[];
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              category: string;
              name: string;
              url: string;
            }[]
          | undefined;
      }[]
    | {
        key: string;
        title: string;
        url: string;
        level: 'basic' | 'intermediate' | 'advanced';
        audiences?: string[];
        minutes?: number;
        lab_status: 'ready' | 'wip';
        summary?: string;
        products?: string[];
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        title: string;
        capabilities: string[];
        audiences: string[];
        environment: {
          needs: string;
        };
        steps: {
          say: string;
          do: string;
          show: string;
          expect: string;
        }[];
        proof: string;
        lab?: string;
        lab_info?: {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
          products?: string[];
        };
        setup?: string[];
        if_it_fails?: string[];
        cleanup?: string[];
        evidence?: string;
        rehearsed?: string;
        minutes?: number;
        sources?: string[];
        is_demo: boolean;
        earliest_stage?: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              needs: string;
            }
          | {
              say: string;
              do: string;
              show: string;
              expect: string;
            }[]
          | {
              key: string;
              title: string;
              url: string;
              level: 'basic' | 'intermediate' | 'advanced';
              audiences?: string[];
              minutes?: number;
              lab_status: 'ready' | 'wip';
              summary?: string;
              products?: string[];
            }
          | undefined;
      }[]
    | {
        id: string;
        slug: string;
        track: string;
        text: string;
        products?: string[];
      }[]
    | {
        id: string;
        title: string;
        date: string;
      }[]
    | {
        id: string;
        name: string;
        tactics: string[];
        url: string;
      }[]
    | {
        to: string;
        reason: string;
      }[]
    | {
        offerings?: string[];
        sku_ids?: string[];
        notes?: string;
      }
    | 'process'
    | 'architecture'
    | 'platform'
    | 'product'
    | 'hybrid'
    | {
        process?: string;
        architecture?: string;
        platform?: string;
        products?: string;
        partners?: string;
      }
    | undefined;
}

// Source: schemas/built/catalog.schema.json
export interface BuiltCatalog {
  vocab: {
    stages: {
      key: string;
      label: string;
      description: string;
    }[];
    maturity: {
      key: string;
      label: string;
      color: string;
      guidance: string;
    }[];
    resolution: {
      key: string;
      label: string;
      description: string;
    }[];
    intents: {
      key: string;
      label: string;
      description: string;
    }[];
    domains: {
      key: string;
      label: string;
      description: string;
    }[];
    tags: {
      key: string;
      label: string;
    }[];
    components: {
      key: string;
      label: string;
      kind: 'library' | 'kernel' | 'platform';
      purl?: string;
    }[];
    link_types: {
      key: string;
      label: string;
      icon: string;
    }[];
  };
  segments: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name: string;
    hint: string;
    classification?: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | undefined;
  }[];
  audiences: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name: string;
    group: 'executive' | 'manager' | 'practitioner';
    cares_about: string[];
    speak_in: string;
    avoid: string;
    first_demo_minutes?: number;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | 'executive'
      | 'manager'
      | 'practitioner'
      | undefined;
  }[];
  tracks: {
    id: string;
    name: string;
    quote: string;
    order: number;
    category?: 'see-and-prevent' | 'protect-and-isolate' | 'detect-and-govern' | 'sovereignty-resilience-ai';
    featured_for?: string[];
    question_count: number;
  }[];
  frameworks: {
    id: string;
    name: string;
    version: string;
    publisher: string;
    url: string;
    aliases: string[];
    scannable_by?: string[];
    scannable_note?: string;
    control_count: number;
  }[];
  regulations: {
    id: string;
    region: string;
    name: string;
    aliases?: string[];
    countries?: string[];
    segments: string[];
    resolution: string;
    kind?: string;
    summary?: string;
    enforcement_note?: string;
    in_force?: string;
    url: string;
  }[];
  topics: {
    id: string;
    name: string;
    summary: string;
  }[];
  hubs?: {
    id: string;
    name: string;
    summary: string;
    capabilities_count: number;
    regulations: {
      id: string;
      region: string;
      name: string;
      aliases?: string[];
    }[];
  }[];
  counts: {
    today: number;
    tracks: number;
    frameworks: number;
    glossary: number;
    resources: number;
  };
}

// Source: schemas/built/cve-page.schema.json
export interface BuiltCvePage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  name?: string;
  summary: string;
  component: string;
  component_label: string;
  component_kind: 'library' | 'kernel' | 'platform';
  affected_versions: string[];
  fixed_versions?: string[];
  severity?: 'critical' | 'important' | 'moderate' | 'low';
  known_exploited?: boolean;
  sources: string[];
  vex: {
    found: boolean;
    updated: string;
    url: string;
    matched_products: {
      name: string;
      cpe: string;
      version: string;
      status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
      fixed_versions: string[];
      advisories: string[];
      justification?: string;
      product_id?: string;
      product_short?: string;
    }[];
    other_products: {
      name: string;
      cpe: string;
      version: string;
      status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
      fixed_versions: string[];
      advisories: string[];
      justification?: string;
    }[];
  };
  demos: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    title: string;
    capabilities: string[];
    audiences: string[];
    environment: {
      needs: string;
    };
    steps: {
      say: string;
      do: string;
      show: string;
      expect: string;
    }[];
    proof: string;
    lab?: string;
    lab_info?: {
      key: string;
      title: string;
      url: string;
      level: 'basic' | 'intermediate' | 'advanced';
      audiences?: string[];
      minutes?: number;
      lab_status: 'ready' | 'wip';
      summary?: string;
      products?: string[];
    };
    setup?: string[];
    if_it_fails?: string[];
    cleanup?: string[];
    evidence?: string;
    rehearsed?: string;
    minutes?: number;
    sources?: string[];
    is_demo: boolean;
    earliest_stage?: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          needs: string;
        }
      | {
          say: string;
          do: string;
          show: string;
          expect: string;
        }[]
      | {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
          products?: string[];
        }
      | undefined;
  }[];
  news: {
    id: string;
    title: string;
    date: string;
  }[];
  /**
   * This interface was referenced by `BuiltCvePage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | 'library'
    | 'kernel'
    | 'platform'
    | 'critical'
    | 'important'
    | 'moderate'
    | 'low'
    | {
        found: boolean;
        updated: string;
        url: string;
        matched_products: {
          name: string;
          cpe: string;
          version: string;
          status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
          fixed_versions: string[];
          advisories: string[];
          justification?: string;
          product_id?: string;
          product_short?: string;
        }[];
        other_products: {
          name: string;
          cpe: string;
          version: string;
          status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
          fixed_versions: string[];
          advisories: string[];
          justification?: string;
        }[];
      }
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        title: string;
        capabilities: string[];
        audiences: string[];
        environment: {
          needs: string;
        };
        steps: {
          say: string;
          do: string;
          show: string;
          expect: string;
        }[];
        proof: string;
        lab?: string;
        lab_info?: {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
          products?: string[];
        };
        setup?: string[];
        if_it_fails?: string[];
        cleanup?: string[];
        evidence?: string;
        rehearsed?: string;
        minutes?: number;
        sources?: string[];
        is_demo: boolean;
        earliest_stage?: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              needs: string;
            }
          | {
              say: string;
              do: string;
              show: string;
              expect: string;
            }[]
          | {
              key: string;
              title: string;
              url: string;
              level: 'basic' | 'intermediate' | 'advanced';
              audiences?: string[];
              minutes?: number;
              lab_status: 'ready' | 'wip';
              summary?: string;
              products?: string[];
            }
          | undefined;
      }[]
    | {
        id: string;
        title: string;
        date: string;
      }[]
    | undefined;
}

// Source: schemas/built/demo-page.schema.json
export interface BuiltDemoPage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  title: string;
  capabilities: string[];
  audiences: string[];
  environment: {
    needs: string;
  };
  steps: {
    say: string;
    do: string;
    show: string;
    expect: string;
  }[];
  proof: string;
  lab?: string;
  lab_info?: {
    key: string;
    title: string;
    url: string;
    level: 'basic' | 'intermediate' | 'advanced';
    audiences?: string[];
    minutes?: number;
    lab_status: 'ready' | 'wip';
    summary?: string;
    products?: string[];
  };
  setup?: string[];
  if_it_fails?: string[];
  cleanup?: string[];
  evidence?: string;
  rehearsed?: string;
  minutes?: number;
  sources?: string[];
  is_demo: boolean;
  earliest_stage?: string;
  /**
   * This interface was referenced by `BuiltDemoPage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | {
        needs: string;
      }
    | {
        say: string;
        do: string;
        show: string;
        expect: string;
      }[]
    | {
        key: string;
        title: string;
        url: string;
        level: 'basic' | 'intermediate' | 'advanced';
        audiences?: string[];
        minutes?: number;
        lab_status: 'ready' | 'wip';
        summary?: string;
        products?: string[];
      }
    | undefined;
}

// Source: schemas/built/flashcards.schema.json
export interface BuiltFlashcards {
  cards: {
    id: string;
    deck: 'fundamentals' | 'compliance' | 'scenario' | 'glossary' | 'objection' | 'question' | 'limit';
    prompt: string;
    answer: string;
    analogy?: string;
    talk_track?: string;
    hint?: string;
    track_id?: string;
    track_name?: string;
    difficulty?: 'basic' | 'intermediate' | 'advanced';
    layers?: string[];
    route: string;
  }[];
}

// Source: schemas/built/framework-page.schema.json
export interface BuiltFrameworkPage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  name: string;
  version: string;
  publisher: string;
  url: string;
  aliases: string[];
  scannable_by?: string[];
  scannable_note?: string;
  license_note?: string;
  auditor_guidance?: {
    scope_and_isolation: string;
    what_auditors_ask: string[];
    dont_say_this: string[];
    evidence_artifacts: string[];
  };
  hub_data?: {
    [k: string]: {
      other_controls: {
        id: string;
        framework: string;
        framework_name: string;
        key: string;
        title: string;
        hub: string;
        relation: 'equal' | 'subset' | 'superset' | 'intersects';
        resolution: string;
        stub?: boolean;
      }[];
      regulations: {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        region: string;
        name: string;
        aliases?: string[];
        countries?: string[];
        segments: string[];
        hubs: string[];
        resolution: string;
        kind?: string;
        summary?: string;
        enforcement_note?: string;
        in_force?: string;
        url: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | undefined;
      }[];
      capabilities: {
        id: string;
        name: string;
        coverage: 'full' | 'partial';
        coverage_note?: string;
      }[];
      compliance_blueprint?: {
        hub_summary?: string;
        platform_capabilities: {
          id: string;
          name: string;
          products: string[];
          concept?: string;
          coverage_note?: string;
          features?: {
            id: string;
            name: string;
            summary: string;
            product_id: string;
            product_short: string;
            product_name: string;
            product_summary?: string;
            product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
            maturity: string;
            docs_url: string;
            since?: string;
            support?: string;
          }[];
        }[];
        addon_capabilities: {
          id: string;
          name: string;
          products: string[];
          concept?: string;
          coverage_note?: string;
          features?: {
            id: string;
            name: string;
            summary: string;
            product_id: string;
            product_short: string;
            product_name: string;
            product_summary?: string;
            product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
            maturity: string;
            docs_url: string;
            since?: string;
            support?: string;
          }[];
        }[];
        process_capabilities: {
          id: string;
          name: string;
          concept?: string;
          coverage_note?: string;
        }[];
        customer_responsibility?: string;
      };
      questions: {
        id: string;
        slug: string;
        track: string;
        text: string;
        products?: string[];
      }[];
      hub_summary?: string;
    };
  };
  controls: {
    id: string;
    key: string;
    title: string;
    hub: string;
    hub_name: string;
    relation: 'equal' | 'subset' | 'superset' | 'intersects';
    resolution: string;
    resolution_note?: string;
    stub?: boolean;
    other_controls: {
      id: string;
      framework: string;
      framework_name: string;
      key: string;
      title: string;
      hub: string;
      relation: 'equal' | 'subset' | 'superset' | 'intersects';
      resolution: string;
      stub?: boolean;
    }[];
    regulations: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      region: string;
      name: string;
      aliases?: string[];
      countries?: string[];
      segments: string[];
      hubs: string[];
      resolution: string;
      kind?: string;
      summary?: string;
      enforcement_note?: string;
      in_force?: string;
      url: string;
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | undefined;
    }[];
    rules: {
      name: string;
      title: string;
      severity: string;
      manual: boolean;
      remediation: boolean;
      profiles: string[];
      manual_resolution?: {
        resolution: string;
        capability?: string;
        note: string;
      };
    }[];
    capabilities: {
      id: string;
      name: string;
      coverage: 'full' | 'partial';
      coverage_note?: string;
    }[];
    compliance_blueprint?: {
      hub_summary?: string;
      platform_capabilities: {
        id: string;
        name: string;
        products: string[];
        concept?: string;
        coverage_note?: string;
        features?: {
          id: string;
          name: string;
          summary: string;
          product_id: string;
          product_short: string;
          product_name: string;
          product_summary?: string;
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          maturity: string;
          docs_url: string;
          since?: string;
          support?: string;
        }[];
      }[];
      addon_capabilities: {
        id: string;
        name: string;
        products: string[];
        concept?: string;
        coverage_note?: string;
        features?: {
          id: string;
          name: string;
          summary: string;
          product_id: string;
          product_short: string;
          product_name: string;
          product_summary?: string;
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          maturity: string;
          docs_url: string;
          since?: string;
          support?: string;
        }[];
      }[];
      process_capabilities: {
        id: string;
        name: string;
        concept?: string;
        coverage_note?: string;
      }[];
      customer_responsibility?: string;
    };
    questions: {
      id: string;
      slug: string;
      track: string;
      text: string;
      products?: string[];
    }[];
  }[];
  trust_tier?: 'tier1_source_verified' | 'tier2_external_reference';
  trust_note?: string;
  evidence?: {
    subject?: string;
    claim: string;
    doc: string;
    page?: number;
    quote: string;
  }[];
  /**
   * This interface was referenced by `BuiltFrameworkPage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | {
        scope_and_isolation: string;
        what_auditors_ask: string[];
        dont_say_this: string[];
        evidence_artifacts: string[];
      }
    | {
        [k: string]: {
          other_controls: {
            id: string;
            framework: string;
            framework_name: string;
            key: string;
            title: string;
            hub: string;
            relation: 'equal' | 'subset' | 'superset' | 'intersects';
            resolution: string;
            stub?: boolean;
          }[];
          regulations: {
            id: string;
            file: string;
            owner: string;
            status: 'draft' | 'reviewed';
            reviewed?: string;
            stale?: boolean;
            tags?: string[];
            links?: {
              type: string;
              title: string;
              url: string;
            }[];
            region: string;
            name: string;
            aliases?: string[];
            countries?: string[];
            segments: string[];
            hubs: string[];
            resolution: string;
            kind?: string;
            summary?: string;
            enforcement_note?: string;
            in_force?: string;
            url: string;
            /**
             * This interface was referenced by `undefined`'s JSON-Schema definition
             * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
             */
            [k: string]:
              | string
              | number
              | boolean
              | (string | number | boolean)[]
              | 'draft'
              | 'reviewed'
              | string[]
              | {
                  type: string;
                  title: string;
                  url: string;
                }[]
              | undefined;
          }[];
          capabilities: {
            id: string;
            name: string;
            coverage: 'full' | 'partial';
            coverage_note?: string;
          }[];
          compliance_blueprint?: {
            hub_summary?: string;
            platform_capabilities: {
              id: string;
              name: string;
              products: string[];
              concept?: string;
              coverage_note?: string;
              features?: {
                id: string;
                name: string;
                summary: string;
                product_id: string;
                product_short: string;
                product_name: string;
                product_summary?: string;
                product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
                maturity: string;
                docs_url: string;
                since?: string;
                support?: string;
              }[];
            }[];
            addon_capabilities: {
              id: string;
              name: string;
              products: string[];
              concept?: string;
              coverage_note?: string;
              features?: {
                id: string;
                name: string;
                summary: string;
                product_id: string;
                product_short: string;
                product_name: string;
                product_summary?: string;
                product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
                maturity: string;
                docs_url: string;
                since?: string;
                support?: string;
              }[];
            }[];
            process_capabilities: {
              id: string;
              name: string;
              concept?: string;
              coverage_note?: string;
            }[];
            customer_responsibility?: string;
          };
          questions: {
            id: string;
            slug: string;
            track: string;
            text: string;
            products?: string[];
          }[];
          hub_summary?: string;
        };
      }
    | {
        id: string;
        key: string;
        title: string;
        hub: string;
        hub_name: string;
        relation: 'equal' | 'subset' | 'superset' | 'intersects';
        resolution: string;
        resolution_note?: string;
        stub?: boolean;
        other_controls: {
          id: string;
          framework: string;
          framework_name: string;
          key: string;
          title: string;
          hub: string;
          relation: 'equal' | 'subset' | 'superset' | 'intersects';
          resolution: string;
          stub?: boolean;
        }[];
        regulations: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          region: string;
          name: string;
          aliases?: string[];
          countries?: string[];
          segments: string[];
          hubs: string[];
          resolution: string;
          kind?: string;
          summary?: string;
          enforcement_note?: string;
          in_force?: string;
          url: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | undefined;
        }[];
        rules: {
          name: string;
          title: string;
          severity: string;
          manual: boolean;
          remediation: boolean;
          profiles: string[];
          manual_resolution?: {
            resolution: string;
            capability?: string;
            note: string;
          };
        }[];
        capabilities: {
          id: string;
          name: string;
          coverage: 'full' | 'partial';
          coverage_note?: string;
        }[];
        compliance_blueprint?: {
          hub_summary?: string;
          platform_capabilities: {
            id: string;
            name: string;
            products: string[];
            concept?: string;
            coverage_note?: string;
            features?: {
              id: string;
              name: string;
              summary: string;
              product_id: string;
              product_short: string;
              product_name: string;
              product_summary?: string;
              product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
              maturity: string;
              docs_url: string;
              since?: string;
              support?: string;
            }[];
          }[];
          addon_capabilities: {
            id: string;
            name: string;
            products: string[];
            concept?: string;
            coverage_note?: string;
            features?: {
              id: string;
              name: string;
              summary: string;
              product_id: string;
              product_short: string;
              product_name: string;
              product_summary?: string;
              product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
              maturity: string;
              docs_url: string;
              since?: string;
              support?: string;
            }[];
          }[];
          process_capabilities: {
            id: string;
            name: string;
            concept?: string;
            coverage_note?: string;
          }[];
          customer_responsibility?: string;
        };
        questions: {
          id: string;
          slug: string;
          track: string;
          text: string;
          products?: string[];
        }[];
      }[]
    | 'tier1_source_verified'
    | 'tier2_external_reference'
    | {
        subject?: string;
        claim: string;
        doc: string;
        page?: number;
        quote: string;
      }[]
    | undefined;
}

// Source: schemas/built/glossary-page.schema.json
export interface BuiltGlossary {
  terms: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    term: string;
    aliases?: string[];
    definition: string;
    analogy?: string;
    category?: 'fundamentals' | 'platform' | 'compliance' | 'architecture';
    see_also?: string[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | 'fundamentals'
      | 'platform'
      | 'compliance'
      | 'architecture'
      | undefined;
  }[];
}

// Source: schemas/built/graph.schema.json
export interface BuiltGraph {
  meta: {
    schema_version: string;
    built: string;
    commit: string;
    repo_url: string;
    branch: string;
  };
  vocab: {
    stages: unknown[];
    maturity: unknown[];
    resolution: unknown[];
    intents: unknown[];
    domains: unknown[];
    tags: unknown[];
    components: unknown[];
    link_types: unknown[];
  };
  segments: {};
  audiences: {};
  products: {};
  features: {};
  labs: {};
  hubs: {};
  frameworks: {};
  controls: {};
  regulations: {};
  capabilities: {};
  gaps: {};
  demos: {};
  manual_rules: {};
  tracks: {};
  questions: {};
  topics: {};
  terms: {};
  resources: {};
  cves: {};
  news: {};
  rules: {};
  techniques: {};
  vex: {};
}

// Source: schemas/built/labs-page.schema.json
export interface BuiltLabs {
  labs: {
    key: string;
    title: string;
    url: string;
    level: 'basic' | 'intermediate' | 'advanced';
    audiences?: string[];
    minutes?: number;
    lab_status: 'ready' | 'wip';
    summary?: string;
    products?: string[];
    goal?: string;
    analogy?: string;
    steps?: {
      title: string;
      why: string;
      command?: string;
      expect: string;
    }[];
  }[];
}

// Source: schemas/built/markdown-page.schema.json
export interface BuiltMarkdownPage {
  title: string;
  file: string;
  markdown: string;
}

// Source: schemas/built/meta.schema.json
export interface BuiltMeta {
  schema_version: string;
  built: string;
  commit: string;
  repo_url: string;
  branch: string;
  counts: {
    [k: string]: number;
  };
  data_size_bytes: number;
}

// Source: schemas/built/news-page.schema.json
export interface BuiltNewsPage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  title: string;
  date: string;
  shelf_life_days: number;
  heat: 'high' | 'medium' | 'low';
  what_happened: string;
  why_customers_care: string;
  they_will_ask: (
    | string
    | {
        ask: string;
        answer: string;
      }
  )[];
  talk_track_30s: string;
  sources: string[];
  topics?: string[];
  cves?: string[];
  segments?: string[];
  audiences?: {
    [k: string]: string;
  };
  questions: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    slug: string;
    track: string;
    text: string;
    answer: string;
    capabilities: string[];
    capability_details: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      name: string;
      concept: string;
      features: string[];
      hubs?: {
        hub: string;
        coverage: 'full' | 'partial';
        coverage_note?: string;
      }[];
      outcomes?: {
        risk: string;
        metric: string;
        effort: string;
        money: string;
      };
      gaps?: string[];
      mitigates?: string[];
      labs?: string[];
      not_applicable?: {
        to: string;
        reason: string;
      }[];
      not_demonstrable?: string;
      sku?: {
        offerings?: string[];
        sku_ids?: string[];
        notes?: string;
      };
      delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
      solution_layers?: {
        process?: string;
        architecture?: string;
        platform?: string;
        products?: string;
        partners?: string;
      };
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            hub: string;
            coverage: 'full' | 'partial';
            coverage_note?: string;
          }[]
        | {
            risk: string;
            metric: string;
            effort: string;
            money: string;
          }
        | {
            to: string;
            reason: string;
          }[]
        | {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          }
        | 'process'
        | 'architecture'
        | 'platform'
        | 'product'
        | 'hybrid'
        | {
            process?: string;
            architecture?: string;
            platform?: string;
            products?: string;
            partners?: string;
          }
        | undefined;
    }[];
    intent: string;
    why_they_ask?: string;
    say_it_like_this?: string;
    variants?: string[];
    difficulty?: 'basic' | 'intermediate' | 'advanced';
    audiences?: {
      [k: string]: string;
    };
    demo?: string;
    segments?: string[];
    segment_notes?: {
      [k: string]: string;
    };
    features: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      product: string;
      product_short: string;
      product_name: string;
      name: string;
      summary: string;
      stages: string[];
      maturity: string;
      since?: string;
      docs_ref?: string;
      docs?: string;
      docs_url: string;
      versions?: {
        ga_in?: string;
        deprecated_in?: string;
        removed_in?: string;
      };
      support?: string;
      sku?: {
        offerings?: string[];
        sku_ids?: string[];
        notes?: string;
      };
      product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
      product_summary?: string;
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            ga_in?: string;
            deprecated_in?: string;
            removed_in?: string;
          }
        | {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          }
        | 'core-platform'
        | 'included-operator'
        | 'add-on-product'
        | 'partner-ecosystem'
        | undefined;
    }[];
    stages: string[];
    controls: {
      id: string;
      framework: string;
      framework_name: string;
      key: string;
      title: string;
      hub: string;
      relation: 'equal' | 'subset' | 'superset' | 'intersects';
      resolution: string;
      stub?: boolean;
    }[];
    demos: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      title: string;
      capabilities: string[];
      audiences: string[];
      environment: {
        needs: string;
      };
      steps: {
        say: string;
        do: string;
        show: string;
        expect: string;
      }[];
      proof: string;
      lab?: string;
      lab_info?: {
        key: string;
        title: string;
        url: string;
        level: 'basic' | 'intermediate' | 'advanced';
        audiences?: string[];
        minutes?: number;
        lab_status: 'ready' | 'wip';
        summary?: string;
        products?: string[];
      };
      setup?: string[];
      if_it_fails?: string[];
      cleanup?: string[];
      evidence?: string;
      rehearsed?: string;
      minutes?: number;
      sources?: string[];
      is_demo: boolean;
      earliest_stage?: string;
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            needs: string;
          }
        | {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[]
        | {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          }
        | undefined;
    }[];
    labs: {
      key: string;
      title: string;
      url: string;
      level: 'basic' | 'intermediate' | 'advanced';
      audiences?: string[];
      minutes?: number;
      lab_status: 'ready' | 'wip';
      summary?: string;
    }[];
    gaps: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      name: string;
      statement: string;
      mitigation?: string;
      who_does_it: string;
      partners?: {
        category: string;
        name: string;
        url: string;
      }[];
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            category: string;
            name: string;
            url: string;
          }[]
        | undefined;
    }[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          concept: string;
          features: string[];
          hubs?: {
            hub: string;
            coverage: 'full' | 'partial';
            coverage_note?: string;
          }[];
          outcomes?: {
            risk: string;
            metric: string;
            effort: string;
            money: string;
          };
          gaps?: string[];
          mitigates?: string[];
          labs?: string[];
          not_applicable?: {
            to: string;
            reason: string;
          }[];
          not_demonstrable?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
          solution_layers?: {
            process?: string;
            architecture?: string;
            platform?: string;
            products?: string;
            partners?: string;
          };
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                hub: string;
                coverage: 'full' | 'partial';
                coverage_note?: string;
              }[]
            | {
                risk: string;
                metric: string;
                effort: string;
                money: string;
              }
            | {
                to: string;
                reason: string;
              }[]
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'process'
            | 'architecture'
            | 'platform'
            | 'product'
            | 'hybrid'
            | {
                process?: string;
                architecture?: string;
                platform?: string;
                products?: string;
                partners?: string;
              }
            | undefined;
        }[]
      | 'basic'
      | 'intermediate'
      | 'advanced'
      | {
          [k: string]: string;
        }
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          product: string;
          product_short: string;
          product_name: string;
          name: string;
          summary: string;
          stages: string[];
          maturity: string;
          since?: string;
          docs_ref?: string;
          docs?: string;
          docs_url: string;
          versions?: {
            ga_in?: string;
            deprecated_in?: string;
            removed_in?: string;
          };
          support?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          product_summary?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                ga_in?: string;
                deprecated_in?: string;
                removed_in?: string;
              }
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'core-platform'
            | 'included-operator'
            | 'add-on-product'
            | 'partner-ecosystem'
            | undefined;
        }[]
      | {
          id: string;
          framework: string;
          framework_name: string;
          key: string;
          title: string;
          hub: string;
          relation: 'equal' | 'subset' | 'superset' | 'intersects';
          resolution: string;
          stub?: boolean;
        }[]
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          title: string;
          capabilities: string[];
          audiences: string[];
          environment: {
            needs: string;
          };
          steps: {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[];
          proof: string;
          lab?: string;
          lab_info?: {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          };
          setup?: string[];
          if_it_fails?: string[];
          cleanup?: string[];
          evidence?: string;
          rehearsed?: string;
          minutes?: number;
          sources?: string[];
          is_demo: boolean;
          earliest_stage?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                needs: string;
              }
            | {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[]
            | {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              }
            | undefined;
        }[]
      | {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
        }[]
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          statement: string;
          mitigation?: string;
          who_does_it: string;
          partners?: {
            category: string;
            name: string;
            url: string;
          }[];
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                category: string;
                name: string;
                url: string;
              }[]
            | undefined;
        }[]
      | undefined;
  }[];
  capabilities: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name: string;
    concept: string;
    features: string[];
    hubs?: {
      hub: string;
      coverage: 'full' | 'partial';
      coverage_note?: string;
    }[];
    outcomes?: {
      risk: string;
      metric: string;
      effort: string;
      money: string;
    };
    gaps?: string[];
    mitigates?: string[];
    labs?: string[];
    not_applicable?: {
      to: string;
      reason: string;
    }[];
    not_demonstrable?: string;
    sku?: {
      offerings?: string[];
      sku_ids?: string[];
      notes?: string;
    };
    delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
    solution_layers?: {
      process?: string;
      architecture?: string;
      platform?: string;
      products?: string;
      partners?: string;
    };
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          hub: string;
          coverage: 'full' | 'partial';
          coverage_note?: string;
        }[]
      | {
          risk: string;
          metric: string;
          effort: string;
          money: string;
        }
      | {
          to: string;
          reason: string;
        }[]
      | {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        }
      | 'process'
      | 'architecture'
      | 'platform'
      | 'product'
      | 'hybrid'
      | {
          process?: string;
          architecture?: string;
          platform?: string;
          products?: string;
          partners?: string;
        }
      | undefined;
  }[];
  cve_cards: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name?: string;
    summary: string;
    component: string;
    component_label: string;
    component_kind: 'library' | 'kernel' | 'platform';
    affected_versions: string[];
    fixed_versions?: string[];
    severity?: 'critical' | 'important' | 'moderate' | 'low';
    known_exploited?: boolean;
    sources: string[];
    vex: {
      found: boolean;
      updated: string;
      url: string;
      matched_products: {
        name: string;
        cpe: string;
        version: string;
        status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
        fixed_versions: string[];
        advisories: string[];
        justification?: string;
        product_id?: string;
        product_short?: string;
      }[];
      other_products: {
        name: string;
        cpe: string;
        version: string;
        status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
        fixed_versions: string[];
        advisories: string[];
        justification?: string;
      }[];
    };
    demos: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      title: string;
      capabilities: string[];
      audiences: string[];
      environment: {
        needs: string;
      };
      steps: {
        say: string;
        do: string;
        show: string;
        expect: string;
      }[];
      proof: string;
      lab?: string;
      lab_info?: {
        key: string;
        title: string;
        url: string;
        level: 'basic' | 'intermediate' | 'advanced';
        audiences?: string[];
        minutes?: number;
        lab_status: 'ready' | 'wip';
        summary?: string;
        products?: string[];
      };
      setup?: string[];
      if_it_fails?: string[];
      cleanup?: string[];
      evidence?: string;
      rehearsed?: string;
      minutes?: number;
      sources?: string[];
      is_demo: boolean;
      earliest_stage?: string;
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            needs: string;
          }
        | {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[]
        | {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          }
        | undefined;
    }[];
    news: {
      id: string;
      title: string;
      date: string;
    }[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | 'library'
      | 'kernel'
      | 'platform'
      | 'critical'
      | 'important'
      | 'moderate'
      | 'low'
      | {
          found: boolean;
          updated: string;
          url: string;
          matched_products: {
            name: string;
            cpe: string;
            version: string;
            status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
            fixed_versions: string[];
            advisories: string[];
            justification?: string;
            product_id?: string;
            product_short?: string;
          }[];
          other_products: {
            name: string;
            cpe: string;
            version: string;
            status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
            fixed_versions: string[];
            advisories: string[];
            justification?: string;
          }[];
        }
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          title: string;
          capabilities: string[];
          audiences: string[];
          environment: {
            needs: string;
          };
          steps: {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[];
          proof: string;
          lab?: string;
          lab_info?: {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          };
          setup?: string[];
          if_it_fails?: string[];
          cleanup?: string[];
          evidence?: string;
          rehearsed?: string;
          minutes?: number;
          sources?: string[];
          is_demo: boolean;
          earliest_stage?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                needs: string;
              }
            | {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[]
            | {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              }
            | undefined;
        }[]
      | {
          id: string;
          title: string;
          date: string;
        }[]
      | undefined;
  }[];
  demos: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    title: string;
    capabilities: string[];
    audiences: string[];
    environment: {
      needs: string;
    };
    steps: {
      say: string;
      do: string;
      show: string;
      expect: string;
    }[];
    proof: string;
    lab?: string;
    lab_info?: {
      key: string;
      title: string;
      url: string;
      level: 'basic' | 'intermediate' | 'advanced';
      audiences?: string[];
      minutes?: number;
      lab_status: 'ready' | 'wip';
      summary?: string;
      products?: string[];
    };
    setup?: string[];
    if_it_fails?: string[];
    cleanup?: string[];
    evidence?: string;
    rehearsed?: string;
    minutes?: number;
    sources?: string[];
    is_demo: boolean;
    earliest_stage?: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          needs: string;
        }
      | {
          say: string;
          do: string;
          show: string;
          expect: string;
        }[]
      | {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
          products?: string[];
        }
      | undefined;
  }[];
  controls: {
    id: string;
    framework: string;
    framework_name: string;
    key: string;
    title: string;
    hub: string;
    relation: 'equal' | 'subset' | 'superset' | 'intersects';
    resolution: string;
    stub?: boolean;
  }[];
  features?: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    product: string;
    product_short: string;
    product_name: string;
    name: string;
    summary: string;
    stages: string[];
    maturity: string;
    since?: string;
    docs_ref?: string;
    docs?: string;
    docs_url: string;
    versions?: {
      ga_in?: string;
      deprecated_in?: string;
      removed_in?: string;
    };
    support?: string;
    sku?: {
      offerings?: string[];
      sku_ids?: string[];
      notes?: string;
    };
    product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
    product_summary?: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          ga_in?: string;
          deprecated_in?: string;
          removed_in?: string;
        }
      | {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        }
      | 'core-platform'
      | 'included-operator'
      | 'add-on-product'
      | 'partner-ecosystem'
      | undefined;
  }[];
  capability_products?: {
    [k: string]: string[];
  };
  /**
   * This interface was referenced by `BuiltNewsPage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | 'high'
    | 'medium'
    | 'low'
    | (
        | string
        | {
            ask: string;
            answer: string;
          }
      )[]
    | {
        [k: string]: string;
      }
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        slug: string;
        track: string;
        text: string;
        answer: string;
        capabilities: string[];
        capability_details: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          concept: string;
          features: string[];
          hubs?: {
            hub: string;
            coverage: 'full' | 'partial';
            coverage_note?: string;
          }[];
          outcomes?: {
            risk: string;
            metric: string;
            effort: string;
            money: string;
          };
          gaps?: string[];
          mitigates?: string[];
          labs?: string[];
          not_applicable?: {
            to: string;
            reason: string;
          }[];
          not_demonstrable?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
          solution_layers?: {
            process?: string;
            architecture?: string;
            platform?: string;
            products?: string;
            partners?: string;
          };
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                hub: string;
                coverage: 'full' | 'partial';
                coverage_note?: string;
              }[]
            | {
                risk: string;
                metric: string;
                effort: string;
                money: string;
              }
            | {
                to: string;
                reason: string;
              }[]
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'process'
            | 'architecture'
            | 'platform'
            | 'product'
            | 'hybrid'
            | {
                process?: string;
                architecture?: string;
                platform?: string;
                products?: string;
                partners?: string;
              }
            | undefined;
        }[];
        intent: string;
        why_they_ask?: string;
        say_it_like_this?: string;
        variants?: string[];
        difficulty?: 'basic' | 'intermediate' | 'advanced';
        audiences?: {
          [k: string]: string;
        };
        demo?: string;
        segments?: string[];
        segment_notes?: {
          [k: string]: string;
        };
        features: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          product: string;
          product_short: string;
          product_name: string;
          name: string;
          summary: string;
          stages: string[];
          maturity: string;
          since?: string;
          docs_ref?: string;
          docs?: string;
          docs_url: string;
          versions?: {
            ga_in?: string;
            deprecated_in?: string;
            removed_in?: string;
          };
          support?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          product_summary?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                ga_in?: string;
                deprecated_in?: string;
                removed_in?: string;
              }
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'core-platform'
            | 'included-operator'
            | 'add-on-product'
            | 'partner-ecosystem'
            | undefined;
        }[];
        stages: string[];
        controls: {
          id: string;
          framework: string;
          framework_name: string;
          key: string;
          title: string;
          hub: string;
          relation: 'equal' | 'subset' | 'superset' | 'intersects';
          resolution: string;
          stub?: boolean;
        }[];
        demos: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          title: string;
          capabilities: string[];
          audiences: string[];
          environment: {
            needs: string;
          };
          steps: {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[];
          proof: string;
          lab?: string;
          lab_info?: {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          };
          setup?: string[];
          if_it_fails?: string[];
          cleanup?: string[];
          evidence?: string;
          rehearsed?: string;
          minutes?: number;
          sources?: string[];
          is_demo: boolean;
          earliest_stage?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                needs: string;
              }
            | {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[]
            | {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              }
            | undefined;
        }[];
        labs: {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
        }[];
        gaps: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          statement: string;
          mitigation?: string;
          who_does_it: string;
          partners?: {
            category: string;
            name: string;
            url: string;
          }[];
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                category: string;
                name: string;
                url: string;
              }[]
            | undefined;
        }[];
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              name: string;
              concept: string;
              features: string[];
              hubs?: {
                hub: string;
                coverage: 'full' | 'partial';
                coverage_note?: string;
              }[];
              outcomes?: {
                risk: string;
                metric: string;
                effort: string;
                money: string;
              };
              gaps?: string[];
              mitigates?: string[];
              labs?: string[];
              not_applicable?: {
                to: string;
                reason: string;
              }[];
              not_demonstrable?: string;
              sku?: {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              };
              delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
              solution_layers?: {
                process?: string;
                architecture?: string;
                platform?: string;
                products?: string;
                partners?: string;
              };
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    hub: string;
                    coverage: 'full' | 'partial';
                    coverage_note?: string;
                  }[]
                | {
                    risk: string;
                    metric: string;
                    effort: string;
                    money: string;
                  }
                | {
                    to: string;
                    reason: string;
                  }[]
                | {
                    offerings?: string[];
                    sku_ids?: string[];
                    notes?: string;
                  }
                | 'process'
                | 'architecture'
                | 'platform'
                | 'product'
                | 'hybrid'
                | {
                    process?: string;
                    architecture?: string;
                    platform?: string;
                    products?: string;
                    partners?: string;
                  }
                | undefined;
            }[]
          | 'basic'
          | 'intermediate'
          | 'advanced'
          | {
              [k: string]: string;
            }
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              product: string;
              product_short: string;
              product_name: string;
              name: string;
              summary: string;
              stages: string[];
              maturity: string;
              since?: string;
              docs_ref?: string;
              docs?: string;
              docs_url: string;
              versions?: {
                ga_in?: string;
                deprecated_in?: string;
                removed_in?: string;
              };
              support?: string;
              sku?: {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              };
              product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
              product_summary?: string;
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    ga_in?: string;
                    deprecated_in?: string;
                    removed_in?: string;
                  }
                | {
                    offerings?: string[];
                    sku_ids?: string[];
                    notes?: string;
                  }
                | 'core-platform'
                | 'included-operator'
                | 'add-on-product'
                | 'partner-ecosystem'
                | undefined;
            }[]
          | {
              id: string;
              framework: string;
              framework_name: string;
              key: string;
              title: string;
              hub: string;
              relation: 'equal' | 'subset' | 'superset' | 'intersects';
              resolution: string;
              stub?: boolean;
            }[]
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              title: string;
              capabilities: string[];
              audiences: string[];
              environment: {
                needs: string;
              };
              steps: {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[];
              proof: string;
              lab?: string;
              lab_info?: {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              };
              setup?: string[];
              if_it_fails?: string[];
              cleanup?: string[];
              evidence?: string;
              rehearsed?: string;
              minutes?: number;
              sources?: string[];
              is_demo: boolean;
              earliest_stage?: string;
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    needs: string;
                  }
                | {
                    say: string;
                    do: string;
                    show: string;
                    expect: string;
                  }[]
                | {
                    key: string;
                    title: string;
                    url: string;
                    level: 'basic' | 'intermediate' | 'advanced';
                    audiences?: string[];
                    minutes?: number;
                    lab_status: 'ready' | 'wip';
                    summary?: string;
                    products?: string[];
                  }
                | undefined;
            }[]
          | {
              key: string;
              title: string;
              url: string;
              level: 'basic' | 'intermediate' | 'advanced';
              audiences?: string[];
              minutes?: number;
              lab_status: 'ready' | 'wip';
              summary?: string;
            }[]
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              name: string;
              statement: string;
              mitigation?: string;
              who_does_it: string;
              partners?: {
                category: string;
                name: string;
                url: string;
              }[];
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    category: string;
                    name: string;
                    url: string;
                  }[]
                | undefined;
            }[]
          | undefined;
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        name: string;
        concept: string;
        features: string[];
        hubs?: {
          hub: string;
          coverage: 'full' | 'partial';
          coverage_note?: string;
        }[];
        outcomes?: {
          risk: string;
          metric: string;
          effort: string;
          money: string;
        };
        gaps?: string[];
        mitigates?: string[];
        labs?: string[];
        not_applicable?: {
          to: string;
          reason: string;
        }[];
        not_demonstrable?: string;
        sku?: {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        };
        delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
        solution_layers?: {
          process?: string;
          architecture?: string;
          platform?: string;
          products?: string;
          partners?: string;
        };
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              hub: string;
              coverage: 'full' | 'partial';
              coverage_note?: string;
            }[]
          | {
              risk: string;
              metric: string;
              effort: string;
              money: string;
            }
          | {
              to: string;
              reason: string;
            }[]
          | {
              offerings?: string[];
              sku_ids?: string[];
              notes?: string;
            }
          | 'process'
          | 'architecture'
          | 'platform'
          | 'product'
          | 'hybrid'
          | {
              process?: string;
              architecture?: string;
              platform?: string;
              products?: string;
              partners?: string;
            }
          | undefined;
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        name?: string;
        summary: string;
        component: string;
        component_label: string;
        component_kind: 'library' | 'kernel' | 'platform';
        affected_versions: string[];
        fixed_versions?: string[];
        severity?: 'critical' | 'important' | 'moderate' | 'low';
        known_exploited?: boolean;
        sources: string[];
        vex: {
          found: boolean;
          updated: string;
          url: string;
          matched_products: {
            name: string;
            cpe: string;
            version: string;
            status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
            fixed_versions: string[];
            advisories: string[];
            justification?: string;
            product_id?: string;
            product_short?: string;
          }[];
          other_products: {
            name: string;
            cpe: string;
            version: string;
            status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
            fixed_versions: string[];
            advisories: string[];
            justification?: string;
          }[];
        };
        demos: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          title: string;
          capabilities: string[];
          audiences: string[];
          environment: {
            needs: string;
          };
          steps: {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[];
          proof: string;
          lab?: string;
          lab_info?: {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          };
          setup?: string[];
          if_it_fails?: string[];
          cleanup?: string[];
          evidence?: string;
          rehearsed?: string;
          minutes?: number;
          sources?: string[];
          is_demo: boolean;
          earliest_stage?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                needs: string;
              }
            | {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[]
            | {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              }
            | undefined;
        }[];
        news: {
          id: string;
          title: string;
          date: string;
        }[];
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | 'library'
          | 'kernel'
          | 'platform'
          | 'critical'
          | 'important'
          | 'moderate'
          | 'low'
          | {
              found: boolean;
              updated: string;
              url: string;
              matched_products: {
                name: string;
                cpe: string;
                version: string;
                status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
                fixed_versions: string[];
                advisories: string[];
                justification?: string;
                product_id?: string;
                product_short?: string;
              }[];
              other_products: {
                name: string;
                cpe: string;
                version: string;
                status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
                fixed_versions: string[];
                advisories: string[];
                justification?: string;
              }[];
            }
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              title: string;
              capabilities: string[];
              audiences: string[];
              environment: {
                needs: string;
              };
              steps: {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[];
              proof: string;
              lab?: string;
              lab_info?: {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              };
              setup?: string[];
              if_it_fails?: string[];
              cleanup?: string[];
              evidence?: string;
              rehearsed?: string;
              minutes?: number;
              sources?: string[];
              is_demo: boolean;
              earliest_stage?: string;
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    needs: string;
                  }
                | {
                    say: string;
                    do: string;
                    show: string;
                    expect: string;
                  }[]
                | {
                    key: string;
                    title: string;
                    url: string;
                    level: 'basic' | 'intermediate' | 'advanced';
                    audiences?: string[];
                    minutes?: number;
                    lab_status: 'ready' | 'wip';
                    summary?: string;
                    products?: string[];
                  }
                | undefined;
            }[]
          | {
              id: string;
              title: string;
              date: string;
            }[]
          | undefined;
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        title: string;
        capabilities: string[];
        audiences: string[];
        environment: {
          needs: string;
        };
        steps: {
          say: string;
          do: string;
          show: string;
          expect: string;
        }[];
        proof: string;
        lab?: string;
        lab_info?: {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
          products?: string[];
        };
        setup?: string[];
        if_it_fails?: string[];
        cleanup?: string[];
        evidence?: string;
        rehearsed?: string;
        minutes?: number;
        sources?: string[];
        is_demo: boolean;
        earliest_stage?: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              needs: string;
            }
          | {
              say: string;
              do: string;
              show: string;
              expect: string;
            }[]
          | {
              key: string;
              title: string;
              url: string;
              level: 'basic' | 'intermediate' | 'advanced';
              audiences?: string[];
              minutes?: number;
              lab_status: 'ready' | 'wip';
              summary?: string;
              products?: string[];
            }
          | undefined;
      }[]
    | {
        id: string;
        framework: string;
        framework_name: string;
        key: string;
        title: string;
        hub: string;
        relation: 'equal' | 'subset' | 'superset' | 'intersects';
        resolution: string;
        stub?: boolean;
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        product: string;
        product_short: string;
        product_name: string;
        name: string;
        summary: string;
        stages: string[];
        maturity: string;
        since?: string;
        docs_ref?: string;
        docs?: string;
        docs_url: string;
        versions?: {
          ga_in?: string;
          deprecated_in?: string;
          removed_in?: string;
        };
        support?: string;
        sku?: {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        };
        product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
        product_summary?: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              ga_in?: string;
              deprecated_in?: string;
              removed_in?: string;
            }
          | {
              offerings?: string[];
              sku_ids?: string[];
              notes?: string;
            }
          | 'core-platform'
          | 'included-operator'
          | 'add-on-product'
          | 'partner-ecosystem'
          | undefined;
      }[]
    | {
        [k: string]: string[];
      }
    | undefined;
}

// Source: schemas/built/portfolio.schema.json
export interface BuiltPortfolio {
  products: {
    id: string;
    name: string;
    short: string;
    tier: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
    summary: string;
    docs: string;
    stages: string[];
    feature_count: number;
    capability_count: number;
    offerings?: string[];
    latest_release?: {
      version: string;
      status: string;
      headline: string;
      release_count: number;
    };
    features?: {
      id: string;
      name: string;
      summary: string;
      maturity: string;
      since?: string;
      stages: string[];
      docs_url: string;
    }[];
  }[];
  whats_new: {
    product: string;
    version: string;
    entries: {
      title: string;
      change_type: string;
      summary: string;
      url: string;
    }[];
  }[];
}

// Source: schemas/built/product-page.schema.json
export interface BuiltProductPage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  name: string;
  short: string;
  summary: string;
  upstream?: string[];
  docs: string;
  vex_match?: string[];
  sku?: {
    offerings?: string[];
    sku_ids?: string[];
    notes?: string;
  };
  features: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    product: string;
    product_short: string;
    product_name: string;
    name: string;
    summary: string;
    stages: string[];
    maturity: string;
    since?: string;
    docs_ref?: string;
    docs?: string;
    docs_url: string;
    versions?: {
      ga_in?: string;
      deprecated_in?: string;
      removed_in?: string;
    };
    support?: string;
    sku?: {
      offerings?: string[];
      sku_ids?: string[];
      notes?: string;
    };
    product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
    product_summary?: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          ga_in?: string;
          deprecated_in?: string;
          removed_in?: string;
        }
      | {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        }
      | 'core-platform'
      | 'included-operator'
      | 'add-on-product'
      | 'partner-ecosystem'
      | undefined;
  }[];
  capabilities: {
    id: string;
    name: string;
    features: string[];
  }[];
  tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
  tracks?: {
    id: string;
    name: string;
    quote: string;
    question_count: number;
  }[];
  questions?: {
    id: string;
    slug: string;
    track: string;
    track_name: string;
    text: string;
    why_they_ask?: string;
    answer: string;
    say_it_like_this?: string;
    product_features?: {
      id: string;
      name: string;
      summary: string;
      maturity: string;
      docs_url: string;
      since?: string;
      support?: string;
      product?: string;
      product_name?: string;
      product_tier?: string;
    }[];
    companion_products?: {
      id: string;
      short: string;
      name: string;
      tier?: string;
      non_ga_maturities?: string[];
      non_ga_notes?: {
        maturity: string;
        mixed: boolean;
        features: string[];
      }[];
    }[];
  }[];
  included_operators?: {
    id: string;
    name: string;
    short: string;
    summary: string;
    feature_count: number;
    non_ga_maturities?: string[];
    non_ga_notes?: {
      maturity: string;
      mixed: boolean;
      features: string[];
    }[];
  }[];
  releases?: {
    version: string;
    status: 'current' | 'eus' | 'previous' | 'upcoming';
    released?: string;
    headline: string;
    summary: string;
    highlights: {
      title: string;
      kind: 'new' | 'enhanced' | 'security' | 'tech-preview' | 'dev-preview' | 'deprecated' | 'removed';
      what_changed: string;
      why_it_matters: string;
      source: string;
    }[];
    deprecations?: {
      item: string;
      impact: string;
      replacement: string;
    }[];
    release_notes_url: string;
  }[];
  trust_tier?: 'tier1_source_verified' | 'tier2_external_reference';
  trust_note?: string;
  evidence?: {
    subject?: string;
    claim: string;
    doc: string;
    page?: number;
    quote: string;
  }[];
  /**
   * This interface was referenced by `BuiltProductPage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | {
        offerings?: string[];
        sku_ids?: string[];
        notes?: string;
      }
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        product: string;
        product_short: string;
        product_name: string;
        name: string;
        summary: string;
        stages: string[];
        maturity: string;
        since?: string;
        docs_ref?: string;
        docs?: string;
        docs_url: string;
        versions?: {
          ga_in?: string;
          deprecated_in?: string;
          removed_in?: string;
        };
        support?: string;
        sku?: {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        };
        product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
        product_summary?: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              ga_in?: string;
              deprecated_in?: string;
              removed_in?: string;
            }
          | {
              offerings?: string[];
              sku_ids?: string[];
              notes?: string;
            }
          | 'core-platform'
          | 'included-operator'
          | 'add-on-product'
          | 'partner-ecosystem'
          | undefined;
      }[]
    | {
        id: string;
        name: string;
        features: string[];
      }[]
    | 'core-platform'
    | 'included-operator'
    | 'add-on-product'
    | 'partner-ecosystem'
    | {
        id: string;
        name: string;
        quote: string;
        question_count: number;
      }[]
    | {
        id: string;
        slug: string;
        track: string;
        track_name: string;
        text: string;
        why_they_ask?: string;
        answer: string;
        say_it_like_this?: string;
        product_features?: {
          id: string;
          name: string;
          summary: string;
          maturity: string;
          docs_url: string;
          since?: string;
          support?: string;
          product?: string;
          product_name?: string;
          product_tier?: string;
        }[];
        companion_products?: {
          id: string;
          short: string;
          name: string;
          tier?: string;
          non_ga_maturities?: string[];
          non_ga_notes?: {
            maturity: string;
            mixed: boolean;
            features: string[];
          }[];
        }[];
      }[]
    | {
        id: string;
        name: string;
        short: string;
        summary: string;
        feature_count: number;
        non_ga_maturities?: string[];
        non_ga_notes?: {
          maturity: string;
          mixed: boolean;
          features: string[];
        }[];
      }[]
    | {
        version: string;
        status: 'current' | 'eus' | 'previous' | 'upcoming';
        released?: string;
        headline: string;
        summary: string;
        highlights: {
          title: string;
          kind: 'new' | 'enhanced' | 'security' | 'tech-preview' | 'dev-preview' | 'deprecated' | 'removed';
          what_changed: string;
          why_it_matters: string;
          source: string;
        }[];
        deprecations?: {
          item: string;
          impact: string;
          replacement: string;
        }[];
        release_notes_url: string;
      }[]
    | 'tier1_source_verified'
    | 'tier2_external_reference'
    | {
        subject?: string;
        claim: string;
        doc: string;
        page?: number;
        quote: string;
      }[]
    | undefined;
}

// Source: schemas/built/regulation-region-page.schema.json
export interface BuiltRegulationRegionPage {
  region: string;
  regulations: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    region: string;
    name: string;
    aliases?: string[];
    countries?: string[];
    segments: string[];
    hubs: string[];
    hub_details: {
      id: string;
      name: string;
      summary: string;
      controls: {
        id: string;
        framework: string;
        framework_name: string;
        key: string;
        title: string;
        hub: string;
        relation: 'equal' | 'subset' | 'superset' | 'intersects';
        resolution: string;
        stub?: boolean;
      }[];
      capabilities: {
        id: string;
        name: string;
        coverage: string;
        coverage_note?: string;
      }[];
      compliance_blueprint?: {
        hub_summary?: string;
        platform_capabilities: {
          id: string;
          name: string;
          products: string[];
          concept?: string;
          coverage_note?: string;
          features?: {
            id: string;
            name: string;
            summary: string;
            product_id: string;
            product_short: string;
            product_name: string;
            product_summary?: string;
            product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
            maturity: string;
            docs_url: string;
            since?: string;
            support?: string;
          }[];
        }[];
        addon_capabilities: {
          id: string;
          name: string;
          products: string[];
          concept?: string;
          coverage_note?: string;
          features?: {
            id: string;
            name: string;
            summary: string;
            product_id: string;
            product_short: string;
            product_name: string;
            product_summary?: string;
            product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
            maturity: string;
            docs_url: string;
            since?: string;
            support?: string;
          }[];
        }[];
        process_capabilities: {
          id: string;
          name: string;
          concept?: string;
          coverage_note?: string;
        }[];
        customer_responsibility?: string;
      };
    }[];
    resolution: string;
    kind?: string;
    summary?: string;
    enforcement_note?: string;
    auditor_guidance?: {
      scope_and_isolation: string;
      what_auditors_ask: string[];
      dont_say_this: string[];
      evidence_artifacts: string[];
    };
    in_force?: string;
    url: string;
    trust_tier?: 'tier1_source_verified' | 'tier2_external_reference';
    trust_note?: string;
    evidence?: {
      subject?: string;
      claim: string;
      doc: string;
      page?: number;
      quote: string;
    }[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          id: string;
          name: string;
          summary: string;
          controls: {
            id: string;
            framework: string;
            framework_name: string;
            key: string;
            title: string;
            hub: string;
            relation: 'equal' | 'subset' | 'superset' | 'intersects';
            resolution: string;
            stub?: boolean;
          }[];
          capabilities: {
            id: string;
            name: string;
            coverage: string;
            coverage_note?: string;
          }[];
          compliance_blueprint?: {
            hub_summary?: string;
            platform_capabilities: {
              id: string;
              name: string;
              products: string[];
              concept?: string;
              coverage_note?: string;
              features?: {
                id: string;
                name: string;
                summary: string;
                product_id: string;
                product_short: string;
                product_name: string;
                product_summary?: string;
                product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
                maturity: string;
                docs_url: string;
                since?: string;
                support?: string;
              }[];
            }[];
            addon_capabilities: {
              id: string;
              name: string;
              products: string[];
              concept?: string;
              coverage_note?: string;
              features?: {
                id: string;
                name: string;
                summary: string;
                product_id: string;
                product_short: string;
                product_name: string;
                product_summary?: string;
                product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
                maturity: string;
                docs_url: string;
                since?: string;
                support?: string;
              }[];
            }[];
            process_capabilities: {
              id: string;
              name: string;
              concept?: string;
              coverage_note?: string;
            }[];
            customer_responsibility?: string;
          };
        }[]
      | {
          scope_and_isolation: string;
          what_auditors_ask: string[];
          dont_say_this: string[];
          evidence_artifacts: string[];
        }
      | 'tier1_source_verified'
      | 'tier2_external_reference'
      | {
          subject?: string;
          claim: string;
          doc: string;
          page?: number;
          quote: string;
        }[]
      | undefined;
  }[];
}

// Source: schemas/built/resources-page.schema.json
export interface BuiltResources {
  resources: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    kind: string;
    title: string;
    url: string;
    read_this_if: string;
    published?: string;
    topics?: string[];
    tracks?: string[];
    products?: string[];
    addon_only?: boolean;
    audiences?: string[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | undefined;
  }[];
}

// Source: schemas/built/today.schema.json
export interface BuiltToday {
  built_date: string;
  items: TodayNewsItem[];
  archived_items?: TodayNewsItem[];
  cves: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name?: string;
    summary: string;
    component: string;
    component_label: string;
    component_kind: 'library' | 'kernel' | 'platform';
    affected_versions: string[];
    fixed_versions?: string[];
    severity?: 'critical' | 'important' | 'moderate' | 'low';
    known_exploited?: boolean;
    sources: string[];
    vex: {
      found: boolean;
      updated: string;
      url: string;
      matched_products: {
        name: string;
        cpe: string;
        version: string;
        status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
        fixed_versions: string[];
        advisories: string[];
        justification?: string;
        product_id?: string;
        product_short?: string;
      }[];
      other_products: {
        name: string;
        cpe: string;
        version: string;
        status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
        fixed_versions: string[];
        advisories: string[];
        justification?: string;
      }[];
    };
    demos: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      title: string;
      capabilities: string[];
      audiences: string[];
      environment: {
        needs: string;
      };
      steps: {
        say: string;
        do: string;
        show: string;
        expect: string;
      }[];
      proof: string;
      lab?: string;
      lab_info?: {
        key: string;
        title: string;
        url: string;
        level: 'basic' | 'intermediate' | 'advanced';
        audiences?: string[];
        minutes?: number;
        lab_status: 'ready' | 'wip';
        summary?: string;
        products?: string[];
      };
      setup?: string[];
      if_it_fails?: string[];
      cleanup?: string[];
      evidence?: string;
      rehearsed?: string;
      minutes?: number;
      sources?: string[];
      is_demo: boolean;
      earliest_stage?: string;
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            needs: string;
          }
        | {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[]
        | {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          }
        | undefined;
    }[];
    news: {
      id: string;
      title: string;
      date: string;
    }[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | 'library'
      | 'kernel'
      | 'platform'
      | 'critical'
      | 'important'
      | 'moderate'
      | 'low'
      | {
          found: boolean;
          updated: string;
          url: string;
          matched_products: {
            name: string;
            cpe: string;
            version: string;
            status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
            fixed_versions: string[];
            advisories: string[];
            justification?: string;
            product_id?: string;
            product_short?: string;
          }[];
          other_products: {
            name: string;
            cpe: string;
            version: string;
            status: 'fixed' | 'known_affected' | 'known_not_affected' | 'under_investigation';
            fixed_versions: string[];
            advisories: string[];
            justification?: string;
          }[];
        }
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          title: string;
          capabilities: string[];
          audiences: string[];
          environment: {
            needs: string;
          };
          steps: {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[];
          proof: string;
          lab?: string;
          lab_info?: {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          };
          setup?: string[];
          if_it_fails?: string[];
          cleanup?: string[];
          evidence?: string;
          rehearsed?: string;
          minutes?: number;
          sources?: string[];
          is_demo: boolean;
          earliest_stage?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                needs: string;
              }
            | {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[]
            | {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              }
            | undefined;
        }[]
      | {
          id: string;
          title: string;
          date: string;
        }[]
      | undefined;
  }[];
  one_thing_a_day: {
    id: string;
    kind: 'term' | 'question';
    title: string;
    summary: string;
    route: string;
  }[];
  topics: {
    id: string;
    name: string;
    summary: string;
  }[];
  what_changed: {
    kind: 'news' | 'question' | 'demo' | 'maturity';
    title: string;
    detail?: string;
    route: string;
    date: string;
  }[];
}
export interface TodayNewsItem {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  title: string;
  date: string;
  shelf_life_days: number;
  heat: 'high' | 'medium' | 'low';
  what_happened: string;
  why_customers_care: string;
  they_will_ask: (
    | string
    | {
        ask: string;
        answer: string;
      }
  )[];
  talk_track_30s: string;
  sources: string[];
  topics?: string[];
  cves?: string[];
  segments?: string[];
  audiences?: {
    [k: string]: string;
  };
  answer_with: {
    questions?: string[];
    capabilities?: string[];
  };
  first_demo?: {
    id: string;
    title: string;
    minutes?: number;
    is_demo: boolean;
  };
  demos?: {
    id: string;
    title: string;
    minutes?: number;
    is_demo: boolean;
    capabilities: string[];
    environment: {
      needs: string;
    };
  }[];
  capability_products?: {
    [k: string]: string[];
  };
  products?: {
    id: string;
    short: string;
    name: string;
    tier?: string;
    non_ga_maturities?: string[];
    non_ga_notes?: {
      maturity: string;
      mixed: boolean;
      features: string[];
    }[];
  }[];
  tracks?: {
    id: string;
    name: string;
  }[];
  quick_questions?: {
    id: string;
    track: string;
    slug: string;
    text: string;
    products?: string[];
  }[];
  /**
   * This interface was referenced by `TodayNewsItem`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | 'high'
    | 'medium'
    | 'low'
    | (
        | string
        | {
            ask: string;
            answer: string;
          }
      )[]
    | {
        [k: string]: string;
      }
    | {
        questions?: string[];
        capabilities?: string[];
      }
    | {
        id: string;
        title: string;
        minutes?: number;
        is_demo: boolean;
      }
    | {
        id: string;
        title: string;
        minutes?: number;
        is_demo: boolean;
        capabilities: string[];
        environment: {
          needs: string;
        };
      }[]
    | {
        [k: string]: string[];
      }
    | {
        id: string;
        short: string;
        name: string;
        tier?: string;
        non_ga_maturities?: string[];
        non_ga_notes?: {
          maturity: string;
          mixed: boolean;
          features: string[];
        }[];
      }[]
    | {
        id: string;
        name: string;
      }[]
    | {
        id: string;
        track: string;
        slug: string;
        text: string;
        products?: string[];
      }[]
    | undefined;
}

// Source: schemas/built/topic-page.schema.json
export interface BuiltTopicPage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  name: string;
  summary: string;
  questions: {
    id: string;
    slug: string;
    track: string;
    text: string;
    answer: string;
    products?: string[];
  }[];
  capabilities: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name: string;
    concept: string;
    features: string[];
    hubs?: {
      hub: string;
      coverage: 'full' | 'partial';
      coverage_note?: string;
    }[];
    outcomes?: {
      risk: string;
      metric: string;
      effort: string;
      money: string;
    };
    gaps?: string[];
    mitigates?: string[];
    labs?: string[];
    not_applicable?: {
      to: string;
      reason: string;
    }[];
    not_demonstrable?: string;
    sku?: {
      offerings?: string[];
      sku_ids?: string[];
      notes?: string;
    };
    delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
    solution_layers?: {
      process?: string;
      architecture?: string;
      platform?: string;
      products?: string;
      partners?: string;
    };
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          hub: string;
          coverage: 'full' | 'partial';
          coverage_note?: string;
        }[]
      | {
          risk: string;
          metric: string;
          effort: string;
          money: string;
        }
      | {
          to: string;
          reason: string;
        }[]
      | {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        }
      | 'process'
      | 'architecture'
      | 'platform'
      | 'product'
      | 'hybrid'
      | {
          process?: string;
          architecture?: string;
          platform?: string;
          products?: string;
          partners?: string;
        }
      | undefined;
  }[];
  news: {
    id: string;
    title: string;
    date: string;
    heat: 'high' | 'medium' | 'low';
    talk_track_30s: string;
    non_ga_maturities?: string[];
    non_ga_notes?: {
      maturity: string;
      mixed: boolean;
      features: string[];
    }[];
    features?: {
      name: string;
      product: string;
      maturity: string;
    }[];
  }[];
  resources: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    kind: string;
    title: string;
    url: string;
    read_this_if: string;
    published?: string;
    topics?: string[];
    tracks?: string[];
    products?: string[];
    addon_only?: boolean;
    audiences?: string[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | undefined;
  }[];
  /**
   * This interface was referenced by `BuiltTopicPage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | {
        id: string;
        slug: string;
        track: string;
        text: string;
        answer: string;
        products?: string[];
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        name: string;
        concept: string;
        features: string[];
        hubs?: {
          hub: string;
          coverage: 'full' | 'partial';
          coverage_note?: string;
        }[];
        outcomes?: {
          risk: string;
          metric: string;
          effort: string;
          money: string;
        };
        gaps?: string[];
        mitigates?: string[];
        labs?: string[];
        not_applicable?: {
          to: string;
          reason: string;
        }[];
        not_demonstrable?: string;
        sku?: {
          offerings?: string[];
          sku_ids?: string[];
          notes?: string;
        };
        delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
        solution_layers?: {
          process?: string;
          architecture?: string;
          platform?: string;
          products?: string;
          partners?: string;
        };
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              hub: string;
              coverage: 'full' | 'partial';
              coverage_note?: string;
            }[]
          | {
              risk: string;
              metric: string;
              effort: string;
              money: string;
            }
          | {
              to: string;
              reason: string;
            }[]
          | {
              offerings?: string[];
              sku_ids?: string[];
              notes?: string;
            }
          | 'process'
          | 'architecture'
          | 'platform'
          | 'product'
          | 'hybrid'
          | {
              process?: string;
              architecture?: string;
              platform?: string;
              products?: string;
              partners?: string;
            }
          | undefined;
      }[]
    | {
        id: string;
        title: string;
        date: string;
        heat: 'high' | 'medium' | 'low';
        talk_track_30s: string;
        non_ga_maturities?: string[];
        non_ga_notes?: {
          maturity: string;
          mixed: boolean;
          features: string[];
        }[];
        features?: {
          name: string;
          product: string;
          maturity: string;
        }[];
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        kind: string;
        title: string;
        url: string;
        read_this_if: string;
        published?: string;
        topics?: string[];
        tracks?: string[];
        products?: string[];
        addon_only?: boolean;
        audiences?: string[];
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | undefined;
      }[]
    | undefined;
}

// Source: schemas/built/track-page.schema.json
export interface BuiltTrackPage {
  id: string;
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
  tags?: string[];
  links?: {
    type: string;
    title: string;
    url: string;
  }[];
  name: string;
  quote: string;
  primer: string;
  primer_minutes: number;
  order: number;
  featured_for?: string[];
  question_order?: string[];
  segment_notes?: {
    [k: string]: string;
  };
  discovery?: {
    ask: string;
    listen_for: string;
    leads_to: string[];
  }[];
  objections?: {
    they_say: string;
    reply: string;
    audiences: string[];
  }[];
  story?: {
    headline: string;
    today: string;
    if_nothing_changes: string;
    after: string;
  };
  questions: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    slug: string;
    track: string;
    text: string;
    answer: string;
    capabilities: string[];
    capability_details: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      name: string;
      concept: string;
      features: string[];
      hubs?: {
        hub: string;
        coverage: 'full' | 'partial';
        coverage_note?: string;
      }[];
      outcomes?: {
        risk: string;
        metric: string;
        effort: string;
        money: string;
      };
      gaps?: string[];
      mitigates?: string[];
      labs?: string[];
      not_applicable?: {
        to: string;
        reason: string;
      }[];
      not_demonstrable?: string;
      sku?: {
        offerings?: string[];
        sku_ids?: string[];
        notes?: string;
      };
      delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
      solution_layers?: {
        process?: string;
        architecture?: string;
        platform?: string;
        products?: string;
        partners?: string;
      };
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            hub: string;
            coverage: 'full' | 'partial';
            coverage_note?: string;
          }[]
        | {
            risk: string;
            metric: string;
            effort: string;
            money: string;
          }
        | {
            to: string;
            reason: string;
          }[]
        | {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          }
        | 'process'
        | 'architecture'
        | 'platform'
        | 'product'
        | 'hybrid'
        | {
            process?: string;
            architecture?: string;
            platform?: string;
            products?: string;
            partners?: string;
          }
        | undefined;
    }[];
    intent: string;
    why_they_ask?: string;
    say_it_like_this?: string;
    variants?: string[];
    difficulty?: 'basic' | 'intermediate' | 'advanced';
    audiences?: {
      [k: string]: string;
    };
    demo?: string;
    segments?: string[];
    segment_notes?: {
      [k: string]: string;
    };
    features: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      product: string;
      product_short: string;
      product_name: string;
      name: string;
      summary: string;
      stages: string[];
      maturity: string;
      since?: string;
      docs_ref?: string;
      docs?: string;
      docs_url: string;
      versions?: {
        ga_in?: string;
        deprecated_in?: string;
        removed_in?: string;
      };
      support?: string;
      sku?: {
        offerings?: string[];
        sku_ids?: string[];
        notes?: string;
      };
      product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
      product_summary?: string;
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            ga_in?: string;
            deprecated_in?: string;
            removed_in?: string;
          }
        | {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          }
        | 'core-platform'
        | 'included-operator'
        | 'add-on-product'
        | 'partner-ecosystem'
        | undefined;
    }[];
    stages: string[];
    controls: {
      id: string;
      framework: string;
      framework_name: string;
      key: string;
      title: string;
      hub: string;
      relation: 'equal' | 'subset' | 'superset' | 'intersects';
      resolution: string;
      stub?: boolean;
    }[];
    demos: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      title: string;
      capabilities: string[];
      audiences: string[];
      environment: {
        needs: string;
      };
      steps: {
        say: string;
        do: string;
        show: string;
        expect: string;
      }[];
      proof: string;
      lab?: string;
      lab_info?: {
        key: string;
        title: string;
        url: string;
        level: 'basic' | 'intermediate' | 'advanced';
        audiences?: string[];
        minutes?: number;
        lab_status: 'ready' | 'wip';
        summary?: string;
        products?: string[];
      };
      setup?: string[];
      if_it_fails?: string[];
      cleanup?: string[];
      evidence?: string;
      rehearsed?: string;
      minutes?: number;
      sources?: string[];
      is_demo: boolean;
      earliest_stage?: string;
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            needs: string;
          }
        | {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[]
        | {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          }
        | undefined;
    }[];
    labs: {
      key: string;
      title: string;
      url: string;
      level: 'basic' | 'intermediate' | 'advanced';
      audiences?: string[];
      minutes?: number;
      lab_status: 'ready' | 'wip';
      summary?: string;
    }[];
    gaps: {
      id: string;
      file: string;
      owner: string;
      status: 'draft' | 'reviewed';
      reviewed?: string;
      stale?: boolean;
      tags?: string[];
      links?: {
        type: string;
        title: string;
        url: string;
      }[];
      name: string;
      statement: string;
      mitigation?: string;
      who_does_it: string;
      partners?: {
        category: string;
        name: string;
        url: string;
      }[];
      /**
       * This interface was referenced by `undefined`'s JSON-Schema definition
       * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
       */
      [k: string]:
        | string
        | number
        | boolean
        | (string | number | boolean)[]
        | 'draft'
        | 'reviewed'
        | string[]
        | {
            type: string;
            title: string;
            url: string;
          }[]
        | {
            category: string;
            name: string;
            url: string;
          }[]
        | undefined;
    }[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          concept: string;
          features: string[];
          hubs?: {
            hub: string;
            coverage: 'full' | 'partial';
            coverage_note?: string;
          }[];
          outcomes?: {
            risk: string;
            metric: string;
            effort: string;
            money: string;
          };
          gaps?: string[];
          mitigates?: string[];
          labs?: string[];
          not_applicable?: {
            to: string;
            reason: string;
          }[];
          not_demonstrable?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
          solution_layers?: {
            process?: string;
            architecture?: string;
            platform?: string;
            products?: string;
            partners?: string;
          };
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                hub: string;
                coverage: 'full' | 'partial';
                coverage_note?: string;
              }[]
            | {
                risk: string;
                metric: string;
                effort: string;
                money: string;
              }
            | {
                to: string;
                reason: string;
              }[]
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'process'
            | 'architecture'
            | 'platform'
            | 'product'
            | 'hybrid'
            | {
                process?: string;
                architecture?: string;
                platform?: string;
                products?: string;
                partners?: string;
              }
            | undefined;
        }[]
      | 'basic'
      | 'intermediate'
      | 'advanced'
      | {
          [k: string]: string;
        }
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          product: string;
          product_short: string;
          product_name: string;
          name: string;
          summary: string;
          stages: string[];
          maturity: string;
          since?: string;
          docs_ref?: string;
          docs?: string;
          docs_url: string;
          versions?: {
            ga_in?: string;
            deprecated_in?: string;
            removed_in?: string;
          };
          support?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          product_summary?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                ga_in?: string;
                deprecated_in?: string;
                removed_in?: string;
              }
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'core-platform'
            | 'included-operator'
            | 'add-on-product'
            | 'partner-ecosystem'
            | undefined;
        }[]
      | {
          id: string;
          framework: string;
          framework_name: string;
          key: string;
          title: string;
          hub: string;
          relation: 'equal' | 'subset' | 'superset' | 'intersects';
          resolution: string;
          stub?: boolean;
        }[]
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          title: string;
          capabilities: string[];
          audiences: string[];
          environment: {
            needs: string;
          };
          steps: {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[];
          proof: string;
          lab?: string;
          lab_info?: {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          };
          setup?: string[];
          if_it_fails?: string[];
          cleanup?: string[];
          evidence?: string;
          rehearsed?: string;
          minutes?: number;
          sources?: string[];
          is_demo: boolean;
          earliest_stage?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                needs: string;
              }
            | {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[]
            | {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              }
            | undefined;
        }[]
      | {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
        }[]
      | {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          statement: string;
          mitigation?: string;
          who_does_it: string;
          partners?: {
            category: string;
            name: string;
            url: string;
          }[];
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                category: string;
                name: string;
                url: string;
              }[]
            | undefined;
        }[]
      | undefined;
  }[];
  stage_products: {
    [k: string]: string[];
  };
  gaps: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    name: string;
    statement: string;
    mitigation?: string;
    who_does_it: string;
    partners?: {
      category: string;
      name: string;
      url: string;
    }[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | {
          category: string;
          name: string;
          url: string;
        }[]
      | undefined;
  }[];
  labs: {
    key: string;
    title: string;
    url: string;
    level: 'basic' | 'intermediate' | 'advanced';
    audiences?: string[];
    minutes?: number;
    lab_status: 'ready' | 'wip';
    summary?: string;
  }[];
  resources: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    kind: string;
    title: string;
    url: string;
    read_this_if: string;
    published?: string;
    topics?: string[];
    tracks?: string[];
    products?: string[];
    addon_only?: boolean;
    audiences?: string[];
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | undefined;
  }[];
  regulations: {
    id: string;
    file: string;
    owner: string;
    status: 'draft' | 'reviewed';
    reviewed?: string;
    stale?: boolean;
    tags?: string[];
    links?: {
      type: string;
      title: string;
      url: string;
    }[];
    region: string;
    name: string;
    aliases?: string[];
    countries?: string[];
    segments: string[];
    hubs: string[];
    resolution: string;
    kind?: string;
    summary?: string;
    enforcement_note?: string;
    in_force?: string;
    url: string;
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
     */
    [k: string]:
      | string
      | number
      | boolean
      | (string | number | boolean)[]
      | 'draft'
      | 'reviewed'
      | string[]
      | {
          type: string;
          title: string;
          url: string;
        }[]
      | undefined;
  }[];
  /**
   * This interface was referenced by `BuiltTrackPage`'s JSON-Schema definition
   * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
   */
  [k: string]:
    | string
    | number
    | boolean
    | (string | number | boolean)[]
    | 'draft'
    | 'reviewed'
    | string[]
    | {
        type: string;
        title: string;
        url: string;
      }[]
    | {
        [k: string]: string;
      }
    | {
        ask: string;
        listen_for: string;
        leads_to: string[];
      }[]
    | {
        they_say: string;
        reply: string;
        audiences: string[];
      }[]
    | {
        headline: string;
        today: string;
        if_nothing_changes: string;
        after: string;
      }
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        slug: string;
        track: string;
        text: string;
        answer: string;
        capabilities: string[];
        capability_details: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          concept: string;
          features: string[];
          hubs?: {
            hub: string;
            coverage: 'full' | 'partial';
            coverage_note?: string;
          }[];
          outcomes?: {
            risk: string;
            metric: string;
            effort: string;
            money: string;
          };
          gaps?: string[];
          mitigates?: string[];
          labs?: string[];
          not_applicable?: {
            to: string;
            reason: string;
          }[];
          not_demonstrable?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
          solution_layers?: {
            process?: string;
            architecture?: string;
            platform?: string;
            products?: string;
            partners?: string;
          };
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                hub: string;
                coverage: 'full' | 'partial';
                coverage_note?: string;
              }[]
            | {
                risk: string;
                metric: string;
                effort: string;
                money: string;
              }
            | {
                to: string;
                reason: string;
              }[]
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'process'
            | 'architecture'
            | 'platform'
            | 'product'
            | 'hybrid'
            | {
                process?: string;
                architecture?: string;
                platform?: string;
                products?: string;
                partners?: string;
              }
            | undefined;
        }[];
        intent: string;
        why_they_ask?: string;
        say_it_like_this?: string;
        variants?: string[];
        difficulty?: 'basic' | 'intermediate' | 'advanced';
        audiences?: {
          [k: string]: string;
        };
        demo?: string;
        segments?: string[];
        segment_notes?: {
          [k: string]: string;
        };
        features: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          product: string;
          product_short: string;
          product_name: string;
          name: string;
          summary: string;
          stages: string[];
          maturity: string;
          since?: string;
          docs_ref?: string;
          docs?: string;
          docs_url: string;
          versions?: {
            ga_in?: string;
            deprecated_in?: string;
            removed_in?: string;
          };
          support?: string;
          sku?: {
            offerings?: string[];
            sku_ids?: string[];
            notes?: string;
          };
          product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
          product_summary?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                ga_in?: string;
                deprecated_in?: string;
                removed_in?: string;
              }
            | {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              }
            | 'core-platform'
            | 'included-operator'
            | 'add-on-product'
            | 'partner-ecosystem'
            | undefined;
        }[];
        stages: string[];
        controls: {
          id: string;
          framework: string;
          framework_name: string;
          key: string;
          title: string;
          hub: string;
          relation: 'equal' | 'subset' | 'superset' | 'intersects';
          resolution: string;
          stub?: boolean;
        }[];
        demos: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          title: string;
          capabilities: string[];
          audiences: string[];
          environment: {
            needs: string;
          };
          steps: {
            say: string;
            do: string;
            show: string;
            expect: string;
          }[];
          proof: string;
          lab?: string;
          lab_info?: {
            key: string;
            title: string;
            url: string;
            level: 'basic' | 'intermediate' | 'advanced';
            audiences?: string[];
            minutes?: number;
            lab_status: 'ready' | 'wip';
            summary?: string;
            products?: string[];
          };
          setup?: string[];
          if_it_fails?: string[];
          cleanup?: string[];
          evidence?: string;
          rehearsed?: string;
          minutes?: number;
          sources?: string[];
          is_demo: boolean;
          earliest_stage?: string;
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                needs: string;
              }
            | {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[]
            | {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              }
            | undefined;
        }[];
        labs: {
          key: string;
          title: string;
          url: string;
          level: 'basic' | 'intermediate' | 'advanced';
          audiences?: string[];
          minutes?: number;
          lab_status: 'ready' | 'wip';
          summary?: string;
        }[];
        gaps: {
          id: string;
          file: string;
          owner: string;
          status: 'draft' | 'reviewed';
          reviewed?: string;
          stale?: boolean;
          tags?: string[];
          links?: {
            type: string;
            title: string;
            url: string;
          }[];
          name: string;
          statement: string;
          mitigation?: string;
          who_does_it: string;
          partners?: {
            category: string;
            name: string;
            url: string;
          }[];
          /**
           * This interface was referenced by `undefined`'s JSON-Schema definition
           * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
           */
          [k: string]:
            | string
            | number
            | boolean
            | (string | number | boolean)[]
            | 'draft'
            | 'reviewed'
            | string[]
            | {
                type: string;
                title: string;
                url: string;
              }[]
            | {
                category: string;
                name: string;
                url: string;
              }[]
            | undefined;
        }[];
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              name: string;
              concept: string;
              features: string[];
              hubs?: {
                hub: string;
                coverage: 'full' | 'partial';
                coverage_note?: string;
              }[];
              outcomes?: {
                risk: string;
                metric: string;
                effort: string;
                money: string;
              };
              gaps?: string[];
              mitigates?: string[];
              labs?: string[];
              not_applicable?: {
                to: string;
                reason: string;
              }[];
              not_demonstrable?: string;
              sku?: {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              };
              delivery_mode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
              solution_layers?: {
                process?: string;
                architecture?: string;
                platform?: string;
                products?: string;
                partners?: string;
              };
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    hub: string;
                    coverage: 'full' | 'partial';
                    coverage_note?: string;
                  }[]
                | {
                    risk: string;
                    metric: string;
                    effort: string;
                    money: string;
                  }
                | {
                    to: string;
                    reason: string;
                  }[]
                | {
                    offerings?: string[];
                    sku_ids?: string[];
                    notes?: string;
                  }
                | 'process'
                | 'architecture'
                | 'platform'
                | 'product'
                | 'hybrid'
                | {
                    process?: string;
                    architecture?: string;
                    platform?: string;
                    products?: string;
                    partners?: string;
                  }
                | undefined;
            }[]
          | 'basic'
          | 'intermediate'
          | 'advanced'
          | {
              [k: string]: string;
            }
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              product: string;
              product_short: string;
              product_name: string;
              name: string;
              summary: string;
              stages: string[];
              maturity: string;
              since?: string;
              docs_ref?: string;
              docs?: string;
              docs_url: string;
              versions?: {
                ga_in?: string;
                deprecated_in?: string;
                removed_in?: string;
              };
              support?: string;
              sku?: {
                offerings?: string[];
                sku_ids?: string[];
                notes?: string;
              };
              product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
              product_summary?: string;
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    ga_in?: string;
                    deprecated_in?: string;
                    removed_in?: string;
                  }
                | {
                    offerings?: string[];
                    sku_ids?: string[];
                    notes?: string;
                  }
                | 'core-platform'
                | 'included-operator'
                | 'add-on-product'
                | 'partner-ecosystem'
                | undefined;
            }[]
          | {
              id: string;
              framework: string;
              framework_name: string;
              key: string;
              title: string;
              hub: string;
              relation: 'equal' | 'subset' | 'superset' | 'intersects';
              resolution: string;
              stub?: boolean;
            }[]
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              title: string;
              capabilities: string[];
              audiences: string[];
              environment: {
                needs: string;
              };
              steps: {
                say: string;
                do: string;
                show: string;
                expect: string;
              }[];
              proof: string;
              lab?: string;
              lab_info?: {
                key: string;
                title: string;
                url: string;
                level: 'basic' | 'intermediate' | 'advanced';
                audiences?: string[];
                minutes?: number;
                lab_status: 'ready' | 'wip';
                summary?: string;
                products?: string[];
              };
              setup?: string[];
              if_it_fails?: string[];
              cleanup?: string[];
              evidence?: string;
              rehearsed?: string;
              minutes?: number;
              sources?: string[];
              is_demo: boolean;
              earliest_stage?: string;
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    needs: string;
                  }
                | {
                    say: string;
                    do: string;
                    show: string;
                    expect: string;
                  }[]
                | {
                    key: string;
                    title: string;
                    url: string;
                    level: 'basic' | 'intermediate' | 'advanced';
                    audiences?: string[];
                    minutes?: number;
                    lab_status: 'ready' | 'wip';
                    summary?: string;
                    products?: string[];
                  }
                | undefined;
            }[]
          | {
              key: string;
              title: string;
              url: string;
              level: 'basic' | 'intermediate' | 'advanced';
              audiences?: string[];
              minutes?: number;
              lab_status: 'ready' | 'wip';
              summary?: string;
            }[]
          | {
              id: string;
              file: string;
              owner: string;
              status: 'draft' | 'reviewed';
              reviewed?: string;
              stale?: boolean;
              tags?: string[];
              links?: {
                type: string;
                title: string;
                url: string;
              }[];
              name: string;
              statement: string;
              mitigation?: string;
              who_does_it: string;
              partners?: {
                category: string;
                name: string;
                url: string;
              }[];
              /**
               * This interface was referenced by `undefined`'s JSON-Schema definition
               * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
               */
              [k: string]:
                | string
                | number
                | boolean
                | (string | number | boolean)[]
                | 'draft'
                | 'reviewed'
                | string[]
                | {
                    type: string;
                    title: string;
                    url: string;
                  }[]
                | {
                    category: string;
                    name: string;
                    url: string;
                  }[]
                | undefined;
            }[]
          | undefined;
      }[]
    | {
        [k: string]: string[];
      }
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        name: string;
        statement: string;
        mitigation?: string;
        who_does_it: string;
        partners?: {
          category: string;
          name: string;
          url: string;
        }[];
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | {
              category: string;
              name: string;
              url: string;
            }[]
          | undefined;
      }[]
    | {
        key: string;
        title: string;
        url: string;
        level: 'basic' | 'intermediate' | 'advanced';
        audiences?: string[];
        minutes?: number;
        lab_status: 'ready' | 'wip';
        summary?: string;
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        kind: string;
        title: string;
        url: string;
        read_this_if: string;
        published?: string;
        topics?: string[];
        tracks?: string[];
        products?: string[];
        addon_only?: boolean;
        audiences?: string[];
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | undefined;
      }[]
    | {
        id: string;
        file: string;
        owner: string;
        status: 'draft' | 'reviewed';
        reviewed?: string;
        stale?: boolean;
        tags?: string[];
        links?: {
          type: string;
          title: string;
          url: string;
        }[];
        region: string;
        name: string;
        aliases?: string[];
        countries?: string[];
        segments: string[];
        hubs: string[];
        resolution: string;
        kind?: string;
        summary?: string;
        enforcement_note?: string;
        in_force?: string;
        url: string;
        /**
         * This interface was referenced by `undefined`'s JSON-Schema definition
         * via the `patternProperty` "^x-[a-z0-9][a-z0-9_-]*$".
         */
        [k: string]:
          | string
          | number
          | boolean
          | (string | number | boolean)[]
          | 'draft'
          | 'reviewed'
          | string[]
          | {
              type: string;
              title: string;
              url: string;
            }[]
          | undefined;
      }[]
    | undefined;
}
