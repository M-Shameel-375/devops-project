import { describe, expect, it } from "vitest";

import { csvText } from "@/modules/admin/lib/export";
import { hasAccess, parseAssignableAccess, userActionRefusal } from "@/modules/admin/lib/permissions";

describe("admin access levels", () => {
  it("root can do everything, editors can edit, viewers only view", () => {
    expect(hasAccess("root", "editor")).toBe(true);
    expect(hasAccess("editor", "editor")).toBe(true);
    expect(hasAccess("viewer", "editor")).toBe(false);
    expect(hasAccess("editor", "root")).toBe(false);
  });

  it("an unknown stored level never grants more than view-only", () => {
    expect(parseAssignableAccess("root")).toBe("viewer");
    expect(parseAssignableAccess(undefined)).toBe("viewer");
    expect(parseAssignableAccess("editor")).toBe("editor");
  });

  const base = { actorId: "admin-1", actorAccess: "editor" as const, targetId: "user-1", targetIsAdmin: false, targetIsRoot: false };

  it("an editor may act on a normal member", () => {
    expect(userActionRefusal(base)).toBeNull();
  });

  it.each([
    [{ actorAccess: "viewer" as const }, "view only"],
    [{ targetId: "admin-1" }, "your own account"],
    [{ targetIsRoot: true, targetIsAdmin: true }, "root administrator is protected"],
    [{ targetIsAdmin: true }, "Only the root administrator"],
  ])("refuses %j", (change, reason) => {
    expect(userActionRefusal({ ...base, ...change })).toContain(reason);
  });

  it("root may change another administrator", () => {
    expect(userActionRefusal({ ...base, actorAccess: "root", targetIsAdmin: true })).toBeNull();
  });
});

describe("CSV export", () => {
  type Row = { name: string; banned: boolean; reports: number };
  const columns = [
    { label: "Name", value: (row: Row) => row.name },
    { label: "Banned", value: (row: Row) => row.banned },
    { label: "Reports", value: (row: Row) => row.reports },
  ];
  const line = (rows: Row[]) => csvText({ columns, rows }).split("\r\n").slice(1).join("\r\n");

  it("writes a header row and one line per row", () => {
    expect(csvText({ columns, rows: [{ name: "Ali", banned: false, reports: 2 }] })).toBe("Name,Banned,Reports\r\nAli,No,2");
  });

  it.each(['=HYPERLINK("http://evil")', "+1+1", "-2+3", "@SUM(A1)"])("stops %j from running as a spreadsheet formula", (name) => {
    expect(line([{ name, banned: false, reports: 0 }]).replace(/^"/, "").startsWith("'")).toBe(true);
  });

  it("keeps negative numbers as numbers", () => {
    expect(line([{ name: "A", banned: false, reports: -1 }])).toBe("A,No,-1");
  });

  it("quotes commas, quotes and new lines", () => {
    expect(line([{ name: 'Ali, "the" teacher\nLahore', banned: true, reports: 0 }])).toBe('"Ali, ""the"" teacher\nLahore",Yes,0');
  });
});
