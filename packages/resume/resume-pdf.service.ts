import { ResumeData } from './types';
import {
  Template,
  Group,
  Item,
  Field,
  Coords,
  Size,
  LabelItem,
  SeparatorVariant,
  Color,
  TextItem,
  LineParams,
  FontType,
  Aside,
  Content,
  ContentItem,
} from './types';
import { ContentToPdfService, PARAGRAPH_GAP } from './content-to-pdf.service';
import { Config, DEFAULT_CONFIG, RenderOptions } from './pdf.service';
import { getWidth, mapDataToTemplate, hasContent, hasText, templateFamilies } from './utils';
export { formatTextWithAffixes, getWidth, mapDataToTemplate } from './utils';

type CreateParams = Partial<Config>;

/** Copies plain data (objects, arrays, strings), passing every string through `fn`. */
function mapStrings<T>(value: T, fn: (text: string) => string): T {
  if (typeof value === 'string') return fn(value) as T;
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, fn)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, mapStrings(item, fn)]),
    ) as T;
  }
  return value;
}

type Position = { y: number; pageIndex: number };

/** Where a timeline marker goes: on the rule, level with the middle of the entry's first line. */
type Marker = Position & { x: number };

type FieldResult = {
  currentY: number;
  currentX: number;
  pageIndex: number;
  marker?: Marker;
  /** The markers of a group's sub-entries, in order. A group has no marker of its own. */
  subMarkers?: Marker[];
};

type EntriesPosition = Coords & { pageIndex: number; maxWidth: number; space: number };

/**
 * The entries of one list that start at `index`: a list field becomes one field per entry, all
 * sharing the template field's options.
 */
function entriesOf(fields: Field<Item>[], index: number) {
  const first = fields[index];
  let end = index + 1;
  while (
    end < fields.length &&
    fields[end].name === first.name &&
    fields[end].source === first.source &&
    fields[end].aside === first.aside &&
    fields[end].columns === first.columns
  ) {
    end++;
  }
  return fields.slice(index, end);
}

/** True when `item` is the one an aside puts in its column. */
const isAsideItem = (item: Item, aside: Aside) => item.type === 'text' && item.name === aside.name;

/** True when `a` is further down the document than `b`: on a later page, or lower on the same page. */
const isFurther = (a: Position, b: Position) =>
  a.pageIndex > b.pageIndex || (a.pageIndex === b.pageIndex && a.y < b.y);

type GenerateParams = {
  data: ResumeData;
  template: Template;
  options?: RenderOptions;
  /**
   * Order of the template's sections, by `section` name, such as `['education', 'experience']`.
   * Unknown names are ignored; sections left out follow in the template's default order.
   */
  sectionOrder?: string[];
};

export class ResumePDFService extends ContentToPdfService {
  private $ready = false;
  /** Tail of the render queue. Renders share one document, so they must not interleave. */
  private $queue: Promise<unknown> = Promise.resolve();

  constructor() {
    super();
  }

  async create({
    screen = DEFAULT_CONFIG.screen,
    fontSize = DEFAULT_CONFIG.fontSize,
    leading = DEFAULT_CONFIG.leading,
    color = DEFAULT_CONFIG.color,
    colors,
    isPreview = DEFAULT_CONFIG.isPreview,
    watermark,
    customFont,
    fonts,
    hangingIndent = DEFAULT_CONFIG.hangingIndent,
  }: CreateParams = DEFAULT_CONFIG) {
    await super.init({
      screen,
      fontSize,
      leading,
      color,
      colors,
      isPreview,
      watermark,
      customFont,
      fonts,
      hangingIndent,
    });

    // Download custom fonts now so the first render doesn't wait for them. Only the bytes are
    // cached: each render embeds them into its own document. Without custom fonts, nothing is fetched.
    await Promise.all(Object.values(this.$baseFonts).map((font) => this.loadFonts(font)));

    this.$ready = true;
  }

  get isInitialised() {
    return this.$ready;
  }

  /**
   * Renders one resume into a brand-new document and returns its bytes. Calls on the same
   * instance run one at a time, so a render never sees another render's pages or settings.
   */
  generate({ data, template, options = {}, sectionOrder }: GenerateParams): Promise<Uint8Array> {
    const render = this.$queue.then(async () => {
      await this.update(options, templateFamilies(template));
      this.$family = template.family ?? 'body';

      // With the standard fonts, characters they can't encode are replaced before layout, so text is
      // measured and drawn the same way. Template strings (labels, separators) go through it too.
      const encodable = (text: string) => this.encodable(text);
      const fields = mapDataToTemplate(
        mapStrings(data, encodable),
        mapStrings(template, encodable),
        sectionOrder,
      );

      await this.writeToPDF(fields.groups);

      return this.save();
    });

    this.$queue = render.catch(() => undefined);

    return render;
  }

  async writeToPDF(groups: Group<Item>[]) {
    let currentY = this.$height - this.$paddingY;
    let currentPageIndex = 0;
    const currentX = this.$paddingX;

    for (const group of groups) {
      const result = await this.writeGroup(group, {
        y: currentY,
        x: currentX,
        pageIndex: currentPageIndex,
      });

      currentY = result.currentY;
      currentPageIndex = result.pageIndex;
    }
  }

  /** Room a box needs at its top to start on this page: its padding and two lines of text. */
  protected boxStartHeight(paddingY: number) {
    return 2 * paddingY + 2 * this.lineHeight(this.fontSize('md'));
  }

  /**
   * Height of one entry of a list drawn at `width`, padding included. Text items are measured; rich
   * text counts as two lines. Used to keep small boxes (a row of achievements, a skill group) whole.
   */
  protected entryHeight(
    field: Field<Item>,
    width: number,
    measure: (item: Item, width: number) => number = (item, w) => this.itemHeight(item, w),
  ): number {
    const pad = this.padding(field.padding);
    const space = this.spacing(field.gap);
    const inner = width - 2 * pad.x;
    let height = 2 * pad.y;
    let count = 0;

    for (const item of field.items ?? []) {
      if (!hasText(item)) continue;
      height += measure(item, inner);
      count++;
    }
    height += Math.max(count - 1, 0) * space;

    // A group's sub-entries follow its heading, each a gap below the last.
    for (const entry of field.subEntries ?? []) {
      height += (count++ ? space : 0) + this.entryHeight(entry, inner, measure);
    }

    return height;
  }

