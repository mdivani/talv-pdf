# talv-pdf

Source for [`@pdf-tlv/resume`](https://www.npmjs.com/package/@pdf-tlv/resume), a TypeScript library that renders PDF resumes from structured data and a declarative layout template. It is built on [pdf-lib](https://pdf-lib.js.org/) and powers resume export in [Talvio](https://www.talvio.co). See the [templates](https://www.talvio.co/templates) built on it, or try them in the [resume builder](https://www.talvio.co/resume). Made by [Mdivani Agency](https://www.mdivani.agency).

For installation, usage and the template format, see the [package README](packages/resume/README.md).

## Repository layout

| Path                         | Contents                                                            |
| ---------------------------- | ------------------------------------------------------------------- |
| `packages/resume/`           | The published package.                                              |
| `packages/resume/templates/` | Built-in templates: `talvio`, `ember` and `mint`.                   |
| `packages/resume/fixtures/`  | Sample resumes for previews and tests, including edge cases.        |
| `packages/resume/types/`     | Public types for resume data and templates.                         |
| `debt.md`                    | Known technical debt and its workarounds.                           |
| `playground/`                | Live preview for building templates. Not published.                 |
| `playground/templates/`      | Templates built and checked here but not released with the package. |
| `src/`                       | Re-exports the package for local use.                               |

## Development

The repo is a Yarn 4 workspace. You need Node.js 18 or later, because the library downloads custom fonts with the global `fetch`.

```sh
yarn install
cd packages/resume
yarn build
```

Run the unit tests from `packages/resume`:

```sh
yarn jest --rootDir . --preset ts-jest --testPathIgnorePatterns /dist/
```

## Template playground

The playground renders templates in the browser straight from the package source. Save a template, fixture or engine file and the preview updates in place, with no build step. It needs Node.js 20.19 or later, because it runs on Vite.

```sh
yarn playground
```

This opens `http://localhost:5173`. The **Watermark** switch draws the Talvio logo (`playground/logo-horizontal.svg`) on every page, as the `watermark.svg` option does. Pick a template, a fixture, fonts, an accent color and a type scale in the sidebar. The accent swatches are the colors offered in the Talvio web app. The fonts are either the built-in Helvetica, Times and Courier, Inter, or Inter with Source Serif 4 and IBM Plex Mono, downloaded from their publishers' releases. Your choices are kept in the URL, so you can bookmark or share a view. There are three views:

| View                     | Shows                                                                            |
| ------------------------ | -------------------------------------------------------------------------------- |
| One resume               | One template with one fixture, every page, at full size.                         |
| Template × every fixture | One template rendered with every fixture. Use it to catch overflow and clipping. |
| Fixture × every template | One fixture rendered with every template. Use it to compare templates.           |

To add a template to the package, create it in `packages/resume/templates/` and export it from `templates/index.ts`. To build one that is not released with the package, create it in `playground/templates/` and export it from `playground/templates/index.ts`. It shows up in the sidebar the same way, and the layout tests (`packages/resume/layout.spec.ts`) check it with every fixture. Import types from `../../packages/resume/types` there, so the tests can load it. The folder holds the new templates (`classic`, `minimal`, `skillsFirst`, `graduate`, `executive`, the reference for the web app's Executive template with board and advisory roles, and `progression`, the reference for its Progression template, with a timeline inside each company's roles), with building blocks in `shared.ts`, each with a layout for the roles of an experience group and the featured sections, and `engineDemo`, which uses every engine option; check it after changing the engine. To add a fixture, create it in `packages/resume/fixtures/` and add it to the `fixtures` object in `fixtures/index.ts`. Both show up in the sidebar on save.

| Fixture                  | Checks                                                                                                                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `entry`, `mid`, `senior` | The sample resumes used for the template picker in the Talvio web app. `mid` and `senior` also have skill groups and a stack per role, and `senior` has headline achievements; `entry` has none, to show the fallbacks.              |
| `executive`              | A chief technology officer with board and advisory roles, including one with no organisation description or note and one with a long organisation name.                                                                              |
| `grouped`                | Experience groups: three roles at one company, four projects through an agency, and one ordinary job. Runs onto a second page.                                                                                                       |
| `featured`               | The `senior` resume with its third job featured, which templates with a featured section print first under its own heading.                                                                                                          |
| `groupedFeatured`        | Both together: the `grouped` resume with its agency group featured, so a whole group leads under "Relevant experience".                                                                                                              |
| `careerChange`           | A teacher moving into UX design, for the Skills first template: skill groups, featured design work, and three certifications, one with a credential ID, a link and a description, one with an expiry date, and one with only a name. |
| `groupedMixed`           | A group that holds both roles and projects: two jobs at a consultancy and two client projects done there, in date order, then one ordinary job.                                                                                      |
| `progression`            | Twelve years at one company with three promotions, an earlier employer with one, then a single job without roles, for the Progression template. Each company has a line about it.                                                    |
| `minimal`                | Only `name` and `role`, so every optional section is empty.                                                                                                                                                                          |
| `longText`               | Long names, titles, URLs and an unbroken word, to catch text that runs past its column.                                                                                                                                              |
| `multiPage`              | Enough experience to break across pages.                                                                                                                                                                                             |
| `richText`               | Bold and italic runs, empty paragraphs and lists in the rich-text descriptions of experience, education, projects and recommendations.                                                                                               |
| `international`          | Accented Latin, Greek and Cyrillic, plus Georgian, which the default font does not cover.                                                                                                                                            |

## Upgrading the Talvio web app to 0.5.0

The package README lists [everything that changed](packages/resume/README.md#upgrading-from-04). For talvio-web-app:

1. **Line height.** `generateResumePdfBytes` in `lib/services/resume-pdf.server.ts` passes `leading: 'md'`. Remove it, or the PDFs keep the old 1.1 line height. Do the same wherever the browser preview creates the service.
2. **Side margins.** The engine's side margins went from 20 to 36 points. `page()` in `lib/pdf-templates/shared.ts` adds `{ x: 'xl' }` (24 points) on top, which would now give 60 points. Change its default to `{ x: 'lg' }` for 48 points, as `playground/templates/shared.ts` does.
3. **Copy the template changes** from `playground/templates/` into `lib/pdf-templates/` for classic, minimal, skills first, graduate and executive:
   - `entries()` in `shared.ts` sets `entryGap: 'lg'`.
   - Sizes, from `shared.ts`: section titles `SECTION_TITLE` (13 points), job titles and the company of a group `JOB_TITLE` (12), role titles in a group `ROLE_TITLE` (11). They are points at the `md` font size and scale with it. Section titles keep `margins: { top: 'lg', bottom: 'lg' }` (`bottom: 'md'` in executive).
   - Minimal: its section titles are no longer in capitals, and its label column is 152 points wide, so a 13 point title fits.
   - **Compact is dropped.** It has no playground copy any more: at the new sizes it is no longer compact. Decide what resumes that use the app's compact template move to before removing it there.
   - Executive: the Board and advisory roles section, and Tools and Languages under their own sub-headings.
4. **The other own templates** (banner, sidebar, technical, timeline) have no playground copy. Give them the same `entryGap` and title margins, and check banner and sidebar, whose coloured bands reach the page edge, with the wider margins.
5. **Links.** `email`, `phone`, `url`, `primaryProfile` and `formattedUrl` are now clickable, and URLs lose `https://` and `www.` in the engine. `formattedUrl` can go: pass `url` and the engine shortens it. Links inside rich-text descriptions are still plain text.
6. **Paragraph gap.** Paragraphs and lists in a description now sit 0.3 of a line apart. `detailParagraphs` in `lib/models/resume-document.ts` makes one paragraph per line of the details field, so every line a user typed gets that gap. To keep lines together, join them with a `hardBreak` and start a new paragraph only at a blank line.
7. **Section names.** Applicant tracking systems look for standard headings. Consider "Skills" for "Core strengths" and "Key skills", and "Summary" for "Profile".
8. **Experience groups and featured experience** (epic MDI-1182). The engine draws roles inside an experience entry and splits `featured` entries into their own section. Until the app sends `roles` or `featured`, nothing changes. The data is MDI-1185 and the editor MDI-1186. For the app's own templates (MDI-1187), copy `roles` and `experienceSections` from `playground/templates/shared.ts`, and the `jobs` function of each template; a template without a role layout prints one entry per role with the company repeated.
9. **The accent colour.** On text, every template uses the selected colour only for the name, section titles, and the roles of a group (each role's title and client). A company, including a group's company, is always in the text colour, and a job under "Relevant experience" looks like any other job; a featured group follows the group rule. Icons, lines, borders and bars may use it too. A job's title, a header's role line, and small labels such as "Tools:" are in the text colour. Classic now takes the colour as well. Apply the same rule to the app's own templates.
10. **Check before release.** Every PDF changes, and most resumes get longer: a resume that filled one page may now run onto a second. Re-render the template picker previews and the samples on the public pages, and re-check the one-page promise in tailoring and the MCP instructions.

## Releasing

Releases are published by GitHub Actions ([`.github/workflows/publish.yml`](.github/workflows/publish.yml)) when a pull request is merged into `main`.

1. In your PR, bump `version` in `packages/resume/package.json`.
2. Merge the PR. The workflow builds the package, runs the tests, publishes to npm with provenance, and pushes a `v<version>` tag.

If the version in `package.json` is already on npm, the workflow builds and tests but publishes nothing. You can also start it by hand from the Actions tab.

`yarn build` deletes `dist` before compiling, so files from deleted sources are never published. Test files (`*.spec.ts`) are excluded from the build.

### One-time npm setup

The workflow uses npm trusted publishing, so no npm token is stored in GitHub. On npmjs.com, open the `@pdf-tlv/resume` package settings and add a trusted publisher:

| Field                | Value          |
| -------------------- | -------------- |
| Publisher            | GitHub Actions |
| Organization or user | `mdivani`      |
| Repository           | `talv-pdf`     |
| Workflow filename    | `publish.yml`  |

## License

MIT
