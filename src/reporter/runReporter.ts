import { loadProjectEnv } from "../env";
import { fetchReporterFeed, hydrateContentPreviews } from "./feed";
import { scoreArticleWithOpenAi, translateArticleWithOpenAi } from "./openai";
import { ReporterSqliteStore } from "./sqliteStore";
import { loadReporterConfig } from "./yamlConfig";
import { ProcessedArticle, ReporterRunOptions, ReporterRunResult } from "./types";

export async function runReporter(options: ReporterRunOptions): Promise<ReporterRunResult> {
  await loadProjectEnv();
  const config = await loadReporterConfig(options.configPath);
  const topics = options.topicId ? config.topics.filter((topic) => topic.id === options.topicId) : config.topics;
  if (topics.length === 0) {
    throw new Error(`No reporter topic matched: ${options.topicId}`);
  }

  const store = new ReporterSqliteStore(options.dbPath);
  await store.init();
  const runId = await store.startRun();

  const sourceErrors: string[] = [];
  const fetched = [];
  const maxItemsPerSource = options.maxItemsPerSource || config.settings.maxItemsPerSource;
  const minRelevanceScore = options.minRelevanceScore || config.settings.minRelevanceScore;

  for (const topic of topics) {
    for (const source of topic.sources) {
      try {
        const articles = await fetchReporterFeed(topic, source, maxItemsPerSource);
        fetched.push(...articles);
      } catch (error) {
        sourceErrors.push(`${topic.id}/${source.id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  const newArticles = await store.insertNewArticles(fetched);
  const hydratedArticles = await hydrateContentPreviews(newArticles);
  const processed: ProcessedArticle[] = [];

  for (const article of hydratedArticles) {
    const topic = topics.find((item) => item.id === article.topicId);
    if (!topic) continue;

    const score = await scoreArticleWithOpenAi(topic, article, options.mockOpenAi);
    const processedArticle: ProcessedArticle = {
      ...article,
      relevanceScore: score.relevanceScore,
      importanceScore: score.importanceScore,
      rationale: score.rationale,
      keyPoints: score.keyPoints
    };

    if (processedArticle.relevanceScore >= minRelevanceScore) {
      Object.assign(processedArticle, await translateArticleWithOpenAi(processedArticle, options.mockOpenAi));
    }

    await store.saveProcessedArticle(processedArticle);
    processed.push(processedArticle);
  }

  const importantArticles = processed
    .filter((article) => article.relevanceScore >= minRelevanceScore)
    .sort((left, right) => right.relevanceScore - left.relevanceScore || right.importanceScore - left.importanceScore)
    .slice(0, config.settings.digestLimit);

  const result: ReporterRunResult = {
    fetchedCount: fetched.length,
    newCount: newArticles.length,
    scoredCount: processed.length,
    importantCount: importantArticles.length,
    importantArticles,
    sourceErrors
  };

  await store.finishRun(runId, result);
  return result;
}
