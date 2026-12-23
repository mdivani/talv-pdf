import type {
  Content,
  FormattedBoardRole,
  FormattedCertification,
  FormattedEducation,
  FormattedExperience,
  FormattedExperienceRole,
  FormattedProject,
  FormattedRecommendation,
} from '../types';

/** A rich-text paragraph with a single text run. */
export const p = (text: string): Content => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

/** A rich-text document holding one paragraph. */
export const para = (text: string): Content => ({ type: 'doc', content: [p(text)] });

/** A rich-text document holding one bullet list. */
export const bullets = (items: string[]): Content => ({
  type: 'doc',
  content: [
    {
      type: 'bulletList',
      content: items.map((text) => ({ type: 'listItem', content: [p(text)] })),
    },
  ],
});

export const exp = (
  company: string,
  employmentType: string,
  jobTitle: string,
  dateRange: string,
  items: string[],
  locationType?: string,
): FormattedExperience => ({
  company,
  employmentType,
  companyWithEmploymentType: `${company} • ${employmentType}`,
  locationType,
  jobTitle,
  dateRange,
  description: bullets(items),
  kind: 'experience',
});

/** An experience entry with the technologies used in the role. */
export const withStack = (entry: FormattedExperience, stack: string[]): FormattedExperience => ({
  ...entry,
  stack,
});

export const edu = (
  school: string,
  degree: string,
  dateRange: string,
  text?: string,
): FormattedEducation => ({
  school,
  degree,
  dateRange,
  // Narrow sidebars use the short form: years only.
  dateRangeShort: dateRange.replace(/[A-Za-z]+\.? /g, ''),
  description: text ? para(text) : undefined,
  kind: 'education',
});

export const project = (
  projectName: string,
  url: string | undefined,
  text: string,
): FormattedProject => ({
  projectName,
  url,
  description: para(text),
  kind: 'project',
});

export const rec = (
  recommendeeName: string,
  url: string,
  text: string,
): FormattedRecommendation => ({
  recommendeeName,
  url,
  description: para(text),
  kind: 'recommendation',
});

export const board = (
  role: string,
  organisation: string,
  dateRange: string,
  organisationDescription?: string,
  note?: string,
): FormattedBoardRole => ({
  role,
  organisation,
  organisationDescription,
  dateRange,
  note,
  kind: 'boardRole',
});

/** A certificate. Without `items` it has no description; with one item, a paragraph. */
export const cert = (
  name: string,
  issuer: string | undefined,
  date: string | undefined,
  extra: { credentialId?: string; url?: string; items?: string[] } = {},
): FormattedCertification => ({
  name,
  issuer,
  date,
  credentialId: extra.credentialId,
  url: extra.url,
  description: !extra.items?.length
    ? undefined
    : extra.items.length === 1
      ? para(extra.items[0])
      : bullets(extra.items),
  kind: 'certification',
});

/** One role of an experience group. Without `items` it has a title and dates only. */
export const role = (
  jobTitle: string,
  dateRange: string,
  items: string[],
  client?: string,
): FormattedExperienceRole => ({
  jobTitle,
  client,
  dateRange,
  description: items.length ? bullets(items) : undefined,
  kind: 'experienceRole',
});

/** An experience group: roles at one company, or projects through an agency. */
export const group = (
  company: string,
  dateRange: string,
  roles: FormattedExperienceRole[],
  groupKind?: 'company' | 'agency',
): FormattedExperience => ({
  company,
  companyWithEmploymentType: company,
  jobTitle: '',
  dateRange,
  roles,
  groupKind,
  kind: 'experience',
});
