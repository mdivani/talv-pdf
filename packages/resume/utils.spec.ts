import { splitLongLine } from './pdf.service';
import { exp, para } from './fixtures/helpers';
import {
  expandNested,
  splitFeatured,
  linkFor,
  getFontSize,
  getLineHeight,
  getSeparatorSize,
  getSpacing,
  getWidth,
  justifyLine,
  alignLine,
  formatTextWithAffixes,
  parseMarksForFonts,
  mapDataToTemplate,
  hasContent,
} from './utils';
import * as constants from './constants';
import type { Template, Width, Group, Item, Align } from './types';
import type { ResumeData } from './types';

describe('utils', () => {
  describe('getFontSize', () => {
    it('returns correct font size for given size and scale', () => {
      expect(getFontSize('md', 'md')).toBe(
        constants.fontSizeMap['md'] * constants.fontScaleMap['md'],
      );
      expect(getFontSize('lg', 'sm')).toBe(
        constants.fontSizeMap['lg'] * constants.fontScaleMap['sm'],
      );
    });
  });

  describe('getLineHeight', () => {
    it('returns correct line height for given font size and leading', () => {
      expect(getLineHeight(10, 'md')).toBe(10 * constants.leadingMap['md']);
      expect(getLineHeight(12, 'lg')).toBe(12 * constants.leadingMap['lg']);
    });
  });

  describe('getSeparatorSize', () => {
    it('returns correct separator size for given size', () => {
      expect(getSeparatorSize('sm')).toBe(constants.mapSeparator['sm']);
      expect(getSeparatorSize('xl')).toBe(constants.mapSeparator['xl']);
    });
  });

  describe('getSpacing', () => {
    it('returns correct spacing for given size and scale', () => {
      expect(getSpacing('md', 'md')).toBe(
        constants.SpacingMap['md'] * constants.fontScaleMap['md'],
      );
      expect(getSpacing('lg', 'sm')).toBe(
        constants.SpacingMap['lg'] * constants.fontScaleMap['sm'],
      );
    });
  });

  describe('getWidth', () => {
    it('returns correct width for each width type', () => {
      expect(getWidth('full', 100)).toBe(100);
      expect(getWidth('1/2', 100)).toBe(50);
      expect(getWidth('1/3', 90)).toBe(30);
      expect(getWidth('2/3', 90)).toBe(60);
      expect(getWidth('2/5', 100)).toBe(40);
      expect(getWidth('3/5', 100)).toBe(60);
      expect(getWidth('unknown' as Width, 77)).toBe(77);
    });
  });

  describe('justifyLine', () => {
    it('returns correct offset for right justify', () => {
      expect(justifyLine({ justify: 'right', textWidth: 20, containerWidth: 100 })).toBe(80);
    });
    it('returns correct offset for center justify', () => {
      expect(justifyLine({ justify: 'center', textWidth: 20, containerWidth: 100 })).toBe(40);
    });
    it('returns 0 for left or unknown justify', () => {
      expect(justifyLine({ justify: 'left', textWidth: 20, containerWidth: 100 })).toBe(0);
      expect(justifyLine({ justify: 'other' as any, textWidth: 20, containerWidth: 100 })).toBe(0);
    });
  });

  describe('alignLine', () => {
    it('returns correct offset for bottom align', () => {
      expect(alignLine({ align: 'bottom', textHeight: 10, containerHeight: 100 })).toBe(90);
    });
    it('returns correct offset for middle align', () => {
      expect(alignLine({ align: 'middle', textHeight: 10, containerHeight: 100 })).toBe(55);
    });
    it('returns 0 for top or unknown align', () => {
      expect(alignLine({ align: 'top', textHeight: 10, containerHeight: 100 })).toBe(0);
      expect(alignLine({ align: 'other' as Align, textHeight: 10, containerHeight: 100 })).toBe(0);
    });
  });

  describe('formatTextWithAffixes', () => {
    it('formats text with prepend and append', () => {
      expect(formatTextWithAffixes({ value: 'foo', prepend: '(', append: ')' })).toBe('(foo)');
    });
    it('formats text with only value', () => {
      expect(formatTextWithAffixes({ value: 'bar' })).toBe('bar');
    });
  });

  describe('parseMarksForFonts', () => {
    it('returns bold-italic if both marks present', () => {
      expect(parseMarksForFonts([{ type: 'bold' }, { type: 'italic' }])).toBe('bold-italic');
    });
    it('returns bold if only bold present', () => {
      expect(parseMarksForFonts([{ type: 'bold' }])).toBe('bold');
    });
    it('returns italic if only italic present', () => {
      expect(parseMarksForFonts([{ type: 'italic' }])).toBe('italic');
    });
    it('returns regular if neither present', () => {
      expect(parseMarksForFonts([{ type: 'underline' }])).toBe('regular');
      expect(parseMarksForFonts([])).toBe('regular');
    });
  });

  describe('mapDataToTemplate', () => {
    it('maps data to template structure', () => {
      const data: ResumeData = { name: 'John', role: 'dev' };
      const template: Template = {
        groups: [
          {
            width: 'full',
            fields: [
              {
                name: 'name',
                source: 'root',
                items: [
                  {
                    name: 'name',
                    type: 'text',
                    item: { fontSize: 'md', font: 'regular', color: 'primary' },
                  },
                ],
              },
            ],
          },
        ],
      };
      const result = mapDataToTemplate(data, template);
      expect(result.groups).toBeDefined();
      expect(result.groups?.[0].fields?.[0].items?.[0]).toHaveProperty('item.text', 'John');
    });
  });

  describe('hasContent', () => {
    it('returns true if any field has items', () => {
      const group = {
        fields: [
          {
            name: 'foo',
            source: 'root',
            items: [{ name: 'bar', type: 'text', item: { text: 'baz' } }],
          },
        ],
      };
      expect(hasContent(group as Omit<Group<Item>, 'width'>)).toBe(true);
    });
    it('returns true if any subgroup has content', () => {
      const group = {
        groups: [
          {
            fields: [
              {
                name: 'foo',
                source: 'root',
                items: [{ name: 'bar', type: 'text', item: { text: 'baz' } }],
              },
            ],
          },
        ],
      };
      expect(hasContent(group as Omit<Group<Item>, 'width'>)).toBe(true);
    });
    it('returns false if no fields or groups have items', () => {
      const group = { fields: [{ name: 'foo', source: 'root', items: [] }] };
      expect(hasContent(group as Omit<Group<Item>, 'width'>)).toBe(false);
      expect(hasContent({} as Omit<Group<Item>, 'width'>)).toBe(false);
    });
  });
});

