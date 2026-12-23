import { progression as template } from '../../playground/templates/progression';
import { progression } from './fixtures';
import { group, role } from './fixtures/helpers';
import { record, textOf } from './test-utils';
import type { DrawnLine, DrawnText } from './test-utils';
import type { FormattedExperience, ResumeData, Size, Template } from './types';

/**
 * A timeline inside each group of roles (`nested.aside` with a `rule`), as the Progression template
 * draws it: the company heading at the margin, outside the line, and one line per company.
 */

const [kestrel, nordmarkt, single] = progression.experience as FormattedExperience[];
const roleTitles = (entry: FormattedExperience) => (entry.roles ?? []).map((r) => r.jobTitle);

/** The vertical lines of the timelines: the template draws no other vertical line. */
const rules = (lines: DrawnLine[]) => lines.filter((l) => l.x1 === l.x2 && l.y1 !== l.y2);

/** True when a rule on `page` passes through the height `y`. */
const crosses = (lines: DrawnLine[], page: number, y: number) =>
  rules(lines).some((l) => l.page === page && Math.max(l.y1, l.y2) > y && Math.min(l.y1, l.y2) < y);

/** The timeline markers: bullets are drawn as smaller circles. */
const markersOf = <T extends { size: number }>(circles: T[]) => circles.filter((c) => c.size === 3);

/** What is drawn from a group's heading on: the header repeats the latest role title. */
const fromCompany = (texts: DrawnText[], company = 'Kestrel Logistics') =>
  texts.slice(texts.indexOf(textOf(texts, company)));

type Drawn = Awaited<ReturnType<typeof record>>;

const only = (experience: FormattedExperience[]): ResumeData => ({ ...progression, experience });

const sizes: Size[] = ['sm', 'md', 'lg'];

