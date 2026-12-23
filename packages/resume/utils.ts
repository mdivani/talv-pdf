/* eslint-disable @typescript-eslint/no-explicit-any */
import { RGB, ColorTypes } from 'pdf-lib';
import {
  Size,
  TextSize,
  JustifyLineParams,
  AlignLineParams,
  FontType,
  Template,
  PDFData,
  Width,
  Field,
  ItemStyle,
  Group,
  Item,
  RowItem,
  RowParamStyles,
  RowParams,
  LineParamStyles,
  LineParams,
  JoinField,
  IconTypes,
  ResumeData,
  Condition,
  FontFamily,
  TemplateItem,
} from './types';
import { fontSizeMap, fontScaleMap, leadingMap, mapSeparator, SpacingMap, svg } from './constants';

/** A filled shape of an SVG, with where its path's units land: `scale` units per unit, moved by `x`, `y`. */
export type SvgShape = { d: string; fill: string; scale: number; x: number; y: number };

/** `p => scale * p + (x, y)`: the transforms an SVG watermark supports, composed. */
type Placement = { scale: number; x: number; y: number };

const compose = (outer: Placement, inner: Placement): Placement => ({
  scale: outer.scale * inner.scale,
  x: outer.scale * inner.x + outer.x,
  y: outer.scale * inner.y + outer.y,
});

/** The placement of an SVG `transform`: translate and even scale, applied right to left. */
function parseTransform(transform = ''): Placement {
  const steps = [...transform.matchAll(/(translate|scale)\(([^)]*)\)/g)];
  return steps.reduce<Placement>(
    (placement, [, name, args]) => {
      const [a = 0, b] = args
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);
      const step = name === 'translate' ? { scale: 1, x: a, y: b ?? 0 } : { scale: a, x: 0, y: 0 };
      return compose(placement, step);
    },
    { scale: 1, x: 0, y: 0 },
  );
}

/**
 * The size of an SVG (its `viewBox`) and its filled paths, each placed by the transforms of the
 * groups around it and its own, relative to the top left of the view box. Fills are inherited from
 * groups; a path without one is black, and one with `fill="none"` is left out.
 */
export function parseSvg(svg: string): { width: number; height: number; shapes: SvgShape[] } {
  const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  const [minX = 0, minY = 0, width = 0, height = 0] = (
    attr(svg.match(/<svg[^>]*>/)?.[0] ?? '', 'viewBox') ?? ''
  )
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  const root: Placement = { scale: 1, x: -minX, y: -minY };
  const stack: Array<{ placement: Placement; fill?: string }> = [{ placement: root }];
  const shapes: SvgShape[] = [];

  for (const [tag] of svg.matchAll(/<\/?(?:g|path)\b[^>]*>/g)) {
    const top = stack[stack.length - 1];
    if (tag.startsWith('</g')) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const placement = compose(top.placement, parseTransform(attr(tag, 'transform')));
    const fill = attr(tag, 'fill') ?? top.fill;
    if (tag.startsWith('<g')) {
      if (!tag.endsWith('/>')) stack.push({ placement, fill });
      continue;
    }
    const d = attr(tag, 'd');
    if (d && fill !== 'none') shapes.push({ d, fill: fill ?? '#000000', ...placement });
  }
  return { width, height, shapes };
}

export const getFontSize = (fontSize: TextSize, fontScale: Size = 'md') => {
  const points = typeof fontSize === 'number' ? fontSize : fontSizeMap[fontSize];
  return points * fontScaleMap[fontScale];
};

/** The named size closest to a font size, for what is sized by name: icons and their spacing. */
export const nearestSize = (fontSize: TextSize): Size => {
  if (typeof fontSize !== 'number') return fontSize;
  const names = Object.keys(fontSizeMap) as Size[];
  return names.reduce((best, name) =>
    Math.abs(fontSizeMap[name] - fontSize) < Math.abs(fontSizeMap[best] - fontSize) ? name : best,
  );
};

export const getLineHeight = (fontSize: number, leading: Size = 'md') => {
  return fontSize * leadingMap[leading];
};

export const getSeparatorSize = (size: Size) => {
  return mapSeparator[size];
};

export const getSpacing = (size: Size, fontScale: Size = 'md') => {
  return SpacingMap[size] * fontScaleMap[fontScale];
};

