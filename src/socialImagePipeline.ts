import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { analyzePost, composePrompt, createConcepts, critiquePrompt } from "./agents/socialImageDesigner";
import { loadProjectEnv } from "./env";
import { createStore, ensureStore, writeJson, writeMarkdown } from "./store";
import { SocialImageAspect, SocialImageInput, SocialImageMode, SocialImagePlan, SocialImagePlatform } from "./types";
import { slugify, timestampId } from "./utils";

interface RunSocialImageOptions {
  text: string;
  platform?: SocialImagePlatform;
  aspect?: SocialImageAspect;
  generate?: boolean;
  model?: string;
  quality?: "low" | "medium" | "high";
  variants?: number;
  mode?: SocialImageMode;
  only?: string;
}

export async function runSocialImagePipeline(options: RunSocialImageOptions): Promise<SocialImagePlan> {
  await loadProjectEnv();
  const platform = options.platform || "instagram";
  const aspect = options.aspect || defaultAspect(platform);
  const mode = options.mode || "direction";
  const input: SocialImageInput = {
    text: options.text.trim(),
    platform,
    aspect,
    generate: Boolean(options.generate),
    model: options.model || process.env.SOCIAL_IMAGE_MODEL || "gpt-image-1.5",
    quality: options.quality || (mode === "direction" ? "low" : "high"),
    variants: mode === "direction" ? clampVariants(options.variants) : clampFinalVariants(options.variants),
    mode
  };

  if (!input.text) {
    throw new Error("이미지 콘셉트를 만들 글 본문이 필요하다.");
  }

  const store = createStore();
  await ensureStore(store);

  const id = `social_image_${timestampId()}`;
  const insight = analyzePost(input);
  const concepts = createConcepts(insight, input);
  const selectedConcepts = selectConcepts(concepts, input.variants, options.only);
  const selectedConcept = selectedConcepts[0] || concepts[0];
  const prompts = selectedConcepts.map((concept) => composePrompt(concept, insight, input));
  const prompt = prompts[0];
  const critique = critiquePrompt(prompt, selectedConcept);
  const dir = join(store.memoryDir, "social_images", id);
  const outputJsonPath = join(dir, "plan.json");
  const outputMarkdownPath = join(dir, "brief.md");

  const imagePaths: string[] = [];
  let outputImagePath: string | undefined;
  if (input.generate) {
    for (let index = 0; index < selectedConcepts.length; index += 1) {
      const concept = selectedConcepts[index];
      const conceptPrompt = prompts[index];
      const imagePath = join(dir, `${String(index + 1).padStart(2, "0")}-${slugify(concept.title)}.png`);
      await generateImage(input, conceptPrompt.prompt, imagePath);
      imagePaths.push(imagePath);
    }
    outputImagePath = imagePaths[0];
  }

  const plan: SocialImagePlan = {
    id,
    createdAt: new Date().toISOString(),
    input,
    insight,
    concepts,
    selectedConcept,
    prompt,
    prompts,
    critique,
    imagePaths,
    outputImagePath,
    outputMarkdownPath,
    outputJsonPath
  };

  await writeJson(outputJsonPath, plan);
  await writeMarkdown(outputMarkdownPath, renderSocialImageBrief(plan));
  return plan;
}

export async function readSocialImageText(path?: string, inlineText?: string): Promise<string> {
  if (path) {
    return readFile(path, "utf8");
  }
  return inlineText || "";
}

export function parseSocialImagePlatform(value?: string): SocialImagePlatform | undefined {
  if (value === "instagram" || value === "linkedin") return value;
  return undefined;
}

export function parseSocialImageAspect(value?: string): SocialImageAspect | undefined {
  if (value === "square" || value === "portrait" || value === "wide") return value;
  return undefined;
}

function defaultAspect(platform: SocialImagePlatform): SocialImageAspect {
  return platform === "linkedin" ? "wide" : "portrait";
}

function clampVariants(value?: number): number {
  if (!Number.isFinite(value)) return 4;
  return Math.max(1, Math.min(4, Math.floor(value || 4)));
}

function clampFinalVariants(value?: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(3, Math.floor(value || 1)));
}

