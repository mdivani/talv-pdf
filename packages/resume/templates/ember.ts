import { Field, Group, ItemStyle, Template } from '../types';

const headerFields: Field<ItemStyle>[] = [
  {
    name: 'header',
    source: 'root',
    gap: 'sm',
    items: [
      {
        type: 'text',
        name: 'name',
        item: {
          fontSize: 'xl',
          color: 'secondary',
          maxWidth: 200,
          font: 'bold',
          leading: 'sm',
        },
      },
      {
        type: 'text',
        name: 'role',
        item: {
          fontSize: 'lg',
          color: 'primary',
          maxWidth: 200,
          font: 'regular',
        },
      },
    ],
  },
];

const contactFields: Field<ItemStyle>[] = [
  {
    name: 'contact',
    gap: 'sm',
    source: 'root',
    items: [
      {
        type: 'text',
        name: 'primaryProfile',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 260,
          font: 'regular',
          icon: 'link',
          iconIndent: 'sm',
          justify: 'right',
          underline: true,
        },
      },
      {
        type: 'text',
        name: 'email',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 260,
          font: 'regular',
          icon: 'email',
          justify: 'right',
          iconIndent: 'sm',
        },
      },
      {
        type: 'text',
        name: 'phone',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 260,
          font: 'regular',
          icon: 'phone',
          iconIndent: 'sm',
          justify: 'right',
        },
      },
      {
        type: 'text',
        name: 'location',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 260,
          font: 'regular',
          icon: 'pin',
          iconIndent: 'sm',
          justify: 'right',
        },
      },
    ],
  },
];

const summaryFields: Field<ItemStyle>[] = [
  {
    name: 'summary',
    source: 'root',
    gap: 'md',
    separator: 'primary',
    label: {
      text: 'Summary',
      fontSize: 13,
      color: 'secondary',
      font: 'semibold',
      direction: 'horizontal',
      maxWidth: 140,
    },
    items: [
      {
        name: 'description',
        type: 'text',
        item: {
          fontSize: 'md',
          color: 'primary',
          font: 'regular',
        },
      },
    ],
  },
];

const experienceFields: Field<ItemStyle>[] = [
  {
    name: 'experience',
    source: 'objects',
    entryGap: 'lg',
    // The title and the company stay with the first lines of the description.
    headingItems: 2,
    // A group: the company with its whole period, then each role without the company.
    nested: {
      name: 'roles',
      // Roles sit slightly to the right of the company they belong to.
      indent: 'md',
      // The title and the client line stay with the first lines of the description.
      headingItems: 2,
      heading: [
        {
          type: 'row',
          keys: ['company', 'dateRange'],
          item: {
            texts: {
              company: {
                fontSize: 'lg',
                color: 'primary',
                maxWidth: 200,
                font: 'semibold',
              },
              dateRange: {
                fontSize: 'md',
                color: 'primary',
                maxWidth: 200,
                font: 'regular',
              },
            },
            justify: 'between',
            containerWidth: 400,
          },
        },
        {
          name: 'description',
          margins: { top: 'sm' },
          type: 'content',
        },
      ],
      items: [
        {
          type: 'row',
          keys: ['jobTitle', 'dateRange'],
          item: {
            texts: {
              jobTitle: {
                // Between a job's title and the text: a role is part of the company above it.
                fontSize: 11,
                // The roles of a group are in the accent; its company is not.
                color: 'secondary',
                maxWidth: 200,
                font: 'semibold',
              },
              dateRange: {
                fontSize: 'md',
                color: 'primary',
                maxWidth: 200,
                font: 'regular',
              },
            },
            justify: 'between',
            containerWidth: 400,
          },
        },
        {
          type: 'row',
          keys: ['client', 'locationType'],
          item: {
            texts: {
              client: {
                fontSize: 'md',
                color: 'secondary',
                maxWidth: 200,
                font: 'regular',
              },
              locationType: {
                fontSize: 'md',
                color: 'primary',
                maxWidth: 200,
                font: 'regular',
              },
            },
            justify: 'between',
            containerWidth: 400,
          },
        },
        {
          name: 'description',
          margins: { top: 'sm' },
          type: 'content',
        },
      ],
    },
    items: [
      {
        type: 'row',
        keys: ['jobTitle', 'dateRange'],
        item: {
          texts: {
            jobTitle: {
              fontSize: 'lg',
              color: 'primary',
              maxWidth: 200,
              font: 'semibold',
            },
            dateRange: {
              fontSize: 'md',
              color: 'primary',
              maxWidth: 200,
              font: 'regular',
            },
          },
          justify: 'between',
          containerWidth: 400,
        },
      },
      {
        type: 'row',
        keys: ['company', 'locationType'],
        item: {
          texts: {
            company: {
              fontSize: 'md',
              color: 'primary',
              maxWidth: 200,
              font: 'regular',
            },
            locationType: {
              fontSize: 'md',
              color: 'primary',
              maxWidth: 200,
              font: 'regular',
            },
          },
          justify: 'between',
          containerWidth: 400,
        },
      },
      {
        name: 'description',
        margins: { top: 'sm' },
        type: 'content',
      },
    ],
  },
];