describe('links', () => {
  it('links values by their data key', () => {
    expect(linkFor('email', 'maya@lindqvist.dev')).toEqual({
      text: 'maya@lindqvist.dev',
      href: 'mailto:maya@lindqvist.dev',
    });
    expect(linkFor('phone', '+44 20 7946 0958')).toEqual({
      text: '+44 20 7946 0958',
      href: 'tel:+442079460958',
    });
    expect(linkFor('url', 'https://www.github.com/mayalq/')).toEqual({
      text: 'github.com/mayalq',
      href: 'https://www.github.com/mayalq/',
    });
    expect(linkFor('primaryProfile', 'linkedin.com/in/mayalq')).toEqual({
      text: 'linkedin.com/in/mayalq',
      href: 'https://linkedin.com/in/mayalq',
    });
  });

  it('leaves other values alone unless the style asks for a link', () => {
    expect(linkFor('company', 'Northwind Health')).toEqual({ text: 'Northwind Health' });
    expect(linkFor('website', 'maya.dev', true)).toEqual({
      text: 'maya.dev',
      href: 'https://maya.dev',
    });
    expect(linkFor('contact', 'maya@lindqvist.dev', true).href).toBe('mailto:maya@lindqvist.dev');
  });

  it('turns a link off with `link: false`, and ignores empty values', () => {
    expect(linkFor('email', 'maya@lindqvist.dev', false)).toEqual({ text: 'maya@lindqvist.dev' });
    expect(linkFor('url', '')).toEqual({ text: '' });
    expect(linkFor('url', undefined)).toEqual({ text: undefined });
  });
});

describe('splitLongLine', () => {
  const width = (text: string) => text.length * 5;

  it('breaks a URL after a slash rather than a hyphen', () => {
    expect(splitLongLine('github.com/mayalq/pocket-budget', 120, width)).toEqual([
      'github.com/mayalq/',
      'pocket-budget',
    ]);
  });
});

