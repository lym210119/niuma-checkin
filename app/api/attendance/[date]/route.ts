import { NextResponse } from "next/server";
import { deleteRecord, getRecord, getRules, upsertRecord } from "@/lib/store";
import { deriveRecord } from "@/lib/attendance";

export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ date: string }>;
}

/** 更新单日记录（补录 / 修正打卡时间） */
export async function PUT(req: Request, { params }: Params) {
  const { date } = await params;
  const body = await req.json().catch(() => null);
  const rules = getRules();
  const prev = getRecord(date);

  const record = deriveRecord(
    {
      date,
      checkIn: body?.checkIn ?? prev?.checkIn ?? null,
      checkOut: body?.checkOut ?? prev?.checkOut ?? null,
      note: body?.note ?? prev?.note ?? "",
    },
    rules,
  );
  upsertRecord(record);
  return NextResponse.json({ record });
}

/** 删除单日记录 */
export async function DELETE(_req: Request, { params }: Params) {
  const { date } = await params;
  deleteRecord(date);
  return NextResponse.json({ ok: true });
}
