import { readFile } from "node:fs/promises";
import { ReporterConfig, ReporterSourceConfig, ReporterTopicConfig } from "./types";

export async function loadReporterConfig(path: string): Promise<ReporterConfig> {
  const raw = await readFile(path, "utf8");
  return parseReporterYaml(raw);
}

function parseReporterYaml(raw: string): ReporterConfig {
  const lines = raw.split(/\r?\n/);
  const topics: ReporterTopicConfig[] = [];
  let settings: Record<string, string> = {};
  let section: "topics" | "settings" | undefined;
  let currentTopic: Partial<ReporterTopicConfig> | undefined;
  let currentSource: Partial<ReporterSourceConfig> | undefined;
  let listTarget: "keywords" | "sources" | undefined;

  for (const originalLine of lines) {
    const lineWithoutComment = stripComment(originalLine);
    if (!lineWithoutComment.trim()) continue;

    const indent = lineWithoutComment.search(/\S/);
    const line = lineWithoutComment.trim();

    if (indent === 0 && line === "topics:") {
      section = "topics";
      continue;
    }
    if (indent === 0 && line === "settings:") {
      finishSource(currentTopic, currentSource);
      currentSource = undefined;
      section = "settings";
      listTarget = undefined;
      continue;
    }

    if (section === "topics") {
      if (indent === 2 && line.startsWith("- ")) {
        finishSource(currentTopic, currentSource);
        currentSource = undefined;
        currentTopic = { keywords: [], sources: [] };
        topics.push(currentTopic as ReporterTopicConfig);
        assignKeyValue(currentTopic, line.slice(2));
        listTarget = undefined;
        continue;
      }

      if (!currentTopic) continue;

      if (indent === 4 && line === "keywords:") {
        listTarget = "keywords";
        continue;
      }
      if (indent === 4 && line === "sources:") {
        finishSource(currentTopic, currentSource);
        currentSource = undefined;
        listTarget = "sources";
        continue;
      }
      if (indent === 4 && listTarget !== "keywords") {
        assignKeyValue(currentTopic, line);
        continue;
      }
      if (indent === 6 && listTarget === "keywords" && line.startsWith("- ")) {
        currentTopic.keywords?.push(parseScalar(line.slice(2)));
        continue;
      }
      if (indent === 6 && listTarget === "sources" && line.startsWith("- ")) {
        finishSource(currentTopic, currentSource);
        currentSource = {};
        currentTopic.sources?.push(currentSource as ReporterSourceConfig);
        assignKeyValue(currentSource, line.slice(2));
        continue;
      }
      if (indent === 8 && listTarget === "sources" && currentSource) {
        assignKeyValue(currentSource, line);
      }
    }

    if (section === "settings" && indent === 2) {
      const [key, value] = splitKeyValue(line);
      settings[key] = parseScalar(value);
    }
  }

  finishSource(currentTopic, currentSource);
  validateTopics(topics);

  return {
    topics,
    settings: {
      maxItemsPerSource: parseNumber(settings.maxItemsPerSource, 12),
      minRelevanceScore: parseNumber(settings.minRelevanceScore, 7),
      digestLimit: parseNumber(settings.digestLimit, 8)
    }
  };
}

function finishSource(topic: Partial<ReporterTopicConfig> | undefined, source: Partial<ReporterSourceConfig> | undefined): void {
  if (!topic || !source) return;
  if (source.type === "substack" && source.url && !source.url.endsWith("/feed")) {
    source.url = source.url.replace(/\/$/, "") + "/feed";
  }
}

function validateTopics(topics: ReporterTopicConfig[]): void {
  for (const topic of topics) {
    if (!topic.id || !topic.name || !topic.description) {
      throw new Error("Every reporter topic needs id, name, and description.");
    }
    if (!topic.sources || topic.sources.length === 0) {
      throw new Error(`Reporter topic ${topic.id} needs at least one source.`);
    }
    for (const source of topic.sources) {
      if (!source.id || !source.name || !source.url) {
        throw new Error(`Reporter topic ${topic.id} has an incomplete source.`);
      }
      if (source.type !== "rss" && source.type !== "substack") {
        throw new Error(`Reporter source ${source.id} must use type rss or substack.`);
      }
    }
  }
}

function assignKeyValue(target: Record<string, unknown>, line: string): void {
  const [key, value] = splitKeyValue(line);
  target[key] = parseScalar(value);
}

function splitKeyValue(line: string): [string, string] {
  const index = line.indexOf(":");
  if (index === -1) return [line.trim(), ""];
  return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
}

function parseScalar(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith("\"") && trimmed.endsWith("\"")) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function stripComment(line: string): string {
  const index = line.indexOf("#");
  return index === -1 ? line : line.slice(0, index);
}
