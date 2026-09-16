import { z } from "zod";
import { STRINGS } from "@/constants/strings";

const EGYPTIAN_PHONE_REGEX = /^01[0125][0-9]{8}$/;

const optionalPhoneSchema = z
  .string()
  .optional()
  .refine(
    (val) => {
      if (!val || val.trim() === "") return true;
      const clean = val.trim().replace(/\s+/g, "");
      return EGYPTIAN_PHONE_REGEX.test(clean);
    },
    { message: STRINGS.invalidPhoneError },
  );

export const youthSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  name: z.string().min(2, { message: "الاسم مطلوب (حرفين على الأقل)" }),
  address: z.string().min(3, { message: "العنوان مطلوب" }),
  phone: z
    .string()
    .min(1, { message: "رقم موبايل الشاب مطلوب" })
    .transform((val) => val.trim().replace(/\s+/g, ""))
    .refine((val) => EGYPTIAN_PHONE_REGEX.test(val), {
      message: STRINGS.invalidPhoneError,
    }),
  birthdate: z.string().min(1, { message: "تاريخ الميلاد مطلوب" }),
  grade: z.enum(["أولى ثانوي", "تانية ثانوي", "تالتة ثانوي"]),
  gps_location: z.string().optional(),
  father_phone: optionalPhoneSchema,
  mother_phone: optionalPhoneSchema,
  talent: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
  photo_url: z.string().optional(),
  photo_base64: z.string().optional(),
  servant_id: z.union([z.string(), z.number()]),
  servant_name: z.string().optional(),
});

export type YouthFormValues = z.infer<typeof youthSchema>;
