import { describe, expect, it } from "vitest";
import { deriveRecord } from "../src/lib/attendance";
import { defaultRules } from "../src/lib/defaults";
import type { PayrollRules } from "../src/lib/types";

const rules: PayrollRules = {
  ...defaultRules,
  workStartTime: "09:00",
  workEndTime: "18:00",
  lateGraceMinutes: 5,
  holidays: ["2026-01-01"],
};

describe("deriveRecord 单日记录推导", () => {
  it("工作日正常打卡：正常工时 8h，超出部分算工作日加班", () => {
    // 2026-01-05 是周一
    const record = deriveRecord({ date: "2026-01-05", checkIn: "09:00", checkOut: "20:00" }, rules);
    expect(record.dayType).toBe("workday");
    expect(record.status).toBe("normal");
    expect(record.regularHours).toBe(8);
    expect(record.overtimeHours).toBe(3);
    expect(record.overtimeType).toBe("weekday");
  });

  it("工作日宽限内不迟到，超过宽限算迟到", () => {
    const onTime = deriveRecord({ date: "2026-01-05", checkIn: "09:05", checkOut: "18:00" }, rules);
    expect(onTime.status).toBe("normal");

    const late = deriveRecord({ date: "2026-01-05", checkIn: "09:06", checkOut: "18:00" }, rules);
    expect(late.status).toBe("late");
  });

  it("工作日早退：下班打卡早于下班时间", () => {
    const record = deriveRecord({ date: "2026-01-05", checkIn: "09:00", checkOut: "17:30" }, rules);
    expect(record.status).toBe("early_leave");
    expect(record.regularHours).toBe(8);
  });

  it("工作日未打卡算缺勤", () => {
    const record = deriveRecord({ date: "2026-01-05" }, rules);
    expect(record.status).toBe("absent");
    expect(record.regularHours).toBe(0);
    expect(record.overtimeHours).toBe(0);
  });

  it("周末未加班算休息，上班全部算周末加班", () => {
    // 2026-01-03 是周六
    const rest = deriveRecord({ date: "2026-01-03" }, rules);
    expect(rest.dayType).toBe("weekend");
    expect(rest.status).toBe("rest");
    expect(rest.overtimeHours).toBe(0);

    const overtime = deriveRecord({ date: "2026-01-03", checkIn: "10:00", checkOut: "16:00" }, rules);
    expect(overtime.status).toBe("normal");
    expect(overtime.regularHours).toBe(0);
    expect(overtime.overtimeHours).toBe(6);
    expect(overtime.overtimeType).toBe("weekend");
  });

  it("法定节假日出勤全部算节假日加班", () => {
    // 2026-01-01 是节假日
    const record = deriveRecord({ date: "2026-01-01", checkIn: "09:00", checkOut: "15:00" }, rules);
    expect(record.dayType).toBe("holiday");
    expect(record.status).toBe("holiday");
    expect(record.regularHours).toBe(0);
    expect(record.overtimeHours).toBe(6);
    expect(record.overtimeType).toBe("holiday");
  });

  it("下班早于上班的异常输入不产生负工时", () => {
    const record = deriveRecord({ date: "2026-01-05", checkIn: "18:00", checkOut: "09:00" }, rules);
    expect(record.regularHours).toBe(0);
    expect(record.overtimeHours).toBe(0);
  });
});
