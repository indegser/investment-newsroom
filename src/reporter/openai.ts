import {
  ArticleScore,
  InvestmentDirection,
  InvestmentSignal,
  ProcessedArticle,
  ReporterArticle,
  ReporterTopicConfig
} from "./types";

interface OpenAiResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

export async function scoreArticleWithOpenAi(
  topic: ReporterTopicConfig,
  article: ReporterArticle,
  mockOpenAi: boolean
): Promise<ArticleScore> {
  if (mockOpenAi) {
    return mockScore(topic, article);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required unless --mock-openai is used.");
  }

  const result = await callOpenAiJson(apiKey, [
    "You score articles for an investment research reporter.",
    "Return strict JSON with relevanceScore, importanceScore, rationale, and keyPoints.",
    "Scores are integers from 0 to 10.",
    `Topic: ${topic.name}`,
    `Topic description: ${topic.description}`,
    `Topic keywords: ${topic.keywords.join(", ")}`,
    `Article title: ${article.title}`,
    `Article source: ${article.sourceName}`,
    `Article summary: ${article.summary}`,
    `Article text preview: ${article.contentPreview.slice(0, 3500)}`
  ].join("\n"));

  return normalizeScore(result);
}

export async function translateArticleWithOpenAi(
  article: ProcessedArticle,
  mockOpenAi: boolean
): Promise<Pick<ProcessedArticle, "koreanTitle" | "koreanSummary">> {
  if (mockOpenAi) {
    return {
      koreanTitle: `[번역 대기] ${article.title}`,
      koreanSummary: `${article.summary || article.rationale}`.slice(0, 500)
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required unless --mock-openai is used.");
  }

  const result = await callOpenAiJson(apiKey, [
    "Translate and summarize this important article in Korean for an investment newsroom memo.",
    "Return strict JSON with koreanTitle and koreanSummary.",
    "The Korean summary should be 2-4 concise sentences and preserve source-backed facts.",
    `Title: ${article.title}`,
    `Summary: ${article.summary}`,
    `Key points: ${article.keyPoints.join("; ")}`,
    `Rationale: ${article.rationale}`,
    `Text preview: ${article.contentPreview.slice(0, 3500)}`
  ].join("\n"));

  return {
    koreanTitle: stringValue(result.koreanTitle, article.title),
    koreanSummary: stringValue(result.koreanSummary, article.summary || article.rationale)
  };
}

export async function analyzeSignalsWithOpenAi(
  article: ProcessedArticle,
  mockOpenAi: boolean
): Promise<InvestmentSignal[]> {
  if (mockOpenAi) {
    return mockSignals(article);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required unless --mock-openai is used.");
  }

  const result = await callOpenAiJson(apiKey, [
    "You are an investment signal analyst.",
    "Map this translated/source-backed article into directional research signals.",
    "Return strict JSON with a field named signals.",
    "signals must be an array. Each signal must include asset, assetType, direction, confidence, horizon, mechanism, evidence, proxyQuality, risks, monitoringMetrics.",
    "assetType must be one of stock, etf, crypto, gold, commodity, rates, fx, credit, other.",
    "direction must be one of up, down, mixed, unclear.",
    "confidence is an integer 0-10.",
    "Do not invent tickers. Use asset groups if a specific ticker is not source-supported.",
    "These are research signals, not buy/sell instructions.",
    `Title: ${article.title}`,
    `Korean title: ${article.koreanTitle || ""}`,
    `Source: ${article.sourceName}`,
    `URL: ${article.url}`,
    `Summary: ${article.summary}`,
    `Korean summary: ${article.koreanSummary || ""}`,
    `Key points: ${article.keyPoints.join("; ")}`,
    `Rationale: ${article.rationale}`,
    `Text preview: ${article.contentPreview.slice(0, 3000)}`
  ].join("\n"));

  return normalizeSignals(result.signals).slice(0, 5);
}

export async function writeOnePagerWithOpenAi(
  articles: ProcessedArticle[],
  mockOpenAi: boolean,
  format: "one-pager" | "six-pager" = "one-pager"
): Promise<string> {
  if (mockOpenAi) {
    return formatMockOnePager(articles, format);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required unless --mock-openai is used.");
  }

  const result = await callOpenAiJson(apiKey, [
    "You are a senior editor and Jeff Bezos-style memo writer.",
    `Write a concise Korean ${format} for busy investment readers.`,
    "Return strict JSON with a single field markdown.",
    format === "six-pager"
      ? "The memo must include: executive summary, situation narrative, evidence and signal analysis, asset implications, scenario map, risks/disconfirming evidence, monitoring plan, source footnotes."
      : "The memo must include: headline judgment, top signals, asset watchlist, key evidence, risks/disconfirming evidence, next monitoring checks.",
    "Do not present this as personalized financial advice.",
    "Use compact Korean. Preserve source links.",
    JSON.stringify(
      articles.map((article) => ({
        title: article.title,
        koreanTitle: article.koreanTitle,
        sourceName: article.sourceName,
        url: article.url,
        koreanSummary: article.koreanSummary,
        relevanceScore: article.relevanceScore,
        importanceScore: article.importanceScore,
        signals: article.signals || []
      })),
      null,
      2
    )
  ].join("\n"));

  return stringValue(result.markdown, formatMockOnePager(articles, format));
}

export async function callOpenAiJson(apiKey: string, prompt: string): Promise<Record<string, unknown>> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.REPORTER_OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed: HTTP ${response.status} ${await response.text()}`);
  }

  const payload = (await response.json()) as OpenAiResponse;
  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI response did not include message content.");
  }
  return JSON.parse(content) as Record<string, unknown>;
}

function normalizeScore(value: Record<string, unknown>): ArticleScore {
  return {
    relevanceScore: clampScore(numberValue(value.relevanceScore, 0)),
    importanceScore: clampScore(numberValue(value.importanceScore, 0)),
    rationale: stringValue(value.rationale, "No rationale returned."),
    keyPoints: arrayValue(value.keyPoints).slice(0, 5)
  };
}

function normalizeSignals(value: unknown): InvestmentSignal[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const record = isRecord(item) ? item : {};
    return {
      asset: stringValue(record.asset, "Unspecified asset group"),
      assetType: normalizeAssetType(record.assetType),
      direction: normalizeDirection(record.direction),
      confidence: clampScore(numberValue(record.confidence, 0)),
      horizon: stringValue(record.horizon, "unclear"),
      mechanism: stringValue(record.mechanism, "Mechanism unclear."),
      evidence: stringValue(record.evidence, "Evidence not specified."),
      proxyQuality: stringValue(record.proxyQuality, "Proxy quality unclear."),
      risks: arrayValue(record.risks).slice(0, 4),
      monitoringMetrics: arrayValue(record.monitoringMetrics).slice(0, 5)
    };
  });
}

function mockScore(topic: ReporterTopicConfig, article: ReporterArticle): ArticleScore {
  const text = `${article.title} ${article.summary} ${article.contentPreview}`.toLowerCase();
  const matches = topic.keywords.filter((keyword) => matchesKeyword(text, keyword.toLowerCase()));
  const relevanceScore = Math.min(10, 4 + matches.length * 2);
  return {
    relevanceScore,
    importanceScore: Math.min(10, relevanceScore + (article.sourceType === "substack" ? 1 : 0)),
    rationale: matches.length > 0 ? `Matched topic keywords: ${matches.join(", ")}` : "No direct keyword match in mock scoring.",
    keyPoints: [article.summary || article.title].filter(Boolean).slice(0, 1)
  };
}

function mockSignals(article: ProcessedArticle): InvestmentSignal[] {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  const signals: InvestmentSignal[] = [];
  if (/(^|[^a-z0-9])(nvidia|gpu|hbm|accelerator|trainium|data center|ai)([^a-z0-9]|$)/.test(text)) {
    signals.push({
      asset: "AI infrastructure stocks and semiconductor ETFs",
      assetType: "etf",
      direction: "up",
      confidence: Math.min(8, article.relevanceScore),
      horizon: "weeks to quarters",
      mechanism: "AI capacity expansion can support accelerator, memory, networking, and data-center capex expectations.",
      evidence: article.koreanSummary || article.summary || article.title,
      proxyQuality: "Broad proxy; requires ticker-level verification before use.",
      risks: ["Valuation crowding", "Cloud capex digestion", "Supply constraints or margin pressure"],
      monitoringMetrics: ["Hyperscaler capex", "HBM supply/pricing", "AI accelerator lead times", "Power availability"]
    });
  }
  if (/(^|[^a-z0-9])(drone|drones|robot|robots|missile|laser|defense|군|요격)([^a-z0-9]|$)/.test(text)) {
    signals.push({
      asset: "Defense autonomy and counter-drone equities/ETFs",
      assetType: "etf",
      direction: "up",
      confidence: Math.min(8, article.relevanceScore),
      horizon: "quarters",
      mechanism: "Procurement for drones, interceptors, lasers, and autonomy can lift defense electronics and systems demand.",
      evidence: article.koreanSummary || article.summary || article.title,
      proxyQuality: "Theme proxy; contract exposure varies by company.",
      risks: ["Budget delays", "Prototype-to-production gap", "Export controls"],
      monitoringMetrics: ["Contract awards", "Defense budget lines", "Deployment volumes", "Unit cost trends"]
    });
  }
  return signals.length > 0 ? signals : [{
    asset: "No clean public-market proxy",
    assetType: "other",
    direction: "unclear",
    confidence: 3,
    horizon: "unclear",
    mechanism: "The article is relevant but does not yet map to a clear directional asset signal.",
    evidence: article.koreanSummary || article.summary || article.title,
    proxyQuality: "Weak",
    risks: ["Insufficient evidence"],
    monitoringMetrics: ["Follow-up source confirmation"]
  }];
}

function matchesKeyword(text: string, keyword: string): boolean {
  if (keyword.includes(" ")) return text.includes(keyword);
  return new RegExp(`(^|[^a-z0-9])${escapeRegex(keyword)}([^a-z0-9]|$)`).test(text);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatMockOnePager(articles: ProcessedArticle[], format: "one-pager" | "six-pager"): string {
  const allSignals = articles.flatMap((article) =>
    (article.signals || []).map((signal) => ({ article, signal }))
  );
  const lines = [
    format === "six-pager" ? "# Investment Newsroom Six-Pager" : "# Investment Newsroom One-Pager",
    "",
    "## 핵심 판단",
    `이번 실행에서 중요한 기사 ${articles.length}개를 선별했고, 투자 시그널 ${allSignals.length}개를 추출했다. 아래 내용은 리서치용 watchlist 입력이며 매수/매도 지시가 아니다.`,
    "",
    "## Top Signals",
    ""
  ];

  for (const { article, signal } of allSignals.slice(0, 5)) {
    lines.push(`- ${signal.asset}: ${signal.direction}, confidence ${signal.confidence}/10, horizon ${signal.horizon}`);
    lines.push(`  - 근거: ${article.koreanTitle || article.title}`);
    lines.push(`  - 메커니즘: ${signal.mechanism}`);
  }

  lines.push("", "## 주요 근거");
  for (const article of articles.slice(0, 8)) {
    lines.push(`- ${article.koreanTitle || article.title} (${article.sourceName})`);
    lines.push(`  - ${article.koreanSummary || article.summary || article.rationale}`);
    lines.push(`  - ${article.url}`);
  }

  lines.push("", "## 리스크와 다음 체크");
  for (const { signal } of allSignals.slice(0, 5)) {
    lines.push(`- ${signal.asset}: ${signal.risks.join(", ") || "리스크 추가 확인 필요"} / 체크: ${signal.monitoringMetrics.join(", ") || "추가 지표 확인 필요"}`);
  }

  return lines.join("\n");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeDirection(value: unknown): InvestmentDirection {
  if (value === "up" || value === "down" || value === "mixed" || value === "unclear") return value;
  return "unclear";
}

function normalizeAssetType(value: unknown): InvestmentSignal["assetType"] {
  if (
    value === "stock" ||
    value === "etf" ||
    value === "crypto" ||
    value === "gold" ||
    value === "commodity" ||
    value === "rates" ||
    value === "fx" ||
    value === "credit" ||
    value === "other"
  ) {
    return value;
  }
  return "other";
}

function numberValue(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function arrayValue(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(10, Math.round(value)));
}