/** The experience field for the list `name`: `experience`, or `featuredExperience`. */
const experienceField = (name: string): Field<ItemStyle> => ({ ...experienceFields[0], name });

/**
 * The experience section in its three forms, which stay together when sections are reordered:
 * featured entries under "Relevant experience" and the rest under "Additional experience", or every
 * entry under "Experience" when none is featured.
 */
const experienceSections = (group: Group<ItemStyle>): Group<ItemStyle>[] => {
  const label = (text: string) => group.label && { ...group.label, text };
  return [
    {
      ...group,
      label: label('Relevant experience'),
      when: 'featuredExperience',
      fields: [experienceField('featuredExperience')],
    },
    {
      ...group,
      label: label('Additional experience'),
      when: 'featuredExperience',
      fields: [experienceField('experience')],
    },
    { ...group, unless: 'featuredExperience', fields: [experienceField('experience')] },
  ];
};

const educationFields: Field<ItemStyle>[] = [
  {
    name: 'education',
    source: 'objects',
    entryGap: 'lg',
    items: [
      {
        type: 'row',
        keys: ['degree', 'dateRangeShort'],
        item: {
          texts: {
            degree: {
              fontSize: 'md',
              color: 'primary',
              maxWidth: 200,
              font: 'semibold',
              icon: 'cap',
              iconIndent: 'md',
            },
            dateRangeShort: {
              fontSize: 'md',
              color: 'primary',
              maxWidth: 200,
              font: 'regular',
            },
          },
          justify: 'start',
          separator: ' | ',
          containerWidth: 400,
        },
      },
      {
        type: 'text',
        name: 'school',
        item: {
          fontSize: 'md',
          color: 'neutral',
          maxWidth: 200,
          font: 'italic',
        },
      },
      {
        name: 'description',
        margins: { top: 'sm' },
        type: 'content',
      },
    ],
  },
];

const certificationsFields: Field<ItemStyle>[] = [
  {
    name: 'certifications',
    source: 'objects',
    entryGap: 'lg',
    items: [
      {
        type: 'row',
        keys: ['name', 'date'],
        item: {
          texts: {
            name: { fontSize: 'md', color: 'primary', maxWidth: 200, font: 'semibold' },
            date: { fontSize: 'md', color: 'primary', maxWidth: 200, font: 'regular' },
          },
          justify: 'start',
          separator: ' | ',
          containerWidth: 400,
        },
      },
      {
        type: 'text',
        name: 'issuer',
        item: { fontSize: 'md', color: 'neutral', maxWidth: 200, font: 'italic' },
      },
      {
        type: 'row',
        keys: ['credentialId', 'url'],
        item: {
          texts: {
            credentialId: {
              fontSize: 'md',
              color: 'neutral',
              maxWidth: 200,
              font: 'regular',
              prefix: 'Credential ID: ',
            },
            url: { fontSize: 'md', color: 'neutral', maxWidth: 200, font: 'regular' },
          },
          justify: 'start',
          separator: ' · ',
          containerWidth: 400,
        },
      },
      { name: 'description', margins: { top: 'sm' }, type: 'content' },
    ],
  },
];

const recommendationsFields: Field<ItemStyle>[] = [
  {
    name: 'recommendations',
    source: 'objects',
    entryGap: 'lg',
    gap: 'sm',
    items: [
      {
        type: 'text',
        name: 'recommendeeName',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 200,
          font: 'semibold',
        },
      },
      {
        type: 'text',
        name: 'url',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 200,
          font: 'regular',
          underline: true,
          icon: 'link',
        },
      },
      {
        name: 'description',
        margins: { top: 'sm' },
        type: 'content',
      },
    ],
  },
];

