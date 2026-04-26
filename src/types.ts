export type SocialImagePlatform = "instagram" | "linkedin";
export type SocialImageAspect = "square" | "portrait" | "wide";
export type SocialImageMode = "direction" | "final";

export interface SocialImageInput {
  text: string;
  platform: SocialImagePlatform;
  aspect: SocialImageAspect;
  generate: boolean;
  model: string;
  quality: "low" | "medium" | "high";
  variants: number;
  mode: SocialImageMode;
}

export interface SocialImageInsight {
  subject: string;
  tension: string;
  audience: string;
  mood: string;
  keywords: string[];
}

export interface SocialImageConcept {
  id: string;
  title: string;
  metaphor: string;
  composition: string;
  palette: string[];
  texture: string[];
  avoid: string[];
  conceptCritique?: string[];
}

export interface SocialImagePrompt {
  conceptId: string;
  prompt: string;
  negativePrompt: string;
  size: string;
}

export interface SocialImageCritique {
  score: number;
  checks: string[];
  regenerationTriggers: string[];
}

export interface SocialImagePlan {
  id: string;
  createdAt: string;
  input: SocialImageInput;
  insight: SocialImageInsight;
  concepts: SocialImageConcept[];
  selectedConcept: SocialImageConcept;
  prompt: SocialImagePrompt;
  prompts: SocialImagePrompt[];
  critique: SocialImageCritique;
  imagePaths: string[];
  outputImagePath?: string;
  outputMarkdownPath: string;
  outputJsonPath: string;
}
