import { z } from "zod";

export const categoryNames = {
  scope: "Project scope",
  pages: "Pages and scope",
  features: "Functionality",
  design: "Design direction",
  timeline: "Timeline",
  budget: "Budget",
  content: "Client responsibilities",
  hosting: "Hosting and deployment",
  acceptance: "Acceptance criteria",
  audience: "Target audience",
  technology: "Technical constraints",
  payments: "Payments",
  fulfilment: "Order fulfilment",
  platforms: "Target platforms",
  channels: "Campaign channels",
  data: "Data sources",
  assets: "Asset specifications",
  performance: "Quality requirements",
  objective: "Project objective",
  support: "Maintenance",
  team: "Delivery responsibilities",
} as const;
export const categorySchema = z.enum(
  Object.keys(categoryNames) as [keyof typeof categoryNames, ...(keyof typeof categoryNames)[]],
);
export type Category = z.infer<typeof categorySchema>;
export const statusSchema = z.enum(["confirmed", "unclear", "missing"]);
export const prioritySchema = z.enum(["high", "medium", "low"]);
export const intentSchema = z.enum([
  "deliverable",
  "constraint",
  "dependency",
  "exclusion",
  "preference",
]);
export type Status = z.infer<typeof statusSchema>;
export type Priority = z.infer<typeof prioritySchema>;
export type Intent = z.infer<typeof intentSchema>;
export const unresolved = "To be confirmed";
export const fallbackLabel = "Basic rule-based review — AI service temporarily unavailable.";
export const defaultMaxLength = 15000;
export const minLength = 10;
export const inputSchema = (max = defaultMaxLength) =>
  z
    .object({
      request: z
        .string()
        .max(max)
        .refine((v) => v.trim().length >= minLength)
        .refine((v) => Array.from(v).every((c) => c.charCodeAt(0) >= 32 || "\t\n\r".includes(c))),
    })
    .strict();

export const evidenceSchema = z.object({
  quote: z.string().min(1),
  start: z.int().nonnegative(),
  end: z.int().positive(),
});
export type Evidence = z.infer<typeof evidenceSchema>;
const linked = z.array(z.string());
const editable = { edited: z.boolean().optional() };
const requirementSchema = z.object({
  id: z.string(),
  category: categorySchema,
  status: statusSchema,
  title: z.string(),
  description: z.string(),
  evidence: z.array(evidenceSchema),
  explanation: z.string(),
  priority: prioritySchema,
  intent: intentSchema,
  question: z.string(),
  ...editable,
});
export type Requirement = z.infer<typeof requirementSchema>;
export const analysisSchema = z.object({
  id: z.string(),
  originalRequest: z.string(),
  projectTitle: z.string(),
  projectType: z.string(),
  summary: z.string(),
  requirements: z.array(requirementSchema),
  brief: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      value: z.string(),
      status: statusSchema,
      requirementIds: linked,
      ...editable,
    }),
  ),
  deliverables: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      checked: z.boolean(),
      requirementIds: linked,
      ...editable,
    }),
  ),
  questions: z.array(
    z.object({
      id: z.string(),
      question: z.string(),
      reason: z.string(),
      priority: prioritySchema,
      category: categorySchema,
      requirementIds: linked,
      ...editable,
    }),
  ),
  risks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      explanation: z.string(),
      severity: prioritySchema,
      requirementIds: linked,
    }),
  ),
  readiness: z.object({
    score: z.int().min(0).max(100),
    explanation: z.string(),
    assessedCategories: z.array(
      z.object({
        label: z.string(),
        weight: z.number().positive(),
        completion: z.number().min(0).max(1),
      }),
    ),
  }),
  analysisMode: z.enum(["ai", "rule-based"]),
  provider: z.enum(["gemini", "openai"]).nullable(),
  createdAt: z.iso.datetime(),
});
export type AnalysisResult = z.infer<typeof analysisSchema>;
export const healthSchema = z.object({
  status: z.literal("ok"),
  provider: z.enum(["openai", "gemini"]).nullable(),
  maxRequestLength: z.int(),
  fallbackEnabled: z.boolean(),
});
export type Health = z.infer<typeof healthSchema>;
