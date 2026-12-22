# Experience Groups and Featured Experience Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `@pdf-tlv/resume` draws an experience entry that holds roles (a group), and splits featured experience into its own section, in 0.5.0.

**Architecture:** Groups are resolved where data is mapped to the template (`utils.ts`): an entry with roles becomes a field whose items are the group heading and whose `subEntries` are one mapped field per role, or, in a template without a role layout, several ordinary entries. The drawing code (`resume-pdf.service.ts`) only learns to draw `subEntries` after a field's items. The featured split is a pure function on the data, run before mapping.

**Tech Stack:** TypeScript, pdf-lib, Jest with ts-jest, Yarn 4 workspace.

**Spec:** `docs/superpowers/specs/2026-12-22-experience-groups-and-featured-design.md`. Linear: MDI-1183, sub-issue of the epic MDI-1182.

## Global Constraints

- Work in `packages/resume` unless a path says otherwise. Run tests from there: `yarn jest --rootDir . --preset ts-jest --testPathIgnorePatterns /dist/` (add `--testPathPatterns <name>` for one file). Type-check with `npx tsc --noEmit -p .` there and `npx tsc --noEmit -p playground` from the repo root. Format with `npx prettier --write` before each commit.
- Branch `feature/mdi-1175-board-roles`. Its last commit is `chore(release): bump @pdf-tlv/resume to 0.5.0` and must stay last. Before Task 1: `BUMP=$(git rev-parse HEAD) && git reset --hard HEAD~1`. After the last task: `git cherry-pick $BUMP`. Never push.
- Commit messages: Conventional Commits, scope `resume`, footer `Refs: MDI-1183`, then the `Co-Authored-By` line the session gives.
- An entry with missing or empty `roles` draws exactly as today. The regression snapshots of every existing fixture must stay unchanged through every task; only snapshots of new fixtures are written.
- Up to 6 roles in a group is the web app's limit. The engine draws any number.
- The key of the nested list is `roles`. The key of the featured list is `featuredExperience`. The fallback's company text for an agency role with a client is `` `${client} (via ${company})` ``.
- Default space between roles: `'md'`. Default role indent: none. A group heading is not repeated after a page break.
- `columns` and `nested` on one field: `nested` is ignored and the fallback applies.

## Review Focus

1. **`roles: []`, or `roles` on an entry that also has a `jobTitle`:** an empty list draws the entry as an ordinary one; a non-empty list makes it a group whatever `jobTitle` says. (Task 1)
2. **A role with only a `jobTitle` and `dateRange`** (no description, no client, no stack): its missing lines take no space and it still keeps apart from the next role by the role gap. (Task 3)
3. **A group long enough to cross two page breaks, and one whose heading lands on the last line of a page:** no heading ends a page; every role is drawn once. (Task 4)
4. **Featured flags with a template that has no `featuredExperience` field, and a caller that passes `featuredExperience` itself:** every entry is drawn exactly once, in the given order; the caller's list is ignored. (Task 5)
5. **A section order that moves `experience`, with featured entries:** "Relevant experience" stays directly above "Additional experience". (Task 6)

---

### Task 1: Types and the fallback expansion

**Files:**

- Modify: `types/resume.types.ts`, `utils.ts`
- Test: `utils.spec.ts`

**Interfaces:**

