import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { input, select } from '@inquirer/prompts';
import YAML from 'yaml';
import { parseStrictYaml } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function parseCliArgs(argv) {
  const opts = { positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        opts[key] = next;
        i++;
      } else {
        opts[key] = true;
      }
    } else {
      opts.positional.push(a);
    }
  }
  return opts;
}

function firstExistingId(dir, suffix = '.yaml') {
  if (!fs.existsSync(dir)) return '';
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entries) {
    if (e.isDirectory()) {
      const sub = firstExistingId(path.join(dir, e.name), suffix);
      if (sub) return sub;
    } else if (e.name.endsWith(suffix) && !e.name.startsWith('_')) {
      return e.name.slice(0, -suffix.length);
    }
  }
  return '';
}

function writeYamlFile(relPath, schemaRel, data) {
  const full = path.join(ROOT, relPath);
  if (fs.existsSync(full)) {
    throw new Error(`File already exists: ${relPath}`);
  }
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const depth = relPath.split('/').length - 1;
  const relSchema = `${'../'.repeat(depth)}schemas/${schemaRel}`;
  const content = `# yaml-language-server: $schema=${relSchema}\n${YAML.stringify(data, { lineWidth: 120 })}`;
  fs.writeFileSync(full, content, 'utf8');
  console.log(`Created ${relPath}`);
  return relPath;
}

function resolveTrackSlug(trackName) {
  const useCasesDir = path.join(ROOT, 'content', 'use-cases');
  if (fs.existsSync(useCasesDir)) {
    const entries = fs.readdirSync(useCasesDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const trackFile = path.join(useCasesDir, entry.name, '_track.yaml');
      if (!fs.existsSync(trackFile)) continue;
      const parsed = parseStrictYaml(trackFile);
      if (parsed.data && parsed.data.name === trackName) {
        return entry.name;
      }
    }
  }
  return slugify(trackName);
}

