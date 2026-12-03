// The diagrams of a specification — RG-verification-integrite, scopings
// 2026-074 and 2026-077.
//
// A Mermaid block that the renderer cannot read, or that carries an HTML
// entity, used to pass the check and only showed up when Skanon displayed it,
// in place of the drawing. A delivered scoping no longer changes: the error is
// refused here, while it can still be fixed.
//
// The library knows where diagrams are and what is wrong with them; it does
// not carry the renderer, which depends on the medium. The caller gives the
// parser — Mermaid under jsdom for the Action, the one Skanon already loads in
// the browser —, the same engine, at the same version, as the one that draws.
//
// A diagram is written in Mermaid, or in DOT when its layout carries the
// meaning (scoping 2026-077). Each block carries its language, and each
// language is read by its own engine: Graphviz for DOT. The HTML entities are
// Mermaid's fault only: DOT writes them in its HTML labels, and Graphviz
// decodes them (decision 07).

import { createError, createWarning } from './anomalies.mjs';

// A fenced block, at the start of a line: an indented sample of Markdown that
// shows a block is not one. ```graphviz is not a diagram: Skanon draws ```dot
// only, the name GitHub colours (scoping 2026-077, decision 06).
const BLOC = /^```(mermaid|dot)[ \t]*\n([\s\S]*?)^```[ \t]*$/gm;

/** The languages a diagram is written in, and the engine that draws each. */
export const LANGAGES = ['mermaid', 'dot'];