  /**
   * Room an entry's heading keeps free below its first item (`rest` is its items, without the one in
   * a date column), so the heading never ends a page: the rest of the heading and the first lines of
   * the content. For a group, all its items are the heading, and the content is its first sub-entry:
   * that one's first item and whatever it keeps with it in turn. Zero for an entry with nothing to
   * keep together.
   */
  protected headingKeep(field: Field<Item>, rest: Item[], width: number): number {
    const space = this.spacing(field.gap);
    const subEntries = field.subEntries?.filter((entry) => hasContent({ fields: [entry] }));
    const group = Boolean(subEntries?.length);
    const head =
      field.source === 'objects' && (rest.length > 1 || group) ? rest.findIndex(hasText) : -1;
    if (head < 0) return 0;

    const after = rest.slice(head + 1).filter(hasText);
    const below = (items: Item[]) =>
      items.reduce((sum, item) => sum + space + this.itemHeight(item, width), 0);

    if (group) {
      const [first] = subEntries as Field<Item>[];
      const column = field.nested?.aside && first.aside;
      const inner = width - (field.aside || column ? 0 : this.spacing(field.nested?.indent));
      let items = first.items.filter(hasText);
      let itemWidth = inner;
      if (column) {
        // The sub-entry's own column takes its dates out of the heading and narrows the rest.
        itemWidth = this.asideLayout(column, inner).itemWidth;
        items = items.filter((item) => !isAsideItem(item, column));
        if (!items.length) return below(after);
      }
      // The sub-entry's first item goes on this page only with what it keeps in turn.
      return (
        below(after) +
        space +
        this.itemHeight(items[0], itemWidth) +
        this.headingKeep(first, items, itemWidth)
      );
    }

    // With `headingItems`, the items after the first that belong to the heading come along too, and
    // so does the space above the content that follows them.
    const headingItems = Math.max((field.headingItems ?? 1) - 1, 0);
    // The content is kept by its first two lines, or all of it when it is shorter. Its top margin
    // is in `below` and again in the sum below: drawn, it counts twice.
    const content = after.slice(headingItems);
    const following = content.length ? below(content) : 0;
    return (
      this.entryHeadHeight(rest[head], width, following) +
      below(after.slice(0, headingItems)) +
      this.spacing(after[headingItems]?.margins?.top)
    );
  }

  /**
   * Room a section's heading keeps free below it: 70 points, the start of most sections, or the
   * whole section when it is shorter, so a short section such as one project is not sent to the
   * next page while it fits in the room left. Only a section of plain fields under its heading is
   * measured (no sub-groups, columns or field labels); any other keeps 70 points. The measure errs on the tall side: a
   * column narrows the text, nested entries are counted, and top margins count twice, as drawn.
   */
  protected sectionKeep(group: Group<Item>, width: number) {
    const KEEP = 70;
    const { fields, groups, label } = group;
    // The content starts below the heading's bottom margin, and a heading in a box also below its
    // padding and the descent of its text, as `writeLabelBlock` ends it.
    const boxed = Boolean(label && (label.background || label.padding));
    const below =
      this.spacing(label?.margins?.bottom) +
      (boxed && label ? this.padding(label.padding).y + this.descent(label.fontSize) : 0);
    const shown = groups?.length
      ? []
      : (fields ?? []).filter((field) => hasContent({ fields: [field] }));
    if (!shown.length) return KEEP;
    // Never less than the first entry needs to start below the heading: with less, the heading
    // stays and the entry moves, and the heading ends the page alone.
    const start = below + this.entryStart(shown[0], width);

    // A field's own label keeps 70 points below it in turn, so a section with one is not measured.
    const measurable = (field: Field<Item>): boolean =>
      !field.label &&
      !(field.columns && field.columns > 1) &&
      (field.subEntries ?? []).every(measurable);
    if (!shown.every(measurable)) return Math.max(KEEP, start);

    // Rich text is measured line by line here: counted as two lines, a one-line description would
    // send a section that fits to the next page.
    const measure = (item: Item, w: number) =>
      item.type === 'content'
        ? this.spacing(item.margins?.top) +
          this.spacing(item.margins?.bottom) +
          this.richTextHeight(item, w)
        : this.itemHeight(item, w);
    let height = below;
    for (const [index, field] of shown.entries()) {
      const inner = field.aside ? this.asideLayout(field.aside, width).itemWidth : width;
      height += this.entryHeight(field, inner, measure);
      // `writeItem` takes a top margin off once more than `itemHeight` counts.
      height += field.items
        .filter(hasText)
        .reduce((sum, item) => sum + this.spacing(item.margins?.top), 0);
      if (index > 0) height += this.spacing(field.entryGap ?? field.gap) + this.spacing(group.gap);
      if (height >= KEEP) break;
    }
    return Math.max(Math.min(height, KEEP), start);
  }

  /**
   * Room an entry needs to start on a page, as `writeField` decides it: a label of its own takes its
   * line and the 70 points it keeps below it; otherwise the first line of the first item beside any
   * date column, and what that item keeps with it.
   */
  protected entryStart(field: Field<Item>, width: number) {
    if (field.label) {
      const { fontSize, leading, margins } = field.label;
      return this.spacing(margins?.top) + this.lineHeight(this.fontSize(fontSize), leading) + 70;
    }
    const { aside } = field;
    const inner = aside ? this.asideLayout(aside, width).itemWidth : width;
    const rest = aside ? field.items.filter((item) => !isAsideItem(item, aside)) : field.items;
    const first = rest.find(hasText);
    if (!first) return 0;
    // The first line only: `headingKeep` counts the rest of the heading.
    const style = this.firstLine([first]);
    const firstLine = style ? this.lineMetrics(style).lineHeight : 0;
    // Drawn, a top margin counts twice.
    return 2 * this.spacing(first.margins?.top) + firstLine + this.headingKeep(field, rest, inner);
  }

