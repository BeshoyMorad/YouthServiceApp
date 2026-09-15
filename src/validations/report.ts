import { z } from 'zod';

export const weeklyReportSchema = z.object({
  id: z.string(), // {servant_id}_Week{ISO_Week_Number}
  servant_id: z.union([z.string(), z.number()]),
  week_start_date: z.string().min(1, { message: 'تاريخ بداية الأسبوع مطلوب' }),
  prepared_lesson: z.boolean().default(false),
  attended_liturgy: z.boolean().default(false),
  communion: z.boolean().default(false),
  attended_meeting: z.boolean().default(false),
  servant_notes: z.string().max(1000).optional().default(''),
});

export type WeeklyReportFormValues = z.infer<typeof weeklyReportSchema>;

export const visitSchema = z.object({
  id: z.string().optional(),
  youth_id: z.union([z.string(), z.number()]),
  servant_id: z.union([z.string(), z.number()]),
  visit_type: z.enum(['home', 'phone']),
  date: z.string().min(1, { message: 'تاريخ الافتقاد مطلوب' }),
  notes: z.string().min(1, { message: 'تفاصيل وملاحظات الافتقاد مطلوبة' }),
});

export type VisitFormValues = z.infer<typeof visitSchema>;
