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
 * Classic: serif throughout, a centred name over a contact line, uppercase headings with a rule
 * under them. No accent colour: everything is in the text colour. Board 1 on the design canvas.
 */

const heading = (value: string): LabelItem => ({
  text: value.toUpperCase(),
  fontSize: SECTION_TITLE,
  font: 'bold',
  color: 'secondary',
  padding: { y: 'sm' },
  background: { border: { color: 'primary', width: 0.75, sides: ['bottom'] } },
  margins: { top: 'lg', bottom: 'lg' },
});

/** "Technical:" before a joined list, in a narrow column of its own. */
const inline = (value: string): LabelItem => ({
  text: value,
  fontSize: 'md',
  font: 'bold',
  color: 'primary',
  column: 90,
});

/** A job, or a group: the company with its whole period, then each role without the company. */
const jobs = (list: string) =>
  entries(
    list,
    [
      row(
        ['company', 'locationType'],
        { company: { fontSize: JOB_TITLE, font: 'bold' } },
        { justify: 'between' },
      ),
      row(
        ['jobTitle', 'dateRange'],
        { jobTitle: { fontSize: JOB_TITLE, font: 'italic' } },
        { justify: 'between' },
      ),
      description(),
    ],
    {
      headingItems: 2,
      nested: roles(
        [
          row(
            ['company', 'dateRange'],
            { company: { fontSize: JOB_TITLE, font: 'bold' } },
            { justify: 'between' },
          ),
          description(),
        ],
        [
          row(
            ['jobTitle', 'client', 'dateRange'],
            // Between a job's title and the text: a role is part of the company above it.
            {
              jobTitle: { fontSize: ROLE_TITLE, font: 'italic', color: 'secondary' },
              client: { color: 'secondary' },
            },
            { justify: 'split', separator: ', ' },
          ),
          description(),
        ],
      ),
    },
  );

export const classic: Template = {
  family: 'serif',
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
        gap: 'sm',
        fields: [
          root(
            [
              text('name', { fontSize: 'xl', font: 'bold', justify: 'center', color: 'secondary' }),
              row(
                ['email', 'phone', 'location', 'primaryProfile'],
                {},
                { justify: 'center', separator: ' | ' },
              ),
            ],
            { gap: 'sm' },
          ),
        ],
      },
      section('summary', heading('Summary'), [root([text('description')])]),
      ...experienceSections((label, list, condition) =>
        section('experience', heading(label), [jobs(list)], condition),
      ),
      section('education', heading('Education'), [
        entries(
          'education',
          [
            row(['school', 'dateRangeShort'], { school: { font: 'bold' } }, { justify: 'between' }),
            text('degree', { font: 'italic' }),
            description(),
          ],
          { headingItems: 2 },
        ),
      ]),
      section('certifications', heading('Certifications'), [
        entries(
          'certifications',
          [
            row(['name', 'date'], { name: { font: 'bold' } }, { justify: 'between' }),
            text('issuer', { font: 'italic' }),
            credential(),
            description(),
          ],
          { headingItems: 2 },
        ),
      ]),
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
      section('projects', heading('Projects'), [
        entries('projects', [
          row(['projectName', 'url'], { projectName: { font: 'bold' } }, { gap: 'md' }),
          description({}, 'sm'),
        ]),
      ]),
      section('recommendations', heading('Recommendations'), [
        entries('recommendations', [
          row(['recommendeeName', 'url'], { recommendeeName: { font: 'bold' } }, { gap: 'md' }),
          description(),
        ]),
      ]),
    ]),
  ],
};
