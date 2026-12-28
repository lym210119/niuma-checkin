import type { Context } from "hono";
import type { z } from "zod";

type ParseResult<T> = { ok: true; data: T } | { ok: false; response: Response };

function fail(c: Context, error: z.ZodError): Response {
  return c.json(
    { error: "参数校验失败", details: error.issues.map((issue) => issue.message) },
    400,
  );
}

/** 解析并校验 JSON 请求体 */
export async function parseJson<T>(c: Context, schema: z.ZodType<T>): Promise<ParseResult<T>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return { ok: false, response: c.json({ error: "请求体不是合法的 JSON" }, 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, response: fail(c, parsed.error) };
  return { ok: true, data: parsed.data };
}

/** 校验 query 字符串参数 */
export function parseQuery<T>(c: Context, schema: z.ZodType<T>, value: unknown): ParseResult<T> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return { ok: false, response: fail(c, parsed.error) };
  return { ok: true, data: parsed.data };
}
