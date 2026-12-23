import type { ResumeData } from '../types';
import { grouped } from './grouped';

/**
 * Groups and featured experience together: the grouped resume with its agency group featured, as
 * tailoring would for a frontend contract. Templates with a featured section lead with the whole
 * group under "Relevant experience"; the company group and the ordinary job follow under
 * "Additional experience".
 */
export const groupedFeatured: ResumeData = {
  ...grouped,
  experience: grouped.experience?.map((entry) =>
    entry.company === 'Fjord Talent' ? { ...entry, featured: true } : entry,
  ),
};
