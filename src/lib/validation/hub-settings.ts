import { z } from "zod";

/**
 * Hub settings, section by section. Same limits as the backend's lib/hub-settings.ts,
 * so a mistake shows before saving.
 */

const cap = (label: string) => label[0].toUpperCase() + label.slice(1);
const num = (min: number, max: number, label: string) =>
  z
    .number({ message: `Enter ${label}.` })
    .min(min, `${cap(label)} must be at least ${min}.`)
    .max(max, `${cap(label)} must be at most ${max}.`);
const whole = (min: number, max: number, label: string) => num(min, max, label).int(`Use a whole number for ${label}.`);
const name = (max: number, label: string) => z.string().trim().min(2, `Enter the ${label}.`).max(max);

export const MODULES = ["integration", "team"] as const;
export type HubModule = (typeof MODULES)[number];

export const brandingSchema = z.object({
  productName: name(60, "product name"),
  team: name(80, "team"),
  company: name(80, "company"),
  process: name(100, "process"),
  subProcess: name(100, "sub-process"),
  idleMinutes: whole(2, 120, "the idle minutes"),
  exportRetentionDays: whole(1, 90, "the days to keep exports"),
  backgroundExportRows: whole(500, 100_000, "the background export rows"),
  modules: z.object({ value: z.boolean(), integration: z.boolean(), team: z.boolean() }),
});

export const slaSchema = z.object({
  triageHours: num(1, 720, "the triage hours"),
  exceptionHours: num(1, 720, "the exception hours"),
});

export const thresholdsSchema = z.object({
  successRate: num(50, 100, "the success rate"),
  latencyMs: whole(100, 60_000, "the response time"),
  failureBurst: whole(1, 10_000, "the failure burst"),
});

export const weightsSchema = z
  .object({
    businessValue: whole(0, 100, "the business value weight"),
    regulatory: whole(0, 100, "the regulatory weight"),
    users: whole(0, 100, "the users weight"),
    deadline: whole(0, 100, "the deadline weight"),
  })
  .refine((w) => w.businessValue + w.regulatory + w.users + w.deadline === 100, "Priority weights must add up to 100.");

export const matchingSchema = z.object({
  amountTolerance: whole(0, 100_000, "the amount tolerance"),
  timeToleranceMinutes: whole(1, 1440, "the time tolerance"),
});

/** One configurable dropdown: its choices in order, each unique. Same rules as the server. */
const choices = (label: string) =>
  z
    .array(z.string().trim().min(1, `A ${label} choice can't be empty.`).max(120, `Keep each ${label} choice under 120 characters.`))
    .min(1, `Keep at least one ${label} choice.`)
    .max(100, `Keep at most 100 ${label} choices.`)
    .refine((list) => new Set(list.map((c) => c.toLowerCase())).size === list.length, `Each ${label} choice must be different.`);

/** The choices on the API form's security register. */
export const registrySchema = z.object({
  businessOwners: choices("Business Owner"),
  hostingEnvironments: choices("hosting environment"),
  accessClassifications: choices("access classification"),
  dataClassifications: choices("data classification"),
  connectedSystems: choices("connected system"),
  operationalStatuses: choices("operational status"),
});

export const SECTION_SCHEMAS = {
  branding: brandingSchema,
  sla: slaSchema,
  thresholds: thresholdsSchema,
  weights: weightsSchema,
  matching: matchingSchema,
  registry: registrySchema,
} as const;

export type SettingsSection = keyof typeof SECTION_SCHEMAS;
export type HubSettings = { [K in SettingsSection]: z.infer<(typeof SECTION_SCHEMAS)[K]> };
