import type { Category, Intent } from "../../../packages/shared/src/schema";
import { clauses, instruction, type Draft } from "./evidence";
import type { Profile } from "./catalogue";

const scopeNoun =
  /\b(?:(?:bakery|portfolio|catalogue|catalog|e[- ]?commerce|business|restaurant|membership|event|fitness|mobile|college|inventory|marketing|social media|management|booking|reporting|internal|analytics|web|online|product|brand|landing|company)\s+){0,4}(?:website|web\s?site|site|storefront|store|shop|app(?:lication)?|platform|dashboard|tool|system|campaign|landing page|logo|poster|brochure|brand identity|illustration|flyer|newsletter)\b/gi;
const feature =
  /\b(?:online order(?:ing|s)?|order (?:online|enquir(?:y|ies))|contact form|booking form|registration form|menu page|product catalog(?:ue)?|inventory tracking|stock alerts?|low[- ]stock alerts?|customer log[- ]?in|user log[- ]?in|log[- ]?in|online payments?|card payments?|stripe(?: payments?)?|payments? (?:gateway|integration)|workout (?:logging|tracking)|(?:track|log) workouts?|step (?:counter|tracking)|event registration|qr(?:[- ]code)? check[- ]?in|ticket(?:ing| sales)|attendee (?:list|registration)|CSV export|export (?:to |as )?CSV|search (?:filters?|bar)|search|push notifications?|email reminders?|class schedule|sales reports?|weekly reports?|product (?:filters?|listings?)|user profiles?|order tracking|image gallery|photo gallery|newsletter signup|waitlist|shopping cart|payment on (?:pickup|delivery)|cash on delivery|bank transfer)\b/gi;
const pageCount =
  /\b(?:\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|single)[‑–-]?\s*pages?\b/gi;
const pageList =
  /\b(?:with|include|including|pages?\s*[:–-])\s+((?:[\p{L}][\p{L} &/-]{0,32},\s*){1,8}[\p{L}][\p{L} &/-]{0,52}?)(?=\s+pages?\b|$)/giu;
const money =
  /(?:₹|\$|€|£|\b(?:INR|USD|EUR|GBP|Rs\.?)\s*)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakh|lakhs|crores?|thousand|million)\b)?|\b\d[\d,]*(?:\.\d+)?\s*(?:rupees|dollars|euros|INR|USD|GBP|EUR)\b/gi;
const month =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const exactDate = new RegExp(
  "\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:st|nd|rd|th)?\\s+" +
    month +
    "\\s+\\d{4}|" +
    month +
    "\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4})\\b",
  "gi",
);
function calendarDate(value: string) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const normalized = value.replace(/(\d)(?:st|nd|rd|th)/gi, "$1").replace(",", "");
  const year = Number(iso?.[1] ?? normalized.match(/\b\d{4}\b/)?.[0]);
  const index = iso
    ? Number(iso[2]) - 1
    : ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(
        normalized.match(/[A-Za-z]{3}/)?.[0].toLowerCase() ?? "",
      );
  const day = Number(iso?.[3] ?? normalized.match(/\b\d{1,2}\b/)?.[0]);
  const date = new Date(Date.UTC(year, index, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === index && date.getUTCDate() === day
  );
}
const approximateTime =
  /\b(?:ASAP|quickly|soon|tomorrow|next (?:week|month|Friday|Monday)|as soon as possible|(?:in|within) (?:\d+|one|two|three|four|five|six) (?:days?|weeks?|months?))\b/gi;
const tech =
  /\b(?:React(?:\.js)?|Vue(?:\.js)?|Svelte|Next\.js|WordPress|Shopify|Django|Figma|PostgreSQL|Airtable|Flutter|Kotlin|Swift|TypeScript|Python|Webflow)\b/gi;
const requestCue =
  /\b(?:build|create|design|develop|deliver|make|produce|add|launch|redesign|organise|organize|need|want|looking for|must|should|include|use|provide|supply|deadline|budget|project|campaign|deliverables?|requirements?|acceptance|by\s+\d)\b/i;
