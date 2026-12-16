import { describe, expect, it } from "vitest";

import { renderEmail } from "@/shared/email/email-layout";
import { formatForRecipient } from "@/shared/email/member-mail";

describe("email layout", () => {
  const mail = renderEmail({
    preview: "Preview",
    heading: "Hello <b>there</b>",
    paragraphs: ['Note: "<script>alert(1)</script>"'],
    details: [["Topic", "C++ & Rust"]],
    button: { label: "Open", url: "https://skill-verse.tech/messages?room=1&x=2" },
    footer: "Why you got this",
  });

  it("escapes everything a member could have typed", () => {
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain("Hello &lt;b&gt;there&lt;/b&gt;");
    expect(mail.html).toContain("C++ &amp; Rust");
    expect(mail.html).toContain("room=1&amp;x=2");
  });

  it("has a plain-text version with the details and the link", () => {
    expect(mail.text).toContain("Topic: C++ & Rust");
    expect(mail.text).toContain("Open: https://skill-verse.tech/messages?room=1&x=2");
    expect(mail.text).toContain("Why you got this");
  });
});

describe("times in emails", () => {
  it("shows the time in the reader's own time zone", () => {
    const text = formatForRecipient("2026-11-25T14:30:00Z", "Asia/Karachi");
    expect(text).toContain("7:30");
    expect(text).toContain("Asia/Karachi");
  });

  it("falls back safely for an unknown time zone", () => {
    expect(formatForRecipient("2026-11-25T14:30:00Z", "Not/AZone")).toContain("2026");
  });
});
