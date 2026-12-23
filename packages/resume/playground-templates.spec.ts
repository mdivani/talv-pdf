import * as playgroundTemplates from '../../playground/templates';
import * as builtInTemplates from './templates';
import { PDFPage, RGB } from 'pdf-lib';
import { ResumePDFService } from './resume-pdf.service';
import { fixtures } from './fixtures';
import { record } from './test-utils';
import type { Group, ItemStyle, ResumeData, Template } from './types';

/**
 * The templates built in the playground (not released with the package). `layout.spec.ts` checks
 * them for overlaps, text off the page and split headings; these tests check their sections.
 */

const templates = Object.entries(playgroundTemplates).filter(
  ([name]) => name !== 'engineDemo',
) as Array<[string, Template]>;

/** Heading text of every group with a section name, by section, in config order. */
function headings(template: Template) {
  const found: Array<{ section: string; text: string; when?: string; unless?: string }> = [];
  const walk = (groups: Group<ItemStyle>[]) =>
    groups.forEach((group) => {
      if (group.section && group.label?.text) {
        found.push({
          section: group.section,
          text: group.label.text,
          when: group.when,
          unless: group.unless,
        });
      }
      walk(group.groups ?? []);
    });
  walk(template.groups);
  return found;
}

/** Position in drawing order (which is reading order) of the first line starting with `text`. */
const drawnAt = (texts: Array<{ text: string }>, text: string) =>
  texts.findIndex(
    (t) => t.text.trim().startsWith(text.split(' ')[0]) && text.startsWith(t.text.trim()),
  );

describe.each(templates)('%s', (_, template) => {
  const sections = headings(template);

  it('names every section in its default order', () => {
    expect(new Set(sections.map((s) => s.section))).toEqual(new Set(template.defaultSectionOrder));
  });

  it('draws the section headings in the default order', async () => {
    const { texts } = await record(template, fixtures.senior);
    const order = template.defaultSectionOrder ?? [];
    const drawn = sections
      .map((s) => ({ ...s, at: drawnAt(texts, s.text) }))
      .filter((s) => s.at >= 0)
      .sort((a, b) => a.at - b.at)
      .map((s) => order.indexOf(s.section));
    expect(drawn.length).toBeGreaterThan(3);
    expect(drawn).toEqual([...drawn].sort((a, b) => a - b));
  });

  it('draws the sections in the order it is given', async () => {
    const order = [...(template.defaultSectionOrder ?? [])].reverse();
    const { texts } = await record(template, fixtures.senior, { sectionOrder: order });
    // Sections only move among their siblings, so compare the top-level ones: the children of the
    // page group every playground template wraps its content in.
    const topLevel = (template.groups[0].groups ?? [])
      .filter((group) => group.section && group.label?.text)
      .map((group) => ({
        section: group.section as string,
        at: texts.findIndex((t) => t.text.trim() === group.label?.text),
      }))
      .filter((s) => s.at >= 0)
      .sort((a, b) => a.at - b.at)
      .map((s) => order.indexOf(s.section));
    expect(topLevel.length).toBeGreaterThan(2);
    expect(topLevel).toEqual([...topLevel].sort((a, b) => a - b));
  });

  it('shows only the sections that have data', async () => {
    const data: ResumeData = {
      name: 'Maya Lindqvist',
      role: 'Software Engineer',
      experience: fixtures.senior.experience?.slice(0, 1),
    };
    const { texts } = await record(template, data);
    const shown = sections.filter((s) => texts.some((t) => t.text.trim() === s.text));
    expect(shown.map((s) => s.section)).toEqual(['experience']);
  });
});

