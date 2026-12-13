import { NextResponse } from "next/server";
import { getAllRecords, getRules } from "@/lib/store";
import { summarize } from "@/lib/payroll";
import { todayKey } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** 月度薪资核算：?month=YYYY-MM */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const month = url.searchParams.get("month") ?? todayKey().slice(0, 7);
  const rules = getRules();
  const records = Object.values(getAllRecords());
  const summary = summarize(records, rules, month);
  return NextResponse.json({ summary, rules });
}
