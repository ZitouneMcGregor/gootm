"use server";

import { globalSearch, type SearchResult } from "@/lib/queries";

export async function searchAction(query: string): Promise<SearchResult[]> {
  return globalSearch(query);
}
