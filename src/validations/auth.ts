import { z } from 'zod';
import { STRINGS } from '@/constants/strings';

// Egyptian phone number format: 11 digits, starts with 010, 011, 012, or 015
const EGYPTIAN_PHONE_REGEX = /^01[0125][0-9]{8}$/;

export const phoneSchema = z
  .string()
  .min(1, { message: 'رقم الموبايل مطلوب' })
  .transform((val) => val.trim().replace(/\s+/g, ''))
  .refine((val) => EGYPTIAN_PHONE_REGEX.test(val), {
    message: STRINGS.invalidPhoneError,
  });

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, { message: STRINGS.passwordRequiredError }),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
