import { z } from "zod";

export const crmStatusSchema = z.enum([
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
]);

export const dataSourceSchema = z
  .enum([
    "leads_on_demand",
    "meridian_tower",
    "eden_park",
    "varah_swamy",
    "sarjapur_plots",
    "",
  ])
  .catch("");

export const crmRecordSchema = z.object({
  created_at: z
    .string()
    .optional()
    .refine(
      (val) =>
        val === undefined ||
        val === "" ||
        !isNaN(new Date(val.replace(" ", "T")).getTime()),
      "created_at must be a valid date"
    ),
  name: z.string().optional().default(""),
  email: z.string().optional().default(""),
  country_code: z.string().optional().default(""),
  mobile_without_country_code: z.string().optional().default(""),
  company: z.string().optional().default(""),
  city: z.string().optional().default(""),
  state: z.string().optional().default(""),
  country: z.string().optional().default(""),
  lead_owner: z.string().optional().default(""),
  crm_status: z
    .union([crmStatusSchema, z.literal("")])
    .optional()
    .default("")
    .catch(""),
  crm_note: z.string().optional().default(""),
  data_source: dataSourceSchema.optional().default(""),
  possession_time: z.string().optional().default(""),
  description: z.string().optional().default(""),
  _skip: z.boolean().optional().default(false),
  _skip_reason: z.string().optional().default(""),
});

export const crmBatchSchema = z.array(crmRecordSchema);

export type ValidatedCrmRecord = z.infer<typeof crmRecordSchema>;
