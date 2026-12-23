import type {
  Condition,
  NestedEntries,
  Field,
  Group,
  ItemStyle,
  LabelItem,
  LineParamStyles,
  Padding,
  RowItem,
  RowJustify,
  RowParamStyles,
  Size,
  TextItem,
} from '../../packages/resume/types';

/**
 * Building blocks shared by the playground templates. Types come from the package source by a
 * relative path, so the package's tests can load these templates too.
 */

/** Font sizes in points, at the `md` font size: section titles, then job titles, then role titles. */
export const SECTION_TITLE = 13;
/** The title of a job, and the company of a group of roles. */
export const JOB_TITLE = 12;
/** The title of a role under a company: between a job's title and the 10 point text. */
export const ROLE_TITLE = 11;

export const style = (overrides: Partial<LineParamStyles> = {}): LineParamStyles => ({
  fontSize: 'md',
  color: 'primary',
  font: 'regular',
  ...overrides,
});

/** One value of the data. */
export const text = (
  name: string,
  overrides: Partial<LineParamStyles> = {},
  margins?: TextItem<LineParamStyles>['margins'],
): TextItem<LineParamStyles> => ({ type: 'text', name, margins, item: style(overrides) });

/** Several values on one line, each with its own style. */
export const row = (
  keys: string[],
  styles: Record<string, Partial<LineParamStyles>> = {},
  {
    justify = 'start',
    separator,
    gap,
    margins,
  }: {
    justify?: RowJustify;
    separator?: string;
    gap?: Size;
    margins?: RowItem<RowParamStyles>['margins'];
  } = {},
): RowItem<RowParamStyles> => ({
  type: 'row',
  keys,
  margins,
  item: {
    justify,
    containerWidth: 0,
    separator,
    gap,
    texts: Object.fromEntries(keys.map((key) => [key, style(styles[key])])),
  },
});

/** A rich-text description. */
export const description = (
  overrides: Partial<Pick<LineParamStyles, 'fontSize' | 'color' | 'family'>> = {},
  top: Size = 'sm',
): ItemStyle => ({
  type: 'content',
  name: 'description',
  margins: { top },
  ...(Object.keys(overrides).length ? { item: overrides } : {}),
});

/** A list from the top level of the data (`skills`, `tools`, `languages`) joined into one line. */
export const joined = (
  name: string,
  overrides: Partial<LineParamStyles> = {},
  { label, separator = ', ' }: { label?: LabelItem; separator?: string } = {},
): Field<ItemStyle> => ({
  name,
  source: 'root',
  label,
  join: { type: 'join', output: 'text', separator, width: 0, item: style(overrides) },
  items: [],
});

/** One entry per object of a list, such as `experience`, a blank line apart. */
export const entries = (
  name: string,
  items: ItemStyle[],
  extra: Partial<Field<ItemStyle>> = {},
): Field<ItemStyle> => ({ name, source: 'objects', gap: 'sm', entryGap: 'lg', items, ...extra });

/** Top-level values, such as the name and role. */
export const root = (
  items: ItemStyle[],
  extra: Partial<Field<ItemStyle>> = {},
): Field<ItemStyle> => ({
  name: 'root',
  source: 'root',
  items,
  ...extra,
});

/** A section that can be reordered, with its heading. */
export const section = (
  name: string,
  label: LabelItem | undefined,
  fields: Field<ItemStyle>[],
  extra: Partial<Group<ItemStyle>> = {},
): Group<ItemStyle> => ({ width: 'full', section: name, gap: 'md', label, fields, ...extra });

/**
 * Wraps the template's groups to give the page wider side margins than the engine's 36 points: 48
 * points at the `md` font size. The padding grows with the font size scale, like the rest of the
 * layout.
 */
export const page = (
  groups: Group<ItemStyle>[],
  padding: Padding = { x: 'lg' },
): Group<ItemStyle> => ({
  width: 'full',
  padding,
  groups,
});

/** The layout of the roles of an experience group: its heading, then each role, a little indented. */
export const roles = (
  heading: ItemStyle[],
  items: ItemStyle[],
  extra: Partial<NestedEntries> = {},
): NestedEntries => ({ name: 'roles', indent: 'md', heading, items, ...extra });

/**
 * The experience section in its three forms, which stay together when sections are reordered:
 * featured entries under "Relevant experience" and the rest under "Additional experience", or every
 * entry under "Experience" when none is featured. `make` builds one of them from its heading, the
 * list it draws and when it shows.
 */
export const experienceSections = (
  make: (
    label: string,
    list: 'experience' | 'featuredExperience',
    condition: Condition,
  ) => Group<ItemStyle>,
): Group<ItemStyle>[] => [
  make('Relevant experience', 'featuredExperience', { when: 'featuredExperience' }),
  make('Additional experience', 'experience', { when: 'featuredExperience' }),
  make('Experience', 'experience', { unless: 'featuredExperience' }),
];

/**
 * The credential line of a certification: its ID and its link, when it has them. A certification
 * with neither draws nothing here.
 */
export const credential = (
  overrides: Partial<LineParamStyles> = {},
  margins?: RowItem<RowParamStyles>['margins'],
): RowItem<RowParamStyles> =>
  row(
    ['credentialId', 'url'],
    { credentialId: { prefix: 'Credential ID: ', ...overrides }, url: overrides },
    { separator: ' · ', margins },
  );