  /**
   * Height of rich text drawn at `width`, as `writeContent` lays it out: each paragraph wrapped in
   * the regular font (a bullet's text beside its bullet, a nested list indented), blocks a little
   * apart, and an empty paragraph between two others as a blank line. Bold runs are measured as
   * regular, so a line may wrap a little later than drawn.
   */
  protected richTextHeight(item: ContentItem, width: number) {
    const fontSize = item.item?.fontSize ?? 'md';
    const leading = item.item?.leading;
    const line = this.lineHeight(this.fontSize(fontSize), leading);
    const font = this.getFont('regular', item.item?.family);
    if (!font || !item.content) return 2 * line;

    const textOf = (node: Content): string =>
      node.text ?? (node.content ?? []).map(textOf).join('');
    const wrap = (text: string, w: number, bullet: boolean) =>
      this.getTextLines({
        text,
        font,
        size: fontSize,
        leading: leading ?? this.$leading,
        maxWidth: Math.max(w - this.prefixWidth({ text, bullet, fontSize }), 1),
      }).length;
    const lines = (node: Content, w: number, bullet: boolean): number => {
      if (node.type === 'paragraph') {
        // Hard breaks start new lines; an empty line between them still takes one.
        const parts = [''];
        for (const run of node.content ?? []) {
          if (run.type === 'hardBreak' || run.type === 'hardbreak') parts.push('');
          else parts[parts.length - 1] += run.text ?? '';
        }
        return parts.reduce((sum, part) => sum + (part ? wrap(part, w, bullet) : 1), 0);
      }
      if (node.type === 'text') return node.text ? wrap(node.text, w, bullet) : 0;
      return (node.content ?? []).reduce(
        (sum, child) =>
          sum +
          lines(
            child,
            node.type === 'listItem' && child.type === 'bulletList' ? w - 12 : w,
            bullet || node.type === 'bulletList',
          ),
        0,
      );
    };

    const root = item.content;
    if (root.type === 'paragraph' || root.type === 'bulletList' || root.type === 'text')
      return lines(root, width, false) * line;

    const blocks = root.content ?? [];
    const filled = blocks.map((block) => Boolean(textOf(block).trim()));
    const first = filled.indexOf(true);
    const last = filled.lastIndexOf(true);
    const gap = line * PARAGRAPH_GAP;
    let height = 0;
    for (const [index, block] of blocks.entries()) {
      const between = index > first && index <= last;
      if (!filled[index]) {
        if (block.type === 'paragraph' && between) height += line + gap;
        continue;
      }
      if (between) height += gap;
      height += lines(block, width, block.type === 'bulletList') * line;
    }
    return height;
  }

  /**
   * Height of one item drawn at `width`, margins included. Text is measured; a row counts as one
   * line of its largest text, and rich text as its first two lines, or one when it has one.
   */
  protected itemHeight(item: Item, width: number) {
    let height = this.spacing(item.margins?.top) + this.spacing(item.margins?.bottom);
    if (item.type === 'text') {
      const { fontSize, leading } = item.item;
      height += this.textLineCount(item, width) * this.lineHeight(this.fontSize(fontSize), leading);
    } else if (item.type === 'row') {
      height += Math.max(
        ...item.item.texts.map((value) =>
          this.lineHeight(this.fontSize(value.fontSize), value.leading),
        ),
      );
    } else {
      // At most its first two lines: what an entry keeps with its heading.
      height += Math.min(
        2 * this.lineHeight(this.fontSize('md')),
        this.richTextHeight(item, width),
      );
    }
    return height;
  }

  /** True when a box this tall fits on a page but not in the room left below `y`. */
  protected needsNewPage(y: number, height: number) {
    return this.isOverflowing(y - height) && height <= this.pageTop - this.$safeArea;
  }

