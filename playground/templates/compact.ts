import type { LabelItem, Template } from '../../packages/resume/types';
import type { Field, ItemStyle } from '../../packages/resume/types';
import {
  description,
  entries as spacedEntries,
  experienceSections,
  joined,
  page,
  roles,
  root,
  row,
  section,
  text,
} from './shared';

/**
 * Compact: small type and tight margins, to fit a long career on one page. Name and role on the
 * left, contact lines on the right, an accent rule under the header, and skills beside education
 * near the end. Board 2 on the design canvas.
 */

/** Entries half a line apart, where the other templates leave a whole one. */
const entries = (name: string, items: ItemStyle[], extra: Partial<Field<ItemStyle>> = {}) =>
  spacedEntries(name, items, { entryGap: 'md', ...extra });

const heading = (value: string): LabelItem => ({
  text: value.toUpperCase(),
  fontSize: 'md',
  font: 'bold',
  color: 'secondary',
  margins: { top: 'lg', bottom: 'md' },
});

const small = { fontSize: 'sm' as const };
const muted = { fontSize: 'sm' as const, color: 'neutral' as const };

/** A job, or a group: the company with its whole period, then each role without the company. */
const jobs = (list: string) =>
  entries(
    list,
    [
      row(
        ['jobTitle', 'company', 'dateRange'],
        { jobTitle: { ...small, font: 'semibold' }, company: small, dateRange: muted },
        { justify: 'split', separator: ', ' },
      ),
      description(small, 'sm'),
    ],
    {
      nested: roles(
        [
          row(
            ['company', 'dateRange'],
            { company: { ...small, font: 'bold', color: 'secondary' }, dateRange: muted },
            { justify: 'split' },
          ),
          description(small, 'sm'),
        ],
        [
          row(
            ['jobTitle', 'client', 'dateRange'],
            { jobTitle: { ...small, font: 'semibold' }, client: small, dateRange: muted },
            { justify: 'split', separator: ', ' },
          ),
          description(small, 'sm'),
        ],
      ),
    },
  );

export const compact: Template = {
  defaultSectionOrder: [
    'summary',
    'experience',
    'skills',
    'education',
    'languages',
    'projects',
    'recommendations',
  ],
  groups: [
    page(
      [
        {
          width: 'full',
          direction: 'horizontal',
          gap: 'md',
          padding: { y: 'sm' },
          background: { border: { color: 'secondary', width: 1.5, sides: ['bottom'] } },
          groups: [
            {
              width: '3/5',
              fields: [
                root([
                  text('name', { fontSize: 'xl', font: 'bold' }),
                  text('role', { font: 'semibold', color: 'secondary' }, { top: 'sm' }),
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
                    row(
                      ['location', 'primaryProfile'],
                      { location: muted, primaryProfile: muted },
                      { justify: 'end', separator: ' · ' },
                    ),
                  ],
                  { gap: 'sm' },
                ),
              ],
            },
          ],
        },
        section('summary', heading('Summary'), [root([text('description', small)])]),
        ...experienceSections((label, list, condition) =>
          section('experience', heading(label), [jobs(list)], { gap: 'sm', ...condition }),
        ),
        {
          width: 'full',
          direction: 'horizontal',
          gap: 'sm',
          columnGap: 'lg',
          groups: [
            {
              width: '1/2',
              groups: [
                section('skills', heading('Skills'), [joined('skills', small)], { gap: 'sm' }),
                section('skills', heading('Tools'), [joined('tools', small)], { gap: 'sm' }),
              ],
            },
            {
              width: '1/2',
              groups: [
                section(
                  'education',
                  heading('Education'),
                  [
                    entries('education', [
                      text('degree', { ...small, font: 'semibold' }),
                      row(
                        ['school', 'dateRangeShort'],
                        { school: muted, dateRangeShort: muted },
                        { separator: ' · ' },
                      ),
                      description(small, 'sm'),
                    ]),
                  ],
                  { gap: 'sm' },
                ),
                section('languages', heading('Languages'), [joined('languages', small)], {
                  gap: 'sm',
                }),
              ],
            },
          ],
        },
        section(
          'projects',
          heading('Projects'),
          [
            entries('projects', [
              row(
                ['projectName', 'url'],
                { projectName: { ...small, font: 'semibold' }, url: muted },
                { separator: ' · ' },
              ),
              description(small, 'sm'),
            ]),
          ],
          { gap: 'sm' },
        ),
        section(
          'recommendations',
          heading('Recommendations'),
          [
            entries('recommendations', [
              row(
                ['recommendeeName', 'url'],
                { recommendeeName: { ...small, font: 'semibold' }, url: muted },
                { separator: ' · ' },
              ),
              description(small, 'sm'),
            ]),
          ],
          { gap: 'sm' },
        ),
      ],
      // The engine's own half-inch margins: the narrowest a resume should have.
      {},
    ),
  ],
};
