import { describe, expect, it } from "vitest";
import { isSignupEmailAllowed, parseAllowedSignupEmails } from "../src/auth/signup-policy";

describe("注册白名单策略", () => {
  it("解析逗号分隔的白名单并去重、转小写", () => {
    expect(parseAllowedSignupEmails(" Alice@Example.com , bob@example.com, ,alice@example.com ")).toEqual([
      "alice@example.com",
      "bob@example.com",
    ]);
  });

  it("未配置或空白时返回空列表", () => {
    expect(parseAllowedSignupEmails(undefined)).toEqual([]);
    expect(parseAllowedSignupEmails("   ")).toEqual([]);
  });

  it("白名单为空时默认开放注册", () => {
    expect(isSignupEmailAllowed("alice@example.com", [])).toBe(true);
    expect(isSignupEmailAllowed("anyone@example.org", [])).toBe(true);
  });

  it("邮箱匹配不区分大小写与首尾空格", () => {
    const allowed = parseAllowedSignupEmails("alice@example.com");
    expect(isSignupEmailAllowed("ALICE@example.com", allowed)).toBe(true);
    expect(isSignupEmailAllowed(" alice@example.com ", allowed)).toBe(true);
    expect(isSignupEmailAllowed("bob@example.com", allowed)).toBe(false);
    expect(isSignupEmailAllowed("", allowed)).toBe(false);
  });
});
