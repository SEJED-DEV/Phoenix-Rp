export type ApplicationFieldType = "textarea" | "select";

export type ApplicationField = {
  key: string;
  labelEn: string;
  labelAr: string;
  type: ApplicationFieldType;
  required: boolean;
  placeholderEn?: string;
  placeholderAr?: string;
  options?: string[];
  points: number;
  rubricEn?: string;
  rubricAr?: string;
};

export type ApplicationForm = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  introEn: string;
  introAr: string;
  fields: ApplicationField[];
  active: boolean;
  allowedDiscordRoleIds: string[];
  excludedDiscordRoleIds: string[];
  requiredDiscordRoleIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type ApplicationSubmission = {
  id: string;
  formId: string;
  discordId: string;
  username: string;
  answers: Record<string, string>;
  scores: Record<string, number>;
  status: "pending" | "approved" | "denied" | "on_hold";
  totalScore: number | null;
  reviewerId: string | null;
  reviewerName: string | null;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

const RUBRIC = [
  "الاسم والعمر والمهنة واضحين ومناسبين",
  "طفولة مفهومة وخلفية واقعية",
  "علاقات عائلية واجتماعية منطقية",
  "حدث مؤثر يفسر تطور الشخصية",
  "سبب منطقي ومقنع للانتقال إلى المدينة",
  "وصف واضح ومناسب للشخصية",
  "شخصية متوازنة ولها نقاط قوة وضعف",
  "أهداف واضحة وقابلة للتحقيق داخل RP",
  "إجابة منطقية ومتوافقة مع Lore",
  "تفكير منطقي وقدرة على صناعة RP",
];

export const WHITELIST_FORM_SEED: Omit<ApplicationForm, "id" | "createdAt" | "updatedAt"> = {
  slug: "whitelist",
  title: "Character Application",
  subtitle: "Season III - Project Eclipse character application.",
  introEn: "Welcome to Tunisian Phoenix RP! Before joining Los Santos, we would like to know a little about your character. Answer the following questions honestly and creatively. Your character does not need to have a complicated past or a connection to the main storyline.",
  introAr: "مرحباً بك في Tunisian Phoenix RP! قبل دخولك إلى Los Santos، نود التعرف قليلاً على شخصيتك. أجب عن الأسئلة التالية بصدق وإبداع. ليس من الضروري أن تكون لشخصيتك قصة معقدة أو ارتباط بالقصة الرئيسية للسيرفر.",
  active: true,
  allowedDiscordRoleIds: [],
  excludedDiscordRoleIds: [],
  requiredDiscordRoleIds: [],
  fields: [
    { key: "fullNameAgeOccupation", labelEn: "01. What is your character's full name, age, and occupation?", labelAr: "ما الاسم الكامل لشخصيتك وعمرها ومهنتها؟", type: "textarea", required: true, placeholderEn: "Full name, age, and occupation...", points: 5, rubricAr: RUBRIC[0] },
    { key: "birthChildhood", labelEn: "02. Where was your character born, and how was their childhood?", labelAr: "أين وُلدت شخصيتك؟ وكيف كانت طفولتها؟", type: "textarea", required: true, placeholderEn: "Birthplace and childhood...", points: 10, rubricAr: RUBRIC[1] },
    { key: "familyRelationships", labelEn: "03. Tell us about your character's family and important relationships.", labelAr: "حدثنا عن عائلة شخصيتك وعلاقاتها بالأشخاص المهمين في حياتها.", type: "textarea", required: true, placeholderEn: "Family and important relationships...", points: 8, rubricAr: RUBRIC[2] },
    { key: "lifeEvent", labelEn: "04. What is one important event or challenge that changed your character's life?", labelAr: "ما أهم حدث أو تحدٍ مرّت به شخصيتك وغيّر حياتها؟", type: "textarea", required: true, placeholderEn: "An important event or challenge...", points: 12, rubricAr: RUBRIC[3] },
    { key: "beforeLosSantos", labelEn: "05. What was your character doing before arriving in Los Santos, and why did they move to the city?", labelAr: "ماذا كانت تفعل شخصيتك قبل وصولها إلى Los Santos؟ ولماذا قررت الانتقال إلى المدينة؟", type: "textarea", required: true, placeholderEn: "Before Los Santos and reason for moving...", points: 12, rubricAr: RUBRIC[4] },
    { key: "appearanceStyle", labelEn: "06. Describe your character's physical appearance and clothing style.", labelAr: "صف المظهر الجسدي لشخصيتك وأسلوب ملابسها.", type: "textarea", required: true, placeholderEn: "Physical appearance and clothing style...", points: 5, rubricAr: RUBRIC[5] },
    { key: "personality", labelEn: "07. How would you describe your character's personality, strengths, weaknesses, and fears?", labelAr: "كيف تصف شخصية الفرد ونقاط قوته وضعفه ومخاوفه؟", type: "textarea", required: true, placeholderEn: "Personality, strengths, weaknesses, and fears...", points: 12, rubricAr: RUBRIC[6] },
    { key: "goalsAmbitions", labelEn: "08. What are your character's main goals and ambitions in Los Santos?", labelAr: "ما أهم أهداف وطموحات شخصيتك في Los Santos؟", type: "textarea", required: true, placeholderEn: "Goals and ambitions in Los Santos...", points: 10, rubricAr: RUBRIC[7] },
    { key: "projectEclipse", labelEn: "09. Would you like your character to participate in the Season 3 storyline? If yes, how could your character naturally become involved?", labelAr: "هل ترغب في مشاركة شخصيتك في قصة الموسم الثالث؟ إذا كانت الإجابة نعم، كيف يمكن أن تدخل شخصيتك في الأحداث بطريقة طبيعية؟", type: "select", required: true, options: ["Yes — نعم", "Maybe — ربما", "No — لا، أفضل قصتي الخاصة"], points: 8, rubricAr: RUBRIC[8] },
    { key: "projectEclipseDetails", labelEn: "If yes/maybe, how could your character naturally become involved?", labelAr: "إذا كانت الإجابة نعم أو ربما، كيف يمكن أن تدخل شخصيتك في الأحداث بطريقة طبيعية؟", type: "textarea", required: false, placeholderEn: "Explain how your character could become involved (optional)...", points: 0 },
    { key: "rpScenario", labelEn: "10. Imagine your character discovers something strange or suspicious in Los Santos. How would they react, and what would they do?", labelAr: "تخيل أن شخصيتك اكتشفت شيئاً غريباً أو مشبوهاً في Los Santos. كيف ستتصرف؟ وماذا ستفعل؟", type: "textarea", required: true, placeholderEn: "Describe your character's reaction and actions...", points: 18, rubricAr: RUBRIC[9] },
    { key: "finalConfirmation", labelEn: "Final Confirmation", labelAr: "التأكيد النهائي", type: "select", required: true, options: ["I confirm / أؤكد"], points: 0, rubricEn: "I confirm that my character is fictional, original, and follows the server's roleplay rules and storyline.", rubricAr: "أؤكد أن شخصيتي خيالية ومن إبداعي، وأنني سألتزم بقوانين السيرفر والقصة الرئيسية." },
  ],
};

function asString(value: unknown, max = 500): string | null {
  if (typeof value !== "string") return null;
  return value.trim().slice(0, max);
}

export function displayFieldLabel(field: ApplicationField | undefined, key: string): string {
  if (field?.labelEn) return field.labelEn;
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim() || key;
}

export function calculateTotalScore(fields: ApplicationField[], scores: Record<string, unknown>): number {
  let total = 0;
  for (const field of fields) {
    const raw = scores[field.key];
    const n = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
    total += Math.min(Math.max(0, n), Math.max(0, field.points));
  }
  return Math.round(total * 100) / 100;
}

export function validateApplicationFields(value: unknown): { ok: true; fields: ApplicationField[] } | { ok: false; error: string } {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) return { ok: false, error: "invalid_fields" };
  const seen = new Set<string>();
  const fields: ApplicationField[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, error: "invalid_fields" };
    const row = item as Record<string, unknown>;
    const key = asString(row.key, 80);
    const labelEn = asString(row.labelEn, 500);
    const labelAr = asString(row.labelAr, 500);
    const type = row.type === "select" ? "select" : row.type === "textarea" ? "textarea" : null;
    const required = typeof row.required === "boolean" ? row.required : null;
    const points = typeof row.points === "number" && Number.isFinite(row.points) && row.points >= 0 ? Math.round(row.points * 100) / 100 : null;
    if (!key || !labelEn || !labelAr || !type || required === null || points === null || seen.has(key)) {
      return { ok: false, error: "invalid_fields" };
    }
    seen.add(key);
    const field: ApplicationField = { key, labelEn, labelAr, type, required, points };
    const placeholderEn = asString(row.placeholderEn, 500);
    const placeholderAr = asString(row.placeholderAr, 500);
    const rubricEn = asString(row.rubricEn, 500);
    const rubricAr = asString(row.rubricAr, 500);
    if (placeholderEn) field.placeholderEn = placeholderEn;
    if (placeholderAr) field.placeholderAr = placeholderAr;
    if (rubricEn) field.rubricEn = rubricEn;
    if (rubricAr) field.rubricAr = rubricAr;
    if (type === "select") {
      if (!Array.isArray(row.options) || row.options.length < 1 || row.options.length > 20) return { ok: false, error: "invalid_fields" };
      const options = row.options.map((o) => asString(o, 500)).filter((o): o is string => !!o);
      if (options.length !== row.options.length) return { ok: false, error: "invalid_fields" };
      field.options = options;
    }
    fields.push(field);
  }
  return { ok: true, fields };
}

