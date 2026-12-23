import type { ResumeData } from '../types';
import { base } from './base';
import { cert, edu, exp } from './helpers';

/**
 * A secondary-school teacher moving into UX design. Certifications are the main evidence for the new
 * field: one has a credential ID, a link and a description, one has an expiry date, and one has no
 * issuer or date. The design work is featured, and the teaching jobs are the rest.
 */
export const careerChange: ResumeData = {
  ...base,
  name: 'Maya Lindqvist',
  role: 'UX Designer',
  description:
    'Former secondary-school teacher moving into UX design. Eight years of planning lessons around how people learn, running classroom research and turning feedback into better material, now applied to research, wireframes and usability tests.',
  skillGroups: [
    { name: 'Research', skills: ['User interviews', 'Usability testing', 'Surveys'] },
    { name: 'Design', skills: ['Wireframing', 'Prototyping', 'Figma'] },
    { name: 'From teaching', skills: ['Facilitation', 'Writing for learners', 'Feedback'] },
  ],
  skills: [
    'User interviews',
    'Usability testing',
    'Wireframing',
    'Prototyping',
    'Figma',
    'Facilitation',
  ],
  experience: [
    {
      ...exp('Larder & Co', 'Freelance', 'UX Designer', 'Feb 2026 - Present', [
        'Ran eight interviews with home cooks and redesigned the recipe checkout from the findings.',
        'Prototyped the new flow in Figma and tested it with five users over two rounds.',
      ]),
      featured: true,
    },
    exp('Hillcrest Academy', 'Full-time', 'Head of Year 9', 'Sep 2021 - Jan 2026', [
      'Led a team of 12 tutors and redesigned the pastoral programme after surveying 180 students.',
      'Ran termly feedback sessions with parents and turned the results into changes to the timetable.',
    ]),
    exp('Hillcrest Academy', 'Full-time', 'English Teacher', 'Sep 2017 - Aug 2021', [
      'Planned and taught English to 150 students a year across five year groups.',
      'Rewrote the Year 8 reading scheme around student feedback; reading scores rose 14%.',
    ]),
  ],
  certifications: [
    cert('Google UX Design Certificate', 'Google', 'Issued Mar 2026', {
      credentialId: 'GUX-48213',
      url: 'https://www.coursera.org/verify/GUX48213',
      items: ['200-hour programme: research, wireframes, prototypes and usability tests.'],
    }),
    cert(
      'Certified Usability Analyst',
      'Human Factors International',
      'Issued Nov 2025 · Expires Nov 2028',
    ),
    cert('Accessibility for Designers', undefined, undefined),
  ],
  education: [
    edu('University of Edinburgh', 'PGDE Secondary English', 'Sep 2016 - Jun 2017'),
    edu('University of Edinburgh', 'MA English Literature', 'Sep 2012 - Jun 2016'),
  ],
};
