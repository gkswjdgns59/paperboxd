import "server-only";
import { getChiPaper } from "./papers";
import { getOpenAlexPaper } from "./openalex";
import type { Paper } from "./types";

export async function getPaper(id: string): Promise<Paper | undefined> {
  if (id.startsWith("chi")) return getChiPaper(id);
  if (id.startsWith("oa-")) return getOpenAlexPaper(id);
  return undefined;
}
