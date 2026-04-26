import { execFile } from "node:child_process";
import { dirname } from "node:path";
import { mkdir } from "node:fs/promises";
import { ReporterArticle, ProcessedArticle } from "./types";

export class ReporterSqliteStore {
  constructor(private readonly dbPath: string) {}

  async init(): Promise<void> {
    await mkdir(dirname(this.dbPath), { recursive: true });
    await this.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS articles (
        id TEXT PRIMARY KEY,
        topic_id TEXT NOT NULL,
        source_id TEXT NOT NULL,
        source_name TEXT NOT NULL,
        source_type TEXT NOT NULL,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        guid TEXT NOT NULL,
        published_at TEXT,
        summary TEXT NOT NULL,
        content_preview TEXT NOT NULL,
        first_seen_at TEXT NOT NULL,
        relevance_score INTEGER,
        importance_score INTEGER,
        rationale TEXT,
        key_points_json TEXT,
        korean_title TEXT,
        korean_summary TEXT,
        UNIQUE(topic_id, source_id, guid),
        UNIQUE(topic_id, url)
      );
      CREATE INDEX IF NOT EXISTS idx_articles_topic_seen ON articles(topic_id, first_seen_at DESC);
      CREATE TABLE IF NOT EXISTS runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        started_at TEXT NOT NULL,
        finished_at TEXT,
        fetched_count INTEGER NOT NULL DEFAULT 0,
        new_count INTEGER NOT NULL DEFAULT 0,
        scored_count INTEGER NOT NULL DEFAULT 0,
        important_count INTEGER NOT NULL DEFAULT 0
      );
    `);
  }

  async startRun(): Promise<number> {
    const rows = await this.query<{ id: number }>(
      `INSERT INTO runs (started_at) VALUES (${sqlString(new Date().toISOString())}) RETURNING id;`
    );
    return rows[0]?.id || 0;
  }

  async finishRun(
    runId: number,
    counts: { fetchedCount: number; newCount: number; scoredCount: number; importantCount: number }
  ): Promise<void> {
    await this.exec(`
      UPDATE runs
      SET finished_at = ${sqlString(new Date().toISOString())},
          fetched_count = ${counts.fetchedCount},
          new_count = ${counts.newCount},
          scored_count = ${counts.scoredCount},
          important_count = ${counts.importantCount}
      WHERE id = ${runId};
    `);
  }

  async insertNewArticles(articles: ReporterArticle[]): Promise<ReporterArticle[]> {
    const inserted: ReporterArticle[] = [];
    for (const article of articles) {
      const rows = await this.query<{ id: string }>(`
        INSERT OR IGNORE INTO articles (
          id, topic_id, source_id, source_name, source_type, title, url, guid,
          published_at, summary, content_preview, first_seen_at
        )
        VALUES (
          ${sqlString(article.id)},
          ${sqlString(article.topicId)},
          ${sqlString(article.sourceId)},
          ${sqlString(article.sourceName)},
          ${sqlString(article.sourceType)},
          ${sqlString(article.title)},
          ${sqlString(article.url)},
          ${sqlString(article.guid)},
          ${sqlString(article.publishedAt)},
          ${sqlString(article.summary)},
          ${sqlString(article.contentPreview)},
          ${sqlString(new Date().toISOString())}
        )
        RETURNING id;
      `);
      if (rows.length > 0) {
        inserted.push(article);
      }
    }
    return inserted;
  }

  async saveProcessedArticle(article: ProcessedArticle): Promise<void> {
    await this.exec(`
      UPDATE articles
      SET relevance_score = ${article.relevanceScore},
          importance_score = ${article.importanceScore},
          rationale = ${sqlString(article.rationale)},
          key_points_json = ${sqlString(JSON.stringify(article.keyPoints))},
          korean_title = ${sqlString(article.koreanTitle)},
          korean_summary = ${sqlString(article.koreanSummary)}
      WHERE id = ${sqlString(article.id)};
    `);
  }

  private async query<T>(sql: string): Promise<T[]> {
    const stdout = await runSqlite(this.dbPath, ["-json", this.dbPath, sql]);
    if (!stdout.trim()) return [];
    return JSON.parse(stdout) as T[];
  }

  private async exec(sql: string): Promise<void> {
    await runSqlite(this.dbPath, [this.dbPath, sql]);
  }
}

function sqlString(value: string | undefined): string {
  if (value === undefined || value === "") return "NULL";
  return `'${value.replace(/'/g, "''")}'`;
}

function runSqlite(_dbPath: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile("sqlite3", args, { maxBuffer: 1024 * 1024 * 8 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(stderr || error.message));
        return;
      }
      resolve(stdout);
    });
  });
}
