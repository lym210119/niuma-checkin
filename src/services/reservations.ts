import { normalizeContact } from "../lib/reservation";
import type { Reservation, ReservationsRepository } from "../repositories/reservations";

/** 提交预约：联系方式规范化后写入；重复提交同一联系方式不新增记录 */
export async function submitReservation(
  repo: ReservationsRepository,
  input: { contact: string; name: string },
): Promise<void> {
  await repo.create({
    contact: normalizeContact(input.contact),
    name: input.name.trim(),
  });
}

export async function listReservations(repo: ReservationsRepository): Promise<Reservation[]> {
  return repo.list();
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/** 导出预约名单为 CSV（带 BOM，Excel 可直接打开） */
export function reservationsToCsv(list: Reservation[]): string {
  const header = ["称呼", "联系方式", "提交时间"].map(csvCell).join(",");
  const rows = list.map((r) =>
    [r.name, r.contact, r.createdAt].map(csvCell).join(","),
  );
  return `\uFEFF${[header, ...rows].join("\r\n")}\r\n`;
}