export const getWidth = (width: Width, pageWidth: number) => {
  switch (width) {
    case 'full':
      return pageWidth;
    case '1/2':
      return pageWidth / 2;
    case '1/3':
      return pageWidth / 3;
    case '2/3':
      return (pageWidth / 3) * 2;
    case '2/5':
      return (pageWidth / 5) * 2;
    case '3/5':
      return (pageWidth / 5) * 3;
    default:
      return pageWidth;
  }
};

export function justifyLine({ justify, textWidth, containerWidth }: JustifyLineParams): number {
  if (justify === 'right') {
    return containerWidth - textWidth;
  }

  if (justify === 'center') {
    return (containerWidth - textWidth) / 2;
  }

  return 0;
}

export function alignLine({ align, textHeight, containerHeight }: AlignLineParams): number {
  if (align === 'bottom') {
    return containerHeight - textHeight;
  }

  if (align === 'middle') {
    return (containerHeight + textHeight) / 2;
  }

  return 0;
}

export function formatTextWithAffixes({
  append = '',
  prepend = '',
  value,
}: {
  append?: string;
  prepend?: string;
  value: string;
}) {
  return `${prepend}${value}${append}`;
}

// Content Utils
export function parseMarksForFonts(marks: Array<{ type?: string }>): FontType {
  const isBold = marks.some(({ type }) => type === 'bold');
  const isItalic = marks.some(({ type }) => type === 'italic');

  if (isBold && isItalic) {
    return 'bold-italic';
  }

  if (isBold) return 'bold';

  if (isItalic) return 'italic';

  return 'regular';
}

// Parse Data
export function mapDataToTemplate(
  data: ResumeData,
  template: Template,
  sectionOrder?: string[],
): PDFData {
  const groups =
    template.groups && orderSections(template.groups, sectionOrder, template.defaultSectionOrder);

  return {
    groups: groups && mapTemplateGroups(groups, splitFeatured(data, template)),
  };
}

/** Key of the list the engine fills with the featured entries of `experience`. */
const FEATURED_KEY = 'featuredExperience';

/** True when a field of the template, at any depth, reads the list `name`. */
function hasField(groups: Group<ItemStyle>[] = [], name: string): boolean {
  return groups.some(
    (group) => group.fields?.some((field) => field.name === name) || hasField(group.groups, name),
  );
}

/**
 * Moves the `featured` entries of `experience` into `featuredExperience`, for a template that has a
 * section for them, when some but not all entries are featured. In every other case the one list
 * stays as given: a template without the section draws every entry, and when everything is
 * featured, nothing is. A `featuredExperience` the caller passed is ignored.
 */
export function splitFeatured(data: ResumeData, template: Template): ResumeData {
  const experience = data.experience ?? [];
  const featured = experience.filter((entry) => entry.featured);
  const split =
    featured.length > 0 &&
    featured.length < experience.length &&
    hasField(template.groups, FEATURED_KEY);

  return {
    ...data,
    experience: split ? experience.filter((entry) => !entry.featured) : data.experience,
    [FEATURED_KEY]: split ? featured : undefined,
  };
}

/**
 * Puts the named groups (sections) of each list of groups in order: first the names in `order`,
 * then the rest as in `defaults`, then any others as they were. Unnamed groups keep their place, and
 * a section only moves among the groups next to it, so it never changes column.
 */
export function orderSections<T extends TemplateItem>(
  groups: Group<T>[],
  order?: string[],
  defaults?: string[],
): Group<T>[] {
  if (!order?.length && !defaults?.length) return groups;

  const rank = (section: string, index: number) => {
    const chosen = order?.indexOf(section) ?? -1;
    if (chosen >= 0) return chosen;
    const fallback = defaults?.indexOf(section) ?? -1;
    if (fallback >= 0) return 1000 + fallback;
    return 2000 + index;
  };
  const sections = groups
    .map((group, index) => ({ group, index }))
    .filter(({ group }) => group.section)
    .sort((a, b) => rank(a.group.section ?? '', a.index) - rank(b.group.section ?? '', b.index));

  let next = 0;
  return groups.map((group) => {
    const placed = group.section ? sections[next++].group : group;
    return placed.groups
      ? { ...placed, groups: orderSections(placed.groups, order, defaults) }
      : placed;
  });
}

