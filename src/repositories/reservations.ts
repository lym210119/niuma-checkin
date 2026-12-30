import { asc } from "drizzle-orm";
import type { AppDatabase } from "../db/adapter";
import { reservations } from "../db/schema";

export interface Reservation {
  contact: string;
  name: string;
  createdAt: string;
}

/** 预约仓库：不含用户数据，仅用于 landing 页预约收集 */
export interface ReservationsRepository {
  /** 新增预约；联系方式已存在时不重复写入 */
  create(input: { contact: string; name: string }): Promise<void>;
  list(): Promise<Reservation[]>;
}

export function createReservationsRepository(db: AppDatabase): ReservationsRepository {
  return {
    async create(input) {
      await db
        .insert(reservations)
        .values(input)
        .onConflictDoNothing({ target: reservations.contact });
    },

    async list() {
      const rows = await db.select().from(reservations).orderBy(asc(reservations.createdAt));
      return rows.map((row) => ({
        contact: row.contact,
        name: row.name,
        createdAt: row.createdAt.toISOString(),
      }));
    },
  };
}
