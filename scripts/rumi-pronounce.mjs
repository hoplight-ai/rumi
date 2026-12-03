#!/usr/bin/env node
// rumi-pronounce.mjs — keep Rumi's pronunciation list on the ElevenLabs account in step with
// pronunciation/rumi-es.pls, and hand every recording call the locator for it.
//
// WHY (RUMISAY1, 2026-12-03). A clip recorded in December must say Ñ the way the one recorded in
// August did. The voice reads a lone capital however it likes on the day; a pronunciation list
// sent with each call swaps it for the name Rumi's own line says. The PLS file in the repo is the
// list; the account holds a copy; pronunciation/rumi-es.json records which copy (id, version) and
// the hash of the PLS it was made from, so the unit test fails if the two drift apart.
//
// Rumi records on eleven_multilingual_v2, which honours alias rules only (phoneme rules are for
// eleven_v3 / v4 / flash_v2). An alias matches a whole word, so the list fixes the letter names
// and nothing inside other words.
//
// usage:
//   node --env-file=.env.local scripts/rumi-pronounce.mjs           create the list the first time,
//                                                                   push a new version when the PLS changed
//   node --env-file=.env.local scripts/rumi-pronounce.mjs --check   read the account copy back, change nothing
//
// The key is read from the environment, never from the command line. Creating or updating a list
// records no audio.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.elevenlabs.io';
export const PLS_FILE = path.join(ROOT, 'pronunciation', 'rumi-es.pls');
export const LOCK_FILE = path.join(ROOT, 'pronunciation', 'rumi-es.json');
const NAME = 'rumi-es';

const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** The PLS's alias lexemes as ElevenLabs rules: whole word, case-sensitive, stated outright
 *  rather than left to the service's defaults, because a case-blind "O" would rewrite every "o". */
export function parsePls(text) {
  const body = text.replace(/<!--[\s\S]*?-->/g, '');
  const rules = [];
  for (const m of body.matchAll(/<lexeme>([\s\S]*?)<\/lexeme>/g)) {
    const g = m[1].match(/<grapheme>([\s\S]*?)<\/grapheme>/);
    const a = m[1].match(/<alias>([\s\S]*?)<\/alias>/);
    if (!g || !a) throw new Error(`a lexeme without a grapheme and an alias: ${m[0].trim()}`);
    rules.push({
      string_to_replace: unescape(g[1].trim()),
      type: 'alias',
      alias: unescape(a[1].trim()),
      case_sensitive: true,
      word_boundaries: true,
    });
  }
  return rules;
}

export function plsHash(text) {
  return createHash('sha256').update(text).digest('hex');
}

/** What every recording call sends. A missing or unreadable list stops the recording: a clip
 *  made without it is exactly the drift the list exists to prevent. */
export function readLocators(file = LOCK_FILE) {
  let lock;
  try {
    lock = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(
      `no pronunciation list at ${path.relative(ROOT, file) || file} (${e.code || e.message}). `
      + 'Recording stopped rather than recording without it. Run: npm run rumi:11:pronounce',
    );
  }
  if (!lock || typeof lock.id !== 'string' || !lock.id || typeof lock.version_id !== 'string' || !lock.version_id) {
    throw new Error(`the pronunciation list file ${path.relative(ROOT, file) || file} names no id and version. Recording stopped. Run: npm run rumi:11:pronounce`);
  }
  return [{ pronunciation_dictionary_id: lock.id, version_id: lock.version_id }];
}

function apiKey() {
  const k = process.env.ELEVENLABS_API_KEY || process.env.ELEVEN_API_KEY;
  if (!k) throw new Error('no ELEVENLABS_API_KEY in the environment. Run: npm run rumi:11:pronounce');
  return k;
}

async function api(route, init = {}) {
  const res = await fetch(`${API}${route}`, {
    ...init,
    headers: { 'xi-api-key': apiKey(), 'content-type': 'application/json', ...(init.headers || {}) },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${init.method || 'GET'} ${route} -> ${res.status} ${body.slice(0, 400)}`);
  }
  return res.json();
}

const ruleKey = (r) => `${r.string_to_replace}\u0000${r.alias}\u0000${r.case_sensitive !== false}\u0000${r.word_boundaries !== false}`;

/** Read the account copy back (free) and say whether it holds exactly the PLS's rules. */
async function readBack(id, rules) {
  const d = await api(`/v1/pronunciation-dictionaries/${id}`);
  const have = (d.rules || []).filter((r) => r.type === 'alias').map(ruleKey).sort();
  const want = rules.map(ruleKey).sort();
  const same = have.length === want.length && have.every((k, i) => k === want[i]) && (d.rules || []).length === want.length;
  return { d, same };
}

async function main() {
  const check = process.argv.includes('--check');
  const pls = fs.readFileSync(PLS_FILE, 'utf8');
  const rules = parsePls(pls);
  if (!rules.length) throw new Error('the PLS holds no alias rules');
  const hash = plsHash(pls);
  const lock = fs.existsSync(LOCK_FILE) ? JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8')) : null;

  if (check) {
    if (!lock) throw new Error('no pronunciation/rumi-es.json yet; nothing on the account to check');
    const { d, same } = await readBack(lock.id, rules);
    console.log(`account list ${d.id}, latest version ${d.latest_version_id}, ${d.latest_version_rules_num} rules`);
    console.log(`repo json version ${lock.version_id}: ${d.latest_version_id === lock.version_id ? 'is the latest' : 'IS NOT the latest'}`);
    console.log(`rules match the PLS: ${same ? 'yes' : 'NO'}; PLS unchanged since the json was written: ${lock.pls_sha256 === hash ? 'yes' : 'NO'}`);
    if (!same || d.latest_version_id !== lock.version_id || lock.pls_sha256 !== hash) process.exit(1);
    return;
  }

  let id;
  let versionId;
  if (!lock) {
    const made = await api('/v1/pronunciation-dictionaries/add-from-rules', {
      method: 'POST',
      body: JSON.stringify({ name: NAME, description: "Rumi's Spanish letter names. Source: rumi/pronunciation/rumi-es.pls", rules }),
    });
    id = made.id;
    versionId = made.version_id;
    console.log(`created list ${id}, version ${versionId}, ${made.version_rules_num} rules`);
  } else if (lock.pls_sha256 !== hash) {
    const set = await api(`/v1/pronunciation-dictionaries/${lock.id}/set-rules`, {
      method: 'POST',
      body: JSON.stringify({ rules }),
    });
    id = lock.id;
    versionId = set.version_id;
    console.log(`new version ${versionId} of list ${id}, ${set.version_rules_num} rules`);
  } else {
    console.log(`PLS unchanged since version ${lock.version_id}; nothing pushed`);
    id = lock.id;
    versionId = lock.version_id;
  }

  const { d, same } = await readBack(id, rules);
  if (!same) throw new Error(`the account copy of ${id} does not hold the PLS's ${rules.length} rules; json not written`);
  if (d.latest_version_id !== versionId) throw new Error(`the account's latest version is ${d.latest_version_id}, not ${versionId}; json not written`);
  const out = { name: NAME, id, version_id: versionId, rules: rules.length, pls_sha256: hash };
  fs.writeFileSync(LOCK_FILE, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`read back: ${d.rules.length} rules, all match the PLS. wrote ${path.relative(ROOT, LOCK_FILE)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`FAILED: ${e.message}`); process.exit(1); });
}