/** True for a value worth drawing: a non-empty string or array, or any other value. */
const isFilled = (value: unknown) =>
  Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== '';

/** Whether a group or field's `when` and `unless` let it be drawn with this data. */
function isShown({ when, unless }: Condition, data: Record<string, any>) {
  if (when && !isFilled(data[when])) return false;
  if (unless && isFilled(data[unless])) return false;
  return true;
}

/** The typeface roles a template draws with. */
export function templateFamilies(template: Template): FontFamily[] {
  const families = new Set<FontFamily>([template.family ?? 'body']);
  const walk = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        if (key === 'family' && typeof item === 'string') families.add(item as FontFamily);
        else walk(item);
      }
    }
  };
  walk(template.groups);
  return [...families];
}

function mapTemplateGroups(
  groups: Group<ItemStyle>[],
  data: Record<string, string | any>,
): Group<Item>[] {
  return groups
    .filter((group) => isShown(group, data))
    .map(({ fields, groups, ...group }) => ({
      ...group,
      groups: groups && mapTemplateGroups(groups, data),
      fields: fields && mapTemplateFields(fields, data),
    }));
}

/** Key of the list of roles inside an experience entry. */
const NESTED_KEY = 'roles';

/**
 * Turns an entry that holds a list of roles into one ordinary entry per role, for a template with no
 * layout for roles. Each keeps the group's company; a role with a client names it first, so the job
 * title stays where a job title goes. The group's own description has no place in a flat entry.
 */
export function expandNested(
  entry: Record<string, any>,
  key: string = NESTED_KEY,
): Record<string, any>[] {
  const nested = entry?.[key];
  if (!Array.isArray(nested) || !nested.length) return [entry];

  const { [key]: _, description: __, ...group } = entry;
  return nested.map((role) => {
    const company = role.client ? `${role.client} (via ${group.company})` : group.company;
    const employmentType = role.employmentType ?? group.employmentType;
    return {
      ...group,
      ...role,
      company,
      companyWithEmploymentType: employmentType ? `${company} • ${employmentType}` : company,
      kind: 'experience',
    };
  });
}

function mapFieldItems(field: Field<ItemStyle>, data: Record<string, string | any>): Field<Item>[] {
  // `subEntries` is the engine's own: a template's value for it is ignored.
  const { subEntries: _, ...template } = field;
  const { items, join, source, name } = template;

  const dataField = data[name];

  let joinedItem: Item | null = null;

  if (join) {
    joinedItem = mapJoinItems(join, dataField);

    return [
      {
        ...template,
        items: [joinedItem],
      },
    ];
  }

  if (Array.isArray(dataField) && source === 'objects') {
    // Without a layout for nested entries, each of them is drawn as an entry of its own.
    const flat = !field.nested || (field.columns ?? 1) > 1;
    const entries = flat ? dataField.flatMap((dataItem) => expandNested(dataItem)) : dataField;
    // A column of the sub-entries' own replaces the field's: neither a group's heading nor an
    // entry without nested entries gets a column then.
    const own = !flat && field.nested?.aside ? { ...template, aside: undefined } : template;
    const subFields = entries.map((dataItem): Field<Item> => {
      const nested = flat ? undefined : field.nested;
      const inner = nested && dataItem?.[nested.name];
      if (!nested || !Array.isArray(inner) || !inner.length) {
        return { ...own, items: mapTextItems(items, dataItem) };
      }
      // A group: its heading, then one sub-entry per nested object, drawn like an entry. A column of
      // the sub-entries' own lines its dates up with the titles beside them unless it says otherwise.
      const aside = nested.aside ? { align: 'baseline' as const, ...nested.aside } : template.aside;
      return {
        ...own,
        items: mapTextItems(nested.heading, dataItem),
        subEntries: inner.map((entry) => ({
          name: nested.name,
          source: 'objects' as const,
          gap: nested.gap ?? template.gap,
          entryGap: nested.entryGap ?? 'md',
          headingItems: nested.headingItems,
          aside,
          items: mapTextItems(nested.items, entry),
        })),
      };
    });

    return subFields;
  }

  // A missing list has no entries, like an empty one. Mapping the items against the top-level data
  // instead would draw top-level values that share a key, such as `role`, as an entry.
  if (source === 'objects') return [];

  if (Array.isArray(dataField) && field.source === 'strings') {
    return [
      {
        ...template,
        items: dataField.reduce((acc, data) => [...acc, ...mapTextItems(items, data)], []),
      },
    ];
  }

  return [{ ...template, items: mapTextItems(items, data) }];
}

