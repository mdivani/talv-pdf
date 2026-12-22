# Experience groups and featured experience: design

Date: 2026-12-22. Status: approved on 2026-12-22.

## Intent

Two kinds of career read badly as a flat list of jobs:

1. **Long tenure with promotions.** Someone who spent ten years at one company in four roles has to repeat the company four times. The progression, which is the point, is hard to see.
2. **Freelance or contract work through an agency.** Someone who did eight projects through one agency has eight entries that look like eight short jobs.

Both need one heading (the company or the agency) with sub-entries under it. Each sub-entry keeps its own title, dates, description and bullets.

Separately, a resume tailored to a job should be able to lead with the experience that matters for that job, even when it is not the most recent. Recruiters expect the newest job first, so the page has to say why the order is different.

## Goals

- An experience entry can be a **group**: a heading with a list of **roles** under it.
- One data shape serves both cases, and the data says which it is. For promotions, the heading is the company and each role is a job title. For agency work, the heading is the agency and each role is a client or project, with the person's own job title on it.
- Groups are ordinary entries of the experience list. They sort by date with the other entries by default, and the user can reorder them, and the roles inside one, by hand.
- A resume can mark entries or whole groups as **featured**. Featured experience prints first under "Relevant experience", and the rest under "Additional experience". Each section is in its own order.
- Every template keeps working. One that has no layout for roles prints each role as a normal entry.
- Existing resumes and their PDFs do not change.

## Non-goals

- Nesting deeper than one level (a group inside a group).
- Grouping without the user's say. Import shows a group it found in the import review, where the user can split it; tailoring never creates or dissolves a group.
- Offering to group the repeated companies of profiles that already exist.
- Featuring anything but experience (projects, education).
- Featuring a single role of a group. A group is featured as a whole.
- Work in the other repos as part of this repo's release. The engine part ships in 0.5.0; the web app, the LLM service and the MCP server follow in their own repos.

## Anti-goals

- A resume whose order looks like a mistake. Out-of-date-order experience always sits under a heading that explains it.
- A role that disappears because a template has no layout for it.
- A group heading left alone at the bottom of a page, or a role cut off from the company it belongs to in a way that hides which company it is.
- Invented roles, dates or groups from the LLM, or a role dropped by it.

## Constraints

- `@pdf-tlv/resume` draws a list as flat entries (`source: 'objects'`). An entry's items read keys of that entry; the only list inside an entry is a list of strings (`type: 'list'`, used for `stack`).
- A group or field can be shown or hidden by a top-level data key (`when`, `unless`). Groups that share a `section` name move together when sections are reordered.
- The web app keeps its own copies of most templates, built on the package.
- The LLM service contract and the MCP schema describe experience as a flat list.
- Applicant tracking systems read the PDF's text. Each role must print its title and dates as text. How parsers treat a company printed once above several roles is not tested; see Risks.

## Approaches

### Grouping

1. **Real nesting in the engine (chosen).** An entry holds a list of roles, and a template says once how a role is drawn. Gives a group heading with its own dates, tighter spacing inside a group than between groups, an optional indent, and page breaks that know about groups.
2. **Flat list with repeated company names hidden.** The web app sends roles as ordinary entries, with the company blank on all but the first. Works in today's engine, since empty lines take no space. No group heading with overall dates, no different spacing or indent, and a page break can separate a role from its company name.

Chosen: 1. Approach 2 survives as the fallback for templates without a role layout, with the company repeated, not blanked.

### Featured

- **A. Two sections (chosen).** "Relevant experience", then "Additional experience". The headings explain the order. This is the established combination resume.
- **B. One list, featured pinned first with a marker.** Dates out of order with only a tag to explain it. Rejected: reads as a mistake.
- **C. One list in date order, featured entries in full and the rest shortened.** Keeps the newest job first, but does not put relevant experience at the top, which is the request.

Chosen: A.

## Design

### Data (`@pdf-tlv/resume`, `ResumeData`)

```ts
export type FormattedExperienceRole = {
  /** The person's job title in this role or on this project. */
  jobTitle: string;
  /** The client or project, for work done through an agency. */
  client?: string;
  dateRange: string;
  employmentType?: string;
  locationType?: string;
  description?: Content;
  stack?: Array<string>;
  kind: 'experienceRole';
};

export type FormattedExperience = {
  // ...existing fields...
  /**
   * Roles held at this company, or projects done through this agency. With roles, the entry is a
   * group: `company` and `dateRange` (the whole period) are its heading, `description` is an
   * optional line about the company or the engagement, and `jobTitle` is empty.
   */
  roles?: Array<FormattedExperienceRole>;
  /** What a group is: roles at one company (the default), or projects through an agency. */
  groupKind?: 'company' | 'agency';
  /** Lead with this entry, under "Relevant experience". */
  featured?: boolean;
};

export type ResumeData = {
  // ...existing fields...
  /** Set by the engine from the `featured` entries of `experience`. Callers don't pass it. */
  featuredExperience?: Array<FormattedExperience>;
};
```