describe.each(sizes)('a timeline inside each group, at font size %s', (fontSize) => {
  // One group alone, shared by the tests that only read it.
  let one: Drawn;
  beforeAll(async () => {
    one = await record(template, only([kestrel]), { fontSize });
  });

  it('marks each role of one group on one line, with the heading outside it', () => {
    const { texts, lines } = one;
    const circles = markersOf(one.circles);
    expect(circles).toHaveLength(kestrel.roles?.length ?? 0);

    const x = circles[0].x;
    expect(circles.every((c) => c.x === x)).toBe(true);
    // The line starts at the first marker and runs down past the last.
    const drawn = rules(lines);
    expect(drawn.length).toBeGreaterThan(0);
    expect(Math.max(...drawn.map((l) => Math.max(l.y1, l.y2)))).toBeCloseTo(circles[0].y, 5);
    expect(Math.min(...drawn.map((l) => Math.min(l.y1, l.y2)))).toBeLessThan(
      circles[circles.length - 1].y,
    );

    // The company's name, period and description are at the margin, left of the line, and above it.
    const company = textOf(texts, 'Kestrel Logistics');
    const about = textOf(texts, 'Parcel and pallet network');
    for (const t of [company, about]) {
      expect(t.x).toBeLessThan(x);
      expect(t.y).toBeGreaterThan(circles[0].y);
    }
    // Each role's dates sit left of the line, its title right of it.
    const below = fromCompany(texts);
    for (const title of roleTitles(kestrel)) expect(textOf(below, title).x).toBeGreaterThan(x);
    expect(textOf(texts, 'Jan 2022 - Present').x).toBeLessThan(x);
  });

  it("puts each role's dates on the title's baseline, and its marker level with the title", () => {
    const circles = markersOf(one.circles);
    const below = fromCompany(one.texts);
    for (const [i, r] of (kestrel.roles ?? []).entries()) {
      const title = textOf(below, r.jobTitle);
      const date = textOf(below, r.dateRange.split(' ')[0]);
      // Text is drawn at its baseline.
      expect(date.y).toBeCloseTo(title.y, 5);
      // The marker sits in the middle of the title's capitals: above the baseline, below their top.
      expect(circles[i].y).toBeGreaterThan(title.y + title.size * 0.25);
      expect(circles[i].y).toBeLessThan(title.y + title.size * 0.45);
    }
  });

  it.each([
    ['a top margin above the title', { margins: { top: 'sm' } }, {}],
    ['dates larger than the title', {}, { fontSize: 'lg' }],
  ] as const)('keeps dates and markers on the baseline with %s', async (_, rowExtra, dateExtra) => {
    // Change the role items of every nested field: the title row and the date column.
    const changed: Template = JSON.parse(JSON.stringify(template));
    const visit = (groups: Template['groups']) =>
      groups.forEach((g) => {
        g.fields?.forEach((f) => {
          if (!f.nested) return;
          f.nested.items = f.nested.items.map((item) => {
            if (item.type === 'row') {
              const texts = Object.fromEntries(
                Object.entries(item.item.texts).map(([k, v]) => [
                  k,
                  {
                    ...v,
                    ...(k === 'jobTitle' && 'fontSize' in dateExtra ? { fontSize: 'sm' } : {}),
                  },
                ]),
              );
              return { ...item, ...rowExtra, item: { ...item.item, texts } } as typeof item;
            }
            if (item.type === 'text' && item.name === 'dateRange') {
              return { ...item, item: { ...item.item, ...dateExtra } } as typeof item;
            }
            return item;
          });
        });
        visit(g.groups ?? []);
      });
    visit(changed.groups);

    const drawn = await record(changed, only([kestrel]), { fontSize });
    const circles = markersOf(drawn.circles);
    const below = fromCompany(drawn.texts);
    for (const [i, r] of (kestrel.roles ?? []).entries()) {
      const title = textOf(below, r.jobTitle);
      const date = textOf(below, r.dateRange.split(' ')[0]);
      expect(date.page).toBe(title.page);
      expect(date.y).toBeCloseTo(title.y, 5);
      expect(circles[i].y).toBeGreaterThan(title.y + title.size * 0.25);
      expect(circles[i].y).toBeLessThan(title.y + title.size * 0.45);
    }
  });

  it('draws no line between two groups in a row', async () => {
    const { texts, lines, ...drawn } = await record(template, only([kestrel, nordmarkt]), {
      fontSize,
    });
    const circles = markersOf(drawn.circles);
    expect(circles).toHaveLength((kestrel.roles?.length ?? 0) + (nordmarkt.roles?.length ?? 0));

    const next = textOf(texts, 'Nordmarkt');
    expect(crosses(lines, next.page, next.y)).toBe(false);
    expect(crosses(lines, next.page, next.y + next.size / 2)).toBe(false);
    // The second group's roles are on a line of their own.
    const first = textOf(texts, 'Assistant Store Manager');
    expect(crosses(lines, first.page, first.y)).toBe(true);
  });

  it('draws a single job after a group as an ordinary entry, without a marker or a line', async () => {
    const { texts, lines, ...drawn } = await record(template, only([nordmarkt, single]), {
      fontSize,
    });
    const circles = markersOf(drawn.circles);
    expect(circles).toHaveLength(nordmarkt.roles?.length ?? 0);

    const job = textOf(texts, 'Delivery Driver');
    expect(job.x).toBeCloseTo(textOf(texts, 'Nordmarkt').x, 5);
    expect(crosses(lines, job.page, job.y)).toBe(false);
    const bullet = textOf(texts, 'Delivered around 90 parcels');
    expect(crosses(lines, bullet.page, bullet.y)).toBe(false);
    expect(circles.every((c) => c.y > job.y || c.page < job.page)).toBe(true);
  });
});