function mapTemplateFields(
  fields: Field<ItemStyle>[],
  data: Record<string, string | any>,
): Field<Item>[] {
  return fields.reduce<Field<Item>[]>((acc, field) => {
    if (!isShown(field, data)) return acc;
    const dataField = mapFieldItems(field, data);

    return [...acc, ...dataField];
  }, []);
}

function convertItem<T extends Record<string, string | any> | string>(
  item: ItemStyle,
  data: T,
): Item {
  if (typeof data === 'string' && item.type === 'text') {
    return {
      ...item,
      item: {
        ...item.item,
        text: data,
      },
    } as Item;
  }

  if (typeof data === 'string') throw new Error(`Data is a string, ${item.type}, data: ${data}`);

  switch (item.type) {
    case 'text':
      return {
        ...item,
        item: {
          ...item.item,
          ...withPrefix(linkFor(item.name, data[item.name], item.item.link), item.item.prefix),
          icon: data?.icon || item.item.icon,
        },
      } as Item;
    case 'row':
      return mapRowItems(item, data);
    case 'content':
      return {
        ...item,
        content: data[item.name],
      };
    case 'list': {
      const { name, margins, output, separator = ', ', justify, gap, chip, item: style } = item;
      const values = Array.isArray(data[name]) ? data[name].filter(Boolean) : [];
      const list = joinDataItems(
        { type: 'join', output, separator, width: 0, justify, gap, chip, item: style },
        values,
      );
      return margins ? { ...list, margins } : list;
    }
    default:
      return item as Item;
  }
}

function mapJoinItems<T extends Record<string, string | any> | string>(
  item: JoinField<LineParamStyles>,
  data: T[] = [],
) {
  let joinedItems: string[] = [];

  data.forEach((dataItem) => {
    if (typeof dataItem === 'string') {
      joinedItems.push(dataItem);
    } else if (item.keys) {
      const keyItems = item.keys.reduce<string[]>(
        (acc, key) => (dataItem[key] ? [...acc, dataItem[key]] : acc),
        [],
      );
      joinedItems = [...joinedItems, ...keyItems];
    }
  });

  return joinDataItems(item, joinedItems);
}

/** Data keys whose values are links, by the kind of link. */
const LINK_KEYS: Record<string, 'email' | 'phone' | 'url'> = {
  email: 'email',
  phone: 'phone',
  url: 'url',
  primaryProfile: 'url',
  formattedUrl: 'url',
};

/**
 * The text to show and the link for a value, by its data key and the style's `link` option. A web
 * address loses `https://`, `www.` and a trailing slash in the text, and keeps them in the link.
 */
