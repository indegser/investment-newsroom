import {
  SocialImageAspect,
  SocialImageConcept,
  SocialImageCritique,
  SocialImageInput,
  SocialImageInsight,
  SocialImagePrompt
} from "../types";
import { stableId, unique } from "../utils";

const forbidden = [
  "no text",
  "no letters",
  "no headline",
  "no logo",
  "no watermark",
  "not a stock photo",
  "no smiling office workers",
  "no corporate handshake",
  "no glossy 3d render",
  "no generic laptop scene",
  "no cinematic fantasy",
  "no dystopian scene",
  "no apocalyptic mood",
  "no disaster imagery",
  "no smoky dark atmosphere",
  "no dense machinery",
  "no crowded composition",
  "no horror mood",
  "no aggressive red warning graphics",
  "no plain white empty background",
  "no sterile product mockup background"
];

const genericConceptAvoid = [
  "paperwork-only composition",
  "generic financial desk",
  "vague arrow metaphor",
  "abstract warning symbol only",
  "industry cliché without concrete objects",
  "topic-agnostic investing thumbnail"
];

const audienceByPlatform: Record<SocialImageInput["platform"], string> = {
  linkedin: "operators, investors, founders, and strategy-minded professionals",
  instagram: "fast-scrolling social readers who need one strong visual hook"
};

const priorityLinePattern = /(핵심|가설|해석|중요|반론|요약|주요|변화 신호|관찰된 주요 테마|claim|because|means|shift|risk|bottleneck|policy|budget|supply)/i;

const subjectPatterns = [
  /데일리 브리프:\s*[^-\n]+-\s*([^\n]+)/i,
  /수동 리서치:\s*([^\n]+)/i,
  /핵심 판단은\s*\*\*([^*]+)\*\*/i,
  /변화 신호는\s*\*\*([^*]+)\*\*/i,
  /관찰된 주요 테마는\s*([^.\n]+?)(?:이다|다|\.|\n)/i,
  /###\s*([^\n]+)/i
];

const genericKoreanSubjectNoise = new Set([
  "가장",
  "중요한",
  "변화",
  "신호는",
  "에서",
  "확인되며",
  "단일",
  "사건보다",
  "같은",
  "방향의",
  "반복되는지가",
  "오늘",
  "요약",
  "테마"
]);

const moodRules = [
  { pattern: /(risk|bubble|crisis|위기|버블|리스크|붕괴|압박|불안)/i, value: "calmly skeptical, restrained, analytical" },
  { pattern: /(technology|data|기술|데이터|인프라|컴퓨팅|computing|infrastructure)/i, value: "intellectual, modern, clear, quietly technological" }
];

const tensionRules = [
  { pattern: /(risk|위험|리스크|불안|pressure|압박)/i, value: "ambition under pressure from hidden risks" },
  { pattern: /(bubble|버블|overvalu|과열)/i, value: "market excitement colliding with valuation risk" },
  { pattern: /(monopoly|독점|control|통제|power|권력)/i, value: "concentrated power reshaping incentives" },
  { pattern: /(cost|비용|capex|투자|money|돈|예산|자본)/i, value: "large capital spending chasing uncertain returns" }
];

const aspectComposition: Record<SocialImageAspect, string> = {
  wide: "wide horizontal frame with the main subject on the right or center-right",
  portrait: "tall portrait crop with strong vertical drama",
  square: "square crop with a bold central read at mobile size"
};

const aspectSize: Record<SocialImageAspect, string> = {
  wide: "1536x1024",
  portrait: "1024x1536",
  square: "1024x1024"
};

export function analyzePost(input: SocialImageInput): SocialImageInsight {
  const text = normalizePostText(input.text);
  const keywords = extractKeywords(text);
  const subject = inferSubject(text, keywords);
  const tension = inferTension(text);
  const audience = audienceByPlatform[input.platform];
  const mood = inferMood(text);

  return { subject, tension, audience, mood, keywords };
}

export function createConcepts(insight: SocialImageInsight, input: SocialImageInput): SocialImageConcept[] {
  const baseAvoid = [...forbidden, "literal article screenshot", "photorealistic portrait", "overly detailed background", "busy infographic"];
  const subject = insight.subject;
  const objects = inferObjectSet(subject, insight.keywords);

  return styleLenses.map((lens) => {
    const concept = {
      id: `metaphor_${stableId(`${subject}|${lens.id}`)}`,
      title: lens.title,
      metaphor: lens.metaphor(subject, objects),
      composition: platformComposition(input.aspect, lens.composition(objects)),
      palette: lens.palette,
      texture: lens.texture,
      avoid: [...baseAvoid, ...genericConceptAvoid, ...lens.avoid]
    };

    return {
      ...concept,
      conceptCritique: critiqueConcept(concept, subject, objects)
    };
  });
}

