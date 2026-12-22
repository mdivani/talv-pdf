import type { Content, ResumeData } from '../types';
import { edu, exp, project, rec } from './helpers';

const text = (value: string, marks?: string[]): Content => ({
  type: 'text',
  text: value,
  ...(marks ? { marks: marks.map((type) => ({ type })) } : {}),
});

const paragraph = (...content: Content[]): Content => ({ type: 'paragraph', content });
const bullets = (...items: Content[][]): Content => ({
  type: 'bulletList',
  content: items.map((content) => ({ type: 'listItem', content: [paragraph(...content)] })),
});

/**
 * Rich-text descriptions with bold and italic runs, several paragraphs, empty paragraphs and lists,
 * in every section that has a description: experience, education, projects and recommendations.
 */
export const richText: ResumeData = {
  name: 'Maya Lindqvist',
  role: 'Software Engineer',
  description:
    'Summary is plain text; rich text appears in the descriptions of every section below.',
  experience: [
    {
      ...exp('Northwind Health', 'Full-time', 'Software Engineer', 'Mar 2023 - Present', []),
      description: {
        type: 'doc',
        content: [
          { type: 'paragraph', content: [text('Single run, regular.')] },
          { type: 'paragraph', content: [text('Single run, bold.', ['bold'])] },
          { type: 'paragraph', content: [text('Single run, italic.', ['italic'])] },
          { type: 'paragraph', content: [text('Single run, bold italic.', ['bold', 'italic'])] },
          {
            type: 'paragraph',
            content: [
              text('Mixed runs: '),
              text('this part is bold', ['bold']),
              text(' and this part is regular again.'),
            ],
          },
          { type: 'paragraph', content: [] },
          { type: 'paragraph', content: [text('Paragraph after an empty paragraph.')] },
          {
            type: 'bulletList',
            content: [
              {
                type: 'listItem',
                content: [{ type: 'paragraph', content: [text('Bullet with plain text.')] }],
              },
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [
                      text('Bullet with '),
                      text('bold', ['bold']),
                      text(' in the middle.'),
                    ],
                  },
                ],
              },
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [
                      text(
                        'A long bullet that has to wrap onto a second and possibly third line so the hanging indent under the bullet can be checked.',
                      ),
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
  education: [
    {
      ...edu('University of Edinburgh', 'BSc Computer Science', 'Sep 2017 - Jun 2021'),
      description: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [text('Graduated with ', ['italic']), text('First Class Honours', ['bold'])],
          },
        ],
      },
    },
  ],
  projects: [
    {
      ...project('Pocket Budget', 'https://github.com/mayalq/pocket-budget', ''),
      description: {
        type: 'doc',
        content: [
          paragraph(
            text('Project paragraph with '),
            text('bold tooling', ['bold']),
            text(' and '),
            text('italic outcome', ['italic']),
            text('.'),
          ),
          bullets(
            [text('Project bullet, plain.')],
            [text('Project bullet with '), text('bold metric', ['bold']), text(' inside.')],
            [
              text(
                'A long project bullet that wraps onto a second line, so its hanging indent can be checked in every template that prints projects.',
              ),
            ],
          ),
          paragraph(text('Closing project paragraph after the list.')),
        ],
      },
    },
    {
      ...project('A11y Lint', undefined, ''),
      description: {
        type: 'doc',
        content: [
          paragraph(text('First project paragraph.')),
          paragraph(),
          paragraph(text('Second project paragraph, after an empty one.', ['italic'])),
        ],
      },
    },
  ],
  recommendations: [
    {
      ...rec('Dr Elena Marsh, CTO at Northwind Health', 'https://linkedin.com/in/elenamarsh', ''),
      description: {
        type: 'doc',
        content: [
          paragraph(
            text('Recommendation quote in italic, ', ['italic']),
            text('with a bold phrase', ['bold', 'italic']),
            text(' and a regular ending.'),
          ),
          bullets(
            [text('Recommendation bullet, plain.')],
            [text('Recommendation bullet in '), text('bold', ['bold']), text('.')],
          ),
        ],
      },
    },
  ],
};
