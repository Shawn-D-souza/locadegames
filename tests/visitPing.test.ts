import { describe, expect, it } from "vitest";
import { describeVisit } from "../src/server/visits/visitPing";

describe("visit ping", () => {
  it("describes a visit and drops anything unexpected", () => {
    const lines = [
      describeVisit(new URLSearchParams("device=phone&ref=l.instagram.com&room=1"), "US", "Austin"),
      describeVisit(new URLSearchParams(""), "IN"),
      describeVisit(new URLSearchParams("device=<b>&ref=evil host/<script>"), undefined, undefined),
    ];
    expect(lines).toEqual([
      "Someone opened Locade (joining a room link) on a phone, from l.instagram.com, in Austin, US",
      "Someone opened Locade on a computer, from direct, in IN",
      "Someone opened Locade on a computer, from direct, in somewhere",
    ]);
  });
});
