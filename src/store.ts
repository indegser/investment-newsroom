import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export interface Store {
  root: string;
  memoryDir: string;
}

export function createStore(root = process.cwd()): Store {
  return {
    root,
    memoryDir: resolve(root, "memory")
  };
}

export async function ensureStore(store: Store): Promise<void> {
  await mkdir(store.memoryDir, { recursive: true });
  await mkdir(resolve(store.memoryDir, "social_images"), { recursive: true });
  await mkdir(resolve(store.memoryDir, "newsroom"), { recursive: true });
}

export async function readJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(path, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function writeMarkdown(path: string, value: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, value, "utf8");
}
