import type { ResumeData } from '../types';
import { formatUrl } from '../utils';
import { edu, exp, group, para, role } from './helpers';

/**
 * Twelve years at one logistics company with three promotions, then an earlier employer with one,
 * then a single job with no roles. The sample of the Progression board on the design canvas: each
 * company is a group with a line about it, and the last job is an ordinary entry.
 */
export const progression: ResumeData = {
  name: 'Hannah Becker',
  role: 'Regional Operations Manager',
  email: 'hannah@becker.example',
  phone: '+49 30 5550 0172',
  location: 'Hamburg, Germany',
  primaryProfile: formatUrl('https://linkedin.com/in/hannahbecker'),
  description:
    'Operations manager who has spent twelve years at one logistics company, moving from the warehouse floor to running four sites and 310 people. Known for cutting handling time without cutting corners on safety.',
  skillGroups: [
    {
      name: 'Operations',
      skills: ['Depot management', 'Capacity planning', 'Layout design', 'Lean methods'],
    },
    {
      name: 'People',
      skills: ['Shift planning', 'Hiring', 'Coaching supervisors', 'Works council relations'],
    },
    { name: 'Tools', skills: ['SAP EWM', 'Power BI', 'Excel'] },
  ],
  skills: ['Depot management', 'Capacity planning', 'Lean methods', 'Shift planning', 'SAP EWM'],
  languages: ['German - Native', 'English - Fluent', 'Polish - Intermediate'],
  experience: [
    {
      ...group('Kestrel Logistics', 'Mar 2014 - Present', [
        role('Regional Operations Manager', 'Jan 2022 - Present', [
          'Run four depots with 310 staff and a yearly budget of 28 million euros.',
          'Raised on-time dispatch from 93% to 98% across the region in two years.',
          'Opened the Bremen depot on schedule and brought it to full volume in five months.',
        ]),
        role('Operations Manager, Hamburg depot', 'Apr 2018 - Dec 2021', [
          'Managed 95 staff over three shifts handling 40,000 parcels a day.',
          'Redesigned the sorting layout, cutting handling time per parcel by 18%.',
        ]),
        role('Shift Supervisor', 'Jun 2016 - Mar 2018', [
          'Led a night shift of 22 and trained 30 new starters.',
          'Introduced a start-of-shift safety check; reportable incidents fell from 9 to 2 a year.',
        ]),
        role('Warehouse Associate', 'Mar 2014 - May 2016', [
          'Picked, packed and loaded outbound freight; became forklift trainer in the second year.',
        ]),
      ]),
      description: para('Parcel and pallet network with 19 depots. Promoted three times.'),
    },
    {
      ...group('Nordmarkt', 'Sep 2009 - Feb 2014', [
        role('Assistant Store Manager', 'Jul 2012 - Feb 2014', [
          'Ran a 20-person store two days a week and planned all staff rotas.',
          'Cut stock write-offs by 15% with a daily short-dated check.',
        ]),
        role('Retail Assistant', 'Sep 2009 - Jun 2012', [
          'Stock control, tills and customer service; trained six new starters.',
        ]),
      ]),
      description: para('Supermarket chain with 140 stores in northern Germany.'),
    },
    exp('Elbe Kurier', 'Full-time', 'Delivery Driver', 'Jun 2008 - Aug 2009', [
      'Delivered around 90 parcels a day on a city route.',
    ]),
  ],
  education: [
    edu('Hamburg Chamber of Commerce', 'Certified Logistics Manager (IHK)', 'Sep 2019 - Jul 2020'),
    edu(
      'Berufsschule Hamburg-Harburg',
      'Vocational diploma, Warehouse Logistics',
      'Sep 2014 - Jul 2016',
    ),
  ],
};
