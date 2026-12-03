[Contents](../../README.en.md#documentation) · [Français](../verification.md)

# Verification only

`appliquer: false` never modifies the référentiel. The action fails if a cadrage is inconsistent, or if the référentiel has drifted from its cadrages:

```yaml
- uses: actions/checkout@v4
  with:
    # the immutability check compares two states: without the history, it
    # fails instead of pretending it took place
    fetch-depth: 0
- uses: ssk-it/ssk-canon-action@main
  with:
    referentiel: '.'
    appliquer: 'false'
```

What it catches, which the format alone does not guarantee: an impact on a rule that does not exist, a missing statement for a creation or a modification, a link to an unknown entity, a rule repealed by an undelivered cadrage.

It also reads **the diagrams** (scopings 2026-074 and 2026-077): each
` ```mermaid ` or ` ```dot ` block of rules, decisions, architecture documents,
scopings and their decisions. A block its engine cannot read — Mermaid, or
Graphviz for DOT —, or a Mermaid block that carries an HTML entity (`&lt;`,
`&gt;`…), is refused — in a scoping not yet delivered. DOT uses entities in its
HTML labels (`label=<…>`), and Graphviz reads them; a Graphviz warning does not
block. A ` ```graphviz ` block is not a diagram. Elsewhere it is reported without
blocking: the document a scoping projected only changes when another scoping is
merged, and a delivered scoping is only caught up by a pull request that
rewrites nothing but its faulty blocks (scoping 2026-076). Nothing else may
change under its folder; each retouched block must have been faulty on the main
branch, and must read now. Mermaid and Graphviz are at the version that
draws in Skanon, and run in a separate step of the action, with no token in
their environment (ADR-langage-de-diagramme). For angle brackets in a label, write
`‹ ›`, or a Mermaid entity: `#60;` for `<`, `#62;` for `>`.

It also checks the `identite/` directory, where a référentiel can hold its project's visual identity. Nothing declares it: the file names are authoritative, and a misnamed file would otherwise be ignored silently.

- **Allowed names**: `symbole` and `logotype`, optionally followed by `-clair` or `-sombre` — `symbole.svg`, `logotype-sombre.png` —, and a `README.md`.
- **Allowed formats**: SVG, WebP and PNG, in that order of preference.
- **Weight**: 100 KiB at most per file.

Another name, another format or an exceeded weight is an error. The same name in several formats, or a variant without its twin when no unsuffixed version covers the other background, is reported without blocking. The directory is not a content directory: its files are not read as entities.

As soon as the pull request is **ready for review**, the action also checks the state the référentiel will have **once that pull request is merged**: the cadrages it carries are taken as delivered there. What the delivery will require — the file of each created rule, its link to a feature — is thus asked for while there is still time to write it, rather than discovered after the merge, when the propagation stops and there is no pull request left to fix. A draft is exempt: it announces no delivery, and keeping it red all the time would make people stop reading it.

The derived indexes — `cree_par`, `modifie_par` — are excluded from this check: the propagation writes them, after the merge.

On the main branch, **the verification does not need to be triggered**: the propagation already runs there, and checks the référentiel it has just written. Two checks on the same push read each other out of step — the one that does not write reports the state before the other, and fails on every delivery of a cadrage that creates a rule.
