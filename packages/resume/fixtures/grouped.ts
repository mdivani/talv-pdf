import type { ResumeData } from '../types';
import { base } from './base';
import { edu, exp, group, role } from './helpers';

/**
 * Experience groups: three roles at one company (the last with a title and dates only), four
 * projects through an agency, each with a client, and one ordinary job. Runs onto a second page.
 */
export const grouped: ResumeData = {
  ...base,
  name: 'Maya Lindqvist',
  role: 'Staff Software Engineer',
  description:
    'Staff engineer with twelve years of experience, eight of them at one company, after four years of contract work for product teams through an agency.',
  skills: ['Distributed systems', 'TypeScript', 'Go', 'PostgreSQL', 'Kafka', 'AWS', 'Mentoring'],
  experience: [
    group('Northwind Health', 'Sep 2018 - Present', [
      role('Staff Software Engineer', 'Jan 2024 - Present', [
        'Own the technical roadmap for the patient platform used by 1.2 million patients across 40 clinics.',
        'Led the migration from a monolith to six services with zero downtime over nine months, then retired the legacy database.',
        'Established the engineering ladder and interview loop; hired 14 engineers in 18 months.',
      ]),
      role('Engineering Lead, Scheduling', 'Mar 2020 - Dec 2023', [
        'Managed a team of seven building the appointment booking service, 60,000 bookings a month.',
        'Cut p95 API latency from 1.4s to 380ms and reduced incident volume by half with SLO-driven alerting.',
        'Introduced contract testing across four teams, removing a weekly class of release bugs.',
      ]),
      role('Senior Software Engineer', 'Sep 2018 - Feb 2020', []),
    ]),
    group(
      'Fjord Talent',
      'Jun 2014 - Aug 2018',
      [
        role(
          'Lead Frontend Developer',
          'Feb 2017 - Aug 2018',
          [
            'Shipped the self-serve billing flow that moved 70% of invoices off manual processing.',
            'Built the design system used by four product teams and 30 engineers.',
            'Introduced trunk-based development and feature flags; deploys went from weekly to daily.',
          ],
          'Brightline Studio',
        ),
        role(
          'Frontend Developer',
          'Mar 2016 - Jan 2017',
          [
            'Rebuilt the booking widget embedded on 900 partner sites, halving its load time.',
            'Raised Lighthouse accessibility scores from 61 to 97 across the marketing site.',
          ],
          'Harbourline Travel',
        ),
        role(
          'Full-stack Developer',
          'May 2015 - Feb 2016',
          [
            'Built real-time reporting for 200 enterprise customers in Node.js and Postgres.',
            'Led the migration from MySQL to Postgres with no customer-visible downtime.',
          ],
          'Quill Analytics',
        ),
        role(
          'Developer',
          'Jun 2014 - Apr 2015',
          [
            'Delivered the first mobile checkout for a regional grocery chain.',
            'Set up continuous integration and automated visual tests for the storefront.',
          ],
          'Larder & Co',
        ),
      ],
      'agency',
    ),
    exp('Edinburgh Data Lab', 'Internship', 'Software Engineering Intern', 'Jun 2013 - May 2014', [
      'Wrote the data import pipeline for a public transport dataset used in two published studies.',
      'Added property-based tests that found three long-standing parsing bugs.',
    ]),
  ],
  education: [
    edu('University of Edinburgh', 'BSc Computer Science, First Class', 'Sep 2009 - Jun 2013'),
  ],
};