describe('a timeline inside each group', () => {
  // The whole sample, shared by the tests that only read it.
  let sample: Drawn;
  beforeAll(async () => {
    sample = await record(template, progression);
  });

  it('reads each company, then its roles in order', () => {
    const texts = fromCompany(sample.texts);
    const at = (text: string) => texts.findIndex((t) => t.text.trim().startsWith(text));
    const order = [
      'Kestrel Logistics',
      ...roleTitles(kestrel),
      'Nordmarkt',
      ...roleTitles(nordmarkt),
      'Delivery Driver',
    ].map(at);
    expect(order.every((i) => i >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  /** A group with enough roles to run onto a second page. */
  const long = group(
    'Kestrel Logistics',
    'Mar 2004 - Present',
    Array.from({ length: 12 }, (_, i) =>
      role(`Role ${i + 1}`, `Jan ${2024 - i} - Dec ${2024 - i}`, [
        'Ran the depot through peak season with a team of forty and a budget agreed every quarter.',
        'Cut handling time per parcel by a tenth with a new sorting layout and shift pattern.',
        'Trained new starters and wrote the safety checks still used on every shift today.',
      ]),
    ),
  );

  it.each(sizes)(
    'keeps a group that breaks across pages with its first role, and continues its line (%s)',
    async (fontSize) => {
      // Push the group down so its heading lands near the end of the first page.
      const data = only([nordmarkt, long]);
      const { texts, lines, pageCount, ...drawn } = await record(template, data, { fontSize });
      const circles = markersOf(drawn.circles);
      expect(pageCount).toBeGreaterThan(1);

      const heading = textOf(texts, 'Kestrel Logistics');
      const first = textOf(texts, 'Role 1');
      expect(first.page).toBe(heading.page);

      // Markers on both pages, and a line on each page that has markers of the group.
      const pages = [...new Set(circles.map((c) => c.page))];
      expect(pages.length).toBeGreaterThan(1);
      for (const page of pages) {
        expect(rules(lines).some((l) => l.page === page)).toBe(true);
      }
      // On the next page, the line starts at the top of the group's part there, above its first
      // marker on that page.
      const later = pages[pages.length - 1];
      const top = Math.max(
        ...rules(lines)
          .filter((l) => l.page === later)
          .map((l) => Math.max(l.y1, l.y2)),
      );
      const firstMarker = Math.max(...circles.filter((c) => c.page === later).map((c) => c.y));
      expect(top).toBeGreaterThan(firstMarker);
      // No heading of a role ends a page alone: each title has its first bullet on its page.
      for (let i = 1; i <= 12; i++) {
        const title = textOf(texts, `Role ${i}`);
        const after = texts[texts.indexOf(title) + 1] as DrawnText;
        expect(after.page).toBe(title.page);
      }
    },
  );

  it('draws the featured split with a line in each group of either list', async () => {
    const data: ResumeData = {
      ...progression,
      experience: [{ ...kestrel, featured: true }, nordmarkt, single],
    };
    const { texts, ...drawn } = await record(template, data);
    const circles = markersOf(drawn.circles);
    expect(texts.some((t) => t.text.includes('RELEVANT EXPERIENCE'))).toBe(true);
    expect(circles).toHaveLength((kestrel.roles?.length ?? 0) + (nordmarkt.roles?.length ?? 0));
  });

  it("uses the sub-entries' column in place of the field's own", async () => {
    // A field `aside` beside `nested.aside` would put a single job's dates in a column: it is not
    // used, so the job is drawn as on the Progression board.
    const withFieldAside: Template = JSON.parse(JSON.stringify(template));
    const visit = (groups: Template['groups']) =>
      groups.forEach((g) => {
        g.fields?.forEach((f) => {
          if (f.nested) f.aside = { name: 'dateRange', width: 120, rule: {} };
        });
        visit(g.groups ?? []);
      });
    visit(withFieldAside.groups);

    const plain = sample;
    const changed = await record(withFieldAside, progression);
    expect(changed.texts).toEqual(plain.texts);
    expect(changed.circles).toEqual(plain.circles);
    expect(changed.lines).toEqual(plain.lines);
  });
});
