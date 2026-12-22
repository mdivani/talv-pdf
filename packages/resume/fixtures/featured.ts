import type { ResumeData } from '../types';
import { senior } from './senior';

/**
 * The senior resume with its third job featured, as tailoring would for a frontend post. Templates
 * with a featured section lead with it under its own heading; the others draw the one list.
 */
export const featured: ResumeData = {
  ...senior,
  experience: senior.experience?.map((entry, index) =>
    index === 2 ? { ...entry, featured: true } : entry,
  ),
};
