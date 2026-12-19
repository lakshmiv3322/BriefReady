import { z } from 'zod';
import { ModelFindingListSchema } from '../src/core/modelSchema.js';

export const RequestSchema = z.object({
  text: z.string().min(1).max(8000),
});

export const ModelOutputSchema = z.object({
  findings: ModelFindingListSchema,
});
