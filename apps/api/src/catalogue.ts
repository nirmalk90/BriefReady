import { categoryNames, type Category, type Priority } from "../../../packages/shared/src/schema";

type Decision = { group: string; priority: Priority; question: string; reason: string };
const decision = (
  group: string,
  priority: Priority,
  question: string,
  reason: string,
): Decision => ({ group, priority, question, reason });
export const catalogue: Record<Category, Decision> = {
  scope: decision(
    "Scope",
    "high",
    "What do you want delivered at the end of this project?",
    "The final output determines what can be estimated.",
  ),
  objective: decision(
    "Scope",
    "high",
    "What outcome should this project achieve for you?",
    "A shared objective helps determine which work belongs in scope.",
  ),
  pages: decision(
    "Scope",
    "high",
    "How many pages are needed, and which pages should be included?",
    "Page names and count determine the amount of design and content work.",
  ),
  features: decision(
    "Functionality",
    "high",
    "Which actions must someone be able to complete in the first version?",
    "The required workflows shape the implementation estimate.",
  ),
  payments: decision(
    "Functionality",
    "high",
    "How should customers pay, and will you accept payment online?",
    "The payment decision changes the ordering workflow.",
  ),
  fulfilment: decision(
    "Functionality",
    "medium",
    "How should an order reach the customer: pickup, delivery, or both?",
    "Fulfilment affects the information needed at checkout.",
  ),
  timeline: decision(
    "Timeline",
    "high",
    "What exact date should we agree on for the final delivery?",
    "A delivery date is needed to plan the work.",
  ),
  budget: decision(
    "Budget",
    "high",
    "What budget or approved range should the estimate fit?",
    "An approved amount sets a realistic scope.",
  ),
  content: decision(
    "Responsibilities",
    "medium",
    "Which content and assets will you supply, and who will prepare the rest?",
    "Content ownership affects the schedule and handover.",
  ),
  team: decision(
    "Responsibilities",
    "medium",
    "Who will own implementation and final handover?",
    "Named responsibilities help the team coordinate delivery.",
  ),
  acceptance: decision(
    "Acceptance",
    "high",
    "What will you check before approving the finished work?",
    "Acceptance criteria give both sides an agreed finish line.",
  ),
  hosting: decision(
    "Technology",
    "medium",
    "Who will arrange the domain, hosting and deployment access?",
    "Access and ownership are needed before launch.",
  ),
  technology: decision(
    "Technology",
    "medium",
    "Which tools or existing systems must this work use?",
    "Compatibility can affect implementation choices.",
  ),
  platforms: decision(
    "Technology",
    "high",
    "Which platforms and devices must the first release support?",
    "Platform choices affect the build and test effort.",
  ),
  channels: decision(
    "Functionality",
    "high",
    "Which channels should the campaign cover?",
    "Channel selection determines the formats and publishing work.",
  ),
  data: decision(
    "Functionality",
    "high",
    "Which data sources and fields should the tool use?",
    "Data availability determines which workflows are feasible.",
  ),
  assets: decision(
    "Scope",
    "medium",
    "Which formats, sizes and final files should be delivered?",
    "File specifications determine the handover package.",
  ),
  design: decision(
    "Scope",
    "medium",
    "Which visual references or brand guidelines should guide the design?",
    "A reference makes a subjective style preference actionable.",
  ),
  performance: decision(
    "Functionality",
    "medium",
    "What measurable target should this quality requirement meet?",
    "A measurable target makes the requirement testable.",
  ),
  audience: decision(
    "Scope",
    "medium",
    "Who is the intended audience for this project?",
    "The audience informs content and design choices.",
  ),
  support: decision(
    "Responsibilities",
    "low",
    "What maintenance is needed after handover, and who owns it?",
    "Post-launch work needs a clear owner and boundary.",
  ),
};
export const weights: Record<string, number> = {
  Scope: 25,
  Functionality: 20,
  Timeline: 15,
  Responsibilities: 15,
  Acceptance: 10,
  Budget: 10,
  Technology: 5,
};
export const nameOf = (c: Category) => categoryNames[c];
export const projectProfiles = {
  commerce: { name: "E-commerce website", fields: ["pages", "features", "content", "hosting"] },
  website: { name: "Website", fields: ["pages", "features", "content", "hosting"] },
  mobile: { name: "Mobile application", fields: ["features", "platforms"] },
  marketing: { name: "Marketing campaign", fields: ["channels", "audience", "assets", "content"] },
  design: { name: "Design project", fields: ["assets", "design", "content"] },
  tool: { name: "Software platform", fields: ["features", "data"] },
  general: { name: "Project", fields: [] },
} satisfies Record<string, { name: string; fields: Category[] }>;
export type Profile = keyof typeof projectProfiles;
