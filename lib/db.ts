import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");

function ensureDir(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function resolve(file: string): string {
  return path.join(DATA_DIR, file);
}

/** 读取 JSON 文件；缺失或损坏时回退到 fallback 并落盘 */
export function readJson<T>(file: string, fallback: T): T {
  ensureDir();
  const p = resolve(file);
  if (!fs.existsSync(p)) {
    writeJson(file, fallback);
    return fallback;
  }
  try {
    return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
  } catch {
    return fallback;
  }
}

/** 写入 JSON 文件 */
export function writeJson<T>(file: string, data: T): void {
  ensureDir();
  fs.writeFileSync(resolve(file), JSON.stringify(data, null, 2), "utf-8");
}