async function handleFromIssue(issueNum, owner) {
  const jsonText = execFileSync('gh', ['issue', 'view', String(issueNum), '--json', 'body,title'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const issue = JSON.parse(jsonText);
  const body = issue.body || '';
  const getSection = (heading) => {
    const m = body.match(new RegExp(`### ${heading}\\s+([\\s\\S]*?)(?=\\n### |$)`));
    return m ? m[1].trim() : '';
  };
  const questionText = getSection("The question, in the customer's words") || issue.title;
  const trackName = getSection('Track') || 'Vulnerability Management';
  const answerText = getSection('Suggested answer \\(optional\\)') || '[DRAFT] Add grounded 1-3 sentence answer.';
  const trackSlug = resolveTrackSlug(trackName);
  const qSlug = slugify(questionText).split('-').slice(0, 6).join('-') || `issue-${issueNum}`;
  const defaultCap = firstExistingId(path.join(ROOT, 'content', 'capabilities')) || 'risk-based-prioritization';

  return writeYamlFile(
    `content/use-cases/${trackSlug}/questions/${qSlug}.yaml`,
    'question.schema.json',
    {
      text: questionText,
      answer: answerText,
      capabilities: [defaultCap],
      intent: 'what-is-it',
      owner,
      status: 'draft',
    },
  );
}

async function handleDemoFromLab(labKey, owner) {
  const labsPath = path.join(ROOT, 'content', 'learn', 'labs.yaml');
  const labs = parseStrictYaml(labsPath).data || [];
  const lab = labs.find((l) => l.key === labKey);
  if (!lab) {
    throw new Error(`Lab "${labKey}" not found in content/learn/labs.yaml`);
  }

  const steps =
    Array.isArray(lab.steps) && lab.steps.length > 0
      ? lab.steps.slice(0, 5).map((st, idx) => ({
          say: st.why || `Step ${idx + 1}: ${st.title || lab.title}.`,
          do: st.command || '# Add command or console path with →',
          show: 'Point at the observable output from this step.',
          expect: st.expect || 'Command succeeds.',
        }))
      : [
          {
            say: `Walk through ${lab.title}.`,
            do: '# Add command or console path with →',
            show: 'Observable output from the lab step.',
            expect: 'Expected command or console result.',
          },
        ];

  const defaultCap = firstExistingId(path.join(ROOT, 'content', 'capabilities')) || 'privilege-review';
  return writeYamlFile(
    `content/proof/platform/${slugify(labKey)}-demo.yaml`,
    'demo.schema.json',
    {
      title: lab.title,
      capabilities: [defaultCap],
      audiences: lab.audiences && lab.audiences.length > 0 ? lab.audiences : ['platform-engineer'],
      lab: lab.key,
      environment: { needs: 'Any OpenShift 4.x / 5.0 cluster matching lab prerequisites.' },
      steps,
      proof: `Demonstrates ${lab.title}.`,
      if_it_fails: ['Verify oc whoami and required namespace permissions before retrying the step.'],
      minutes: 5,
      sources: [lab.url],
      owner,
      status: 'draft',
    },
  );
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const owner = opts.owner || process.env.USER || 'jdoe';

  if (opts['from-issue']) {
    await handleFromIssue(opts['from-issue'], owner);
    return;
  }

  const posType = opts.positional[0];
  if (posType === 'demo' && opts['from-lab']) {
    await handleDemoFromLab(opts['from-lab'], owner);
    return;
  }

  const type =
    opts.type ||
    posType ||
    (await select({
      message: 'Content type to create',
      choices: [
        { value: 'question', name: 'Question (content/use-cases/<track>/questions/)' },
        { value: 'capability', name: 'Capability (content/capabilities/<domain>/)' },
        { value: 'demo', name: 'Demo or walkthrough (content/proof/<domain>/)' },
        { value: 'feature', name: 'Feature (content/portfolio/<product>/features/)' },
        { value: 'track', name: 'Track (content/use-cases/<track>/_track.yaml)' },
        { value: 'news', name: 'News item (content/pulse/news/YYYY/MM/)' },
        { value: 'term', name: 'Glossary term (content/library/glossary/<letter>/)' },
        { value: 'topic', name: 'Topic (content/library/topics/)' },
        { value: 'resource', name: 'Resource (content/library/resources/<kind>/)' },
        { value: 'gap', name: 'Gap (content/gaps/)' },
        { value: 'hub', name: 'Hub (content/compliance/hubs/)' },
        { value: 'segment', name: 'Segment (content/people/segments/)' },
        { value: 'audience', name: 'Audience (content/people/audiences/)' },
      ],
    }));

  const title = opts.title || (await input({ message: 'Title or name' }));
  const slug = opts.slug || slugify(title);
  const today = new Date().toISOString().slice(0, 10);
  const defaultCap = firstExistingId(path.join(ROOT, 'content', 'capabilities')) || 'risk-based-prioritization';
  const defaultFeat = (() => {
    const rhacsFeats = path.join(ROOT, 'content', 'portfolio', 'rhacs', 'features');
    const f = firstExistingId(rhacsFeats);
    return f ? `rhacs/${f}` : 'rhacs/risk-ranking';
  })();

  switch (type) {
    case 'question': {
      const track = opts.track || (await input({ message: 'Track ID', default: 'vulnerability-management' }));
      writeYamlFile(`content/use-cases/${track}/questions/${slug}.yaml`, 'question.schema.json', {
        text: title,
        answer: 'Draft answer pending technical review.',
        capabilities: [opts.capability || defaultCap],
        intent: opts.intent || 'what-is-it',
        owner,
        status: 'draft',
      });
      break;
    }
    case 'capability': {
      const domain = opts.domain || (await input({ message: 'Domain', default: 'vulnerability' }));
      writeYamlFile(`content/capabilities/${domain}/${slug}.yaml`, 'capability.schema.json', {
        name: title,
        concept: 'Plain-language concept explanation pending review.',
        features: [opts.feature || defaultFeat],
        owner,
        status: 'draft',
      });
      break;
    }
    case 'demo': {
      const domain = opts.domain || (await input({ message: 'Domain', default: 'platform' }));
      writeYamlFile(`content/proof/${domain}/${slug}.yaml`, 'demo.schema.json', {
        title,
        capabilities: [opts.capability || defaultCap],
        audiences: ['platform-engineer'],
        environment: { needs: 'Any OpenShift 4.x / 5.0 cluster.' },
        steps: [
          {
            say: 'Explain what this step proves.',
            do: 'oc get clusterversion',
            show: 'Point at the cluster output.',
            expect: 'Cluster version is displayed.',
          },
        ],
        proof: 'One-sentence proof takeaway.',
        if_it_fails: ['Verify oc whoami and cluster connectivity before retrying.'],
        minutes: 5,
        owner,
        status: 'draft',
      });
      break;
    }
    case 'feature': {
      const product = opts.product || (await input({ message: 'Product ID', default: 'rhacs' }));
      writeYamlFile(`content/portfolio/${product}/features/${slug}.yaml`, 'feature.schema.json', {
        name: title,
        summary: 'One-sentence feature summary.',
        stages: ['runtime'],
        maturity: 'verify',
        docs: 'https://docs.redhat.com/',
        owner,
        status: 'draft',
      });
      break;
    }
    case 'track': {
      writeYamlFile(`content/use-cases/${slug}/_track.yaml`, 'track.schema.json', {
        name: title,
        quote: 'Customer pain sentence.',
        primer: 'Plain-language track primer.',
        order: Number(opts.order || 99),
        owner,
        status: 'draft',
      });
      break;
    }
    case 'news': {
      const date = opts.date || today;
      const [y, m] = date.split('-');
      writeYamlFile(`content/pulse/news/${y}/${m}/${slug}.yaml`, 'news.schema.json', {
        title,
        date,
        shelf_life_days: 30,
        heat: 'medium',
        what_happened: 'Summary of verified facts with dates.',
        why_customers_care: 'Why customers will raise this in meetings.',
        they_will_ask: [
          {
            ask: 'What does this mean for our clusters?',
            answer: 'Draft plain-English SA answer pending technical review.',
          },
        ],
        answer_with: { capabilities: [opts.capability || defaultCap] },
        talk_track_30s: '30-second spoken answer.',
        sources: ['https://www.redhat.com/en/blog/channel/security'],
        owner,
        status: 'draft',
      });
      break;
    }
    case 'term': {
      const letter = /[0-9]/.test(slug[0]) ? '0-9' : slug[0];
      writeYamlFile(`content/library/glossary/${letter}/${slug}.yaml`, 'term.schema.json', {
        term: title,
        definition: 'Plain-language definition.',
        owner,
        status: 'draft',
      });
      break;
    }
    case 'topic': {
      writeYamlFile(`content/library/topics/${slug}.yaml`, 'topic.schema.json', {
        name: title,
        summary: 'Two to three sentence topic overview.',
        owner,
        status: 'draft',
      });
      break;
    }
    case 'resource': {
      const kind = opts.kind || (await input({ message: 'Link type kind', default: 'whitepaper' }));
      writeYamlFile(`content/library/resources/${kind}/${slug}.yaml`, 'resource.schema.json', {
        title,
        url: opts.url || 'https://www.redhat.com/',
        read_this_if: 'Explain who should read this and why.',
        owner,
        status: 'draft',
      });
      break;
    }
    case 'gap': {
      writeYamlFile(`content/gaps/${slug}.yaml`, 'gap.schema.json', {
        name: title,
        statement: 'Honest statement of current portfolio limit.',
        who_does_it: 'Partner or customer existing tooling.',
        owner,
        status: 'draft',
      });
      break;
    }
    case 'hub': {
      writeYamlFile(`content/compliance/hubs/${slug}.yaml`, 'hub.schema.json', {
        name: title,
        summary: 'Common control summary.',
        nist_pivot: ['CM-6'],
        owner,
        status: 'draft',
      });
      break;
    }
    case 'segment': {
      writeYamlFile(`content/people/segments/${slug}.yaml`, 'segment.schema.json', {
        name: title,
        hint: 'Short description under segment title.',
        owner,
        status: 'draft',
      });
      break;
    }
    case 'audience': {
      writeYamlFile(`content/people/audiences/${slug}.yaml`, 'audience.schema.json', {
        name: title,
        group: 'practitioner',
        cares_about: ['Primary concern'],
        speak_in: 'How to frame answers for this role.',
        avoid: 'What to avoid.',
        owner,
        status: 'draft',
      });
      break;
    }
    default:
      throw new Error(`Unsupported type "${type}"`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
