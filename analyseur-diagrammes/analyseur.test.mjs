// The Action's parsers, on the real Mermaid and the real Graphviz — scopings
// 2026-074 and 2026-077.
//
// What it protects: each parser refuses what Skanon cannot draw — the case
// that started it all, a sequence diagram whose « &lt; » ended the statement;
// a DOT source Graphviz cannot read — and accepts what it draws, a DOT source
// that Graphviz only warns about included.
//
//   node analyseur-diagrammes/analyseur.test.mjs   (after npm ci in analyseur-diagrammes)

import { creerAnalyseurs } from './analyseur.mjs';

const analyseurs = await creerAnalyseurs();
const failures = [];
let passed = 0;

async function attendu(nom, langue, texte, lisible, message) {
  let ok = true;
  let erreur = '';
  try {
    await analyseurs[langue](texte);
  } catch (e) {
    ok = false;
    erreur = String(e?.message ?? e);
  }
  if (ok !== lisible) failures.push(`${nom}: ${lisible ? `refusé à tort — ${erreur}` : 'accepté à tort'}`);
  else if (message && !erreur.startsWith(message)) failures.push(`${nom}: message « ${erreur} »`);
  else passed += 1;
}

await attendu('flux', 'mermaid', 'flowchart LR\n    A["image ‹branche›"] --> B', true);
await attendu('séquence', 'mermaid', 'sequenceDiagram\n    A->>B: publie br-‹branche›\n    B->>A: ok', true);
await attendu('séquence et entité', 'mermaid', 'sequenceDiagram\n    A->>B: publie br-&lt;branche&gt;\n    B->>A: ok', false);
await attendu('flèche fautive', 'mermaid', 'flowchart LR\n    A -- B', false);
await attendu('type inconnu', 'mermaid', 'pasUnDiagramme\n    A --> B', false);

// DOT: an HTML label carries entities, which Graphviz decodes (decision 07);
// the width of accented characters, guessed without a font, is a warning and
// not an error.
await attendu('graphe', 'dot', 'digraph g {\n  a -> b;\n}', true);
await attendu('étiquette HTML et entités', 'dot', 'digraph g {\n  a [label=<<b>Été</b> &amp; &lt;c&gt;>];\n  a -> b [xlabel="Chantier réalisé"];\n}', true);
await attendu('accolade fautive', 'dot', 'digraph g {\n  a -> }', false, 'syntax error in line 2');
await attendu('pas un graphe', 'dot', 'flowchart LR\n    A --> B', false);

// The command line, on a specification outside Git — no scoping delivered,
// so a fault blocks —, given by its path, with and without --base. Both
// languages are read: a Mermaid fault and a DOT fault are both told.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const racine = mkdtempSync(join(tmpdir(), 'diagrammes-'));
mkdirSync(join(racine, 'cadrages', '2026-001'), { recursive: true });
writeFileSync(join(racine, 'ssk-canon.yml'), 'schema_version: 1\nprojet: { nom: essai }\n');
writeFileSync(
  join(racine, 'cadrages', '2026-001', 'cadrage.md'),
  '---\nid: 2026-001\ntitre: Essai\ndomaines: []\nimpacts: []\n---\n\n```mermaid\nflowchart LR\n    A -- B\n```\n\n' +
    '```dot\ndigraph g {\n  a [label=<&lt;b&gt;>];\n  a -> b;\n}\n```\n\n```dot\ndigraph g {\n  a -> }\n```\n',
);
const verifier = new URL('./verifier.mjs', import.meta.url).pathname;
for (const extra of [[], ['--base', 'origin/main']]) {
  const r = spawnSync(process.execPath, [verifier, racine, ...extra], { encoding: 'utf8' });
  const lignes = r.stdout.split('\n').filter((l) => l.includes('✗'));
  const attendues = ['diagramme 1 : Mermaid', 'diagramme 3 : Graphviz ne sait pas le lire — syntax error in line 2'];
  if (r.status === 1 && lignes.length === 2 && attendues.every((a, k) => lignes[k].includes(a))) passed += 1;
  else failures.push(`ligne de commande ${extra.join(' ') || 'sans --base'} : code ${r.status}, ${r.stdout}${r.stderr}`);
}
rmSync(racine, { recursive: true, force: true });

console.log(`${passed} passed, ${failures.length} failure(s)`);
for (const f of failures) console.log(`  ✗ ${f}`);
if (failures.length) process.exit(1);
