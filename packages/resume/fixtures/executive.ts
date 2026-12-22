import type { ResumeData } from '../types';
import { base } from './base';
import { board, edu, exp } from './helpers';

/**
 * Twenty years, ending as a chief technology officer, with board and advisory roles. One board role
 * has no organisation description and no note, and one has a long organisation name.
 */
export const executive: ResumeData = {
  ...base,
  name: 'Maya Lindqvist',
  role: 'Chief Technology Officer',
  description:
    'Technology executive with twenty years of experience building and scaling engineering organisations in healthcare and fintech. Has led two companies through acquisition, grown teams from 20 to 250 engineers, and sits on the boards of two growth-stage companies.',
  skills: [
    'Technology strategy',
    'Engineering leadership',
    'M&A due diligence',
    'Board reporting',
    'Regulatory compliance',
    'Platform architecture',
    'Budgeting',
    'Hiring',
  ],
  headlineAchievements: [
    { value: '250', label: 'engineers across four countries' },
    { value: '2', label: 'companies taken through acquisition' },
    { value: '£40 million', label: 'annual technology budget' },
  ],
  experience: [
    exp('Northwind Health', 'Full-time', 'Chief Technology Officer', 'Jan 2021 - Present', [
      'Lead engineering, data and security for a platform serving 1.2 million patients across 40 clinics.',
      'Grew the organisation from 80 to 250 people while keeping attrition under 8% a year.',
      'Led technical due diligence and integration for the acquisition by Meridian Care in 2024.',
    ]),
    exp('Brightline Payments', 'Full-time', 'VP Engineering', 'Mar 2015 - Dec 2020', [
      'Built the engineering team from 20 to 110 people and the platform behind £2 billion in yearly payments.',
      'Took the company through PCI DSS Level 1 certification and a sale to a listed acquirer.',
      'Set up the architecture review board and the on-call model still in use today.',
    ]),
    exp('Fjord Analytics', 'Full-time', 'Head of Engineering', 'Sep 2006 - Feb 2015', [
      'Grew the team from 4 to 35 engineers and led the move from on-premise to cloud.',
      'Owned the reporting product used by 200 enterprise customers.',
    ]),
  ],
  boardRoles: [
    board(
      'Non-executive director, Chair of the audit committee',
      'Harbourline Energy',
      'Jun 2023 - Present',
      'Listed renewable energy operator, 1,400 people',
      'Oversee the external audit, internal controls and cyber risk reporting to the board.',
    ),
    board(
      'Advisor',
      'The Northern Institute for Digital Health Research and Clinical Innovation',
      'Feb 2022 - Present',
      'Charity funding digital health research',
      'Advise on data governance and the technology strategy for research platforms.',
    ),
    board('Board observer', 'Quill Robotics', 'Jan 2020 - Dec 2022'),
  ],
  education: [
    edu('University of Edinburgh', 'MSc Computer Science', 'Sep 2005 - Sep 2006'),
    edu('University of Edinburgh', 'BSc Computer Science, First Class', 'Sep 2001 - Jun 2005'),
  ],
};
