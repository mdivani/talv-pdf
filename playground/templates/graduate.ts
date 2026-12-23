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
 * Graduate: education and projects before experience, a centred header, and section headings on
 * filled bars in the accent. Board 6 on the design canvas.
 */

const heading = (value: string): LabelItem => ({
  text: value.toUpperCase(),
  fontSize: SECTION_TITLE,
  font: 'semibold',
  color: 'onSecondary',
  padding: { x: 'md', y: 'sm' },
  background: { color: 'secondary', radius: 2 },
  margins: { top: 'lg', bottom: 'lg' },
});

/** "Technical:" before a joined list, in a narrow column of its own. */
const inline = (value: string): LabelItem => ({
  text: value,
  fontSize: 'md',
  font: 'semibold',
  color: 'primary',
  column: 90,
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

export const graduate: Template = {
  defaultSectionOrder: [
    'summary',
    'education',
    'certifications',
    'projects',
    'experience',
    'skills',
    'recommendations',
  ],
  groups: [
    page([
      {
        width: 'full',
        fields: [
          root([
            text('name', { fontSize: 'xl', font: 'bold', justify: 'center', color: 'secondary' }),
            text('role', { font: 'semibold', justify: 'center' }, { top: 'sm' }),
            row(
              ['email', 'phone', 'location', 'primaryProfile'],
              { email: muted, phone: muted, location: muted, primaryProfile: muted },
              { justify: 'center', separator: ' · ', margins: { top: 'sm' } },
            ),
          ]),
        ],
      },
      section('summary', heading('Objective'), [root([text('description')])]),
      section('education', heading('Education'), [
        entries('education', [
          row(
            ['degree', 'dateRangeShort'],
            { degree: { font: 'semibold' }, dateRangeShort: muted },
            { justify: 'split' },
          ),
          text('school', muted),
          description(),
        ]),
      ]),
      section('certifications', heading('Certifications'), [
        entries('certifications', [
          row(['name', 'date'], { name: { font: 'semibold' }, date: muted }, { justify: 'split' }),
          text('issuer', muted),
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
      ...experienceSections((label, list, condition) =>
        section('experience', heading(label), [jobs(list)], condition),
      ),
      section(
        'skills',
        heading('Skills'),
        [
          joined('skills', {}, { label: inline('Technical:') }),
          joined('tools', {}, { label: inline('Tools:') }),
          joined('languages', {}, { label: inline('Languages:') }),
        ],
        { gap: 'sm' },
      ),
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
