export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

/**
 * Parses and clamps pagination query parameters so invalid or negative values
 * never break database skip/limit queries.
 */
export function parsePagination(
  query: { page?: unknown; limit?: unknown },
  defaultLimit = 10,
  maxLimit = 100
): PaginationParams {
  const rawPage = Number.parseInt(String(query.page ?? '1'), 10);
  const rawLimit = Number.parseInt(String(query.limit ?? defaultLimit), 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0
    ? Math.min(rawLimit, maxLimit)
    : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

/**
 * Escapes special regular expression characters in user-supplied search strings
 * to prevent malformed patterns or ReDoS in MongoDB $regex queries.
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
