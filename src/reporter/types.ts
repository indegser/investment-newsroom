export type ReporterSourceType = "rss" | "substack";

export interface ReporterSourceConfig {
  id: string;
  name: string;
  type: ReporterSourceType;
  url: string;
}

export interface ReporterTopicConfig {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  sources: ReporterSourceConfig[];
}

export interface ReporterSettings {
  maxItemsPerSource: number;
  minRelevanceScore: number;
  digestLimit: number;
}

export interface ReporterConfig {
  topics: ReporterTopicConfig[];
  settings: ReporterSettings;
}

export interface ReporterArticle {
  id: string;
  topicId: string;
  sourceId: string;
  sourceName: string;
  sourceType: ReporterSourceType;
  title: string;
  url: string;
  guid: string;
  publishedAt?: string;
  summary: string;
  contentPreview: string;
}

export interface ArticleScore {
  relevanceScore: number;
  importanceScore: number;
  rationale: string;
  keyPoints: string[];
}

export type InvestmentDirection = "up" | "down" | "mixed" | "unclear";

export interface InvestmentSignal {
  asset: string;
  assetType: "stock" | "etf" | "crypto" | "gold" | "commodity" | "rates" | "fx" | "credit" | "other";
  direction: InvestmentDirection;
  confidence: number;
  horizon: string;
  mechanism: string;
  evidence: string;
  proxyQuality: string;
  risks: string[];
  monitoringMetrics: string[];
}

export interface ProcessedArticle extends ReporterArticle {
  relevanceScore: number;
  importanceScore: number;
  rationale: string;
  keyPoints: string[];
  koreanTitle?: string;
  koreanSummary?: string;
  signals?: InvestmentSignal[];
}

export interface ReporterRunOptions {
  configPath: string;
  dbPath: string;
  topicId?: string;
  mockOpenAi: boolean;
  maxItemsPerSource?: number;
  minRelevanceScore?: number;
}

export interface ReporterRunResult {
  fetchedCount: number;
  newCount: number;
  scoredCount: number;
  importantCount: number;
  importantArticles: ProcessedArticle[];
  sourceErrors: string[];
}