// An HTML entity is shown as is, or escaped a second time; its « ; » ends the
// statement of a sequence diagram. Mermaid's own codes (#60;) are not entities.
const ENTITE = /&(?:[A-Za-z][A-Za-z0-9]*|#[0-9]+|#x[0-9A-Fa-f]+);/;

function blocsDe(body) {
  return [...String(body ?? '').matchAll(BLOC)].map((m) => ({ langue: m[1], texte: m[2].replace(/\n$/, '') }));
}

/** An HTML entity, a fault only in a Mermaid block. */
function entiteDe(langue, texte) {
  return langue === 'mermaid' ? (texte.match(ENTITE)?.[0] ?? null) : null;
}

/**
 * The parser of a language. A function given alone is Mermaid's, as before
 * DOT: Skanon gave one, and keeps reading the Mermaid blocks with it.
 * Otherwise, one function per language: `{ mermaid, dot }`, either missing.
 */
function analyseurDe(analyser, langue) {
  if (typeof analyser === 'function') return langue === 'mermaid' ? analyser : undefined;
  return analyser?.[langue];
}

/** The first line of the renderer's message: the line at fault. The rest is a caret drawing, a list of expected tokens. */
function premiereLigne(e) {
  return String(e?.message ?? e).split('\n')[0].trim();
}

/**
 * The diagram blocks — Mermaid and DOT — of a loaded specification: rules,
 * architecture decisions and documents, scopings and their decisions. Each
 * says where it comes from, its rank there among the diagrams, from 1, as an
 * author counts them, and its language; a block of a scoping, or of one of its
 * decisions, also names that scoping.
 *
 * @returns {{source: string, rang: number, langue: 'mermaid' | 'dot', texte: string, cadrage?: string}[]}
 */
export function extraireDiagrammes(repo) {
  const diagrammes = [];
  const ajouter = (source, body, cadrage) =>
    blocsDe(body).forEach(({ langue, texte }, i) =>
      diagrammes.push({ source, rang: i + 1, langue, texte, ...(cadrage ? { cadrage } : {}) }));

  for (const collection of ['rules', 'decisions', 'architecture'])
    for (const [id, e] of repo[collection] ?? []) ajouter(e.path ?? id, e.body);

  for (const [id, c] of repo.cadrages ?? []) {
    const source = c.path ?? id;
    // A scoping read from a file carries its body; a scoping being written, in
    // Skanon, its statements indexed by target — as `checkRepo` accepts both.
    if (c.body === undefined && c.enonces instanceof Map)
      for (const [cible, texte] of c.enonces) ajouter(`${source} → ${cible}`, texte, id);
    else ajouter(source, c.body, id);
    for (const d of c.decisions ?? []) ajouter(`${source} — ${d.id}`, d.body, id);
  }
  return diagrammes;
}

/**
 * Blocks in a scoping not yet delivered — the one under review —, and only
 * there: what would stay wrong once delivered. A delivered scoping no longer
 * changes, and the document it projected only changes when another scoping is
 * merged; blocking on them would refuse every pull request of the repo, the one
 * that fixes them included. They are reported as warnings.
 */
function gravite(diagramme, livres) {
  return diagramme.cadrage && !livres.has(diagramme.cadrage) ? createError : createWarning;
}

/** The HTML entities in Mermaid diagrams, checked without a renderer. */
export function verifierEntites(repo, { livres = new Set() } = {}) {
  const anomalies = [];
  for (const d of extraireDiagrammes(repo)) {
    const entite = entiteDe(d.langue, d.texte);
    if (entite)
      anomalies.push(gravite(d, livres)('diagramme-entite-html', { source: d.source, rang: d.rang, entite }));
  }
  return anomalies;
}

/**
 * The diagrams the given parsers refuse. A parser resolves for a readable
 * diagram and rejects otherwise, with the renderer's message. `analyser` is
 * either one parser per language, `{ mermaid, dot }`, or a single function,
 * then Mermaid's — as before DOT. A language without a parser is not checked:
 * a caller that has none says nothing rather than a guess. Every block is
 * parsed, so that one run tells every fault.
 *
 * `livres` carries the delivered scopings, as for `checkRepo`: only a block of
 * a scoping under review is an error.
 *
 * @param {{analyser?: Analyseur | {mermaid?: Analyseur, dot?: Analyseur}, livres?: Set<string>}} [options]
 * @typedef {(texte: string) => Promise<unknown>} Analyseur
 */
export async function verifierDiagrammes(repo, { analyser, livres = new Set() } = {}) {
  const anomalies = [];
  for (const d of extraireDiagrammes(repo)) {
    const lire = analyseurDe(analyser, d.langue);
    if (!lire) continue;
    try {
      await lire(d.texte);
    } catch (e) {
      anomalies.push(gravite(d, livres)('diagramme-illisible', { source: d.source, rang: d.rang, langue: d.langue, erreur: premiereLigne(e) }));
    }
  }
  return anomalies;
}

// --- the catch-up of a faulty diagram in a delivered scoping — scoping 2026-076 ---

/**
 * The blocks that changed between two versions of a file, when nothing else
 * did: same text outside the blocks, same number of blocks, each in the same
 * language. Returns `null` otherwise — the change is then a modification of the
 * file, not a retouch of its diagrams (RG-cadrage-livre-immuable).
 *
 * @returns {{rang: number, langue: 'mermaid' | 'dot', avant: string, apres: string}[] | null}
 */
export function comparerBlocs(avant, apres) {
  const decouper = (texte) => {
    const blocs = [];
    // The opening fence stays in the template: a block that changes language
    // changes the text outside the blocks.
    const gabarit = String(texte ?? '').replace(BLOC, (tout, langue, contenu) => {
      blocs.push({ langue, texte: contenu.replace(/\n$/, '') });
      const debut = tout.indexOf('\n') + 1;
      return tout.slice(0, debut) + '\u0000\n' + tout.slice(debut + contenu.length);
    });
    return { gabarit, blocs };
  };
  const a = decouper(avant);
  const b = decouper(apres);
  if (a.gabarit !== b.gabarit || a.blocs.length !== b.blocs.length) return null;
  return a.blocs.flatMap(({ langue, texte }, i) =>
    texte === b.blocs[i].texte ? [] : [{ rang: i + 1, langue, avant: texte, apres: b.blocs[i].texte }]);
}

/**
 * Judges the retouched blocks of a catch-up: each must have been faulty, and
 * must no longer be. Faulty means a Mermaid block carrying an HTML entity, or
 * a block refused by the parser of its language — given as for
 * `verifierDiagrammes`. Without that parser, only the entities are judged: a
 * block without one, before or after, is left to the step that has the parser.
 * A retouch without a language is a Mermaid one, as before DOT.
 *
 * @param {{cadrage: string, chemin: string, rang: number, langue?: 'mermaid' | 'dot', avant: string, apres: string}[]} retouches
 * @param {{analyser?: Analyseur | {mermaid?: Analyseur, dot?: Analyseur}}} [options]
 */
export async function jugerRetouches(retouches, { analyser } = {}) {
  const anomalies = [];
  for (const r of retouches) {
    const langue = r.langue ?? 'mermaid';
    const lire = analyseurDe(analyser, langue);
    const faute = async (texte) => {
      const entite = entiteDe(langue, texte);
      if (entite) return entite;
      if (!lire) return null;
      try {
        await lire(texte);
        return null;
      } catch (e) {
        return premiereLigne(e);
      }
    };
    const params = { cadrage: r.cadrage, source: r.chemin, rang: r.rang };
    const avant = await faute(r.avant);
    // Without a parser, a block with no entity before cannot be told faulty
    // or readable: the judgement is left to the step that has one.
    if (avant === null && lire) anomalies.push(createError('rattrapage-bloc-lisible', params));
    const apres = await faute(r.apres);
    if (apres !== null) anomalies.push(createError('rattrapage-encore-fautif', { ...params, faute: apres }));
  }
  return anomalies;
}

/**
 * The entities a catch-up leaves in its retouched blocks — what can be judged
 * without a parser, synchronously, by the check itself.
 */
export function jugerEntitesDesRetouches(retouches) {
  return retouches.flatMap((r) => {
    const entite = entiteDe(r.langue ?? 'mermaid', r.apres);
    return entite
      ? [createError('rattrapage-encore-fautif', { cadrage: r.cadrage, source: r.chemin, rang: r.rang, faute: entite })]
      : [];
  });
}
