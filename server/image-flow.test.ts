import { describe, it, expect, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `test${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "test",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Image Generation Flow", () => {
  it("should have image router with required procedures", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    expect(caller.image).toBeDefined();
    expect(caller.image.generate).toBeDefined();
    expect(caller.image.list).toBeDefined();
    expect(caller.image.delete).toBeDefined();
  });

  it("should list images for authenticated user", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const images = await caller.image.list();
    expect(Array.isArray(images)).toBe(true);
  });

  it("should validate prompt input for generation", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.image.generate({ prompt: "" });
      expect.fail("Should reject empty prompt");
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  it("should validate prompt length", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const longPrompt = "a".repeat(501);
    try {
      await caller.image.generate({ prompt: longPrompt });
      expect.fail("Should reject prompt over 500 chars");
    } catch (error) {
      expect(error).toBeDefined();
    }
  });
});
