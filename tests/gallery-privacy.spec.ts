// Modified by slopesleep for the DSH-Spicy cloud fork. See NOTICE.
import { test, expect } from "vitest";
import { galleryMatches } from "../src/client/gallery-preferences.js";
import type { Job } from "../src/shared.js";
const job = (patch: Partial<Job> = {}): Job => ({
  id: "test",
  prompt: "Blue cup",
  status: "complete",
  width: 512,
  height: 512,
  steps: 20,
  seed: 1,
  started_at: 1,
  ...patch,
});

test("all images include unstarred works but never archived or trashed files", () => {
  expect(galleryMatches(job(), "all", "cup")).toBe(true);
  expect(galleryMatches(job(), "favorites", "")).toBe(false);
  expect(galleryMatches(job({favorite:true}), "favorites", "BLUE")).toBe(true);
  expect(galleryMatches(job({archived:true}), "all", "")).toBe(false);
  expect(galleryMatches(job({archived:true}), "archived", "")).toBe(true);
  expect(galleryMatches(job({deleted:true}), "all", "")).toBe(false);
  expect(galleryMatches(job({deleted:true}), "trash", "")).toBe(true);
  expect(galleryMatches(job(), "all", "missing")).toBe(false);
});