describe('expandNested', () => {
  const group = {
    company: 'Northwind',
    companyWithEmploymentType: 'Northwind • Full-time',
    employmentType: 'Full-time',
    jobTitle: '',
    dateRange: '2020 - Present',
    description: para('About Northwind.'),
    featured: true,
    kind: 'experience',
    roles: [
      {
        jobTitle: 'Staff Engineer',
        dateRange: '2024 - Present',
        description: para('A'),
        kind: 'experienceRole',
      },
      {
        jobTitle: 'Lead',
        dateRange: '2020 - 2023',
        employmentType: 'Contract',
        kind: 'experienceRole',
      },
    ],
  };

  it('makes one ordinary entry per role, with the company repeated', () => {
    const [first, second] = expandNested(group);
    expect(first).toMatchObject({
      company: 'Northwind',
      jobTitle: 'Staff Engineer',
      dateRange: '2024 - Present',
      description: para('A'),
      featured: true,
      kind: 'experience',
    });
    expect(first.roles).toBeUndefined();
    expect(second).toMatchObject({
      jobTitle: 'Lead',
      employmentType: 'Contract',
      companyWithEmploymentType: 'Northwind • Contract',
    });
    // The group's own description has no place in a flat entry.
    expect(second.description).toBeUndefined();
  });

  it('names the client of a project before the company, and keeps a role at the company', () => {
    // One group can hold both: a role (no client) and a project (with one).
    const [project, job] = expandNested({
      ...group,
      roles: [{ ...group.roles[0], client: 'Acme' }, group.roles[1]],
    });
    expect(project.company).toBe('Acme (via Northwind)');
    expect(project.companyWithEmploymentType).toBe('Acme (via Northwind) • Full-time');
    expect(job.company).toBe('Northwind');
  });

  it('returns an entry without roles, or with none, as it is', () => {
    const plain = { company: 'Brightline', jobTitle: 'Developer', kind: 'experience' };
    expect(expandNested(plain)).toEqual([plain]);
    expect(expandNested({ ...plain, roles: [] })).toEqual([{ ...plain, roles: [] }]);
  });
});

describe('splitFeatured', () => {
  const a = exp('A', 'Full-time', 'Job A', '2024', []);
  const b = { ...exp('B', 'Full-time', 'Job B', '2020', []), featured: true };
  const c = exp('C', 'Full-time', 'Job C', '2016', []);
  const d: ResumeData = { name: 'Maya', role: 'Engineer' };
  const field = (name: string) => ({ name, source: 'objects' as const, items: [] });
  const plain: Template = { groups: [{ width: 'full', fields: [field('experience')] }] };
  const both: Template = {
    groups: [
      {
        width: 'full',
        // Found at any depth.
        groups: [{ width: 'full', fields: [field('featuredExperience')] }],
      },
      { width: 'full', fields: [field('experience')] },
    ],
  };

  it('moves the featured entries into their own list, each list in the given order', () => {
    const result = splitFeatured({ ...d, experience: [a, b, c] }, both);
    expect(result.featuredExperience).toEqual([b]);
    expect(result.experience).toEqual([a, c]);
  });

  it('leaves one list for a template without a featured section', () => {
    const result = splitFeatured({ ...d, experience: [a, b, c] }, plain);
    expect(result.experience).toEqual([a, b, c]);
    expect(result.featuredExperience).toBeUndefined();
  });

  it('leaves one list when every entry is featured, or none', () => {
    const all = [a, b, c].map((entry) => ({ ...entry, featured: true }));
    expect(splitFeatured({ ...d, experience: all }, both)).toMatchObject({
      experience: all,
      featuredExperience: undefined,
    });
    expect(splitFeatured({ ...d, experience: [a, c] }, both)).toMatchObject({
      experience: [a, c],
      featuredExperience: undefined,
    });
  });

  it("ignores a caller's own featured list", () => {
    const passed = { ...d, experience: [a, b, c], featuredExperience: [a] };
    expect(splitFeatured(passed, plain).featuredExperience).toBeUndefined();
    expect(splitFeatured(passed, plain).experience).toEqual([a, b, c]);
    expect(splitFeatured(passed, both).featuredExperience).toEqual([b]);
  });

  it('does not change what it is given', () => {
    const experience = [a, b, c];
    const data = { ...d, experience };
    splitFeatured(data, both);
    expect(data.experience).toBe(experience);
    expect(experience).toEqual([a, b, c]);
    expect(data).not.toHaveProperty('featuredExperience');
  });
});
