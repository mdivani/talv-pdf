import type { LabelItem, Template } from '../../packages/resume/types';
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
  section,
  SECTION_TITLE,
  text,
} from './shared';

/**
 * Executive (board 4): a serif name, the role in the accent, an accent rule under the header, then a
 * summary and up to three headline achievements before the work history. Board and advisory roles
 * follow Experience. Education and core strengths sit side by side at the end.
 *
 * The headline achievements are an unnamed group, so they stay right under the summary whatever the
 * section order; without any, the group draws nothing. Without board roles, their section draws
 * nothing either.
 *
 * The web app keeps its own copy of this template; the board section here is the reference for it.
 */

const heading = (value: string): LabelItem => ({
  text: value,
  fontSize: SECTION_TITLE,
  font: 'bold',
  family: 'serif',
  color: 'secondary',
  margins: { top: 'lg', bottom: 'md' },
});

const muted = { color: 'neutral' as const };

/** A heading inside a section, such as "Tools", on its own line above its list. */
const subheading = (value: string): LabelItem => ({
  text: value,
  fontSize: 'md',
  font: 'semibold',
  color: 'primary',
  margins: { top: 'sm', bottom: 'sm' },
});

/** A job, or a group: the company with its whole period, then each role without the company. */
const jobs = (list: string) =>
  entries(
    list,
    [
      row(
        ['jobTitle', 'company', 'dateRange'],
        {
          jobTitle: { fontSize: JOB_TITLE, font: 'semibold' },
          dateRange: muted,
        },
        { justify: 'split', separator: ' · ' },
      ),
      description(),
    ],
    {
      nested: roles(
        [
          row(
            ['company', 'dateRange'],
            {
              company: { fontSize: JOB_TITLE, font: 'bold' },
              dateRange: muted,
            },
            { justify: 'split' },
          ),
          description(),
        ],
        [
          row(
            ['jobTitle', 'client', 'dateRange'],
            // Between a job's title and the text: a role is part of the company above it.
            {
              jobTitle: { fontSize: ROLE_TITLE, font: 'semibold', color: 'secondary' },
              client: { color: 'secondary' },
              dateRange: muted,
            },
            { justify: 'split', separator: ' · ' },
          ),
          description(),
        ],
      ),
    },
  );

export const executive: Template = {
  defaultSectionOrder: [
    'summary',
    'experience',
    'boardRoles',
    'education',
    'skills',
    // Education and skills share a row, so certifications come after both.
    'certifications',
    'projects',
    'recommendations',
  ],
  groups: [
    page([
      {
        width: 'full',
        padding: { y: 'md' },
        background: { border: { color: 'secondary', width: 2.25, sides: ['bottom'] } },
        fields: [
          root([
            text('name', { fontSize: 'xl', font: 'bold', family: 'serif', color: 'secondary' }),
            text('role', { font: 'semibold' }, { top: 'sm' }),
            row(
              ['email', 'phone', 'location', 'primaryProfile'],
              { email: muted, phone: muted, location: muted, primaryProfile: muted },
              { separator: '  |  ', margins: { top: 'sm' } },
            ),
          ]),
        ],
      },
      section('summary', heading('Executive summary'), [root([text('description')])]),
      {
        width: 'full',
        gap: 'md',
        label: heading('Selected achievements'),
        when: 'headlineAchievements',
        fields: [
          entries(
            'headlineAchievements',
            [
              text('value', { fontSize: 'lg', font: 'bold', family: 'serif' }),
              text('label', { fontSize: 'sm', color: 'neutral' }),
            ],
            {
              columns: 3,
              padding: { x: 'md', y: 'sm' },
              background: { border: { color: 'secondary', width: 2.25, sides: ['left'] } },
            },
          ),
        ],
      },
      ...experienceSections((label, list, condition) =>
        section('experience', heading(label), [jobs(list)], condition),
      ),
      section('boardRoles', heading('Board and advisory roles'), [
        entries(
          'boardRoles',
          [
            row(
              ['role', 'organisation', 'dateRange'],
              { role: { font: 'semibold' }, dateRange: muted },
              { justify: 'split', separator: ' · ' },
            ),
            text('organisationDescription', muted),
            text('note', {}, { top: 'sm' }),
          ],
          { headingItems: 2 },
        ),
      ]),
      {
        // Named so the row moves as one section. Unnamed, it would stay in place while the sections
        // around it are reordered, and could land between "Relevant" and "Additional experience".
        // Education and skills still reorder inside it.
        width: 'full',
        section: 'education',
        direction: 'horizontal',
        gap: 'lg',
        groups: [
          section(
            'education',
            heading('Education'),
            [
              entries('education', [
                text('degree', { font: 'semibold' }),
                row(
                  ['school', 'dateRangeShort'],
                  { school: muted, dateRangeShort: muted },
                  { separator: ' · ' },
                ),
              ]),
            ],
            { width: '1/2' },
          ),
          section(
            'skills',
            heading('Core strengths'),
            [
              joined('skills'),
              joined('tools', {}, { label: subheading('Tools') }),
              {
                // One language and its proficiency per line, under a heading of its own.
                name: 'languages',
                source: 'strings',
                label: subheading('Languages'),
                gap: 'sm',
                items: [text('language')],
              },
            ],
            { width: '1/2', gap: 'sm' },
          ),
        ],
      },
      section('certifications', heading('Certifications'), [
        entries('certifications', [
          row(
            ['name', 'issuer', 'date'],
            { name: { font: 'semibold' }, date: muted },
            { justify: 'split', separator: ' · ' },
          ),
          credential(muted),
          description(),
        ]),
      ]),
      section('projects', heading('Projects'), [
        entries('projects', [
          row(
            ['projectName', 'url'],
            { projectName: { font: 'semibold' }, url: muted },
            { justify: 'split' },
          ),
          description(),
        ]),
      ]),
      section('recommendations', heading('Recommendations'), [
        entries('recommendations', [
          row(
            ['recommendeeName', 'url'],
            { recommendeeName: { font: 'semibold' }, url: muted },
            { justify: 'split' },
          ),
          description(),
        ]),
      ]),
    ]),
  ],
};
