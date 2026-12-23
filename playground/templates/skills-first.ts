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
 * Skills first: grouped skills in boxes above the work history, for career changers. Without skill
 * groups, one line of skills takes the boxes' place. Board 5 on the design canvas.
 */

const heading = (value: string): LabelItem => ({
  text: value.toUpperCase(),
  fontSize: SECTION_TITLE,
  font: 'bold',
  color: 'secondary',
  padding: { y: 'sm' },
  background: { border: { color: 'neutral', width: 0.5, sides: ['bottom'] } },
  margins: { top: 'lg', bottom: 'lg' },
});

const muted = { color: 'neutral' as const };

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

export const skillsFirst: Template = {
  defaultSectionOrder: [
    'summary',
    'skills',
    'experience',
    'education',
    'certifications',
    'languages',
    'projects',
    'recommendations',
  ],
  groups: [
    page([
      {
        width: 'full',
        fields: [
          root([
            text('name', { fontSize: 'xl', font: 'bold', color: 'secondary' }),
            text('role', { font: 'semibold' }, { top: 'sm' }),
            row(
              ['email', 'phone', 'location', 'primaryProfile'],
              { email: muted, phone: muted, location: muted, primaryProfile: muted },
              { separator: ' · ', margins: { top: 'sm' } },
            ),
          ]),
        ],
      },
      section('summary', heading('Summary'), [root([text('description')])]),
      section(
        'skills',
        heading('Key skills'),
        [
          entries(
            'skillGroups',
            [
              text('name', { font: 'semibold' }),
              {
                type: 'list',
                name: 'skills',
                output: 'text',
                item: { fontSize: 'sm', font: 'regular', color: 'primary' },
              },
            ],
            { columns: 3, padding: 'md', background: { color: 'secondaryTint', radius: 4 } },
          ),
        ],
        { when: 'skillGroups' },
      ),
      section('skills', heading('Key skills'), [joined('skills')], { unless: 'skillGroups' }),
      ...experienceSections((label, list, condition) =>
        section('experience', heading(label), [jobs(list)], condition),
      ),
      section('education', heading('Education'), [
        entries('education', [
          row(
            ['degree', 'school', 'dateRangeShort'],
            { degree: { font: 'semibold' }, dateRangeShort: muted },
            { justify: 'split', separator: ' · ' },
          ),
          description(),
        ]),
      ]),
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
      section('languages', heading('Languages'), [joined('languages')]),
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
