import * as playgroundTemplates from '../../playground/templates';
import * as builtInTemplates from './templates';
import { fixtures } from './fixtures';
import { record } from './test-utils';
import type { Group, ItemStyle, Template } from './types';

/**
 * Every template prints certifications in a section of their own, after Education by default, and
 * draws no heading for a resume without them. The demo template shows engine options and is left out.
 */

const templates = [
  ...Object.entries(builtInTemplates),
  ...Object.entries(playgroundTemplates).filter(([name]) => name !== 'engineDemo'),
] as Array<[string, Template]>;

const { careerChange } = fixtures;
const certifications = careerChange.certifications ?? [];

/** Index of the first drawn line whose text, without a leading separator, matches. */
const at = (texts: Array<{ text: string }>, pattern: RegExp) =>
  texts.findIndex((t) => pattern.test(t.text.trim().replace(/^[·|,]\s*/, '')));

/** The label of the template's `certifications` group, and the groups it sits among. */
function certificationsGroup(template: Template) {
  let found: { group: Group<ItemStyle>; siblings: Group<ItemStyle>[] } | undefined;
  const walk = (groups: Group<ItemStyle>[]) =>
    groups.forEach((group) => {
      if (group.section === 'certifications') found = { group, siblings: groups };
      walk(group.groups ?? []);
    });
  walk(template.groups);
  return found;
}

describe.each(templates)('%s certifications', (_, template) => {
  it('has a certifications section, after education in its default order', () => {
    const found = certificationsGroup(template);
    expect(found?.group.label?.text).toMatch(/^certifications$/i);
    const order = template.defaultSectionOrder ?? [];
    expect(order.indexOf('certifications')).toBeGreaterThan(order.indexOf('education'));
  });

  it('draws every certification under its heading, after Education', async () => {
    const { texts } = await record(template, careerChange);
    const heading = at(texts, /^certifications$/i);
    expect(heading).toBeGreaterThan(at(texts, /^education$/i));
    const joined = texts
      .slice(heading)
      .map((t) => t.text)
      .join(' ');
    certifications.forEach((entry) => {
      expect(joined).toContain(entry.name);
      if (entry.issuer) expect(joined).toContain(entry.issuer);
      if (entry.date) expect(joined).toContain(entry.date);
    });
    expect(joined).toContain('Credential ID: GUX-48213');
    expect(joined).toContain('coursera.org/verify/GUX48213');
    expect(joined).toContain('200-hour programme');
  });

  it('draws each certification once, and none under Education', async () => {
    const { texts } = await record(template, careerChange);
    certifications.forEach((entry) => {
      const lines = texts.filter((t) => t.text.includes(entry.name));
      expect([entry.name, lines.length]).toEqual([entry.name, 1]);
    });
  });

  it('can be moved before the sections it sits among', async () => {
    const found = certificationsGroup(template);
    const first = found?.siblings.find((g) => g.section && g.section !== 'certifications');
    expect(first?.section).toBeDefined();
    const sectionOrder = ['certifications', first?.section as string];
    const { texts } = await record(template, careerChange, { sectionOrder });
    const firstHeading = texts.findIndex(
      (t) =>
        found?.siblings.some(
          (g) =>
            g.section &&
            g.section !== 'certifications' &&
            g.label?.text &&
            t.text.trim().toLowerCase() === g.label.text.toLowerCase(),
        ) ?? false,
    );
    expect(at(texts, /^certifications$/i)).toBeLessThan(firstHeading);
  });

  it('draws no heading for a resume without certifications', async () => {
    for (const data of [fixtures.senior, { ...careerChange, certifications: [] }]) {
      const { texts } = await record(template, data);
      expect(at(texts, /^certifications$/i)).toBe(-1);
    }
  });
});
