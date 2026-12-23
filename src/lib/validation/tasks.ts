import { z } from "zod";

import type { NewTaskPayload, TaskPriority, TaskStatus } from "@/types/tasks";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const optionalDate = (message: string) =>
  z
    .string()
    .refine((v) => v === "" || DATE.test(v), message)
    .transform((v) => v || null);
const optionalId = z.string().transform((v) => v || null);

/** The new task form. Same rules as the backend, so mistakes show before sending. */
export const taskFormSchema = z
  .object({
    title: z.string().trim().min(2, "Give the task a title.").max(200),
    description: z.string().trim().max(4000, "Keep the notes under 4,000 characters."),
    status: z.enum(["BACKLOG", "TODO", "IN_PROGRESS", "REVIEW", "BLOCKED", "DONE"] satisfies TaskStatus[]),
    priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"] satisfies TaskPriority[]),
    bucketId: optionalId,
    startDate: optionalDate("Choose a start date."),
    dueDate: optionalDate("Choose a due date."),
    estimateHours: z
      .string()
      .trim()
      .regex(/^\d+(\.\d+)?$/, "Estimate the hours, e.g. 8 or 2.5.")
      .transform(Number)
      .pipe(z.number().min(0.5, "Estimate at least half an hour.").max(400, "Split work over 400 hours into smaller tasks.")),
    requestId: optionalId,
    apiId: optionalId,
    directiveId: optionalId,
    incidentId: optionalId,
    memberIds: z.array(z.string()).max(10, "Put at most 10 people on one task."),
    today: z.string(),
  })
  .refine((f) => !f.dueDate || f.dueDate >= f.today, { path: ["dueDate"], message: "The due date can't be in the past." })
  .refine((f) => !f.startDate || !f.dueDate || f.startDate <= f.dueDate, {
    path: ["startDate"],
    message: "The task must start before it is due.",
  })
  // `today` is only there for the date checks.
  .transform((form): NewTaskPayload => {
    const { today, ...task } = form;
    void today;
    return task;
  });

export type TaskForm = z.input<typeof taskFormSchema>;

export function validateTask(
  form: TaskForm,
): { success: true; data: NewTaskPayload } | { success: false; field: keyof TaskForm; message: string } {
  const result = taskFormSchema.safeParse(form);
  if (result.success) return { success: true, data: result.data };
  const issue = result.error.issues[0];
  return { success: false, field: issue.path[0] as keyof TaskForm, message: issue.message };
}

export const blockReasonSchema = z.string().trim().min(3, "Say what is blocking this task.").max(300);
export const changeReasonSchema = z.string().trim().min(5, "Give a reason of at least 5 characters.").max(400);
