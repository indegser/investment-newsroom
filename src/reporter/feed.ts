import { ReporterArticle, ReporterSourceConfig, ReporterTopicConfig } from "./types";
import { stableId } from "../utils";

export async function fetchReporterFeed(
  topic: ReporterTopicConfig,
  source: ReporterSourceConfig,
  limit: number
): Promise<ReporterArticle[]> {
  const response = await fetch(source.url, {
    headers: {
      "user-agent": "world-shift-reporter/0.1"
    }
  });

  if (!response.ok) {
    throw new Error(`${source.name} returned HTTP ${response.status}`);
  }

  const xml = await response.text();
  return extractBlocks(xml)
    .slice(0, limit)
    .map((block) => toArticle(topic, source, block));
}

async function fetchContentPreview(url: string, fallback: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": "world-shift-reporter/0.1"
      }
    });
    if (!response.ok) return fallback;
    const html = await response.text();
    return cleanText(html).slice(0, 4000) || fallback;
  } catch {
    return fallback;
  }
}

export async function hydrateContentPreviews(articles: ReporterArticle[]): Promise<ReporterArticle[]> {
  const hydrated: ReporterArticle[] = [];
  for (const article of articles) {
    hydrated.push({
      ...article,
      contentPreview: await fetchContentPreview(article.url, article.summary)
    });
  }
  return hydrated;
}

function toArticle(topic: ReporterTopicConfig, source: ReporterSourceConfig, block: string): ReporterArticle {
  const title = decodeXml(readTag(block, "title") || "Untitled");
  const guid = decodeXml(readTag(block, "guid") || readTag(block, "id") || readLink(block) || title);
  const url = decodeXml(readLink(block) || guid || source.url);
  const publishedAt = decodeXml(readTag(block, "pubDate") || readTag(block, "updated") || readTag(block, "published") || "");
  const summary = cleanText(decodeXml(readTag(block, "description") || readTag(block, "summary") || readTag(block, "content:encoded") || ""));
  const id = stableId(`${topic.id}:${source.id}:${guid}:${url}`);

  return {
    id,
    topicId: topic.id,
    sourceId: source.id,
    sourceName: source.name,
    sourceType: source.type,
    title,
    url,
    guid,
    publishedAt: publishedAt || undefined,
    summary,
    contentPreview: summary
  };
}

function extractBlocks(xml: string): string[] {
  const itemMatches = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map((match) => match[0]);
  if (itemMatches.length > 0) return itemMatches;
  return [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map((match) => match[0]);
}

function readTag(block: string, tag: string): string {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(new RegExp(`<${escaped}\\b[^>]*>([\\s\\S]*?)<\\/${escaped}>`, "i"));
  if (!match) return "";
  return match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim();
}

function readLink(block: string): string {
  const direct = readTag(block, "link");
  if (direct) return direct;
  const href = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i);
  return href?.[1] || "";
}

function decodeXml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_match, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) => String.fromCharCode(Number.parseInt(code, 16)));
}

function cleanText(value: string): string {
  return value
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
