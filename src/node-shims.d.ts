declare var process: {
  argv: string[];
  cwd(): string;
  exitCode?: number;
  env: Record<string, string | undefined>;
};

declare function atob(value: string): string;

declare module "node:fs" {
  export function existsSync(path: string): boolean;
}

declare module "node:fs/promises" {
  export function mkdir(path: string, options?: { recursive?: boolean }): Promise<void>;
  export function readFile(path: string, encoding: "utf8"): Promise<string>;
  export function writeFile(path: string, data: string, encoding?: "utf8"): Promise<void>;
  export function writeFile(path: string, data: Uint8Array): Promise<void>;
  export function readdir(path: string): Promise<string[]>;
  export function access(path: string): Promise<void>;
}

declare module "node:path" {
  export function basename(path: string): string;
  export function dirname(path: string): string;
  export function join(...paths: string[]): string;
  export function resolve(...paths: string[]): string;
}

declare module "node:child_process" {
  export function execFile(
    file: string,
    args: string[],
    options: { maxBuffer?: number },
    callback: (error: Error | null, stdout: string, stderr: string) => void
  ): void;
}
