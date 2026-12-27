// Modified by slopesleep for the DSH-Spicy cloud fork. See NOTICE.
import type { Job } from "../shared.js";

export function galleryMatches(job: Job, filter: string, query: string) {
  if (filter === "trash" ? !job.deleted : job.deleted) return false;
  if (filter === "archived" ? !job.archived : filter !== "trash" && job.archived) return false;
  if (filter === "favorites" && !job.favorite) return false;
  return job.prompt.toLowerCase().includes(query.toLowerCase());
}