  async writeGroup(
    group: Group<Item>,
    {
      y,
      x,
      containerWidth = this.$maxWidth,
      pageIndex,
    }: Coords & { containerWidth?: number; pageIndex: number },
  ): Promise<{ currentY: number; currentX: number; width: number; pageIndex: number }> {
    let currentY = y;
    let currentX = x;
    let currentPageIndex = pageIndex;

    const { gap, direction, label, width, fields, groups, separator, background, padding } = group;
    const space = this.spacing(gap);

    const outerWidth = getWidth(width, containerWidth);
    let maxWidth = outerWidth;

    const filled = hasContent(group);
    const pad = filled ? this.padding(padding) : { x: 0, y: 0 };

    // A box starts with its content: without room for its first lines here, it starts on the next
    // page instead of leaving an empty sliver behind.
    if (
      filled &&
      background &&
      !background.fullHeight &&
      this.isOverflowing(currentY - this.boxStartHeight(pad.y))
    ) {
      currentPageIndex = await this.nextPage(currentPageIndex);
      currentY = this.pageTop;
    }

    const top: Position = { y: currentY, pageIndex: currentPageIndex };
    const mark = this.backgroundMark();
    currentY -= pad.y;
    currentX += pad.x;
    maxWidth -= 2 * pad.x;

    // Where a label in a column of its own ends, when it is longer than the content beside it.
    let labelBottom: Position | undefined;
    // The gap left below the last thing drawn, which a box's padding replaces.
    let trailing = 0;

    if (filled) {
      currentY = await this.drawSeparator({
        x: currentX,
        y: currentY,
        pageIndex: currentPageIndex,
        width: maxWidth,
        separator,
      });

      const labelResult = await this.writeLabel({
        currentY,
        currentX,
        currentPageIndex,
        maxWidth,
        label,
        // A heading beside its content keeps the usual room: the content is not below it.
        keep:
          label && label.direction !== 'horizontal' && !label.column
            ? this.sectionKeep(group, maxWidth)
            : undefined,
        y: currentY,
        x: currentX,
      });

      currentY = labelResult.currentY;
      currentX = labelResult.currentX;
      currentPageIndex = labelResult.pageIndex;
      maxWidth = labelResult.width;
      labelBottom = labelResult.bottom;
    }

    if (groups) {
      const horizontal = direction === 'horizontal';
      const gutter = this.spacing(group.columnGap ?? gap);
      // Columns side by side all start where the group's content starts.
      const start = { y: currentY, pageIndex: currentPageIndex };
      // Where the group ends: the furthest point any sub-group reached.
      let end = { ...start };

      for (const subGroup of groups) {
        const from = horizontal ? start : { y: currentY, pageIndex: currentPageIndex };
        const result = await this.writeGroup(subGroup, {
          y: from.y,
          x: currentX,
          containerWidth: maxWidth - (horizontal ? gutter : 0),
          pageIndex: from.pageIndex,
        });

        // A sub-group that drew nothing leaves the position where it was, without adding the gap.
        const drewSomething = result.pageIndex !== from.pageIndex || result.currentY !== from.y;
        const reached = { y: result.currentY - space, pageIndex: result.pageIndex };
        if (drewSomething && isFurther(reached, end)) end = reached;

        if (!horizontal) {
          currentY = end.y;
          currentPageIndex = end.pageIndex;
        }
        // Side by side, the next column starts after this one. Stacked, every sub-group starts at
        // the same x, whatever a label column did inside the one before.
        if (horizontal) currentX = result.width + gutter;
      }

      if (end.y !== start.y || end.pageIndex !== start.pageIndex) trailing = space;
      currentY = end.y;
      currentPageIndex = end.pageIndex;
    }

    if (fields) {
      for (let index = 0; index < fields.length; ) {
        const field = fields[index];
        const run = entriesOf(fields, index);
        const at = { x: currentX, y: currentY, pageIndex: currentPageIndex, maxWidth, space };

        const result =
          field.columns && field.columns > 1
            ? await this.writeColumns(run, at)
            : field.aside?.rule
              ? await this.writeTimeline(run, at)
              : await this.writeEntries(run, at);

        currentY = result.currentY;
        currentPageIndex = result.pageIndex;
        index += run.length;
        trailing = space;
      }
    }

    if (
      labelBottom &&
      isFurther(
        { ...labelBottom, y: labelBottom.y - space },
        { y: currentY, pageIndex: currentPageIndex },
      )
    ) {
      currentY = labelBottom.y - space;
      currentPageIndex = labelBottom.pageIndex;
      trailing = space;
    }

    if (pad.x || pad.y || (filled && background)) {
      // The box ends its padding below the content, and the group's gap follows the box.
      const bottom = currentY + trailing - pad.y - this.descent('md');
      if (filled && background) {
        // A band at the page edge or a full-height column stays where it starts.
        const inset =
          background.bleed || background.fullHeight || separator
            ? 0
            : this.boxInset(this.groupFirstLine(group), this.descent('md'));
        this.addBackgroundSpan({
          from: top.pageIndex,
          to: currentPageIndex,
          top: top.y - inset,
          bottom,
          x,
          width: outerWidth,
          background,
          at: mark,
        });
      }
      currentY = bottom - trailing;
    }

    return {
      currentY,
      currentX: currentX - pad.x,
      // The group's right edge, wherever a label column moved its content.
      width: x + outerWidth,
      pageIndex: currentPageIndex,
    };
  }

  /** Writes entries one below the other. Returns the position after the last one and its gap. */
  protected async writeEntries(
    entries: Field<Item>[],
    { x, y, pageIndex, maxWidth, space }: EntriesPosition,
  ) {
    let currentY = y;
    let currentPageIndex = pageIndex;
    const tops: Array<FieldResult> = [];

    for (const [index, entry] of entries.entries()) {
      const result = await this.writeField(
        { ...entry, maxWidth },
        { y: currentY, x, pageIndex: currentPageIndex },
      );
      tops.push(result);

      const drew = result.currentY !== currentY || result.pageIndex !== currentPageIndex;
      if (entry.entryGap && entry.source === 'objects' && drew && index < entries.length - 1) {
        // `entryGap` is the whole space to the next entry: it replaces the gap an unboxed entry
        // leaves after its last item, and the group's gap.
        const trailing = entry.background || entry.padding ? 0 : this.spacing(entry.gap);
        currentY = result.currentY + trailing - this.spacing(entry.entryGap);
      } else {
        currentY = result.currentY - space;
      }
      currentPageIndex = result.pageIndex;
    }

    return { currentY, pageIndex: currentPageIndex, results: tops };
  }

  /**
   * Writes the entries of a list side by side, `columns` to a row. The boxes in a row are all as
   * tall as the tallest.
   */
  protected async writeColumns(entries: Field<Item>[], at: EntriesPosition) {
    const { x, maxWidth, space } = at;
    const columns = entries[0].columns ?? 1;
    const filled = entries.filter((entry) => hasContent({ fields: [entry] }));
    const columnWidth = (maxWidth - (columns - 1) * space) / columns;

    let currentY = at.y;
    let currentPageIndex = at.pageIndex;

    for (let first = 0; first < filled.length; first += columns) {
      const row = filled.slice(first, first + columns);
      const rowHeight = Math.max(...row.map((entry) => this.entryHeight(entry, columnWidth)));

      if (this.needsNewPage(currentY, rowHeight)) {
        currentPageIndex = await this.nextPage(currentPageIndex);
        currentY = this.pageTop;
      }

      const top = { y: currentY, pageIndex: currentPageIndex };
      const mark = this.backgroundMark();
      let end = { ...top };
      for (const [column, entry] of row.entries()) {
        const result = await this.writeField(
          { ...entry, maxWidth: columnWidth },
          { x: x + column * (columnWidth + space), ...top },
          { drawBackground: false },
        );
        const reached = { y: result.currentY, pageIndex: result.pageIndex };
        if (isFurther(reached, end)) end = reached;
      }

      // One inset for the row, so the boxes' tops stay level.
      const inset = Math.min(
        ...row.map((entry) =>
          entry.background?.bleed || entry.separator
            ? 0
            : this.boxInset(this.firstLine(entry.items), this.descent('md')),
        ),
      );
      for (const [column, entry] of row.entries()) {
        if (!entry.background) continue;
        this.addBackgroundSpan({
          from: top.pageIndex,
          to: end.pageIndex,
          top: top.y - inset,
          bottom: end.y,
          x: x + column * (columnWidth + space),
          width: columnWidth,
          background: entry.background,
          at: mark,
        });
      }

      currentY = end.y - space;
      currentPageIndex = end.pageIndex;
    }

    return { currentY, pageIndex: currentPageIndex };
  }

