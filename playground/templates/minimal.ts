import type { Group, ItemStyle, LabelItem, Template } from '../../packages/resume/types';
import {
  credential,
  description,
  entries,
  experienceSections,
  JOB_TITLE,
  joined,
  page,
  ROLE_TITLE,
  roles,
  root,
  row,
  section as baseSection,
  SECTION_TITLE,
  text,
} from './shared';

/**
 * Minimal: wide margins, a large light name, and every section with its label in a narrow column
 * on the left and a hairline above it. Board 3 on the design canvas.
 */

// Wide enough for "Recommendations" at the section title size, up to the `lg` font size.
const LABEL_COLUMN = 152;

const heading = (value: string): LabelItem => ({
  text: value,
  fontSize: SECTION_TITLE,
  font: 'semibold',
  color: 'secondary',
  column: LABEL_COLUMN,
});

const section = (
  name: string,
  label: string,
  fields: Parameters<typeof baseSection>[2],
): Group<ItemStyle> => baseSection(name, heading(label), fields, { separator: 'secondary' });

const muted = { fontSize: 'sm' as const, color: 'neutral' as const };

const dates = row(
  ['dateRange', 'locationType'],
  { dateRange: muted, locationType: muted },
  { separator: ' · ' },
);

/** A job, or a group: the company with its whole period, then each role without the company. */
const jobs = (list: string) =>
  entries(
    list,
    [
      row(
        ['jobTitle', 'company'],
        { jobTitle: { fontSize: JOB_TITLE, font: 'semibold' } },
        { separator: ' · ' },
      ),
      dates,
      description(),
    ],
    {
      nested: roles(
        [
          text('company', { fontSize: JOB_TITLE, font: 'bold' }),
          text('dateRange', muted),
          description(),
        ],
        [
          // Between a job's title and the text: a role is part of the company above it.
          row(
            ['jobTitle', 'client'],
            {
              jobTitle: { fontSize: ROLE_TITLE, font: 'semibold', color: 'secondary' },
              client: { color: 'secondary' },
            },
            { separator: ' · ' },
          ),
          dates,
          description(),
        ],
      ),
    },
  );

export const minimal: Template = {
  defaultSectionOrder: [
    'summary',
    'experience',
    'education',
    'certifications',
    'skills',
    'projects',
    'recommendations',
  ],
  groups: [
    page([
      {
        width: 'full',
        fields: [
          root([
            text('name', { fontSize: 'xl', font: 'semibold', color: 'secondary' }),
            text('role', { fontSize: 'lg', color: 'neutral' }, { top: 'sm' }),
            row(
              ['email', 'phone', 'location', 'primaryProfile'],
              { email: muted, phone: muted, location: muted, primaryProfile: muted },
              { separator: '   ·   ', margins: { top: 'md' } },
            ),
          ]),
        ],
      },
      section('summary', 'Profile', [root([text('description')])]),
      ...experienceSections((label, list, condition) => ({
        ...section('experience', label, [jobs(list)]),
        ...condition,
      })),
      section('education', 'Education', [
        entries('education', [
          text('degree', { font: 'semibold' }),
          row(
            ['school', 'dateRangeShort'],
            { school: muted, dateRangeShort: muted },
            { separator: ' · ' },
          ),
          description(),
        ]),
      ]),
      section('certifications', 'Certifications', [
        entries('certifications', [
          text('name', { font: 'semibold' }),
          row(['issuer', 'date'], { issuer: muted, date: muted }, { separator: ' · ' }),
          credential(muted),
          description(),
        ]),
      ]),
      section('skills', 'Skills', [joined('skills')]),
      section('skills', 'Tools', [joined('tools')]),
      section('skills', 'Languages', [joined('languages')]),
      section('projects', 'Projects', [
        entries('projects', [
          row(
            ['projectName', 'url'],
            { projectName: { font: 'semibold' }, url: muted },
            { separator: ' · ' },
          ),
          description(),
        ]),
      ]),
      section('recommendations', 'Recommendations', [
        entries('recommendations', [
          row(
            ['recommendeeName', 'url'],
            { recommendeeName: { font: 'semibold' }, url: muted },
            { separator: ' · ' },
          ),
          description(),
        ]),
      ]),
    ]),
  ],
};
