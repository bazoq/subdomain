import "server-only";
import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * On-demand status check for a website hostname (super admin › website › Domains › "Check").
 *
 * The platform keeps no verification state in the database (the `Domain` row is only the hostname): Vercel owns
 * the certificate and the DNS check. This helper answers the owner's practical question "is this domain live on
 * the platform yet, and if not, what is wrong?" from two observations made at click time:
 *  1. DNS: the A / AAAA / CNAME records the public DNS returns for the hostname, compared with what Vercel expects
 *     (an A record equal to the platform root's A record — Vercel assigns its anycast IPs per project and the root
 *     domain lives in the same project — or one of Vercel's documented addresses; a CNAME to *.vercel-dns*.com).
 *  2. HTTPS: `GET https://<host>/api/health` (no redirects followed). A 200 with `{"status":"ok"}` proves DNS, the
 *     certificate and the routing to this app all work; a 3xx shows a Vercel domain redirect (e.g. apex → www).
 * The HTTPS probe is skipped when DNS resolves to a private / loopback address, so the check cannot be pointed at
 * internal services. Nothing is stored; the result is returned to the super admin only.
 */

export type DomainVerdict = "live" | "redirects" | "waiting_ssl" | "dns_wrong" | "dns_missing" | "local" | "error";

export interface DomainStatus {
  hostname: string;
  checkedAt: string;
  verdict: DomainVerdict;
  /** one or two plain-language sentences for the owner */
  advice: string;
  records: { a: string[]; aaaa: string[]; cname: string[] };
  /** HTTP status of the health probe, or null when it was not run / failed before a response */
  httpStatus: number | null;
  /** redirect target of the health probe (3xx) */
  location?: string;
}

/** Vercel apex addresses named in Vercel's docs (checked 2026-12-17): 76.76.21.21 (most projects), 216.198.79.x (newer projects). */
const VERCEL_A_PREFIXES = ["76.76.21.", "216.198.79."];
const VERCEL_CNAME_RE = /(?:^|\.)vercel-dns(?:-\d+)?\.com\.?$/i;

export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:");
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n))) return true;
  const [a, b] = p;
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export function isLocalHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname.endsWith(".localhost");
}

export interface DnsRecords {
  a: string[];
  aaaa: string[];
  cname: string[];
}

/** Pure classification of DNS records (unit-tested). `expectedA` = the platform root's own A records, when known. */
export function dnsPointsToVercel(records: DnsRecords, expectedA: string[] = []): boolean {
  if (records.cname.some((c) => VERCEL_CNAME_RE.test(c))) return true;
  if (records.a.length === 0) return false;
  return records.a.every((ip) => expectedA.includes(ip) || VERCEL_A_PREFIXES.some((p) => ip.startsWith(p)));
}

/** Pure verdict from the observations (unit-tested). */
export function domainVerdict(input: { hostname: string; records: DnsRecords; expectedA?: string[]; httpStatus: number | null; healthOk: boolean; location?: string; tlsError?: boolean }): { verdict: DomainVerdict; advice: string } {
  const { hostname, records } = input;
  if (isLocalHostname(hostname)) return { verdict: "local", advice: "Local development hostname: no DNS is needed, it resolves to this computer." };
  const aaaaNote = records.aaaa.length ? " Also delete the AAAA (IPv6) records: Vercel does not serve IPv6 for custom domains." : "";
  if (input.httpStatus === 200 && input.healthOk) return { verdict: "live", advice: `Live: DNS, SSL certificate and routing all work.${aaaaNote}` };
  if (input.httpStatus !== null && input.httpStatus >= 300 && input.httpStatus < 400) {
    return { verdict: "redirects", advice: `Redirects to ${input.location || "another address"}. That is expected when this hostname is set to redirect in Vercel (e.g. example.pk → www.example.pk).` };
  }
  if (records.a.length === 0 && records.cname.length === 0) {
    return { verdict: "dns_missing", advice: "No DNS records found yet. Add the A record (apex) or CNAME record (www) shown in Vercel › Settings › Domains, then wait for DNS to update (minutes to a few hours)." };
  }
  if (!dnsPointsToVercel(records, input.expectedA)) {
    return { verdict: "dns_wrong", advice: `DNS does not point to Vercel (found ${[...records.cname.map((c) => `CNAME ${c}`), ...records.a.map((a) => `A ${a}`)].join(", ")}). Replace it with the exact value shown in Vercel › Settings › Domains and remove old A/AAAA records.${aaaaNote}` };
  }
  if (input.tlsError || input.httpStatus === null) {
    return { verdict: "waiting_ssl", advice: `DNS points to Vercel. The HTTPS certificate is not ready yet (or the hostname is not added in Vercel › Settings › Domains). Check that page; certificates usually follow within minutes.${aaaaNote}` };
  }
  return { verdict: "error", advice: `DNS points to Vercel but the site answered HTTP ${input.httpStatus}. Make sure this exact hostname is added in Vercel › Settings › Domains for this project.${aaaaNote}` };
}

async function resolveAll(resolver: Resolver, hostname: string): Promise<DnsRecords> {
  const safe = <T,>(p: Promise<T[]>) => p.catch(() => [] as T[]);
  const [a, aaaa, cname] = await Promise.all([safe(resolver.resolve4(hostname)), safe(resolver.resolve6(hostname)), safe(resolver.resolveCname(hostname))]);
  return { a, aaaa, cname };
}

/** Run the check (network). Never throws. */
export async function checkDomainStatus(hostname: string, rootDomain: string): Promise<DomainStatus> {
  const checkedAt = new Date().toISOString();
  const empty = { a: [], aaaa: [], cname: [] };
  if (isLocalHostname(hostname)) {
    return { hostname, checkedAt, records: empty, httpStatus: null, ...domainVerdict({ hostname, records: empty, httpStatus: null, healthOk: false }) };
  }
  const resolver = new Resolver({ timeout: 3000, tries: 1 });
  const [records, rootRecords] = await Promise.all([resolveAll(resolver, hostname), isLocalHostname(rootDomain) ? Promise.resolve(empty) : resolveAll(resolver, rootDomain)]);

  let httpStatus: number | null = null;
  let healthOk = false;
  let location: string | undefined;
  let tlsError = false;
  const addresses = [...records.a, ...records.aaaa];
  if (addresses.length > 0 && !addresses.some(isPrivateAddress)) {
    try {
      const res = await fetch(`https://${hostname}/api/health`, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(6000), headers: { accept: "application/json" } });
      httpStatus = res.status;
      location = res.headers.get("location")?.slice(0, 200) ?? undefined;
      if (res.status === 200) {
        const body = (await res.json().catch(() => null)) as { status?: unknown } | null;
        healthOk = body?.status === "ok";
      }
    } catch (e) {
      const text = `${(e as Error)?.message ?? ""} ${String((e as { cause?: unknown })?.cause ?? "")}`;
      tlsError = /cert|ssl|tls|self.signed|altname/i.test(text);
    }
  }
  return { hostname, checkedAt, records, httpStatus, ...(location ? { location } : {}), ...domainVerdict({ hostname, records, expectedA: rootRecords.a, httpStatus, healthOk, location, tlsError }) };
}
