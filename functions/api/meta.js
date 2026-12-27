/**
 * GET /api/meta — standard request metadata for the contact form.
 *
 * The contact assistant calls this (same-origin) at send time and includes
 * the result as extra fields in the FormSubmit email, alongside the name,
 * email, and message the visitor typed. It returns only what Cloudflare
 * already knows about the incoming request: public IP, coarse
 * city/region/country location, ISP/ASN, Cloudflare data center (colo),
 * HTTP/TLS versions, user agent, and accept-language.
 *
 * It cannot return a machine/host name, MAC address, or local/LAN IP —
 * browsers and Cloudflare do not expose those — and it deliberately omits
 * latitude/longitude. No precise geolocation is requested anywhere.
 */
export async function onRequestGet({ request }) {
  // Same-origin use only: reject cross-site browser calls. Requests with
  // no Origin/Sec-Fetch-Site header (e.g. a manual health check) are fine.
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site" || (origin && new URL(origin).host !== new URL(request.url).host)) {
    return Response.json({ error: "forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const cf = request.cf || {};
  const clean = (v) => (v === undefined || v === null || v === "" ? undefined : v);

  return Response.json(
    {
      ip: clean(request.headers.get("cf-connecting-ip")),
      country: clean(cf.country),
      region: clean(cf.region),
      regionCode: clean(cf.regionCode),
      city: clean(cf.city),
      postalCode: clean(cf.postalCode),
      timezone: clean(cf.timezone),
      asn: clean(cf.asn),
      asOrganization: clean(cf.asOrganization),
      colo: clean(cf.colo),
      httpProtocol: clean(cf.httpProtocol),
      tlsVersion: clean(cf.tlsVersion),
      userAgent: clean(request.headers.get("user-agent")),
      acceptLanguage: clean(request.headers.get("accept-language")),
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