  /**
   * Writes entries with a vertical rule between their left column and their content, and a marker
   * where each entry starts. The rule runs from the first marker to the end of the last entry.
   */
  protected async writeTimeline(entries: Field<Item>[], at: EntriesPosition) {
    const result = await this.writeEntries(entries, at);
    // One marker per entry, and one per sub-entry of a group, each with where its entry ends.
    const drawn = result.results.flatMap((entry) =>
      (entry.marker ? [entry.marker] : (entry.subMarkers ?? [])).map((marker) => ({
        marker,
        currentY: entry.currentY,
        pageIndex: entry.pageIndex,
      })),
    );
    const rule = entries[0].aside?.rule ?? {};

    for (const [index, entry] of drawn.entries()) {
      const marker = entry.marker as Marker;
      const next = drawn[index + 1]?.marker;
      this.drawVerticalRule({
        x: marker.x,
        from: { y: marker.y, pageIndex: marker.pageIndex },
        to: next
          ? { y: next.y, pageIndex: next.pageIndex }
          : { y: entry.currentY, pageIndex: entry.pageIndex },
        color: rule.color ?? 'neutral',
        opacity: rule.opacity,
      });
    }

    // Markers go on top of the rule.
    for (const entry of drawn) {
      const marker = entry.marker as Marker;
      this.$pages[marker.pageIndex].drawCircle({
        x: marker.x,
        y: marker.y,
        size: 3,
        color: this.color(rule.marker ?? 'secondary'),
      });
    }

    return result;
  }

  /** A vertical line at `x` from one point down to another, across pages. */
  protected drawVerticalRule({
    x,
    from,
    to,
    color,
    opacity,
  }: {
    x: number;
    from: Position;
    to: Position;
    color: Color;
    opacity?: number;
  }) {
    for (let pageIndex = from.pageIndex; pageIndex <= to.pageIndex; pageIndex++) {
      const top = pageIndex === from.pageIndex ? from.y : this.pageTop;
      const bottom = pageIndex === to.pageIndex ? to.y : this.$safeArea;
      if (top <= bottom) continue;
      this.$pages[pageIndex].drawLine({
        start: { x, y: top },
        end: { x, y: bottom },
        thickness: 1,
        color: this.color(color),
        opacity,
      });
    }
  }