An entry with an empty or missing `roles` is an ordinary entry, exactly as today.

In an agency group a role has a `client` and usually a `jobTitle`. In a company group it has a `jobTitle` only. A role layout draws both keys; an empty one takes no space, as with every other value.

**Featured is a flag, and the engine does the split.** The caller passes one `experience` list in the resume's saved order, with `featured` on some entries. Before drawing, the engine looks at the template:

- If the template has a field named `featuredExperience`, and some but not all entries are featured, the engine moves the featured entries into `featuredExperience` and leaves the rest in `experience`. Each keeps its order.
- Otherwise (the template has no such field, or all entries are featured, or none), the engine draws the single list as given and ignores the flag.

So a template that knows nothing about featured loses nothing: it prints every entry in the saved order. (Our call, after the review: an earlier draft had the caller pass two lists, which would have dropped the featured entries in such a template.)

### Templates: the role layout

A field for a list of objects gets one new option:

```ts
interface Field {
  /**
   * How to draw the entries of a list inside each entry, such as the roles of a job. An entry that
   * has them is drawn as `heading`, then one sub-entry per object with `items`. An entry without
   * them is drawn with the field's own `items`, as before.
   */
  nested?: {
    /** Key of the list inside the entry, such as `'roles'`. */
    name: string;
    /** Items for the group's heading, read from the entry: company, overall dates, description. */
    heading: ItemStyle[];
    /** Items for each sub-entry, read from the sub-entry. */
    items: ItemStyle[];
    /** Space between the lines of a sub-entry. Defaults to the field's `gap`. */
    gap?: Size;
    /** Space between sub-entries. Defaults to `'md'`: half of what separates two jobs. */
    entryGap?: Size;
    /** How many of `items` form a sub-entry's heading, as `headingItems` does for entries. */
    headingItems?: number;
    /** Indent of the sub-entries under the heading. None by default. */
    indent?: Size;
  };
}
```

What a group looks like, in a template with the title on the left and dates on the right:

```
Northwind Health                                    Mar 2020 – Present
Staff Software Engineer                             Jan 2024 – Present
• Own the technical roadmap for the patient platform…
• Led the migration from a monolith to six services…

Engineering Lead, Scheduling                        Mar 2020 – Dec 2023
• Managed a team of seven…

Brightline Studio                                   Jul 2016 – Feb 2020
Senior Frontend Developer
• Shipped the self-serve billing flow…
```

Rules:

- The heading is drawn once. A sub-entry never repeats the company.
- For an agency group, a role's first line is its client or project, with the job title beside or under it; the template decides which.
- Sub-entries are `entryGap` apart (default 6 points at the `md` size); groups and ordinary entries stay the field's `entryGap` apart (12 points in our templates).
- `aside` (a date column, a timeline) applies to sub-entries the way it applies to entries: each role's date goes in the column, and a timeline gets a marker per role. The group heading spans the content column. (Our call.)
- `columns` and `nested` together are not supported.

### Fallback: templates without a role layout

When a field has no `nested` and an entry has roles, the engine expands the entry before drawing: one ordinary entry per role, each with the group's `company` and the role's own fields, in the roles' order. For an agency role with a client, the entry's `company` is "client (via agency)", so the job title stays where a job title goes. The group's own `description` is dropped. No template can lose a role. (Our call: drop the description, because it has no natural place in a flat entry.)

This runs where data is mapped to the template, so the rest of the engine sees a flat list.

### Page breaks

- A group heading moves to the next page with its first role's heading and first two lines, as an entry heading does with its content today.
- Each role keeps its heading with its first two lines.
- A group may break between roles and inside a role's bullets. When a group continues on a new page, the heading is not repeated. (Our call: a "continued" line is clutter on a resume.)

### Featured: sections and headings

Templates draw two groups with the same `section` name, `experience`, so they move together when the user reorders sections:

| The `experience` list     | What prints                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| No entry is featured      | "Experience" with every entry, as today                                                     |
| Some entries are featured | "Relevant experience" with the featured entries, then "Additional experience" with the rest |
| Every entry is featured   | "Experience" with every entry: when everything is featured, nothing is                      |

The engine applies these rules when it splits the list, so the template only needs `when: 'featuredExperience'` and `unless: 'featuredExperience'` on its headings.

**The rule this enforces:** experience that is out of date order by relevance sits under a heading that explains it. Tailoring follows it (below). A user can still drag entries into any order by hand; that is their choice and is not policed.