export function composePrompt(concept: SocialImageConcept, insight: SocialImageInsight, input: SocialImageInput): SocialImagePrompt {
  const size = imageSize(input);
  const modeDirection =
    input.mode === "direction"
      ? [
          "Create a single square 2x2 contact sheet for art direction selection.",
          "The image must contain four distinct rough visual directions in four quadrants, separated only by clean white gutters.",
          "Each quadrant should be a meaningfully different composition of the same editorial concept, suitable to later develop into a final social image.",
          "Vary camera distance, crop, object scale, background color, and layout rhythm across the four quadrants.",
          "Do not solve every quadrant by repeating the same subject matter; vary the visual argument and style.",
          "Keep every quadrant grounded and readable: use recognizable real-world objects, one main object group, one optional supporting object, lots of quiet negative space.",
          "Do not include captions, labels, numbers, letters, panel names, or any typography in the grid."
        ]
      : [
          "Create one polished final editorial image for a social media post.",
          "Leave usable negative space for typography that will be added later."
        ];
  const prompt = [
    ...modeDirection,
    "Editorial magazine illustration for a business and technology article.",
    "Conceptual photo collage, not a literal photo.",
    `Subject: ${insight.subject}.`,
    `Core tension: ${insight.tension}.`,
    `Visual metaphor: ${concept.metaphor}.`,
    `Composition: ${concept.composition}.`,
    `Mood: ${insight.mood}.`,
    `Palette: ${concept.palette.join(", ")}.`,
    `Texture: ${concept.texture.join(", ")}.`,
    "Brand tone: thoughtful, editorial, premium, calm, restrained symbolism, not sensational.",
    "Do not default to a plain white background. Use olive as the primary color system, supported by sage, moss, warm ivory, charcoal, aged newsprint gray, subtle paper texture, and restrained burgundy or wine accents.",
    "Use moderate contrast, clean hierarchy, grounded real-world objects, sparse collage, minimal objects, and a clear area for later typography.",
    `This concept's style lane is: ${concept.title}. Keep it visually distinct from the other lanes.`,
    "The concept must use a distinct visual argument and a distinct style system, not just the same literal subject matter rearranged.",
    "The concept should be understandable at a glance without becoming a literal stock photo.",
    "The reference feeling is modern editorial illustration for technology and investing, not dystopian sci-fi and not a busy news disaster collage.",
    "The image itself must contain no written text, no labels, no UI, no numbers, no headline."
  ].join(" ");

  return {
    conceptId: concept.id,
    prompt,
    negativePrompt: concept.avoid.join(", "),
    size
  };
}

export function critiquePrompt(prompt: SocialImagePrompt, concept: SocialImageConcept): SocialImageCritique {
  const checks = [
    "Text-free image: prompt explicitly bans generated letters, headlines, labels, logos, and watermarks.",
    "Editorial tone: prompt asks for conceptual magazine illustration and photo collage rather than stock photography.",
    "Brand tone: prompt asks for calm, premium, bright-paper editorial direction instead of dystopian drama.",
    "Metaphor clarity: one dominant symbolic object or sparse system is specified.",
    "Post-production fit: composition reserves negative space for later typography."
  ];
  const regenerationTriggers = [
    "Any visible letters, numbers, logos, charts with readable labels, or watermark-like artifacts.",
    "A generic office, handshake, laptop, conference room, or smiling corporate stock scene.",
    "A clean glossy 3D render without print grain, halftone, collage, or analog texture.",
    "A dystopian, smoky, disaster-like, horror, cyberpunk, or apocalyptic atmosphere.",
    "Too many machines, cables, buildings, graphs, or tiny details competing for attention.",
    `The visual metaphor is not recognizable as: ${concept.metaphor}.`
  ];
  const score = prompt.prompt.includes("no written text") && prompt.negativePrompt.includes("not a stock photo") ? 92 : 78;
  return { score, checks, regenerationTriggers };
}