  async writeField(
    field: Field<Item>,
    { y, x, pageIndex }: { y: number; x: number; pageIndex: number },
    { drawBackground = true }: { drawBackground?: boolean } = {},
  ): Promise<FieldResult> {
    const {
      items,
      gap,
      maxWidth = this.$maxWidth,
      label,
      separator,
      aside,
      background,
      padding,
    } = field;

    let currentY = y;
    let currentX = x;
    let currentMaxWidth = maxWidth;
    let currentPageIndex = pageIndex;

    const space = this.spacing(gap);
    const filled = hasContent({ fields: [field] });
    const boxed = filled && Boolean(background || padding);
    const pad = boxed ? this.padding(padding) : { x: 0, y: 0 };

    if (
      boxed &&
      drawBackground &&
      background &&
      (this.needsNewPage(currentY, this.entryHeight(field, maxWidth)) ||
        this.isOverflowing(currentY - this.boxStartHeight(pad.y)))
    ) {
      currentPageIndex = await this.nextPage(currentPageIndex);
      currentY = this.pageTop;
    }

    const top: Position = { y: currentY, pageIndex: currentPageIndex };
    const mark = this.backgroundMark();
    currentY -= pad.y;
    currentX += pad.x;
    currentMaxWidth -= 2 * pad.x;
    // Where a label in a column of its own ends, when it is longer than the content beside it.
    let labelBottom: Position | undefined;

    if (filled) {
      currentY = this.drawSeparator({
        x: currentX,
        y: currentY,
        pageIndex: currentPageIndex,
        width: currentMaxWidth,
        separator,
      });

      const labelResult = await this.writeLabel({
        currentY,
        currentX,
        currentPageIndex,
        maxWidth: currentMaxWidth,
        label,
        y: currentY,
        x: currentX,
      });

      currentY = labelResult.currentY;
      currentX = labelResult.currentX;
      currentPageIndex = labelResult.pageIndex;
      currentMaxWidth = labelResult.width;
      labelBottom = labelResult.bottom;
    }

    let marker: Marker | undefined;
    let subMarkers: Marker[] | undefined;
    let wroteItems = false;
    // A group: these items are its heading, and its sub-entries follow. The date column and the
    // timeline marker belong to the sub-entries; the heading sits in the content column.
    const subEntries = filled && field.subEntries?.length ? field.subEntries : undefined;
    const entriesX = currentX;
    const entriesWidth = currentMaxWidth;

    if (items?.length) {
      // With an aside, one item goes in a column on the left and the rest beside it.
      const asideItem =
        aside && filled && !subEntries
          ? items.find((item) => isAsideItem(item, aside) && hasText(item))
          : undefined;
      let itemX = currentX;
      let itemWidth = currentMaxWidth;
      let asideEnd: Position | undefined;

      const column = aside && filled ? this.asideLayout(aside, currentMaxWidth) : undefined;
      if (column) {
        itemX = currentX + column.offset;
        itemWidth = column.itemWidth;
      }

      // An entry (one object of a list, such as a job) keeps its heading with the start of its
      // content: its first line only goes on this page if the rest of it and a little of what
      // follows fit too.
      const rest = asideItem ? items.filter((item) => item !== asideItem) : items;
      // An entry (one object of a list, such as a job) keeps its heading with the start of its
      // content: its first line only goes on this page if the rest of the heading and a little of
      // what follows fit too.
      const head =
        field.source === 'objects' && (rest.length > 1 || subEntries)
          ? rest.findIndex(hasText)
          : -1;
      const keep = this.headingKeep(field, rest, itemWidth);

      if (aside && filled) {
        // Both columns start together, so the entry moves to the next page as a whole when its
        // heading and first lines don't fit here.
        const first = items.find((item) => item !== asideItem && hasText(item));
        // On the baseline, the first line beside the column is measured as drawn: a row takes the
        // size of its largest value.
        const firstStyle =
          aside.align === 'baseline' && first ? this.firstLine([first]) : undefined;
        const metrics = firstStyle && this.lineMetrics(firstStyle);
        const firstLine =
          metrics?.lineHeight ??
          this.lineHeight(this.fontSize(first?.type === 'text' ? first.item.fontSize : 'md'));
        // On the baseline, the column's first line and the first line beside it share a baseline.
        // That baseline is below the first item's top margin and its line; a taller line in the
        // column instead pushes the content (and the marker) down by the difference. The margin
        // counts twice, as drawn: the loop below and `writeItem` each take it off.
        const baseline = metrics ? 2 * this.spacing(first?.margins?.top) + firstLine : 0;
        const asideStyle = metrics && asideItem && this.firstLine([asideItem]);
        const asideLine = asideStyle ? this.lineMetrics(asideStyle).lineHeight : 0;
        const drop = asideStyle ? Math.max(baseline - asideLine, 0) : 0;
        const shift = asideStyle ? Math.max(asideLine - baseline, 0) : 0;
        const need =
          shift +
          (first
            ? firstLine + (head < 0 ? this.entryHeadHeight(first, itemWidth) : keep)
            : firstLine);
        if (this.isOverflowing(currentY - need)) {
          currentPageIndex = await this.nextPage(currentPageIndex);
          currentY = this.pageTop;
        }

        if (aside.rule && !subEntries) {
          marker = {
            x: currentX + aside.width + (column?.gap ?? 0),
            // On the baseline, level with the middle of the first line's capitals. Text sits on its
            // baseline, a line height below its top.
            y: metrics
              ? currentY - shift - baseline + metrics.capHeight / 2
              : currentY - firstLine / 2,
            pageIndex: currentPageIndex,
          };
        }

        if (asideItem) {
          // On the baseline, the column's first line shares the baseline beside it.
          const result = await this.writeItem(asideItem, {
            y: currentY - drop,
            x: currentX,
            pageIndex: currentPageIndex,
            maxWidth: aside.width,
          });
          asideEnd = { y: result.currentY - space, pageIndex: result.pageIndex };
        }
        currentY -= shift;
      }

      for (const [index, item] of rest.entries()) {
        // A missing optional value (no description, say) takes no space: no margins, no gap.
        if (!hasText(item)) continue;

        const { top: marginTop, bottom } = item.margins || {};

        if (marginTop) {
          currentY -= this.spacing(marginTop);
        }

        const result = await this.writeItem(item, {
          y: currentY,
          x: itemX,
          pageIndex: currentPageIndex,
          maxWidth: itemWidth,
          keepWithNext: index === head ? keep : 0,
        });

        currentY = result.currentY - this.spacing(bottom) - space;
        itemX = result.currentX;
        currentPageIndex = result.pageIndex;
        wroteItems = true;
      }

      if (asideEnd && isFurther(asideEnd, { y: currentY, pageIndex: currentPageIndex })) {
        currentY = asideEnd.y;
        currentPageIndex = asideEnd.pageIndex;
        wroteItems = true;
      }
    }

    if (subEntries) {
      // With a date column the roles are set apart already, and an indent would bend a timeline.
      const column = field.nested?.aside;
      const indent = aside || column ? 0 : this.spacing(field.nested?.indent);
      const at = {
        x: entriesX + indent,
        y: currentY,
        pageIndex: currentPageIndex,
        maxWidth: entriesWidth - indent,
        space: 0,
      };
      // A column of the sub-entries' own with a rule is a timeline of this group alone.
      const result = column?.rule
        ? await this.writeTimeline(subEntries, at)
        : await this.writeEntries(subEntries, at);
      // The group ends as an entry does: its own gap after the last line, whatever gap the
      // sub-entries have between their lines.
      const last = subEntries[subEntries.length - 1];
      const lastBoxed = Boolean(last.background || last.padding);
      currentY = result.currentY + (lastBoxed ? 0 : this.spacing(last.gap)) - space;
      currentPageIndex = result.pageIndex;
      subMarkers = result.results.flatMap((entry) => (entry.marker ? [entry.marker] : []));
      wroteItems = true;
    }

    const afterLabel = labelBottom && { ...labelBottom, y: labelBottom.y - space };
    if (afterLabel && isFurther(afterLabel, { y: currentY, pageIndex: currentPageIndex })) {
      currentY = afterLabel.y;
      currentPageIndex = afterLabel.pageIndex;
      wroteItems = true;
    }

    if (boxed) {
      // The box's padding takes the place of the gap after the last item.
      const bottom = currentY + (wroteItems ? space : 0) - pad.y - this.descent('md');
      if (background && drawBackground) {
        const inset =
          background.bleed || separator
            ? 0
            : this.boxInset(this.firstLine(field.items), this.descent('md'));
        this.addBackgroundSpan({
          from: top.pageIndex,
          to: currentPageIndex,
          top: top.y - inset,
          bottom,
          x,
          width: maxWidth,
          background,
          at: mark,
        });
      }
      currentY = bottom;
    }

    return { currentY, currentX: x, pageIndex: currentPageIndex, marker, subMarkers };
  }

  /** Style of the first line drawn for `items`: the first with text, the largest value of a row. */
  protected firstLine(items: Item[]) {
    const item = items.find(hasText);
    if (!item) return undefined;
    if (item.type === 'text') return item.item;
    if (item.type === 'content')
      return { fontSize: 'md' as Size, font: 'regular' as FontType, ...item.item };
    const texts = item.item.texts.filter((txt) => !!txt.text);
    return texts.reduce((a, b) => (this.fontSize(b.fontSize) > this.fontSize(a.fontSize) ? b : a));
  }

  /** Line height and capital height of a line in `style`, as `firstLine` gives it. */
  protected lineMetrics(style: NonNullable<ReturnType<typeof this.firstLine>>) {
    const size = this.fontSize(style.fontSize ?? 'md');
    const font = this.getFont(style.font ?? 'regular', style.family);
    return {
      lineHeight: this.lineHeight(size, style.leading),
      capHeight: font ? this.capHeight(font, size) : 0,
    };
  }

  /**
   * Where an aside puts the items beside its column, in an entry `width` wide: their offset from the
   * entry's left edge and their width. `gap` is the space between the column and the rule.
   */
  protected asideLayout(aside: Aside, width: number) {
    const gap = this.spacing(aside.gap ?? 'md');
    const gutter = aside.rule ? 2 * gap : gap;
    return { gap, offset: aside.width + gutter, itemWidth: width - aside.width - gutter };
  }

