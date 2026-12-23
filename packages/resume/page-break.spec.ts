import { ResumePDFService } from './resume-pdf.service';
import { record, textOf } from './test-utils';
import { fixtures } from './fixtures';
import { bullets, p, para } from './fixtures/helpers';
import { ember, mint } from './templates';
import type { Content, ContentItem, Field, Group, Item } from './types';

/**
 * A short section or entry goes on the page it starts on when it fits in the room left there.
 * A section heading keeps 70 points free below it, or less when the whole section is shorter; an
 * entry's heading keeps its first two lines of content, or one when it has one.
 */

/** The service's measures, which are protected. */
type Measures = {
  sectionKeep(group: Group<Item>, width: number): number;
  richTextHeight(item: ContentItem, width: number): number;
  lineHeight(size: number, leading?: string): number;
  fontSize(size: string): number;
  spacing(size?: string): number;
};

let service: ResumePDFService;
let measures: Measures;
beforeAll(async () => {
  service = new ResumePDFService();
  await service.create({ isPreview: false, fontSize: 'md' });
  measures = service as unknown as Measures;
});

const line = () => measures.lineHeight(measures.fontSize('md'));
const rich = (content: Content): ContentItem => ({ type: 'content', name: 'description', content });

describe('rich text measured as drawn', () => {
  it('counts a short paragraph as one line, and a long one by how it wraps', () => {
    expect(measures.richTextHeight(rich(para('One short line.')), 400)).toBeCloseTo(line(), 5);
    const long = para('word '.repeat(60).trim());
    const lines = Math.round(measures.richTextHeight(rich(long), 200) / line());
    expect(lines).toBeGreaterThan(3);
  });

  it('counts each bullet, a little apart from a paragraph before them', () => {
    const doc: Content = {
      type: 'doc',
      content: [p('Intro.'), ...(bullets(['First.', 'Second.']).content ?? [])],
    };
    // Two blocks: the paragraph and the list, 0.3 of a line apart.
    expect(measures.richTextHeight(rich(doc), 400)).toBeCloseTo(3 * line() + 0.3 * line(), 5);
  });

  it('keeps an empty paragraph between two others as a blank line, and drops trailing ones', () => {
    const doc: Content = {
      type: 'doc',
      content: [p('A.'), { type: 'paragraph' }, p('B.'), { type: 'paragraph' }],
    };
    expect(measures.richTextHeight(rich(doc), 400)).toBeCloseTo(3 * line() + 2 * 0.3 * line(), 5);
  });
});

describe('room a section heading keeps', () => {
  const entry = (description: Content): Field<Item> => ({
    name: 'projects',
    source: 'objects',
    gap: 'sm',
    items: [
      {
        type: 'text',
        name: 'projectName',
        item: { text: 'Ancoats Mill', fontSize: 'md', font: 'semibold', color: 'primary' },
      },
      { type: 'content', name: 'description', margins: { top: 'sm' }, content: description },
    ],
  });
  const section = (fields: Field<Item>[]): Group<Item> => ({
    width: 'full',
    label: {
      text: 'PROJECTS',
      fontSize: 'md',
      font: 'bold',
      color: 'secondary',
      margins: { bottom: 'lg' },
    },
    fields,
  });

  it('keeps the whole of a short section: one project with one line', () => {
    const keep = measures.sectionKeep(section([entry(para('Handed over two weeks early.'))]), 400);
    expect(keep).toBeLessThan(70);
    // The heading's bottom margin, the name, the gap, the description's margin (twice, as drawn)
    // and its one line.
    const expected =
      measures.spacing('lg') + 2 * line() + measures.spacing('sm') + 2 * measures.spacing('sm');
    expect(keep).toBeCloseTo(expected, 5);
  });

  it('keeps 70 points for a section longer than that', () => {
    const many = Array.from({ length: 4 }, () => entry(para('Handed over two weeks early.')));
    expect(measures.sectionKeep(section(many), 400)).toBe(70);
  });

  it('keeps 70 points for a section of sub-groups, which it does not measure', () => {
    const group: Group<Item> = {
      ...section([]),
      fields: undefined,
      groups: [section([entry(para('A.'))])],
    };
    expect(measures.sectionKeep(group, 400)).toBe(70);
  });
});

describe('short sections and entries stay on the page they fit on', () => {
  it('draws Education on page 1 when it fits there (Mint, grouped, md)', async () => {
    const { texts } = await record(mint, fixtures.grouped, { fontSize: 'md' });
    const heading = textOf(texts, 'Education');
    const degree = textOf(texts, 'BSc Computer Science');
    expect(heading.page).toBe(0);
    expect(degree.page).toBe(0);
    expect(Math.max(...texts.map((t) => t.page))).toBe(0);
  });

  it('draws a role with one bullet on page 1 when both fit there (Ember, progression, lg)', async () => {
    const { texts } = await record(ember, fixtures.progression, { fontSize: 'lg' });
    const title = textOf(texts, 'Retail Assistant');
    const bullet = textOf(texts, 'Stock control');
    expect(title.page).toBe(0);
    expect(bullet.page).toBe(0);
  });
});