const vague: [RegExp, Category][] = [
  [
    /\b(?:modern|professional|premium|clean|minimal(?:ist)?|similar to (?:another|a) (?:web)?site)\b/gi,
    "design",
  ],
  [/\b(?:simple|basic|standard features?|user[- ]friendly|intuitive)\b/gi, "features"],
  [/\b(?:fast|scalable|secure|responsive enough)\b/gi, "performance"],
  [
    /\b(?:reasonable|affordable|cheap|low[- ]cost|flexible budget|budget[- ]friendly)\b/gi,
    "budget",
  ],
];
const owner =
  /\b(?:I|we|client|our team|you|developer|agency|designer)(?:['’]ll| will| shall| can| must| to| supplies| provides)\s*(?:provide|supply|send|write|prepare|deliver|handle|manage|buy|purchase|host|deploy|supply)?\b/i;
const assets =
  /\b(?:content|text|copy|photograph\w*|photos?|images?|logo|assets?|product descriptions?|videos?|brand guidelines?)\b/i;
const hosting = /\b(?:hosting|domain|deploy(?:ment)?|host the site)\b/i;
const acceptance =
  /\b(?:acceptance (?:criteria|requires?)|(?:accept|approve|sign off)(?:\s+it)?\s+(?:when|once|if|after)|(?:is|considered) (?:done|complete) when|done means|success means)\b/i;

export function profileFor(text: string): Profile {
  if (
    /\b(?:e[- ]?commerce|online order|storefront|online (?:store|shop)|shopping cart)/i.test(text)
  )
    return "commerce";
  if (/\b(?:marketing|campaign|social media|social posts?|instagram posts?)\b/i.test(text))
    return "marketing";
  if (
    /\b(?:dashboard|inventory (?:management|system)|management (?:system|platform)|internal tool|event platform)\b/i.test(
      text,
    )
  )
    return "tool";
  if (/\b(?:mobile|iOS|Android|fitness app)\b/i.test(text)) return "mobile";
  if (/\b(?:web\s?site|site|web site|landing page|portfolio)\b/i.test(text)) return "website";
  if (/\b(?:logo|brand identity|poster|design|flyer|brochure|illustration)\b/i.test(text))
    return "design";
  return "general";
}

export function extractRules(source: string): {
  drafts: Draft[];
  profile: Profile;
  relevant: boolean;
} {
  const parts = clauses(source).filter((p) => !instruction.test(p.quote));
  const text = parts.map((p) => p.quote).join(" ");
  const relevant =
    requestCue.test(text) ||
    /^\s*(?:a |an )?(?:portfolio website|mobile app|landing page|website for|dashboard for)\b/i.test(
      text,
    );
  if (!relevant) return { drafts: [], profile: "general", relevant };
  const profile = profileFor(text);
  const drafts: Draft[] = [];
  for (const p of parts) {
    const s = p.quote;
    const firstDraft = drafts.length;
    function add(
      quote: string,
      category: Category,
      intent: Intent,
      status: Draft["status"] = "confirmed",
      title?: string,
    ) {
      const local = s.indexOf(quote);
      if (local >= 0 && quote.trim())
        drafts.push({ category, intent, status, title, quotes: [quote], start: p.start + local });
    }
    function scan(
      re: RegExp,
      category: Category,
      intent: Intent,
      status: Draft["status"] = "confirmed",
    ) {
      for (const m of s.matchAll(re)) add(m[0], category, intent, status);
    }
    // Extract the named output independently of adjectives such as "modern".
    if (requestCue.test(s) || p === parts[0]) {
      for (const m of s.matchAll(scopeNoun)) {
        if (
          /\b(?:already (?:have|own)|existing|current|previous|used to have|replacing)\s+(?:an? |the |our |my )?$/i.test(
            s.slice(0, m.index),
          )
        )
          continue;
        if (/^(?:logo|app|site)$/i.test(m[0]) && owner.test(s) && assets.test(s)) continue;
        if (
          /\b(?:menu|contact|home|about)\s*$/i.test(s.slice(0, m.index)) ||
          /\b(?:like|similar to|inspired by)\s+(?:a |the )?$/i.test(s.slice(0, m.index))
        )
          continue;
        const business = s
          .slice(m.index! + m[0].length)
          .match(
            /^\s+for (?:my|our|a|the|an) [\p{L}\w'-]+(?:\s+(?:business|bakery|studio|team|shop|club))?/iu,
          );
        add(m[0] + (business?.[0] ?? ""), "scope", "deliverable");
      }
    }
    for (const m of s.matchAll(feature)) {
      const category = /\b(?:payments?|stripe|cash on delivery|bank transfer)\b/i.test(m[0])
        ? "payments"
        : "features";
      add(m[0], category, "deliverable");
    }
    scan(pageCount, "pages", "constraint");
    if (/\bpages?\b/i.test(s))
      for (const m of s.matchAll(pageList)) add(m[1], "pages", "constraint");
    if (
      /\b(?:budget|cost|spend|allocated|afford|limit|cap|pay|quote|price|maximum)\b/i.test(s) &&
      [...s.matchAll(money)].length
    ) {
      const alternatives =
        [...s.matchAll(money)].length > 1 && /\b(?:or|versus|alternatively)\b/i.test(s);
      add(s, "budget", "constraint", alternatives ? "unclear" : "confirmed");
    }
    if (
      /\b(?:by|deliver|deadline|due|launch|live|finish|release|ready|complete|date|before|on)\b/i.test(
        s,
      )
    ) {
      for (const m of s.matchAll(exactDate))
        add(m[0], "timeline", "constraint", calendarDate(m[0]) ? "confirmed" : "unclear");
    }
    scan(approximateTime, "timeline", "constraint", "unclear");
    if (
      /\b(?:budget|deadline|timeline)\b/i.test(s) &&
      /\b(?:TBD|undecided|unknown|not (?:yet )?(?:set|decided|defined|approved)|no (?:fixed |approved )?(?:budget|deadline))\b/i.test(
        s,
      )
    )
      add(s, /\bbudget\b/i.test(s) ? "budget" : "timeline", "constraint", "unclear");
    if (
      /\b(?:use|using|built (?:in|with|on)|based on|must|stack|integrat\w*|prefer|only|with)\b/i.test(
        s,
      )
    )
      scan(tech, "technology", "constraint");
    if (owner.test(s) && assets.test(s))
      add(
        s,
        /^(?:you|the developer|the agency|the designer)\b/i.test(s) ? "team" : "content",
        "dependency",
      );
    if (
      hosting.test(s) &&
      (owner.test(s) || /\b(?:hosted on|deploy (?:on|to)|already (?:have|own))\b/i.test(s))
    )
      add(s, "hosting", "dependency");
    if (acceptance.test(s)) add(s, "acceptance", "constraint");
    if (
      /\b(?:target audience|intended for|audience is|aimed at|for (?:students|runners|coaches|employees|teachers|customers|beginners))\b/i.test(
        s,
      )
    )
      add(s, "audience", "constraint");
    if (/\b(?:the goal is|our objective is|so (?:that )?(?:customers|users|we) can)\b/i.test(s))
      add(s, "objective", "constraint");
    scan(/\b(?:iOS|Android|iPhone|iPad)\b/g, "platforms", "constraint");
    if (profile === "marketing")
      scan(
        /\b(?:Instagram|LinkedIn|YouTube|TikTok|Facebook|Pinterest)\b/gi,
        "channels",
        "constraint",
      );
    if (profile === "marketing" || profile === "design")
      scan(
        /\b(?:\d+|one|two|three|four|five|six|ten|twelve)\s+(?:\w+\s+){0,2}(?:posts?|reels?|stories|flyers?|banners?|concepts?|posters?|illustrations?|newsletters?)\b/gi,
        "assets",
        "deliverable",
      );
    if (
      profile === "tool" &&
      /\b(?:from (?:a |our |an )?(?:CSV|Excel|spreadsheet|database)|data (?:comes|source)|import (?:a |from )?(?:CSV|Excel))\b/i.test(
        s,
      )
    )
      add(s, "data", "constraint");
    if (
      /\b(?:delivery|pickup|pick[- ]up|collect in store)\b/i.test(s) &&
      profile === "commerce" &&
      !/\b(?:final delivery|delivery date|deadline)\b/i.test(s)
    )
      add(s, "fulfilment", "constraint");
    for (const [pattern, category] of vague) {
      if (
        category === "design" &&
        /\b(?:means|defined as|specifically|using our .*guide|follow our .*guide)\b/i.test(s)
      ) {
        add(s, "design", "constraint");
        continue;
      }
      if (category === "budget" && [...s.matchAll(money)].length) continue;
      if (category === "performance" && /\b(?:under|within|less than|at most)\s+\d/i.test(s)) {
        add(s, "performance", "constraint");
        continue;
      }
      scan(pattern, category, "constraint", "unclear");
    }
    // Unfamiliar deliverables can still be quoted directly from an explicit instruction.
    const directive =
      /^(?:please\s+)?(build|create|develop|design|produce|add|include|implement|enable|support)\s+(.+)$/i.exec(
        s,
      );
    const local = drafts.slice(firstDraft);
    if (directive && !local.some((d) => d.intent === "deliverable") && !owner.test(s)) {
      const category = /^(?:add|include|implement|enable|support)$/i.test(directive[1])
        ? "features"
        : "scope";
      const ambiguous =
        local.some((d) => d.status === "unclear") ||
        /\b(?:something|anything|whatever|stuff|etc)\b/i.test(directive[2]);
      add(s, category, "deliverable", ambiguous ? "unclear" : "confirmed");
    }
  }
  return { drafts, profile, relevant };
}
