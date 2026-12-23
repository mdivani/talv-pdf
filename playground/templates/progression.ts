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
  text,
} from './shared';

/**
 * Progression: for a long time at one employer with promotions. Each company's name, whole period
 * and description sit at the margin, and its roles follow on a timeline of their own: dates in a
 * left column, a marker per role, the role title in the accent, then its bullets. Two companies are
 * not joined by a line, and a job without roles is an ordinary entry. Board "Progression" on the
 * design canvas "Resume templates: new catalogue".
 *
 * Unlike the board, the name is in the accent and the headline role in the text colour, as in every
 * other template: only section titles and the roles of groups take the accent.
 */

const heading = (value: string): LabelItem => ({
  text: value.toUpperCase(),
  fontSize: 'sm',
  font: 'bold',
  color: 'secondary',
  margins: { top: 'lg', bottom: 'sm' },
});

const muted = { color: 'neutral' as const };

/**
 * A job, or a group: the company with its whole period and a line about it, then its roles on a
 * timeline of the group's own.
 */
const jobs = (list: string) =>
  entries(
    list,
    [
      row(
        ['jobTitle', 'company', 'dateRange'],
        {
          jobTitle: { fontSize: JOB_TITLE, font: 'semibold' },
          company: { fontSize: JOB_TITLE },
          dateRange: { ...muted, fontSize: 'sm' },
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
              company: { fontSize: JOB_TITLE + 1, font: 'bold' },
              dateRange: { ...muted, fontSize: 'sm' },
            },
            { justify: 'split' },
          ),
          description(muted),
        ],
        [
          text('dateRange', { ...muted, fontSize: 'sm', justify: 'right' }),
          row(
            ['jobTitle', 'client'],
            {
              jobTitle: { fontSize: ROLE_TITLE, font: 'semibold', color: 'secondary' },
              client: { color: 'secondary' },
            },
            { separator: ' · ' },
          ),
          description(),
        ],
        {
          aside: {
            name: 'dateRange',
            width: 112,
            rule: { color: 'secondary', marker: 'secondary', opacity: 0.8 },
          },
        },
      ),
    },
  );

export const progression: Template = {
  defaultSectionOrder: [
    'summary',
    'experience',
    'skills',
    'languages',
    'education',
    'certifications',
    'projects',
    'recommendations',
  ],
  groups: [
    page([
      {
        width: 'full',
        padding: { y: 'md' },
        background: { border: { color: 'secondary', width: 1.5, sides: ['bottom'] } },
        groups: [
          {
            width: 'full',
            direction: 'horizontal',
            groups: [
              {
                width: '3/5',
                fields: [
                  root([
                    text('name', { fontSize: 'xl', font: 'bold', color: 'secondary' }),
                    text('role', { fontSize: JOB_TITLE, font: 'semibold' }, { top: 'sm' }),
                  ]),
                ],
              },
              {
                width: '2/5',
                fields: [
                  root(
                    [
                      row(
                        ['email', 'phone'],
                        { email: muted, phone: muted },
                        { justify: 'end', separator: ' · ' },
                      ),
                      text('location', { ...muted, justify: 'right' }),
                      text('primaryProfile', { ...muted, justify: 'right' }),
                    ],
                    { gap: 'sm' },
                  ),
                ],
              },
            ],
          },
        ],
      },
      section('summary', heading('Summary'), [root([text('description')])]),
      ...experienceSections((label, list, condition) =>
        section('experience', heading(label), [jobs(list)], condition),
      ),
      section(
        'skills',
        heading('Skills'),
        [
          entries(
            'skillGroups',
            [
              text('name', { font: 'semibold' }),
              {
                type: 'list',
                name: 'skills',
                output: 'text',
                item: { fontSize: 'md', font: 'regular', color: 'primary' },
              },
            ],
            { aside: { name: 'name', width: 78 }, entryGap: 'sm' },
          ),
        ],
        { when: 'skillGroups' },
      ),
      section('skills', heading('Skills'), [joined('skills')], { unless: 'skillGroups' }),
      section('languages', heading('Languages'), [joined('languages')]),
      section('education', heading('Education'), [
        entries(
          'education',
          [
            row(
              ['degree', 'school', 'dateRangeShort'],
              { degree: { font: 'semibold' }, dateRangeShort: { ...muted, fontSize: 'sm' } },
              { justify: 'split', separator: ' · ' },
            ),
            description(),
          ],
          { entryGap: 'sm' },
        ),
      ]),
      section('certifications', heading('Certifications'), [
        entries('certifications', [
          row(
            ['name', 'issuer', 'date'],
            { name: { font: 'semibold' }, date: { ...muted, fontSize: 'sm' } },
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
            { gap: 'md' },
          ),
          description(),
        ]),
      ]),
      section('recommendations', heading('Recommendations'), [
        entries('recommendations', [
          row(
            ['recommendeeName', 'url'],
            { recommendeeName: { font: 'semibold' }, url: muted },
            { gap: 'md' },
          ),
          description(),
        ]),
      ]),
    ]),
  ],
};
