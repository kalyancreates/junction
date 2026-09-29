import { describe, expect, it } from "vitest";
import { selectHost } from "@/server/host";

describe("host eligibility", () => {
  const now = 1_000_000;

  it("assigns no host until a participant has been present for 8 minutes", () => {
    expect(
      selectHost(
        [{ identity: "p_a", joinedAt: now - 479 }],
        now,
        null,
      ),
    ).toBeNull();
  });

  it("selects the oldest eligible participant", () => {
    expect(
      selectHost(
        [
          { identity: "p_new", joinedAt: now - 100 },
          { identity: "p_old", joinedAt: now - 600 },
          { identity: "p_mid", joinedAt: now - 500 },
        ],
        now,
        null,
      ),
    ).toBe("p_old");
  });

  it("keeps the current host if they are still present and eligible", () => {
    expect(
      selectHost(
        [
          { identity: "p_old", joinedAt: now - 900 },
          { identity: "p_host", joinedAt: now - 500 },
        ],
        now,
        "p_host",
      ),
    ).toBe("p_host");
  });

  it("transfers host when the current host is no longer in the room", () => {
    expect(
      selectHost(
        [{ identity: "p_next", joinedAt: now - 480 }],
        now,
        "p_gone",
      ),
    ).toBe("p_next");
  });
});
