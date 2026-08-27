import { z } from 'zod';
import { SchemeEligibilityRule } from '../../common/constants';

export const schemeRequestSchema = z.object({
  code: z.string().min(2, 'Code is required'),
  name: z.string().min(2, 'Name is required'),
  category: z.string().min(1, 'Category is required'),
  benefitAmount: z.string().min(1, 'Benefit amount is required'),
  eligibilitySummary: z.string().min(1, 'Eligibility summary is required'),
  description: z.string().optional(),
  deadline: z.string().min(1, 'Deadline is required'),
  portalUrl: z.string().optional(),
  ministry: z.string().optional(),
  highlight: z.boolean().optional().default(false),
  eligibilityRule: z.nativeEnum(SchemeEligibilityRule).default(SchemeEligibilityRule.ALL_FARMERS),
});
