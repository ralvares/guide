#!/usr/bin/env node
/**
 * Lab & Walkthrough Rehearsal Harness (`npm run labs:rehearse`).
 *
 * Modes:
 *   --dry-run (default): Syntax-checks every lab & walkthrough shell command via `bash -n`
 *                        and runs the OpenShift 5.0 CLI/CRD linter (`lintShellCli`).
 *   --live:              Verifies active `oc whoami` session and executes read-only (`oc get` /
 *                        `oc auth can-i` / `oc adm node-logs`) commands against a live OpenShift
 *                        cluster, printing a factual rehearsal report (never mutates YAML files
 *                        automatically so `rehearsed:` dates are only stamped after human review).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fg from 'fast-glob';
import { lintShellCli } from './lib/audit-guards.mjs';
import { parseStrictYaml } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE = process.argv.includes('--live');

function isShellCommand(cmd) {
  const s = String(cmd || '').trim();
  if (!s) return false;
  return /^(?:#|oc\b|kubectl\b|roxctl\b|cosign\b|curl\b|openssl\b|API_HOST=|for\s|if\s|\(oc\b)/.test(s);
}

function isReadOnlyShell(cmd) {
  const s = String(cmd || '').trim();
  if (!isShellCommand(s)) return false;
  if (/\b(?:apply|create|delete|patch|edit|replace|set|label|annotate|scale|new-project|run|exec|debug)\b/.test(s)) {
    return false;
  }
  return true;
}

function checkBashSyntax(cmd) {
  const res = spawnSync('bash', ['-n'], { input: cmd, encoding: 'utf8' });
  return res.status === 0 ? null : (res.stderr || 'bash -n failed').trim();
}

function collectCommands() {
  const items = [];
  const labs = parseStrictYaml(path.join(ROOT, 'content', 'learn', 'labs.yaml')).data || [];
  for (const lab of labs) {
    for (const [i, step] of (lab.steps || []).entries()) {
      if (isShellCommand(step.command)) {
        items.push({ source: `lab:${lab.key}#step${i + 1}`, command: step.command });
      }
    }
  }
  for (const f of fg.sync('content/proof/*/*.yaml', { cwd: ROOT }).sort()) {
    const demo = parseStrictYaml(path.join(ROOT, f)).data;
    for (const [i, step] of (demo.steps || []).entries()) {
      if (isShellCommand(step.do)) {
        items.push({ source: `${f}#step${i + 1}`, command: step.do });
      }
    }
  }
  return items;
}

function main() {
  const items = collectCommands();
  let syntaxErrors = 0;
  let lintErrors = 0;
  for (const item of items) {
    const syn = checkBashSyntax(item.command);
    if (syn) {
      syntaxErrors++;
      console.error(`SYNTAX FAIL [${item.source}]: ${syn}`);
    }
    const lints = lintShellCli(item.command);
    if (lints.length > 0) {
      lintErrors += lints.length;
      console.error(`CLI LINT FAIL [${item.source}]: ${lints.join('; ')}`);
    }
  }
  if (syntaxErrors > 0 || lintErrors > 0) {
    console.error(`FAIL labs:rehearse dry-run — ${syntaxErrors} syntax error(s), ${lintErrors} CLI lint error(s) across ${items.length} shell steps.`);
    process.exit(1);
  }
  console.log(`PASS labs:rehearse dry-run — ${items.length} shell steps across labs & walkthroughs passed bash -n and OpenShift 5.0 CLI lint.`);

  if (!LIVE) return;

  try {
    const user = execFileSync('oc', ['whoami'], { encoding: 'utf8' }).trim();
    const server = execFileSync('oc', ['whoami', '--show-server'], { encoding: 'utf8' }).trim();
    console.log(`Live cluster detected: ${server} (user: ${user})`);
  } catch {
    console.error('FAIL labs:rehearse --live — no active `oc` cluster session found. Run `oc login` first.');
    process.exit(1);
  }

  const ro = items.filter((i) => isReadOnlyShell(i.command));
  let ok = 0;
  let failed = 0;
  for (const item of ro) {
    const res = spawnSync('bash', ['-euo', 'pipefail', '-c', item.command], { encoding: 'utf8', timeout: 30_000 });
    if (res.status === 0) {
      ok++;
    } else {
      failed++;
      console.error(`LIVE FAIL [${item.source}]: ${(res.stderr || res.stdout || '').trim().slice(0, 200)}`);
    }
  }
  console.log(`Live read-only rehearsal complete: ${ok}/${ro.length} passed, ${failed} failed (mutating steps skipped safely).`);
  if (failed > 0) process.exit(1);
}

main();
