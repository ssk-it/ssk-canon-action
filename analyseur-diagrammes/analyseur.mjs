// The parsers the Action gives the library, one per language — scopings
// 2026-074 and 2026-077: Mermaid under jsdom, Graphviz in WebAssembly.
//
// The versions are Skanon's (package.json): a check that accepts what the
// display refuses would be worse than no check. They live apart from the
// library's dependencies (2026-074, decision 04), so that whoever installs the
// library — Skanon first — does not receive a second engine.

import { JSDOM } from 'jsdom';
import { instance } from '@viz-js/viz';

/**
 * Mermaid's parser. Mermaid only runs with a DOM, which Node does not have;
 * Skanon, in the browser, gives its own (2026-074, decision 02).
 */
async function creerMermaid() {
  const { window } = new JSDOM('<!doctype html><html><body></body></html>');
  globalThis.window ??= window;
  globalThis.document ??= window.document;
  const { default: mermaid } = await import('mermaid');
  // The strictest level, as for display — ADR-langage-de-diagramme.
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
  return (texte) => mermaid.parse(texte);
}

/**
 * Graphviz's parser, under Node and without a DOM. A source is refused when
 * its rendering fails, with the first message of error level; a warning — the
 * width of accented characters, guessed without a font — leaves the drawing
 * whole, and is no error (2026-077, decision 07).
 */
async function creerDot() {
  const viz = await instance();
  return async (texte) => {
    const rendu = viz.render(texte, { format: 'svg' });
    if (rendu.status === 'success') return;
    const erreur = rendu.errors.find((e) => e.level === 'error') ?? rendu.errors[0];
    throw new Error(erreur?.message ?? 'Graphviz ne sait pas lire ce graphe');
  };
}

/** The parsers, by language: each resolves for a readable diagram, rejects with its engine's message otherwise. */
export async function creerAnalyseurs() {
  const [mermaid, dot] = await Promise.all([creerMermaid(), creerDot()]);
  return { mermaid, dot };
}