  /** Style of the first line a group draws: its label, else its first field or sub-group with content. */
  protected groupFirstLine(group: Group<Item>): Parameters<typeof this.boxInset>[0] {
    if (group.label?.text) return { ...group.label, font: group.label.font || 'semibold' };
    const field = group.fields?.find((f) => hasContent({ fields: [f] }));
    if (field) return this.firstLine(field.items);
    const sub = group.groups?.find((g) => hasContent(g));
    return sub ? this.groupFirstLine(sub) : undefined;
  }

  /**
   * Room an entry's heading needs below its first line: the heading's remaining lines plus two lines
   * of the entry's content, or `following`, the height of that content, when it is less.
   */
  entryHeadHeight(item: Item, maxWidth: number, following = Infinity) {
    const content = Math.min(2 * this.lineHeight(this.fontSize('md')), following);
    if (item.type !== 'text') return content;

    const { fontSize, leading } = item.item;
    return (
      (this.textLineCount(item, maxWidth) - 1) * this.lineHeight(this.fontSize(fontSize), leading) +
      content
    );
  }

  /** How many lines a text item wraps to in `width`, as `writeMultiLine` wraps it. */
  protected textLineCount(item: TextItem<LineParams>, width: number) {
    const { text, fontSize, font = 'regular', family, leading, icon, bullet } = item.item;
    return this.getTextLines({
      text,
      size: fontSize,
      font: this.getFont(font, family),
      leading: leading || this.$leading,
      maxWidth:
        Math.min(item.item.maxWidth || width, width) -
        this.prefixWidth({ text, icon, bullet, fontSize }),
    }).length;
  }

  async writeItem(
    item: Item,
    {
      y,
      x,
      pageIndex,
      maxWidth,
      keepWithNext = 0,
    }: Coords & { pageIndex: number; maxWidth: number; keepWithNext?: number },
  ) {
    let currentY = y;
    let currentX = x;
    let currentPageIndex = pageIndex;

    const { top, bottom } = item.margins || {};

    if (!hasText(item))
      return {
        currentX,
        currentY,
        pageIndex,
      };

    if (top) {
      currentY -= this.spacing(top);
    }

    if (item.type === 'text') {
      const result = await this.writeMultiLine({
        ...item.item,
        // A template's maxWidth can narrow a text item, never widen it past its column.
        maxWidth: Math.min(item.item.maxWidth || maxWidth, maxWidth),
        font: item.item.font || 'regular',
        offset: Math.max(item.item.offset ?? 0, keepWithNext),
        pageIndex: currentPageIndex,
        y: currentY,
        x: currentX,
      });

      currentY = result.nextY;
      currentX = result.nextX;
      currentPageIndex = result.pageIndex;
    }

    if (item.type === 'content' && item.content) {
      const result = await this.writeContent(item.content, {
        ...item,
        y: currentY,
        x: currentX,
        maxWidth,
        pageIndex: currentPageIndex,
        color: item.item?.color ?? 'primary',
        fontSize: item.item?.fontSize ?? 'md',
        ...(item.item?.family ? { family: item.item.family } : {}),
        ...(item.item?.leading ? { leading: item.item.leading } : {}),
        font: 'regular',
      });

      currentY = result.nextY;
      currentX = result.nextX;
      currentPageIndex = result.pageIndex;
    }

    if (item.type === 'row' && item.item) {
      const result = await this.writeRow({
        ...item.item,
        pageIndex: currentPageIndex,
        containerWidth: maxWidth,
        y: currentY,
        x: currentX,
        texts: item.item.texts.map((text, index) => ({
          ...text,
          offset: index === 0 ? Math.max(text.offset ?? 0, keepWithNext) : text.offset,
          font: text.font || 'regular',
          pageIndex: currentPageIndex,
          y: currentY,
          x: currentX,
        })),
      });

      currentY = result.nextY - this.spacing(bottom);
      currentX = result.nextX;
      currentPageIndex = result.pageIndex;
    }

    return { currentY, currentX, pageIndex: currentPageIndex };
  }

  async writeLabel({
    currentY,
    currentX,
    currentPageIndex,
    maxWidth,
    label,
    keep = 70,
  }: Coords & {
    currentY: number;
    currentX: number;
    currentPageIndex: number;
    maxWidth: number;
    label?: LabelItem;
    /** Room kept free below the label, so it never ends a page alone. */
    keep?: number;
  }): Promise<{
    currentY: number;
    currentX: number;
    pageIndex: number;
    width: number;
    bottom?: Position;
  }> {
    let currentMaxWidth = maxWidth;
    let labelBottom: Position | undefined;

    if (label && (label.column || label.background || label.padding)) {
      return this.writeLabelBlock({ currentY, currentX, currentPageIndex, maxWidth, label, keep });
    }

    if (label) {
      const { top, bottom } = label.margins || {};

      if (top) {
        currentY -= this.spacing(top);
      }

      // A label beside its content, of several words and too wide for its column, wraps in the
      // column so the content stays on the line the template's other sections share.
      const column = this.wrappingColumn(label, currentX);
      const result = column
        ? await this.writeMultiLine({
            ...label,
            maxWidth: column,
            y: currentY,
            x: currentX,
            font: label.font || 'semibold',
            pageIndex: currentPageIndex,
            offset: keep,
          })
        : await this.writeLine({
            ...label,
            maxWidth: currentMaxWidth,
            y: currentY,
            x: currentX,
            font: label.font || 'semibold',
            pageIndex: currentPageIndex,
            offset: keep,
          });
      // The section ends below a wrapped label when it is longer than the content beside it.
      if (column) labelBottom = { y: result.nextY, pageIndex: result.pageIndex };

      // A horizontal label's value starts at `label.maxWidth` from the page edge, the column the
      // template lines values up on, or right after the label if the label is wider than that.
      const valueX = column
        ? (label.maxWidth as number)
        : Math.max(label.maxWidth || 0, currentX + result.width + this.spacing('sm'));

      currentY = result.pageIndex === currentPageIndex ? currentY : result.nextY + result.height;
      currentY = label.direction === 'horizontal' ? currentY : result.nextY - this.spacing(bottom);
      currentMaxWidth =
        label.direction === 'horizontal' ? currentMaxWidth - valueX : currentMaxWidth;
      currentX = label.direction === 'horizontal' ? valueX : currentX;
      currentPageIndex = result.pageIndex;
    }

    return {
      currentY,
      currentX,
      pageIndex: currentPageIndex,
      width: currentMaxWidth,
      bottom: labelBottom,
    };
  }

