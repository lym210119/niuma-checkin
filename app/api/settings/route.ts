import { NextResponse } from "next/server";
import { getRules, saveRules } from "@/lib/store";
import type { PayrollRules } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ rules: getRules() });
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "请求体无效" }, { status: 400 });
  }
  const prev = getRules();
  const rules: PayrollRules = { ...prev, ...body };

  if (rules.standardWorkdays <= 0 || rules.standardHoursPerDay <= 0) {
    return NextResponse.json(
      { error: "计薪天数与标准日工时必须大于 0" },
      { status: 400 },
    );
  }
  if (rules.monthlyBaseSalary < 0 || rules.fixedDeduction < 0) {
    return NextResponse.json({ error: "工资金额不能为负数" }, { status: 400 });
  }

  saveRules(rules);
  return NextResponse.json({ rules });
}