export function validateApplicationAnswers(form: ApplicationForm, value: unknown): { ok: true; answers: Record<string, string> } | { ok: false; error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, error: "invalid_answers" };
  const raw = value as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const field of form.fields) {
    const v = raw[field.key];
    const answer = typeof v === "string" ? v.trim().slice(0, 5000) : "";
    if (field.required && !answer) return { ok: false, error: "invalid_answers" };
    if (answer && field.type === "select" && !(field.options ?? []).includes(answer)) return { ok: false, error: "invalid_answers" };
    if (answer) answers[field.key] = answer;
  }
  return { ok: true, answers };
}

export function validateReviewInput(form: ApplicationForm, value: unknown): { ok: true; status: "approved" | "denied" | "on_hold"; scores: Record<string, number>; reviewNote: string | null; totalScore: number } | { ok: false; error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, error: "invalid_review" };
  const raw = value as Record<string, unknown>;
  const status = raw.status === "approved" || raw.status === "denied" || raw.status === "on_hold" ? raw.status : null;
  if (!status) return { ok: false, error: "invalid_review" };
  const rawScores = raw.scores && typeof raw.scores === "object" && !Array.isArray(raw.scores) ? raw.scores as Record<string, unknown> : {};
  const scores: Record<string, number> = {};
  for (const field of form.fields) {
    const v = rawScores[field.key];
    const n = typeof v === "number" && Number.isFinite(v) ? v : 0;
    scores[field.key] = Math.min(Math.max(0, Math.round(n * 100) / 100), field.points);
  }
  const reviewNote = typeof raw.reviewNote === "string" ? raw.reviewNote.trim().slice(0, 2000) || null : null;
  return { ok: true, status, scores, reviewNote, totalScore: calculateTotalScore(form.fields, scores) };
}