describe.each(templates)('%s experience groups and featured experience', (_, template) => {
  const sections = headings(template);
  const indexOf = (texts: Array<{ text: string }>, pattern: RegExp | string) =>
    texts.findIndex((t) =>
      typeof pattern === 'string' ? t.text.includes(pattern) : pattern.test(t.text.trim()),
    );

  it('draws a group heading once and every role', async () => {
    const { texts } = await record(template, fixtures.grouped);
    // A value of a row is drawn with its separator in front, such as " · Fjord Talent".
    const count = (value: string) =>
      texts.filter((t) => t.text.trim().replace(/^[·,|]\s*/, '') === value).length;
    expect(count('Northwind Health')).toBe(1);
    expect(count('Fjord Talent')).toBe(1);
    (fixtures.grouped.experience ?? [])
      .flatMap((entry) => entry.roles ?? [])
      .forEach((entry) => {
        expect([entry.jobTitle, count(entry.jobTitle)]).toEqual([entry.jobTitle, 1]);
        if (entry.client) expect([entry.client, count(entry.client)]).toEqual([entry.client, 1]);
      });
  });

  it('puts featured experience under its own heading, before the rest', async () => {
    const { texts } = await record(template, fixtures.featured);
    const order = [
      indexOf(texts, /^relevant/i),
      indexOf(texts, 'Senior Frontend Developer'),
      indexOf(texts, /^additional/i),
      indexOf(texts, 'Engineering Lead, Scheduling'),
    ];
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('leads with a whole featured group, its roles under it', async () => {
    const { texts } = await record(template, fixtures.groupedFeatured);
    const order = [
      indexOf(texts, /^relevant/i),
      indexOf(texts, 'Fjord Talent'),
      indexOf(texts, 'Lead Frontend Developer'),
      indexOf(texts, 'Larder & Co'),
      indexOf(texts, /^additional/i),
      indexOf(texts, 'Northwind Health'),
      indexOf(texts, 'Software Engineering Intern'),
    ];
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((x, y) => x - y));
  });

  it('keeps the two experience sections together when sections are reordered', async () => {
    const order = [...(template.defaultSectionOrder ?? [])].reverse();
    const { texts } = await record(template, fixtures.featured, { sectionOrder: order });
    const relevant = indexOf(texts, /^relevant/i);
    const additional = indexOf(texts, /^additional/i);
    expect(relevant).toBeGreaterThanOrEqual(0);
    expect(additional).toBeGreaterThan(relevant);
    // No other section's heading is drawn between the two.
    const others = sections
      .filter((s) => s.section !== 'experience')
      .map((s) => texts.findIndex((t) => t.text.trim() === s.text))
      .filter((index) => index > relevant && index < additional);
    expect(others).toEqual([]);
  });
});

describe('executive board and advisory roles', () => {
  const { executive } = playgroundTemplates;
  const at = (texts: Array<{ text: string }>, value: string) =>
    texts.findIndex((t) => t.text.trim() === value);

  it('draws every board role after Experience and before Education', async () => {
    const { texts } = await record(executive, fixtures.executive);
    const joinedText = texts.map((t) => t.text).join(' ');
    const heading = at(texts, 'Board and advisory roles');
    expect(heading).toBeGreaterThan(at(texts, 'Experience'));
    expect(heading).toBeLessThan(at(texts, 'Education'));
    (fixtures.executive.boardRoles ?? []).forEach((entry) => {
      // Long values wrap, so look for their first word after the heading.
      const first = texts.findIndex(
        (t, i) => i > heading && t.text.includes(entry.role.split(' ')[0]),
      );
      expect(first).toBeGreaterThan(heading);
      expect(joinedText).toContain(entry.dateRange);
    });
    expect(joinedText).toContain('Quill Robotics');
  });

  it('draws nothing for the section when there are no board roles', async () => {
    const { boardRoles: _, ...withoutBoard } = fixtures.executive;
    const { texts } = await record(executive, withoutBoard);
    expect(at(texts, 'Board and advisory roles')).toBe(-1);
  });
});

/**
 * The section titles a template can draw: the labels of its groups, and the labels of fields drawn
 * as large as a section title (12 points or more). Smaller field labels, such as "Tools:" beside a
 * list, belong to their section and are text.
 */
function labelTexts(template: Template) {
  const found = new Set<string>();
  const large = (size: unknown) =>
    size === 'lg' || size === 'xl' || (typeof size === 'number' && size >= 12);
  const walk = (groups: Group<ItemStyle>[]) =>
    groups.forEach((group) => {
      if (group.label?.text) found.add(group.label.text.toLowerCase());
      group.fields?.forEach(
        (field) =>
          field.label?.text &&
          large(field.label.fontSize) &&
          found.add(field.label.text.toLowerCase()),
      );
      walk(group.groups ?? []);
    });
  walk(template.groups);
  return found;
}

/** A drawn line that belongs to a section title, including one line of a title that wrapped. */
const isTitleLine = (labels: Set<string>, text: string) =>
  [...labels].some((label) =>
    label.split(/\s+/).length > 1
      ? label.includes(text.toLowerCase()) && text.length > 2
      : label === text.toLowerCase(),
  );

const allTemplates = [...Object.entries(builtInTemplates), ...templates] as Array<
  [string, Template]
>;

describe.each(allTemplates)('%s accent colour', (_, template) => {
  const accent = '#9b2c2c';
  const render = async (data: ResumeData) => {
    const service = new ResumePDFService();
    await service.create({ color: accent, fontSize: 'md', isPreview: false });
    return (await record(template, data, { service })).texts;
  };
  const isAccent = (color: string) => color.toLowerCase() === accent;
  const data = fixtures.groupedFeatured;
  const experience = data.experience ?? [];

  it('draws the name and the section titles in the accent', async () => {
    const texts = await render(data);
    const name = texts.find((t) => t.text.trim() === data.name)!;
    expect(isAccent(name.color)).toBe(true);
    const labels = labelTexts(template);
    const headings = texts.filter((t) => isTitleLine(labels, t.text.trim()));
    expect(headings.length).toBeGreaterThan(2);
    // A title on a bar of the accent is drawn in the colour that reads on it.
    headings.forEach((t) =>
      expect([t.text, isAccent(t.color) || t.color.toLowerCase() === '#ffffff']).toEqual([
        t.text,
        true,
      ]),
    );
  });

  it('uses the accent for no other text but the roles of groups', async () => {
    const texts = await render(data);
    const labels = labelTexts(template);
    const roles = experience.flatMap((entry) => entry.roles ?? []);
    const allowed = new Set([
      data.name,
      ...roles.flatMap((role) => [role.jobTitle, role.client ?? '']),
    ]);
    const shown = (text: string) => text.trim().replace(/^[·,|]\s*/, '');
    const stray = texts
      .filter((t) => isAccent(t.color) && t.text.trim())
      .map((t) => shown(t.text))
      .filter((text) => !allowed.has(text) && !isTitleLine(labels, text));
    expect(stray).toEqual([]);
    // A group's company is in the text colour, like any company; every role's title and client are
    // in the accent.
    experience
      .filter((entry) => entry.roles?.length)
      .forEach((entry) => {
        const company = texts.find((t) => shown(t.text) === entry.company)!;
        expect([entry.company, isAccent(company.color)]).toEqual([entry.company, false]);
      });
    roles.forEach((role) =>
      [role.jobTitle, role.client].filter(Boolean).forEach((value) => {
        const drawn = texts.find((t) => shown(t.text) === value)!;
        expect([value, isAccent(drawn.color)]).toEqual([value, true]);
      }),
    );
  });

  it('draws a featured job like any other job, in the text colour', async () => {
    const texts = await render(fixtures.featured);
    const shown = (text: string) => text.trim().replace(/^[·,|]\s*/, '');
    (fixtures.featured.experience ?? []).forEach((entry) =>
      [entry.jobTitle, entry.company].forEach((value) => {
        const drawn = texts.filter((t) => shown(t.text) === value);
        expect([value, drawn.some((t) => isAccent(t.color))]).toEqual([value, false]);
      }),
    );
  });
});

describe.each(allTemplates)('%s icons', (_, template) => {
  it('draws every icon in the accent', async () => {
    const colors: string[] = [];
    const { drawSvgPath } = PDFPage.prototype;
    const spy = jest.spyOn(PDFPage.prototype, 'drawSvgPath').mockImplementation(function (
      this: PDFPage,
      path,
      options = {},
    ) {
      const { red = 0, green = 0, blue = 0 } = (options.color ?? {}) as RGB;
      colors.push([red, green, blue].map((c) => Math.round(c * 255)).join(','));
      return drawSvgPath.call(this, path, options);
    });
    try {
      const service = new ResumePDFService();
      await service.create({ color: '#9b2c2c', fontSize: 'md', isPreview: false });
      await service.generate({ data: fixtures.senior, template });
    } finally {
      spy.mockRestore();
    }
    expect(colors.filter((color) => color !== '155,44,44')).toEqual([]);
  });
});

describe.each(allTemplates)('%s a group of roles and projects', (_, template) => {
  // A value of a row is drawn with its separator in front, such as " · Brightline Studio".
  const shown = (texts: Array<{ text: string }>) =>
    texts.map((t) => t.text.trim().replace(/^[·,|]\s*/, ''));
  const nested = fixtures.groupedMixed.experience?.[0].roles ?? [];

  it('draws the company once, then every role and project once, in their order', async () => {
    const lines = shown((await record(template, fixtures.groupedMixed)).texts);
    expect(lines.filter((line) => line === 'Fjord Talent')).toHaveLength(1);
    const at = nested.map((entry) => {
      expect([entry.jobTitle, lines.filter((l) => l === entry.jobTitle).length]).toEqual([
        entry.jobTitle,
        1,
      ]);
      return lines.indexOf(entry.jobTitle);
    });
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(lines.indexOf('Fjord Talent')).toBeLessThan(at[0]);
    nested
      .filter((entry) => entry.client)
      .forEach((entry) => expect(lines).toContain(entry.client));
  });
});
