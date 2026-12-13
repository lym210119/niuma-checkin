import { NextResponse } from "next/server";
import { getAllRecords, getRules, upsertRecord } from "@/lib/store";
import { deriveRecord } from "@/lib/attendance";
import { monthKeyOf } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** 按月份查询打卡记录，默认返回全部 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const month = url.searchParams.get("month");
  const all = Object.values(getAllRecords());
  const list = month ? all.filter((r) => monthKeyOf(r.date) === month) : all;
  list.sort((a, b) => a.date.localeCompare(b.date));
  return NextResponse.json({ records: list });
}

/** 新增 / 更新单日打卡记录 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.date !== "string") {
    return NextResponse.json({ error: "缺少日期字段 date" }, { status: 400 });
  }
  const rules = getRules();
  const record = deriveRecord(
    {
      date: body.date,
      checkIn: body.checkIn ?? null,
      checkOut: body.checkOut ?? null,
      note: body.note ?? "",
    },
    rules,
  );
  upsertRecord(record);
  return NextResponse.json({ record });
}