  /**
   * The width a horizontal label wraps in, when it should wrap: it has a column (`maxWidth`), is
   * wider than the column less a gap, and each of its words fits there. Zero otherwise: a label that
   * fits is drawn on one line, and one with a word too long for the column pushes its content right.
   */
  protected wrappingColumn(label: LabelItem, x: number) {
    if (label.direction !== 'horizontal' || !label.maxWidth) return 0;
    const column = label.maxWidth - x - this.spacing('md');
    const font = this.getFont(label.font || 'semibold', label.family);
    if (!font || column <= 0) return 0;
    const width = (text: string) =>
      this.getTextWidth({ text, font, size: label.fontSize, leading: label.leading ?? 'md' });
    const words = label.text.trim().split(/\s+/);
    const wraps =
      words.length > 1 &&
      width(label.text) > column &&
      words.every((word) => width(word) <= column);
    return wraps ? column : 0;
  }

  /**
   * A label with a background bar, padding, or a column of its own. In a column, the content starts
   * level with the label's top, beside it, and `bottom` says where the label ends.
   */
  protected async writeLabelBlock({
    currentY,
    currentX,
    currentPageIndex,
    maxWidth,
    label,
    keep = 70,
  }: {
    currentY: number;
    currentX: number;
    currentPageIndex: number;
    maxWidth: number;
    label: LabelItem;
    keep?: number;
  }) {
    const { top, bottom } = label.margins || {};
    const pad = this.padding(label.padding);
    const columnGap = label.column ? this.spacing('md') : 0;
    const width = label.column ? Math.min(label.column, maxWidth) : maxWidth;

    const result = await this.writeMultiLine({
      ...label,
      maxWidth: Math.max(width - columnGap - 2 * pad.x, 1),
      y: currentY - this.spacing(top) - pad.y,
      x: currentX + pad.x,
      font: label.font || 'semibold',
      pageIndex: currentPageIndex,
      offset: keep,
    });

    // Measured on the page the label ended up on.
    const boxTop = result.nextY + result.height + pad.y;
    const boxBottom = result.nextY - pad.y - this.descent(label.fontSize);

    if (label.background) {
      const below = this.descent(label.fontSize);
      this.addBackgroundSpan({
        from: result.pageIndex,
        to: result.pageIndex,
        top: boxTop - this.boxInset({ ...label, font: label.font || 'semibold' }, below),
        bottom: boxBottom,
        x: currentX,
        width: width - columnGap,
        background: label.background,
      });
    }

    const after = boxBottom - this.spacing(bottom);

    if (label.column) {
      return {
        currentY: boxTop,
        currentX: currentX + width,
        pageIndex: result.pageIndex,
        width: maxWidth - width,
        bottom: { y: after, pageIndex: result.pageIndex },
      };
    }

    return { currentY: after, currentX, pageIndex: result.pageIndex, width: maxWidth };
  }

  drawSeparator({
    x: currentX = this.$paddingX,
    y: currentY,
    pageIndex,
    separator,
    width: maxWidth,
    thickness = 'sm',
    offset = 100,
  }: Coords & {
    pageIndex: number;
    width: number;
    separator?: SeparatorVariant;
    thickness?: Size;
    offset?: number;
  }) {
    if (this.isOverflowing(currentY - offset)) {
      return currentY;
    }

    if (separator === 'primary') {
      return this.drawPrimarySeparator({
        x: currentX,
        y: currentY,
        pageIndex,
        width: maxWidth,
        thickness,
      });
    }

    if (separator === 'secondary') {
      return this.drawSecondarySeparator({
        x: currentX,
        y: currentY,
        pageIndex,
        width: maxWidth,
        thickness,
      });
    }

    if (separator === 'tertiary') {
      return this.drawTertiarySeparator({
        x: currentX,
        y: currentY,
        pageIndex,
        width: maxWidth,
        thickness,
      });
    }

    return currentY;
  }

  drawPrimarySeparator({
    x: currentX = this.$paddingX,
    y: currentY,
    pageIndex,
    width: maxWidth,
    thickness = 'sm',
  }: Coords & { pageIndex: number; width: number; thickness?: Size }) {
    const page = this.$pages[pageIndex];
    currentY -= this.spacing('md');

    this.drawStreightLine({
      x: currentX,
      y: currentY,
      page,
      size: 'xl',
      color: 'secondary',
      width: 20,
    });

    currentY = this.drawStreightLine({
      x: currentX + 20,
      y: currentY,
      page,
      size: thickness,
      color: 'neutral',
      width: maxWidth - 20,
    });

    currentY -= this.spacing('md');

    return currentY;
  }

  drawSecondarySeparator({
    x: currentX = this.$paddingX,
    y: currentY,
    pageIndex,
    width: maxWidth,
    thickness = 'sm',
  }: Coords & { pageIndex: number; width: number; thickness?: Size }) {
    const page = this.$pages[pageIndex];
    currentY -= this.spacing('md');

    currentY = this.drawStreightLine({
      x: currentX,
      y: currentY,
      page,
      size: thickness,
      color: 'neutral',
      width: maxWidth,
    });

    currentY -= this.spacing('md');

    return currentY;
  }

  drawTertiarySeparator({
    x: currentX = this.$paddingX,
    y: currentY,
    pageIndex,
    width: maxWidth,
    thickness = 'sm',
  }: Coords & { pageIndex: number; width: number; thickness?: Size }) {
    const page = this.$pages[pageIndex];
    currentY -= this.spacing('md');

    this.drawStreightLine({
      x: currentX,
      y: currentY,
      page,
      size: thickness,
      color: 'neutral',
      width: maxWidth,
    });

    currentY = this.drawStreightLine({
      x: currentX + 10,
      y: currentY,
      page,
      size: 'xl',
      color: 'secondary',
      width: 20,
    });

    currentY -= this.spacing('md');

    return currentY;
  }
}
