# Certifications section: design

Date: 2026-12-23. Status: waiting for approval. This is the talv-pdf part of the epic MDI-1201, which holds the contract shared with the LLM service, the web app and the MCP service.

## Intent

A certificate is often the strongest evidence a career changer has for the new field. Today it prints inside Education, under or beside an old degree, and it can only move with the degrees. Tailoring should be able to put "Google UX Design Certificate, 2026" above ten years of teaching jobs.

Talvio stores certificates as education entries today (MDI-888, MDI-907), with an issue date only. The epic makes a certification its own entry in every repo, with an optional expiry date, credential ID and link. This repo's part is the list in `ResumeData` and a section on the page that can be ordered.

No new template. Skills first is already the career-change template, and every template has the "Relevant experience" and "Additional experience" split.

## Goals

- `ResumeData` can carry certifications apart from education.
- Every template in this repo prints them in a "Certifications" section that can be reordered with `sectionOrder`.
- A resume without certifications draws exactly as it does today.

## Non-goals

- A new template, or a "Bridge experience" section.
- The web app, LLM service and MCP service changes. They are sub-issues of MDI-1201 in their own repos.

## Anti-goals

- A certificate that disappears because of the template chosen.
- A certificate printed twice, once under Education and once under Certifications.

## Constraints

- A section is a group with a `section` name. It is hidden when its list is empty or missing (`when`), and a missing list draws no entries (fixed in 0.5.0 for `boardRoles`).
- The engine cannot pick entries of a list by a field's value, so one list cannot feed two sections.
- The web app keeps its own copies of the playground templates.

## Approaches

1. **A separate `certifications` list in `ResumeData` (chosen).** The caller splits certificates from education. Each template gets a section for the new list. Small changes in each repo, all following the `boardRoles` pattern.
2. **One education list, filtered by the engine.** No data change, but a new engine concept (choose entries by a field) with one user.
3. **An "Education and certifications" heading.** Cheapest, but certificates still move only with the degrees, which is the problem to solve.

Chosen on 2026-12-23: 1.

## Design

### Data

```ts
/** A certificate or licence. Kept apart from `education` so its section can be ordered on its own. */
export type FormattedCertification = {
  /** The certificate as written, for example `'AWS Certified Solutions Architect – Associate'`. */
  name: string;
  /** Who issued it, for example `'Amazon Web Services'`. */
  issuer?: string;
  /** Its dates, already formatted, for example `'Issued Mar 2024 · Expires Mar 2027'`. */
  date?: string;
  /** The credential ID as written on the certificate. */
  credentialId?: string;
  /** A link to the certificate or its verification page. Drawn as a clickable link. */
  url?: string;
  /** An optional line or list about it, for example what the programme covered. */
  description?: Content;
  kind: 'certification';
};

// ResumeData
/** Certificates and licences. Callers that pass them here leave them out of `education`. */
certifications?: Array<FormattedCertification>;
```

Only `name` is required: a certificate moved from education may have no issuer. An empty value takes no space in a row.

### Templates

All eight templates gain a `certifications` section with the heading "Certifications", in the heading style of the template's other sections. It shows only when the list has entries.

- **Entry layout:** the template's own education layout, with the name where the degree is, the issuer where the school is and the date where the dates are. In the single-column templates that is one row, "Name · Issuer" on the left and the date on the right. A second line holds "Credential ID: …" and the link in the muted colour, when there are any. Then the description. In `talvio`, where education is stacked in the side column, the certificate is stacked the same way.
- **Default position:** directly after `education` in every template's `defaultSectionOrder`. In `talvio` it sits in the side column under Education.
- **Engine:** one new text option, `prefix`, drawn before a value only when the value has text. The credential line uses it for "Credential ID: ", so a certification without an ID draws nothing there. The section needs no `when`: a group with no content draws no heading, as for `boardRoles`.
- **Executive:** its Education and Skills row gets the section name `education`. Unnamed, the row stays in place when sections are reordered, and with one more section after it a reversed order put it between "Relevant" and "Additional experience". The web app's copy of Executive needs the same change when it adds the section (MDI-1209).

### Fixture

A new `careerChange` fixture: a teacher moving into UX design, with two certifications (one with a description), skill groups, featured experience and a degree. It is the fixture to view Skills first with. Existing fixtures are left alone, so their snapshots must not change.

### Tests

- The engine draws a certifications list, and draws nothing for a missing or empty one.
- Every template draws each certificate's name, issuer and date under a "Certifications" heading, after Education by default.
- With `sectionOrder`, the section can be drawn above Experience.
- No "Certifications" heading without certifications.
- Regression snapshots of the existing fixtures are unchanged; the new fixture adds its own.

### Docs and release

README: the new field in the `ResumeData` table, the `kind` note, the section lists of the built-in templates, and a changelog entry. Release as 0.6.0.

## Other repos

See MDI-1201: its description carries the shared contract, the rules, the rollout order and the sub-issues.

## Left to the builder

- The exact items and spacing of the section in each template, matching that template's education section.
- The wording of the fixture.

## Risks

- A caller on 0.6.0 that moves certificates to the new list while using a template copy without the section loses them. The web app must add the section to its copies in the same release as the migration.
