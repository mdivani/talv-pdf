import type { ResumeData } from '../types';
import { base } from './base';
import { edu, exp, group, role } from './helpers';

/**
 * A group that holds both roles and projects: two jobs at a consultancy, and two client projects
 * done there, in date order. A nested entry with a client is a project; one without is a role.
 */
export const groupedMixed: ResumeData = {
  ...base,
  name: 'Maya Lindqvist',
  role: 'Engineering Leader',
  description:
    'Engineering manager with nine years at one consultancy, first leading client projects and then the teams that deliver them.',
  skills: ['Engineering management', 'TypeScript', 'React', 'Node.js', 'Hiring', 'Delivery'],
  experience: [
    group('Fjord Talent', 'Jun 2016 - Present', [
      role('Engineering Manager', 'Jan 2022 - Present', [
        'Manage three delivery teams, 18 engineers, across five client accounts.',
        'Set up the hiring loop and grew the frontend practice from 6 to 15 people.',
      ]),
      role(
        'Tech Lead',
        'Mar 2021 - Dec 2021',
        [
          'Led a team of five rebuilding the booking flow; conversion rose 18%.',
          'Moved the release process to trunk-based development with daily deploys.',
        ],
        'Harbourline Travel',
      ),
      role(
        'Lead Frontend Developer',
        'Feb 2019 - Feb 2021',
        ['Built the design system used by four product teams and 30 engineers.'],
        'Brightline Studio',
      ),
      role('Senior Consultant', 'Jun 2016 - Jan 2019', [
        'Delivered web projects for eleven clients in retail, travel and finance.',
      ]),
    ]),
    exp('Quill Analytics', 'Full-time', 'Software Engineer', 'Sep 2013 - May 2016', [
      'Built real-time reporting for 200 enterprise customers in Node.js and Postgres.',
    ]),
  ],
  education: [
    edu('University of Edinburgh', 'BSc Computer Science, First Class', 'Sep 2009 - Jun 2013'),
  ],
};