function selectConcepts<T extends { id: string; title: string }>(concepts: T[], variants: number, only?: string): T[] {
  if (!only) {
    return concepts.slice(0, variants);
  }
  const normalized = only.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const matched = concepts.filter((concept) => {
    const id = concept.id.toLowerCase();
    const title = concept.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return id.includes(normalized) || title.includes(normalized);
  });
  return matched.length > 0 ? matched : concepts.slice(0, variants);
}

function renderSocialImageBrief(plan: SocialImagePlan): string {
  return [
    `# Social Image Brief: ${plan.selectedConcept.title}`,
    "",
    `작성 시각: ${plan.createdAt}`,
    `플랫폼: ${plan.input.platform}`,
    `비율: ${plan.input.aspect}`,
    `모드: ${plan.input.mode}`,
    `이미지 모델: ${plan.input.model}`,
    `품질: ${plan.input.quality}`,
    `시안 수: ${plan.input.variants}`,
    "",
    "## Insight",
    "",
    `- Subject: ${plan.insight.subject}`,
    `- Tension: ${plan.insight.tension}`,
    `- Audience: ${plan.insight.audience}`,
    `- Mood: ${plan.insight.mood}`,
    `- Keywords: ${plan.insight.keywords.join(", ")}`,
    "",
    "## Concepts",
    "",
    ...plan.concepts.flatMap((concept, index) => [
      `### ${index + 1}. ${concept.title}`,
      "",
      `- Metaphor: ${concept.metaphor}`,
      `- Composition: ${concept.composition}`,
      `- Palette: ${concept.palette.join(", ")}`,
      `- Texture: ${concept.texture.join(", ")}`,
      "",
      "Concept critique:",
      ...(concept.conceptCritique || ["- Not recorded."]).map((note) => `- ${note}`),
      ""
    ]),
    "## Prompts",
    "",
    ...plan.prompts.flatMap((prompt, index) => {
      const concept = plan.concepts.find((item) => item.id === prompt.conceptId);
      return [
        `### ${index + 1}. ${concept?.title || prompt.conceptId}`,
        "",
        "```text",
        prompt.prompt,
        "```",
        "",
        "Negative:",
        "",
        "```text",
        prompt.negativePrompt,
        "```",
        ""
      ];
    }),
    "",
    "## Critique",
    "",
    `Score: ${plan.critique.score}`,
    "",
    ...plan.critique.checks.map((check) => `- ${check}`),
    "",
    "## Regenerate If",
    "",
    ...plan.critique.regenerationTriggers.map((trigger) => `- ${trigger}`),
    "",
    plan.imagePaths.length > 0 ? ["이미지:", "", ...plan.imagePaths.map((path) => `- ${path}`)].join("\n") : "이미지: 생성 안 함. `--generate`를 붙이면 API로 생성한다.",
    ""
  ].join("\n");
}

async function generateImage(input: SocialImageInput, prompt: string, outputPath: string): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY가 없어 이미지를 생성할 수 없다. 키 없이 brief/plan만 만들려면 --generate를 빼고 실행해라.");
  }

  const response = await fetchImageWithRetry(apiKey, {
    model: input.model,
    prompt,
    size: imageSize(input),
    quality: input.quality,
    output_format: "png",
    n: 1
  });

  const data = (await response.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
  const item = data.data?.[0];
  if (!item?.b64_json) {
    throw new Error("이미지 응답에 b64_json이 없다. API 응답 형식이 바뀌었는지 확인해야 한다.");
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, base64ToBytes(item.b64_json));
}

async function fetchImageWithRetry(apiKey: string, body: Record<string, unknown>): Promise<Response> {
  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (response.ok) {
      return response;
    }

    lastError = await response.text();
    if (![408, 429, 500, 502, 503, 504].includes(response.status) || attempt === 3) {
      throw new Error(`OpenAI image generation failed (${response.status}): ${lastError}`);
    }

    await sleep(1500 * attempt);
  }

  throw new Error(`OpenAI image generation failed: ${lastError}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function imageSize(input: SocialImageInput): string {
  if (input.mode === "direction") return "1024x1024";
  if (input.aspect === "wide") return "1536x1024";
  if (input.aspect === "portrait") return "1024x1536";
  return "1024x1024";
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}