const projectsFields: Field<ItemStyle>[] = [
  {
    name: 'projects',
    source: 'objects',
    entryGap: 'lg',
    gap: 'sm',
    items: [
      {
        type: 'text',
        name: 'projectName',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 200,
          font: 'semibold',
        },
      },
      {
        type: 'text',
        name: 'url',
        item: {
          fontSize: 'md',
          color: 'primary',
          underline: true,
          maxWidth: 200,
          font: 'regular',
          icon: 'link',
        },
      },
      {
        name: 'description',
        margins: { top: 'sm' },
        type: 'content',
      },
    ],
  },
];

export const ember: Template = {
  defaultSectionOrder: [
    'summary',
    'skills',
    'experience',
    'education',
    'certifications',
    'projects',
    'recommendations',
  ],
  groups: [
    {
      width: 'full',
      direction: 'horizontal',
      gap: 'sm',
      groups: [
        {
          width: '1/2',
          fields: headerFields,
        },
        {
          width: '1/2',
          fields: contactFields,
        },
      ],
    },
    {
      width: 'full',
      section: 'summary',
      fields: summaryFields,
    },
    {
      width: 'full',
      section: 'skills',
      separator: 'primary',
      gap: 'md',
      fields: [
        {
          name: 'skills',
          source: 'strings',
          label: {
            text: 'Skills',
            fontSize: 'md',
            color: 'primary',
            font: 'semibold',
            maxWidth: 140,
            direction: 'horizontal',
          },
          join: {
            type: 'join',
            output: 'text',
            separator: ', ',
            width: 500,
            margins: { bottom: 'lg' },
            item: {
              fontSize: 'md',
              color: 'primary',
              font: 'regular',
            },
          },
          items: [],
        },
        {
          name: 'tools',
          source: 'strings',
          label: {
            text: 'Tools',
            fontSize: 'md',
            color: 'primary',
            font: 'semibold',
            maxWidth: 140,
            direction: 'horizontal',
          },
          join: {
            type: 'join',
            output: 'text',
            separator: ', ',
            width: 500,
            margins: { bottom: 'lg' },
            item: {
              fontSize: 'md',
              color: 'primary',
              font: 'regular',
            },
          },
          items: [],
        },
        {
          name: 'languages',
          source: 'strings',
          label: {
            text: 'Languages',
            fontSize: 'md',
            color: 'primary',
            font: 'semibold',
            direction: 'horizontal',
            maxWidth: 140,
          },
          join: {
            type: 'join',
            output: 'text',
            separator: ', ',
            width: 500,
            margins: { bottom: 'lg' },
            item: {
              fontSize: 'md',
              color: 'primary',
              font: 'regular',
            },
          },
          items: [],
        },
      ],
    },
    ...experienceSections({
      width: 'full',
      section: 'experience',
      separator: 'primary',
      gap: 'md',
      label: {
        text: 'Experience',
        fontSize: 13,
        color: 'secondary',
        font: 'semibold',
        direction: 'horizontal',
        maxWidth: 140,
      },
      fields: [],
    }),
    {
      width: 'full',
      section: 'education',
      separator: 'primary',
      label: {
        text: 'Education',
        fontSize: 13,
        color: 'secondary',
        font: 'semibold',
        direction: 'horizontal',
        maxWidth: 140,
      },
      gap: 'md',
      fields: educationFields,
    },
    {
      width: 'full',
      section: 'certifications',
      separator: 'primary',
      label: {
        text: 'Certifications',
        fontSize: 13,
        color: 'secondary',
        font: 'semibold',
        direction: 'horizontal',
        maxWidth: 140,
      },
      gap: 'md',
      fields: certificationsFields,
    },
    {
      width: 'full',
      section: 'projects',
      separator: 'primary',
      label: {
        text: 'Projects',
        fontSize: 13,
        color: 'secondary',
        font: 'semibold',
        direction: 'horizontal',
        maxWidth: 140,
      },
      fields: projectsFields,
    },
    {
      width: 'full',
      section: 'recommendations',
      separator: 'primary',
      label: {
        text: 'References',
        fontSize: 13,
        color: 'secondary',
        font: 'semibold',
        direction: 'horizontal',
        maxWidth: 140,
      },
      fields: recommendationsFields,
    },
  ],
};
