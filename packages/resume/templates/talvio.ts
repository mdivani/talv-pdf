import { Field, Group, ItemStyle, Template } from '../types';

const headerFields: Field<ItemStyle>[] = [
  {
    name: 'header',
    source: 'root',
    gap: 'sm',
    items: [
      {
        name: 'name',
        type: 'text',
        item: {
          fontSize: 'xl',
          color: 'secondary',
          maxWidth: 400,
          font: 'semibold',
          leading: 'sm',
        },
      },
      {
        name: 'role',
        type: 'text',
        item: {
          fontSize: 'lg',
          color: 'primary',
          maxWidth: 400,
          font: 'regular',
        },
      },
    ],
  },
  {
    name: 'summary',
    source: 'root',
    gap: 'md',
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
    gap: 'sm',
    items: [
      // Degree and date are stacked rather than placed in one row: the education block
      // lives in the narrow 1/3 sidebar, where a row would squeeze a long degree into the
      // space left of the date (MDI-422).
      {
        type: 'text',
        name: 'degree',
        item: {
          fontSize: 'md',
          color: 'primary',
          font: 'bold',
        },
      },
      {
        type: 'text',
        name: 'dateRangeShort',
        item: {
          fontSize: 'sm',
          color: 'primary',
          font: 'regular',
        },
      },
      {
        type: 'text',
        name: 'school',
        item: {
          fontSize: 'md',
          color: 'primary',
          maxWidth: 150,
          font: 'regular',
          icon: 'cap',
          iconIndent: 'sm',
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

// Stacked like education: the section lives in the narrow sidebar.
const certificationsFields: Field<ItemStyle>[] = [
  {
    name: 'certifications',
    source: 'objects',
    entryGap: 'lg',
    gap: 'sm',
    items: [
      { type: 'text', name: 'name', item: { fontSize: 'md', color: 'primary', font: 'bold' } },
      { type: 'text', name: 'date', item: { fontSize: 'sm', color: 'primary', font: 'regular' } },
      {
        type: 'text',
        name: 'issuer',
        item: { fontSize: 'md', color: 'primary', maxWidth: 150, font: 'regular' },
      },
      {
        type: 'text',
        name: 'credentialId',
        item: {
          fontSize: 'sm',
          color: 'neutral',
          maxWidth: 150,
          font: 'regular',
          prefix: 'Credential ID: ',
        },
      },
      {
        type: 'text',
        name: 'url',
        item: { fontSize: 'sm', color: 'neutral', maxWidth: 150, font: 'regular' },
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

export const talvio: Template = {
  defaultSectionOrder: [
    'experience',
    'projects',
    'recommendations',
    'skills',
    'education',
    'certifications',
  ],
  groups: [
    {
      width: 'full',
      gap: 'md',
      fields: headerFields,
    },
    {
      width: 'full',
      direction: 'horizontal',
      gap: 'xl',
      groups: [
        {
          width: '2/3',
          gap: 'lg',
          groups: [
            ...experienceSections({
              width: 'full',
              section: 'experience',
              label: {
                fontSize: 13,
                color: 'secondary',
                maxWidth: 200,
                text: 'Experience',
                font: 'semibold',
                margins: { bottom: 'lg' },
              },
              gap: 'lg',
              fields: [],
            }),
            {
              width: 'full',
              section: 'projects',
              label: {
                fontSize: 13,
                color: 'secondary',
                maxWidth: 200,
                text: 'Projects',
                font: 'semibold',
                margins: { bottom: 'lg' },
              },
              gap: 'md',
              fields: projectsFields,
            },
            {
              width: 'full',
              section: 'recommendations',
              label: {
                fontSize: 13,
                color: 'secondary',
                maxWidth: 200,
                text: 'Recommendations',
                font: 'semibold',
                margins: { bottom: 'lg' },
              },
              gap: 'md',
              fields: recommendationsFields,
            },
          ],
        },
        {
          width: '1/3',
          gap: 'md',
          groups: [
            {
              width: 'full',
              label: {
                text: 'Contact',
                fontSize: 13,
                color: 'secondary',
                font: 'semibold',
                margins: { bottom: 'lg' },
                maxWidth: 200,
              },
              fields: [
                {
                  name: 'links',
                  source: 'objects',
                  gap: 'sm',
                  items: [
                    {
                      type: 'text',
                      name: 'url',
                      item: {
                        fontSize: 'md',
                        color: 'primary',
                        icon: 'link',
                        font: 'regular',
                        wordBreaks: ['/', '-'],
                        underline: true,
                      },
                    },
                  ],
                },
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
                        maxWidth: 200,
                        font: 'regular',
                        underline: true,
                        icon: 'link',
                      },
                    },
                    {
                      type: 'text',
                      name: 'email',
                      item: {
                        fontSize: 'md',
                        color: 'primary',
                        maxWidth: 200,
                        font: 'regular',
                        icon: 'email',
                      },
                    },
                    {
                      type: 'text',
                      name: 'phone',
                      item: {
                        fontSize: 'md',
                        color: 'primary',
                        maxWidth: 200,
                        font: 'regular',
                        icon: 'phone',
                      },
                    },
                    {
                      type: 'text',
                      name: 'location',
                      item: {
                        fontSize: 'md',
                        color: 'primary',
                        maxWidth: 200,
                        font: 'regular',
                        icon: 'pin',
                      },
                    },
                  ],
                },
              ],
            },
            {
              width: 'full',
              section: 'skills',
              fields: [
                {
                  name: 'skills',
                  source: 'strings',
                  label: {
                    fontSize: 13,
                    color: 'secondary',
                    maxWidth: 200,
                    text: 'Skills',
                    font: 'semibold',
                    margins: { bottom: 'lg' },
                  },
                  gap: 'sm',
                  items: [
                    {
                      type: 'text',
                      name: 'skill',
                      item: {
                        fontSize: 'md',
                        color: 'primary',
                        maxWidth: 200,
                        bullet: true,
                        font: 'regular',
                      },
                    },
                  ],
                },
              ],
            },
            {
              width: 'full',
              section: 'skills',
              fields: [
                {
                  name: 'languages',
                  source: 'strings',
                  label: {
                    fontSize: 13,
                    color: 'secondary',
                    maxWidth: 200,
                    text: 'Languages',
                    font: 'semibold',
                    margins: { bottom: 'lg' },
                  },
                  gap: 'sm',
                  items: [
                    {
                      type: 'text',
                      name: 'language',
                      item: {
                        fontSize: 'md',
                        color: 'primary',
                        maxWidth: 200,
                        bullet: true,
                        font: 'regular',
                      },
                    },
                  ],
                },
              ],
            },
            {
              width: 'full',
              section: 'education',
              label: {
                fontSize: 13,
                color: 'secondary',
                maxWidth: 200,
                text: 'Education',
                font: 'semibold',
                margins: { bottom: 'lg' },
              },
              gap: 'md',
              fields: educationFields,
            },
            {
              width: 'full',
              section: 'certifications',
              label: {
                fontSize: 13,
                color: 'secondary',
                maxWidth: 200,
                text: 'Certifications',
                font: 'semibold',
                margins: { bottom: 'lg' },
              },
              gap: 'md',
              fields: certificationsFields,
            },
          ],
        },
      ],
    },
  ],
};