Both lists use the same field definition, so groups, the role layout and the fallback work in both.

The heading texts belong to each template, like every other heading. "Relevant experience" and "Additional experience" are the defaults; both are headings applicant tracking systems commonly see.

### Web app (talvio-web-app)

- **Stored data.** An experience entry gets an ordered list of roles and a group kind, in the profile and in each resume. Featured is a flag on a resume's entry, not on the profile: what is relevant depends on the job. Existing rows are valid as they are; nothing is migrated into groups.
- **Rendering.** `convertToResumeData` builds `roles` and passes `featured` through. The engine does the split.
- **Order.** The order is the stored one, as today. What is new: an entry or a role is put in its place by date when it is added (newest first, a group dated by its newest role's end). Nothing is re-sorted afterwards, so a user's manual order is never undone, and no existing resume is reordered. The user can drag entries, and roles inside a group.
- **Editor.** On an entry: "Add another role at this company" turns it into a group. A group is either roles at one company or projects through an agency; the user picks when creating it and can switch. It has a heading (company or agency, optional one-line description) and role cards with the fields a job has today except the company; in an agency group a card also has "Client or project". A role can be moved out to become an ordinary entry, and an ordinary entry can be moved into a group. A group with one role left becomes an ordinary entry again. In the resume editor, each entry and group has a "Feature for this job" switch.
- **Overall dates.** The group's dates are worked out from its roles (earliest start to latest end, or Present), not typed.
- **Limits.** A group counts as one entry toward the experience limit. Up to 6 roles in a group, and the per-role bullet limits a job has today. `lib/schema/resume-limits.ts` decides.
- **Templates.** Each of the app's templates gets a role layout and the two headings. Until one does, the fallback applies.
- **Anonymous sharing.** The group's company or agency is hidden, as employers are, and so is every role's client. Job titles stay.
- **Import review.** A group that import found is shown as a group in the existing import review, with a control to split it into separate entries. That review is the user's say; there is no separate accept step.

### LLM service and MCP

- **Import.** Consecutive jobs at the same company come back as one company group, and a block of projects under one agency as one agency group, with the client on each role. Nothing is merged across different company names.
- **Tailoring.** Today the tailoring prompt may put a more relevant older job first in the single list. That stops: tailoring leaves the order of experience alone and sets which entries or groups are featured for the job. It may reorder and shorten the bullets of a role. It keeps every entry and every role of a group, as the MCP instructions already require, never invents a role, a group or a date, and never features everything. Resumes tailored before this change stay as they are.
- **Contract.** `roles`, the group kind and the featured flag are optional in both directions, so either side can ship first.
- **MCP.** The resume and profile schemas describe `roles`, the group kind and the featured flag. The instructions and the resume-tailor skill say when to use a group, and replace "keep roles in date order" with "keep each list in date order and feature what is relevant".

### Release

1. `@pdf-tlv/resume` 0.5.0: the types, `nested`, the fallback, page breaks, the featured split, fixtures (a promotions group, an agency group, a group that breaks across pages, featured and not), a role layout in the playground templates and the three built-in templates.
2. LLM service: contract and prompts.
3. Web app: data, rendering, editor, templates, sharing, limits.
4. MCP schema and instructions.

Each is a sub-issue of one Linear epic.

## Risks

- **Applicant tracking systems.** A parser that expects a company on every job may attach the wrong company, or none, to the second and later roles. This is untested. It is a checklist item for the web release, run by us: put a promotions group and an agency group through two resume parsers we can reach, and pass when every role comes out with its title, its dates and the right company. If it fails, the web app's templates use no role layout, so the fallback prints the company on every role, until a layout that parses is found.
- **Length.** A group heading adds a line; "Relevant" and "Additional" add a heading. Tailoring's one-page target has to account for both.
- **Editor complexity.** Nested drag and drop, and moving roles in and out of groups, is the largest piece of the web work.

## Left to the builder

- Names of types and options, where they differ from this document for good reason.
- The exact look of a role in each template (weights, indent, where the dates sit), within the rules above.
- How the engine stores sub-entries internally, and how the expansion for the fallback is implemented.
- The storage shape of roles in the database.
- Wording of buttons, hints and headings, within the public copy rules.

## Decisions and calls

Decided by the product owner: real nesting in the engine; two sections for featured; a role has a job title and an optional client, and a group has a kind; tailoring stops reordering experience and uses featured.

Our calls, open to correction: the engine does the featured split, from a flag; the fallback names an agency role's company "client (via agency)" and drops the group's description; a group heading is not repeated after a page break; a date column or timeline applies to roles; entries are placed by date only when added; the import review is where a proposed group is accepted or split; anonymous sharing hides clients and keeps job titles; the ATS check is a release checklist item.
