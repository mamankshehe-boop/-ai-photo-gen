import { describe, it, expect } from "vitest";
import { generateImage } from "./_core/imageGeneration";

describe("Image Generation API", () => {
  it("should validate that generateImage function is available", async () => {
    expect(generateImage).toBeDefined();
    expect(typeof generateImage).toBe("function");
  });

  it("should accept a prompt parameter", async () => {
    const testPrompt = "a beautiful sunset over mountains";
    expect(() => {
      generateImage({ prompt: testPrompt });
    }).not.toThrow();
  });
});
