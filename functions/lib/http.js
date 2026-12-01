/**
 * HTTP helpers for the Topics API.
 * Every response carries the same-origin CORS header (never `*`).
 */

export const SITE_ORIGIN = "https://portfolio-5yp.pages.dev";

/**
 * @param {unknown} data JSON-serialisable body
 * @param {number} [status=200]
 * @param {Record<string, string>} [extraHeaders]
 * @returns {Response}
 */
export function json(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: { "Access-Control-Allow-Origin": SITE_ORIGIN, ...extraHeaders },
  });
}

/**
 * Safely parse a JSON request body.
 * @param {Request} request
 * @returns {Promise<{ data: Record<string, unknown> } | { error: string }>}
 */
export async function readJson(request) {
  let data;
  try {
    data = await request.json();
  } catch {
    return { error: "Invalid JSON." };
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return { error: "Invalid JSON." };
  }
  return { data };
}

/**
 * @param {URLSearchParams} params
 * @param {string} name
 * @returns {string | null}
 */
export function queryId(params, name) {
  return params.get(name);
}
