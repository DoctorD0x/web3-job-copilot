/**
 * Supabase returns at most 1000 rows per request. Page through with .range() until `max` rows or the end.
 * `make` must build a fresh query each time (same filters and order).
 */
export async function fetchAll<T>(make: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, max = 10000, page = 1000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += page) {
    const { data, error } = await make(from, Math.min(from + page, max) - 1);
    if (error || !data?.length) break;
    out.push(...data);
    if (data.length < page) break;
  }
  return out;
}