function critiqueConcept(
  concept: Pick<SocialImageConcept, "title" | "metaphor" | "composition" | "palette" | "avoid">,
  subject: string,
  objects: ObjectSet
): string[] {
  const objectTerms = [...objects.primary, ...objects.secondary, ...objects.market, ...objects.abstract]
    .flatMap((item) => item.toLowerCase().split(/[^a-z0-9]+/))
    .filter((token) => token.length > 3);
  const conceptText = `${concept.title} ${concept.metaphor} ${concept.composition}`.toLowerCase();
  const objectHits = objectTerms.filter((term) => conceptText.includes(term));
  const avoidText = concept.avoid.join(" ").toLowerCase();
  const paletteText = concept.palette.join(" ").toLowerCase();
  const compositionText = concept.composition.toLowerCase();

  return [
    critiqueLine(
      objectHits.length >= 2,
      "Pass 1 relevance: uses multiple concrete objects tied to the article instead of a generic investing metaphor.",
      `Revise relevance: add more article-specific physical objects for ${subject}.`
    ),
    critiqueLine(
      /generic financial desk|paperwork-only|generic laptop|stock photo/.test(avoidText),
      "Pass 2 failure modes: explicitly blocks the most likely weak generic outputs for this lane.",
      "Revise failure modes: add lane-specific avoid terms for generic or weak outputs."
    ),
    critiqueLine(
      /olive|sage|moss/.test(paletteText) && /burgundy|wine/.test(paletteText),
      "Pass 3 brand fit: keeps olive primary with restrained burgundy/wine accent.",
      "Revise brand fit: strengthen olive primary and keep burgundy/wine secondary."
    ),
    critiqueLine(
      /one |dominant|compressed|close|bold|scale|asymmetry/.test(compositionText),
      "Pass 4 mobile read: has a dominant composition that should read at social size.",
      "Revise mobile read: specify one dominant object group and simpler silhouette."
    )
  ];
}

function extractKeywords(text: string): string[] {
  const stopwords = new Set([
    "그리고",
    "하지만",
    "있는",
    "없는",
    "한다",
    "하는",
    "오늘",
    "오늘의",
    "작성",
    "시각",
    "관련",
    "뉴스는",
    "주요",
    "테마",
    "요약",
    "확인",
    "근거",
    "이번",
    "the",
    "and",
    "for",
    "with",
    "that",
    "this",
    "from"
  ]);
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9가-힣]+/)
    .filter((token) => token.length >= 2 && !/^\d+$/.test(token) && !stopwords.has(token));
  return unique(tokens).slice(0, 12);
}

function extractFirstMatch(text: string, patterns: RegExp[]): string | undefined {
  return patterns
    .map((pattern) => text.match(pattern)?.[1]?.trim())
    .find((match): match is string => Boolean(match));
}

function findRuleValue<T>(text: string, rules: Array<{ pattern: RegExp; value: T }>, fallback: T): T {
  return rules.find((rule) => rule.pattern.test(text))?.value || fallback;
}

function critiqueLine(condition: boolean, pass: string, revise: string): string {
  return condition ? pass : revise;
}

function inferMood(text: string): string {
  return findRuleValue(text, moodRules, "serious, analytical, editorial, composed");
}

function splitTerms(text: string): string[] {
  return unique(
    text
      .toLowerCase()
      .split(/[^a-z0-9가-힣]+/)
      .filter((term) => term.length >= 2 && !/^\d+$/.test(term))
  );
}

function fillSlots(values: string[], fallback: string[]): string[] {
  return [...values, ...fallback].slice(0, 3);
}

function normalizePostText(text: string): string {
  const lines = text
    .replace(/\[[^\]]+\]\([^)]+\)/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*#>\s]+/, "").trim())
    .filter((line) => line && !/^작성 시각|^## 각주|^\[\d+\]:/.test(line));

  const priority = lines.filter((line) => priorityLinePattern.test(line));
  return (priority.length > 0 ? priority : lines).slice(0, 12).join(" ");
}

function inferSubject(text: string, keywords: string[]): string {
  return (
    extractFirstMatch(text, subjectPatterns) ||
    keywords.filter((keyword) => !genericKoreanSubjectNoise.has(keyword)).slice(0, 5).join(", ") ||
    "business strategy and market change"
  );
}

interface ObjectSet {
  primary: string[];
  secondary: string[];
  market: string[];
  abstract: string[];
}

