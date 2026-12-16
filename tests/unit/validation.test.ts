import { describe, expect, it } from "vitest";

import { createSkillSchema } from "@/modules/peer-to-peer/lib/schemas";
import { loginSchema, passwordSchema, resetPasswordSchema, signUpSchema } from "@/shared/auth/schemas";

describe("passwords", () => {
  it.each([
    ["Short1!", "8 characters"],
    ["lowercase1!", "uppercase"],
    ["NoNumber!", "number"],
    ["NoSymbol12", "special character"],
  ])("refuses %j (%s)", (password, problem) => {
    const result = passwordSchema.safeParse(password);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain(problem);
  });

  it("accepts a strong password", () => {
    expect(passwordSchema.safeParse("Strong1!pass").success).toBe(true);
  });

  it("reset needs both passwords to match", () => {
    expect(resetPasswordSchema.safeParse({ password: "Strong1!pass", confirmPassword: "Strong1!pas" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "Strong1!pass", confirmPassword: "Strong1!pass" }).success).toBe(true);
  });
});

describe("sign up and sign in forms", () => {
  const person = { firstName: "Ali", lastName: "Khan", email: "ali@example.com", password: "Strong1!pass" };

  it("sign up needs names, a valid email and a strong password", () => {
    expect(signUpSchema.safeParse(person).success).toBe(true);
    expect(signUpSchema.safeParse({ ...person, firstName: " " }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...person, email: "not-an-email" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...person, password: "weak" }).success).toBe(false);
  });

  it("sign in needs an email and a password", () => {
    expect(loginSchema.safeParse({ email: "ali@example.com", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "ali@example.com", password: "" }).success).toBe(false);
  });
});

describe("skill posts", () => {
  const id = "3f1c2b8a-1d2e-4f5a-9b6c-7d8e9f0a1b2c";
  const details = {
    type: "teach",
    level: "intermediate",
    years: 2,
    description: "I teach Python basics.",
    availability: ["weekends"],
    format: "video",
    visibility: "public",
    exchangeSkillIds: [],
    openToAny: true,
    languages: ["english"],
    sessionMinutes: 60,
  };
  const valid = { ...details, skillId: id };

  it("accepts a complete post", () => {
    expect(createSkillSchema.safeParse(valid).success).toBe(true);
  });

  it("needs a catalog skill, or a new name with a category, but not both", () => {
    expect(createSkillSchema.safeParse(details).success).toBe(false);
    expect(createSkillSchema.safeParse({ ...details, customName: "Rust", categoryId: id }).success).toBe(true);
    expect(createSkillSchema.safeParse({ ...valid, customName: "Rust", categoryId: id }).success).toBe(false);
  });

  it.each([[{ level: "guru" }], [{ years: 60 }], [{ languages: [] }], [{ sessionMinutes: 50 }], [{ availability: ["sometimes"] }]])("refuses bad values %j", (change) => {
    expect(createSkillSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });

  it("refuses new skill names with odd characters", () => {
    expect(createSkillSchema.safeParse({ ...details, customName: "<script>", categoryId: id }).success).toBe(false);
  });
});