export function linkFor(
  key: string,
  text: unknown,
  link?: boolean,
): { text: unknown; href?: string } {
  if (link === false || typeof text !== 'string' || !text.trim()) return { text };
  const value = text.trim();
  const kind =
    LINK_KEYS[key] ??
    (link
      ? value.includes('@') && !value.includes('/')
        ? 'email'
        : /^\+?[\d\s().-]{6,}$/.test(value)
          ? 'phone'
          : 'url'
      : undefined);
  if (kind === 'email') return { text, href: `mailto:${value}` };
  if (kind === 'phone') return { text, href: `tel:${value.replace(/[^\d+]/g, '')}` };
  if (kind === 'url') {
    const href = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`;
    const shown = value
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '')
      .replace(/\/$/, '');
    return { text: shown, href };
  }
  return { text };
}

/** Puts `prefix` in front of a value that has text. An empty value stays empty, so it takes no space. */
function withPrefix<T extends { text: unknown }>(value: T, prefix?: string): T {
  if (!prefix || typeof value.text !== 'string' || !value.text.trim()) return value;
  return { ...value, text: `${prefix}${value.text}` };
}

function mapTextItems(items: ItemStyle[], data: Record<string, string | any>) {
  return items.map<Item>((item) => convertItem(item, data));
}

function mapRowItems(
  item: RowItem<RowParamStyles>,
  data: Record<string, string | any>,
): RowItem<RowParams> {
  return {
    ...item,
    item: {
      ...item.item,
      texts: item.keys.map((key) => {
        return {
          ...item.item.texts[key],
          ...withPrefix(
            linkFor(key, data[key], item.item.texts[key]?.link),
            item.item.texts[key]?.prefix,
          ),
        } as LineParams;
      }),
    },
  };
}

function joinDataItems(join: JoinField<LineParamStyles>, data: string[]) {
  const { separator, output, item, width, justify = 'start', gap, chip } = join;

  if (output === 'row') {
    const row = data.reduce((acc, dataItem, index) => ({ ...acc, [index]: dataItem }), {});
    const keys = Object.keys(row);
    const rowItem = mapRowItems(
      {
        type: 'row',
        keys,
        item: {
          justify,
          containerWidth: width,
          gap,
          ...(chip ? { chip } : {}),
          texts: keys.reduce((acc, key) => ({ ...acc, [key]: item }), {}),
        },
      },
      row,
    );

    return rowItem;
  }

  const text = data.join(separator);

  return convertItem({ type: 'text', name: 'joined', item }, text);
}

export function hasContent(group: Omit<Group<Item>, 'width'>): boolean {
  const { fields, groups } = group;

  if (fields) {
    return fields.some(
      ({ items, subEntries }) =>
        (items?.length && items.some((item) => hasText(item))) ||
        (subEntries?.length ? hasContent({ fields: subEntries }) : false),
    );
  }

  if (groups) {
    return groups.some((group) => hasContent(group));
  }

  return false;
}

export function hasText(item: Item) {
  switch (item.type) {
    case 'content':
      return !!item.content?.content?.length;
    case 'row':
      return item.item.texts.some((txt) => !!txt.text);
    case 'text':
      return !!item.item.text;
    default:
      return false;
  }
}

export function getIconPath(icon: IconTypes) {
  return svg[icon] || svg.link;
}

export function getLinkIconType(url: string): IconTypes {
  // Create a URL object
  const parsedUrl = new URL(url.startsWith('http') ? url : `https://${url}`);

  // Get the hostname, which includes subdomains (e.g., www.domain.com)
  const hostname = parsedUrl.hostname;

  // Extract the main domain name (e.g., domain.com)
  // Split by '.' and filter to get the last two parts for domain
  const domainParts = hostname.split('.').filter((part) => part.length > 0);
  const domainName = domainParts.slice(domainParts.length - 2, domainParts.length - 1).join('.');

  return Object.keys(svg).includes(domainName) ? (domainName as IconTypes) : 'link';
}

/** Relative luminance of a colour, as defined by WCAG 2. */
export function luminance({ red, green, blue }: RGB) {
  const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

/** WCAG 2 contrast ratio between two colours, from 1 to 21. Body text needs 4.5. */
export function contrastRatio(a: RGB, b: RGB) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** `amount` of colour `a` mixed into colour `b`. */
export function mixColors(a: RGB, b: RGB, amount: number): RGB {
  const mix = (x: number, y: number) => x * amount + y * (1 - amount);
  return {
    type: ColorTypes.RGB,
    red: mix(a.red, b.red),
    green: mix(a.green, b.green),
    blue: mix(a.blue, b.blue),
  };
}

export function fromHexStr(hex: string): RGB {
  const [r, g, b] = hex.match(/\w\w/g)?.map((c) => parseInt(c, 16) / 255) || [0, 0, 0];
  return { red: r, green: g, blue: b, type: ColorTypes.RGB };
}

export const capitalise = (txt?: string) => {
  if (!txt) return '';

  return txt
    .split(new RegExp(/[\s-]+/))
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
};

export const formatUrl = (url: string) => {
  return url.replace('http://', '').replace('https://', '').replace('www.', '');
};

export const formatDate = (date: string | Date, withMonth = true) => {
  if (!date) return 'Present';

  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return 'Present';
    return dateObj.toLocaleDateString('en-US', {
      year: 'numeric',
      month: withMonth ? 'short' : undefined,
    });
  } catch {
    return 'Present';
  }
};
