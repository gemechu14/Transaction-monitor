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

export const MODULES = ["value", "integration", "team", "operations"] as const;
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
  modules: z.object({ value: z.boolean(), integration: z.boolean(), team: z.boolean(), operations: z.boolean() }),
});

export const slaSchema = z.object({
  triageHours: num(1, 720, "the triage hours"),
  decisionHours: num(1, 720, "the decision hours"),
  exceptionHours: num(1, 720, "the exception hours"),
  incidentAckMinutes: whole(1, 1440, "the incident acknowledgement minutes"),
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

export const targetsSchema = z.object({
  monthlyValue: whole(1, Number.MAX_SAFE_INTEGER, "the monthly value target"),
  monthlyVolume: whole(1, Number.MAX_SAFE_INTEGER, "the monthly volume target"),
  successRate: num(1, 100, "the success rate target"),
});

export const effortSchema = z.object({
  minutesPerTransaction: num(0.1, 120, "the minutes per transaction"),
  automatedShare: num(0, 100, "the automated share"),
  hourlyCost: whole(0, 10_000_000, "the hourly cost"),
});

export const SECTION_SCHEMAS = {
  branding: brandingSchema,
  sla: slaSchema,
  thresholds: thresholdsSchema,
  weights: weightsSchema,
  matching: matchingSchema,
  targets: targetsSchema,
  effort: effortSchema,
} as const;

export type SettingsSection = keyof typeof SECTION_SCHEMAS;
export type HubSettings = { [K in SettingsSection]: z.infer<(typeof SECTION_SCHEMAS)[K]> };