interface StyleLens {
  id: string;
  title: string;
  metaphor: (subject: string, objects: ObjectSet) => string;
  composition: (objects: ObjectSet) => string;
  palette: string[];
  texture: string[];
  avoid: string[];
}

const styleLenses: StyleLens[] = [
  {
    id: "newsprint-evidence",
    title: "Newsprint Evidence",
    metaphor: (_subject, objects) =>
      `a concrete editorial evidence collage built from ${listObjects(objects.primary)} and one supporting object from ${listObjects(objects.secondary)}`,
    composition: () => "close-cropped documentary still life, tactile real-world fragments, strong asymmetry, magazine evidence board feel",
    palette: ["olive primary", "aged newsprint gray", "charcoal", "warm ivory", "restrained wine accent"],
    texture: ["newspaper grain", "soft halftone", "photo cutout edges"],
    avoid: ["flat icon-only poster", "abstract symbols only"]
  },
  {
    id: "financial-desk",
    title: "Infrastructure Bottleneck Still Life",
    metaphor: (_subject, objects) =>
      `a physical bottleneck still life where ${listObjects(objects.primary)} press against ${listObjects(objects.secondary)} to show capacity limits, waiting queues, and constrained growth`,
    composition: () => "close top-down still life, one compressed object cluster, visible tension between cable, pipe, metal, paper, and grid fragments, calm empty area for later typography",
    palette: ["olive field", "moss shadow", "warm ivory", "soft graphite", "small burgundy constraint marker"],
    texture: ["brushed metal", "rubber cable", "aged paper", "light xerox grain", "clean magazine clipping edges"],
    avoid: ["generic financial desk", "paperwork-only composition", "battlefield scene", "factory scene", "landscape horizon"]
  },
  {
    id: "human-scale",
    title: "Human Scale Surrealism",
    metaphor: (_subject, objects) =>
      `a restrained human-scale metaphor where one cropped hand or sleeve interacts with an oversized ${objects.primary[0]} beside a tiny ${objects.secondary[0]}`,
    composition: () => "one human gesture crop, surreal scale contrast, minimal props, strong cover-like silhouette, no full face",
    palette: ["sage olive background", "warm paper", "charcoal", "restrained wine accent"],
    texture: ["soft photo cutout", "subtle screenprint", "paper grain"],
    avoid: ["full face portrait", "celebrity likeness", "crowded scene"]
  },
  {
    id: "graphic-system",
    title: "Graphic System Poster",
    metaphor: (_subject, objects) =>
      `a mostly graphic poster translating ${listObjects([...objects.primary.slice(0, 1), ...objects.abstract.slice(0, 2)])} into three simplified shapes with one dominant relationship`,
    composition: () => "bold abstracted poster layout, large colored field, sparse silhouettes, strong geometry, closest to modern magazine explainer art",
    palette: ["deep olive background", "ink black", "aged paper", "muted burgundy accent"],
    texture: ["risograph grain", "subtle halftone", "flat cutout edges"],
    avoid: ["photorealistic still life", "busy infographic", "readable UI"]
  }
];

function inferObjectSet(subject: string, keywords: string[]): ObjectSet {
  const keywordContext = unique([...splitTerms(subject), ...keywords])
    .filter((term) => !genericKoreanSubjectNoise.has(term))
    .slice(0, 6)
    .join(", ");

  return {
    primary: [
      `one tangible artifact that represents ${subject}`,
      `one technical component implied by the article keywords: ${keywordContext}`,
      "one physical evidence fragment from the reported theme"
    ],
    secondary: [
      "one constraint marker showing uncertainty, delay, or technical threshold",
      "one supporting infrastructure object implied by the article",
      "one verification artifact such as a notebook, blank report, timeline card, or lab record"
    ],
    market: [
      "capital allocation papers",
      "project timeline blocks",
      "blank contract or option ticket"
    ],
    abstract: ["strategic shift", "constraint", "option value"]
  };
}

function listObjects(objects: string[]): string {
  return objects.slice(0, 3).join(", ");
}

function inferTension(text: string): string {
  return findRuleValue(text, tensionRules, "structural change creating winners, losers, and strategic uncertainty");
}

function platformComposition(aspect: SocialImageAspect, base: string): string {
  return `${base}; ${aspectComposition[aspect] || aspectComposition.square}`;
}

function imageSize(input: SocialImageInput): string {
  return input.mode === "direction" ? "1024x1024" : aspectSize[input.aspect];
}
