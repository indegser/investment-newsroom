import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadProjectEnv } from "./env";
import { analyzeSignalsWithOpenAi, writeOnePagerWithOpenAi } from "./reporter/openai";
import { runReporter } from "./reporter/runReporter";
import { ProcessedArticle, ReporterRunOptions } from "./reporter/types";
import { writeJson, writeMarkdown } from "./store";
import { timestampId } from "./utils";

export interface NewsroomRunOptions extends ReporterRunOptions {
  outputDir: string;
  format: "one-pager" | "six-pager";
}

export interface NewsroomRunResult {
  runId: string;
  reporter: {
    fetchedCount: number;
    newCount: number;
    scoredCount: number;
    importantCount: number;
    sourceErrors: string[];
  };
  articles: ProcessedArticle[];
  markdown: string;
  markdownPath: string;
  jsonPath: string;
}

export async function runNewsroom(options: NewsroomRunOptions): Promise<NewsroomRunResult> {
  await loadProjectEnv();
  await mkdir(options.outputDir, { recursive: true });

  const reporterResult = await runReporter({
    ...options
  });

  const articles: ProcessedArticle[] = [];
  for (const article of reporterResult.importantArticles) {
    articles.push({
      ...article,
      signals: await analyzeSignalsWithOpenAi(article, options.mockOpenAi)
    });
  }

  const markdown = articles.length > 0
    ? await writeOnePagerWithOpenAi(articles, options.mockOpenAi, options.format)
    : emptyNewsroomMemo(reporterResult.fetchedCount, reporterResult.newCount);

  const runId = `newsroom_${timestampId()}`;
  const markdownPath = resolve(options.outputDir, `${runId}.md`);
  const jsonPath = resolve(options.outputDir, `${runId}.json`);

  const result: NewsroomRunResult = {
    runId,
    reporter: {
      fetchedCount: reporterResult.fetchedCount,
      newCount: reporterResult.newCount,
      scoredCount: reporterResult.scoredCount,
      importantCount: reporterResult.importantCount,
      sourceErrors: reporterResult.sourceErrors
    },
    articles,
    markdown,
    markdownPath,
    jsonPath
  };

  await writeMarkdown(markdownPath, `${markdown.trim()}\n`);
  await writeJson(jsonPath, result);
  return result;
}

function emptyNewsroomMemo(fetchedCount: number, newCount: number): string {
  return [
    "# Investment Newsroom One-Pager",
    "",
    "## 핵심 판단",
    "이번 실행에서는 최종 투자 시그널로 승격할 신규 중요 기사가 없었다.",
    "",
    "## 실행 상태",
    `- Fetched: ${fetchedCount}`,
    `- New: ${newCount}`,
    "- Important: 0",
    "",
    "## 다음 체크",
    "- 같은 DB로 바로 재실행한 경우 기존 기사들이 중복 제외되었을 수 있다.",
    "- 새 소스나 더 긴 feed limit이 필요하면 `--limit` 또는 `--config`를 조정한다."
  ].join("\n");
}

export function defaultNewsroomOptions(): Pick<NewsroomRunOptions, "configPath" | "dbPath" | "outputDir" | "format"> {
  return {
    configPath: "config/reporter-sources.yaml",
    dbPath: "memory/reporter/reporter.sqlite",
    outputDir: join("memory", "newsroom"),
    format: "one-pager"
  };
}