- Produces, in `types/resume.types.ts`:
  - `FormattedExperienceRole` = `{ jobTitle: string; client?: string; dateRange: string; employmentType?: string; locationType?: string; description?: Content; stack?: Array<string>; kind: 'experienceRole' }`
  - on `FormattedExperience`: `roles?: Array<FormattedExperienceRole>`, `groupKind?: 'company' | 'agency'`, `featured?: boolean`
  - on `ResumeData`: `featuredExperience?: Array<FormattedExperience>` (doc comment: set by the engine, callers don't pass it)
  - `NestedEntries<T extends TemplateItem>` = `{ name: string; heading: T[]; items: T[]; gap?: Size; entryGap?: Size; headingItems?: number; indent?: Size }`
  - on `Field<T>`: `nested?: NestedEntries<T>` and `subEntries?: Field<T>[]` (doc comment: set by the engine for an entry that has nested entries; templates don't set it)
- Produces, in `utils.ts`: `export function expandNested(entry: Record<string, any>, key?: string): Record<string, any>[]` with `key` defaulting to `'roles'`.

Doc comments for the new type fields are in the spec's Data and Templates sections; copy their wording.

- [ ] **Step 1: Write the failing tests** in `utils.spec.ts`, in a new `describe('expandNested')`:

```ts
const group = {
  company: 'Northwind',
  companyWithEmploymentType: 'Northwind • Full-time',
  employmentType: 'Full-time',
  jobTitle: '',
  dateRange: '2020 - Present',
  description: para('About Northwind.'),
  featured: true,
  kind: 'experience',
  roles: [
    {
      jobTitle: 'Staff Engineer',
      dateRange: '2024 - Present',
      description: para('A'),
      kind: 'experienceRole',
    },
    {
      jobTitle: 'Lead',
      dateRange: '2020 - 2023',
      employmentType: 'Contract',
      kind: 'experienceRole',
    },
  ],
};

it('makes one ordinary entry per role, with the company repeated', () => {
  const [first, second] = expandNested(group);
  expect(first).toMatchObject({
    company: 'Northwind',
    jobTitle: 'Staff Engineer',
    dateRange: '2024 - Present',
    description: para('A'),
    featured: true,
    kind: 'experience',
  });
  expect(first.roles).toBeUndefined();
  expect(second).toMatchObject({
    jobTitle: 'Lead',
    employmentType: 'Contract',
    companyWithEmploymentType: 'Northwind • Contract',
  });
  // The group's own description has no place in a flat entry.
  expect(second.description).toBeUndefined();
});

it('names the client before the agency', () => {
  const [entry] = expandNested({
    ...group,
    groupKind: 'agency',
    roles: [{ ...group.roles[0], client: 'Acme' }],
  });
  expect(entry.company).toBe('Acme (via Northwind)');
  expect(entry.companyWithEmploymentType).toBe('Acme (via Northwind) • Full-time');
});

it('returns an entry without roles, or with none, as it is', () => {
  const plain = { company: 'Brightline', jobTitle: 'Developer', kind: 'experience' };
  expect(expandNested(plain)).toEqual([plain]);
  expect(expandNested({ ...plain, roles: [] })).toEqual([{ ...plain, roles: [] }]);
});
```

`para` comes from `./fixtures/helpers`.

- [ ] **Step 2: Run** `--testPathPatterns utils`. Expected: FAIL, `expandNested` is not exported.
- [ ] **Step 3: Add the types and implement `expandNested`.** Each result is the entry's fields, overridden by the role's, without the nested key; `description` is the role's only; `company` and `companyWithEmploymentType` follow the rules in Global Constraints and the tests (`companyWithEmploymentType` is the company alone when there is no employment type); `kind` is `'experience'`.
- [ ] **Step 4: Use it in `mapFieldItems`** (`utils.ts`): for a `source: 'objects'` field whose `nested` is missing, or that has `columns > 1`, expand every entry with `expandNested` before mapping its items.
- [ ] **Step 5: Run** the whole suite and `tsc`. Expected: PASS, snapshots unchanged.
- [ ] **Step 6: Commit** `feat(resume): types for experience groups, and a flat fallback for them`.

### Task 2: Fixtures and what the layout tests check

**Files:**

- Modify: `fixtures/helpers.ts`, `fixtures/index.ts`, `layout.spec.ts`, `/README.md` (fixture table)
- Create: `fixtures/grouped.ts`, `fixtures/featured.ts`

**Interfaces:**

- Produces, in `fixtures/helpers.ts`:
  - `role(jobTitle: string, dateRange: string, items: string[], client?: string): FormattedExperienceRole` (description is `bullets(items)`, or undefined for no items)
  - `group(company: string, dateRange: string, roles: FormattedExperienceRole[], groupKind?: 'company' | 'agency'): FormattedExperience` (`jobTitle: ''`, `companyWithEmploymentType: company`)
- Produces fixtures, registered in `fixtures/index.ts` after `executive`:
  - `grouped`: a company group with three roles (the `senior` fixture's two Northwind jobs plus one earlier role with a title and dates only), then an agency group "Fjord Talent" with four projects (each with a `client` and a `jobTitle`, two to three bullets), then one ordinary job. Long enough to reach a second page at the `md` font size.
  - `featured`: the `senior` fixture with `featured: true` on its third job (Brightline Studio) and nothing else changed.

- [ ] **Step 1: Extend `layout.spec.ts`** so the existing checks see roles:
  - `orphanHeadings`: add to `headings` every group's `company` and every role's `jobTitle` and `client`, from `experience`.
  - `missingRichTextWords`: include the `description` of every role of `experience`.
- [ ] **Step 2: Add the helpers and fixtures, and the two README rows.**
- [ ] **Step 3: Run** the whole suite. Expected: PASS in all nine templates through the Task 1 fallback; 24 new regression snapshots written (two fixtures, three templates, four sizes); none changed.
- [ ] **Step 4: Commit** `test(resume): fixtures for experience groups and featured experience`.

### Task 3: Draw a group with a role layout

**Files:**

- Modify: `utils.ts`, `resume-pdf.service.ts`, `README.md` (Fields table: `nested`)
- Test: `engine.spec.ts`

**Interfaces:**

- Consumes: `NestedEntries`, `Field.subEntries` (Task 1); `group`, `role` (Task 2).
- Produces: `mapFieldItems` sets, for an entry with a non-empty `data[nested.name]` and no `columns`, `items` mapped from `nested.heading` against the entry, and `subEntries`: one `Field<Item>` per role with `name: nested.name`, `source: 'objects'`, `items` mapped from `nested.items` against the role, `gap: nested.gap ?? field.gap`, `entryGap: nested.entryGap ?? 'md'`, `headingItems: nested.headingItems`, and the parent's `aside`. An entry without roles keeps the field's own `items` and gets no `subEntries`.
- Produces: `hasContent` (`utils.ts`) counts a field as filled when its items or any of its `subEntries` have text.
- Produces: `writeField` (`resume-pdf.service.ts`) draws a field's `subEntries` after its items with `writeEntries`, at `x + spacing(nested.indent)` and a width reduced by the same, the first one a field `gap` below the heading. The field's result ends after the last role.
- Produces, for a field with `aside`: the column applies to each role (its `aside.name` item goes in the left column), not to the group heading, which is drawn in the content column at its full width. `FieldResult` gets `subMarkers?: Marker[]`, one per role when `aside.rule` is set; `writeTimeline` runs its rule through a group's `subMarkers` in order, and a group has no marker of its own.

- [ ] **Step 1: Write the failing tests** in `engine.spec.ts`, `describe('nested entries')`, with this template and data:

```ts
const jobs = (indent?: 'lg'): Template => ({
  groups: [
    section('experience', [
      {
        name: 'experience',
        source: 'objects',
        gap: 'sm',
        entryGap: 'lg',
        items: [text('jobTitle'), text('company')],
        nested: {
          name: 'roles',
          indent,
          heading: [text('company'), text('dateRange')],
          items: [text('jobTitle'), text('client'), text('dateRange')],
        },
      },
    ]),
  ],
});
const data: ResumeData = {
  name: 'Maya',
  role: 'Engineer',
  experience: [
    group('Northwind', '2020 - Present', [
      role('Staff Engineer', '2024 - Present', []),
      role('Lead', '2020 - 2023', []),
    ]),
    { ...exp('Brightline', 'Full-time', 'Developer', '2016 - 2020', []), description: undefined },
  ],
};
```

- `'draws the heading once, then each role'`: the drawn texts are exactly `['Northwind', '2020 - Present', 'Staff Engineer', '2024 - Present', 'Lead', '2020 - 2023', 'Developer', 'Brightline']`.
- `'keeps roles closer than entries'`: with 10 pt text at 1.2 line height, the baseline of `'Lead'` is `12 + 6` below that of `'2024 - Present'` (role gap `md`), and `'Developer'` is `12 + 12` below `'2020 - 2023'` (entry gap `lg`).
- `'indents the roles, not the heading'`: with `jobs('lg')`, `'Staff Engineer'` is at `x = 36 + 12` and `'Northwind'` at `36`.
- `'takes no space for what a role lacks'` (Review Focus 2): no drawn text is empty, and `'Lead'` is one line below `'2024 - Present'` plus the role gap, as above, with `client` missing on both roles.
- `'draws an entry with an empty list of roles as an ordinary entry'` (Review Focus 1): with `roles: []` on the Brightline entry, the texts are unchanged.
- `'puts each role's date in the date column, and the heading beside it'`: add `aside: { name: 'dateRange', width: 80 }` to the field. Expect `'2024 - Present'` at `x = 36`, `'Staff Engineer'` and `'Northwind'` at `x = 36 + 80 + 6`, and the group's `'2020 - Present'` on the line below `'Northwind'` at that same x.
- `'marks every role on a timeline'`: with `aside: { name: 'dateRange', width: 80, rule: {} }`, `record()` returns three circles (two roles and the Brightline job), in page order, at one x.
- [ ] **Step 2: Run** `--testPathPatterns engine -t "nested entries"`. Expected: FAIL.
- [ ] **Step 3: Implement** the mapping, `hasContent` and the drawing as in Interfaces.
- [ ] **Step 4: Run** the whole suite. Expected: PASS, snapshots unchanged (no template uses `nested` yet).
- [ ] **Step 5: Document `nested`** in the package README's Fields table, with its seven keys, and add one sentence on the fallback.
- [ ] **Step 6: Commit** `feat(resume): draw the roles of an experience group`.

### Task 4: Page breaks for groups

**Files:**

- Modify: `resume-pdf.service.ts`
- Test: `engine.spec.ts`

**Interfaces:**

- Consumes: `subEntries` drawing (Task 3).
- Produces: in `writeField`, the look-ahead of a group's first heading item (`keepWithNext`) also covers the rest of the group heading, the field gap, and the first role's heading with its two lines (`entryHeadHeight` of the first role's first item with text, plus that role's `headingItems`). `entryHeight` adds the height of a field's `subEntries`.

- [ ] **Step 1: Write the failing tests**, `describe('nested entries across pages')`, with the Task 3 template and a description item added to the role items (`{ type: 'content', name: 'description', margins: { top: 'sm' } }`):
  - `'moves a group heading to the next page with its first role'`: put enough ordinary jobs before the group that the group heading would be the last line of page 1 (build the data in a loop and find the count where `'Northwind'` first lands within 30 points of the bottom margin without the fix). Expect `'Northwind'` and `'Staff Engineer'` on the same page.
  - `'draws every role once across two page breaks'` (Review Focus 3): a group of 12 roles with eight bullets each. Expect three pages, each role title drawn exactly once, and `'Northwind'` drawn exactly once.
- [ ] **Step 2: Run** them. Expected: the first FAILS.
- [ ] **Step 3: Implement** the look-ahead and `entryHeight`.
- [ ] **Step 4: Run** the whole suite, including the `grouped` fixture's layout checks from Task 2. Expected: PASS.
- [ ] **Step 5: Commit** `fix(resume): keep a group heading with its first role across pages`.

### Task 5: The featured split

**Files:**

- Modify: `utils.ts`, `README.md` (Resume data table)
- Test: `utils.spec.ts`

**Interfaces:**

- Produces: `export function splitFeatured(data: ResumeData, template: Template): ResumeData`, called first in `mapDataToTemplate`. It never mutates `data`.
  - The template "has the field" when any field at any depth is named `featuredExperience`.
  - With the field, and some but not all `experience` entries `featured`: returns `featuredExperience` (the featured entries) and `experience` (the rest), each in the given order.
  - In every other case: returns `experience` as given and `featuredExperience: undefined`, whatever the caller passed.

- [ ] **Step 1: Write the failing tests**, `describe('splitFeatured')`, with `a`, `b`, `c` three `exp(...)` entries, `b` featured, and two templates: `plain` (one `experience` field) and `both` (a `featuredExperience` field and an `experience` field):
  - `splitFeatured({ ...d, experience: [a, b, c] }, both)` gives `featuredExperience: [b]`, `experience: [a, c]`.
  - With `plain`: `experience: [a, b, c]`, `featuredExperience: undefined`.
  - With `both` and every entry featured, and with none featured: `experience` as given, `featuredExperience: undefined`.
  - With `plain` and a caller-passed `featuredExperience: [a]` (Review Focus 4): `featuredExperience: undefined`, `experience` as given.
  - The input object and its `experience` array are unchanged afterwards.
- [ ] **Step 2: Run** `--testPathPatterns utils`. Expected: FAIL.
- [ ] **Step 3: Implement** and call it in `mapDataToTemplate`.
- [ ] **Step 4: Add an engine test** in `engine.spec.ts` (Review Focus 4): render `featured` (the fixture) with `talvio` before Task 6 changes it, and expect each of the four job titles drawn exactly once, in the fixture's order.
- [ ] **Step 5: Run** the whole suite. Expected: PASS, snapshots unchanged.
- [ ] **Step 6: Document** `roles`, `groupKind`, `featured` and `featuredExperience` in the Resume data section of the package README.
- [ ] **Step 7: Commit** `feat(resume): split featured experience into its own list`.

### Task 6: Templates

**Files:**

- Modify: `templates/talvio.ts`, `templates/ember.ts`, `templates/mint.ts`, `/playground/templates/shared.ts`, `/playground/templates/{classic,compact,minimal,skills-first,graduate,executive}.ts`, `playground-templates.spec.ts`, `engine.spec.ts` (Task 5's Step 4 test), `README.md`, `/README.md`
- Test: `playground-templates.spec.ts`, `layout.spec.ts`, `regression.spec.ts`

**Interfaces:**

- Consumes: `nested` (Tasks 3 and 4), `splitFeatured` (Task 5).
- Produces, in `/playground/templates/shared.ts`: `experienceSections(heading: (text: string) => LabelItem | undefined, field: (name: string) => Field<ItemStyle>, extra?: Partial<Group<ItemStyle>>): Group<ItemStyle>[]`, returning three groups with `section: 'experience'`: `heading('Relevant experience')` with `field('featuredExperience')` and `when: 'featuredExperience'`; `heading('Additional experience')` with `field('experience')` and `when: 'featuredExperience'`; `heading('Experience')` with `field('experience')` and `unless: 'featuredExperience'`.

Role layout, the same idea in every template: the group heading is the template's company text in the weight it gives a job's first line, with the group's `dateRange` where the template puts a job's dates, then the group's `description` if any. A role is the template's job entry without the company: `jobTitle` in the job-title style, `client` beside it after the template's separator (or on the line below where the template puts the company below), the role's `dateRange` where a job's dates go, `locationType` where the template shows it, then the description and, where the template shows it, the stack. No indent. `headingItems` matches the template's job entry minus the company line.

- [ ] **Step 1: Write the failing tests** in `playground-templates.spec.ts`, for every playground template:
  - `'draws a group heading once and every role'`: with `fixtures.grouped`, `'Northwind Health'` is drawn exactly once, every role's `jobTitle` and `client` is drawn, and `'Fjord Talent'` exactly once.
  - `'puts featured experience under its own heading'`: with `fixtures.featured`, the template's "Relevant experience" heading text is drawn, then `'Senior Frontend Developer'`, then its "Additional experience" heading, then `'Staff Software Engineer'`; its plain "Experience" heading is not drawn. Compare heading texts case-insensitively, since some templates print capitals.
  - `'keeps the two experience sections together when sections are reordered'` (Review Focus 5): with `sectionOrder` reversed, nothing is drawn between the last featured entry and the "Additional experience" heading except that entry's own lines.
  - Update `'shows only the sections that have data'` only if it fails: with one experience entry it must still show exactly the plain "Experience" heading.
- [ ] **Step 2: Run** `--testPathPatterns playground-templates`. Expected: FAIL.
- [ ] **Step 3: Add `experienceSections` and the role layouts** to the six playground templates. In `minimal`, the headings wrap in its label column; in `compact`, roles use its `'sm'` gap between role lines.
- [ ] **Step 4: Do the same in `talvio`, `ember` and `mint`**, written out in their own style (they don't use `shared.ts`). In `talvio` the three groups go in the main column where the experience group is now.
- [ ] **Step 5: Change Task 5's engine test** to expect the split in `talvio`: `'Senior Frontend Developer'` first, then the other three in order.
- [ ] **Step 6: Run** the whole suite. Expected: every existing fixture's snapshot unchanged; the 24 snapshots of `grouped` and `featured` differ and are re-recorded with `--ci=false -u --testPathPatterns regression`. If any other snapshot differs, the change altered an ordinary entry: fix the template, don't update the snapshot.
- [ ] **Step 7: Look at the result.** Start the playground (`yarn playground` from the repo root) and check `grouped` and `featured` in all nine templates at `md` and `lg`, with the Inter font choice: group headings, role spacing, the two section headings, page two of `grouped`.
- [ ] **Step 8: Update the READMEs.** Package README: the built-in templates' section table, and "Upgrading from 0.4" (new data and the `nested` option; the fallback). Root README: the playground paragraph, and in "Upgrading the Talvio web app to 0.5.0" a step that points to MDI-1185, MDI-1186 and MDI-1187 and says to copy the role layouts and `experienceSections` from `playground/templates/`.
- [ ] **Step 9: Commit** `feat(resume): role layouts and featured sections in every template`.

### Task 7: Finish

- [ ] **Step 1:** `git cherry-pick $BUMP`, then run the whole suite, both type checks and `npx prettier --check` on the changed files. Expected: all pass, `packages/resume/package.json` at `0.5.0`, the bump commit last.
- [ ] **Step 2:** Comment on MDI-1183 with the commits, the test counts and anything the web tickets should know that the READMEs don't say.
