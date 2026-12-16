import * as React from "react";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { SiteContext } from "@/templates/types";
import { cn, formatPkPhone, normalizePkPhone, whatsappLink } from "@/lib/utils";
import { contactPlace, joinAddress, type ContactPlace } from "@/lib/tenant-settings";

type Item = {
  icon: React.ReactNode;
  label: string;
  value: string;
  href: string;
  external?: boolean;
  /** text direction of the value: phone numbers / e-mail are always LTR; the address follows its script (Urdu address on Urdu pages) */
  dir?: "ltr" | "auto";
  /** secondary icon link on the same row (WhatsApp on a merged phone row) */
  alt?: { icon: React.ReactNode; label: string; href: string };
};

/** Display form of a phone number: "+923001234567" -> "0300 1234567". Keep the raw value in tel:/wa.me links. */
export function formatPhone(raw: string | null | undefined): string {
  return raw ? formatPkPhone(raw.trim()) : "";
}

/** "address, city" without repeating the city when the address already names it ("Main Boulevard, Lahore" + "Lahore"). */
export const formatAddress = joinAddress;

/**
 * The tenant's address and city in the page language (`addressUr` / `cityUr` on Urdu pages, see `contactPlace`).
 * Renderers show `full` (or `address` / `city`); map searches use `fullEn`.
 */
export function sitePlace(ctx: Pick<SiteContext, "settings" | "lang">): ContactPlace {
  return contactPlace(ctx.settings.contact, ctx.lang);
}

const sameNumber = (a: string, b: string) => (normalizePkPhone(a) ?? a.replace(/\D/g, "")) === (normalizePkPhone(b) ?? b.replace(/\D/g, ""));

/**
 * `mergeWhatsapp`: when the WhatsApp number is the phone number, show one phone row that also carries a
 * WhatsApp icon link (`alt`) instead of two rows with the same number.
 */
export function contactItems(ctx: SiteContext, { mergeWhatsapp = false }: { mergeWhatsapp?: boolean } = {}): Item[] {
  const c = ctx.settings.contact;
  const ur = ctx.lang === "ur";
  const items: Item[] = [];
  const waLabel = ur ? "واٹس ایپ" : "WhatsApp";
  const merge = mergeWhatsapp && !!c.phone && !!c.whatsapp && sameNumber(c.phone, c.whatsapp);
  if (c.phone)
    items.push({
      icon: <Phone />,
      label: merge ? (ur ? "فون / واٹس ایپ" : "Phone / WhatsApp") : ur ? "فون" : "Phone",
      value: formatPhone(c.phone),
      href: `tel:${c.phone.replace(/[^\d+]/g, "")}`,
      alt: merge && c.whatsapp ? { icon: <MessageCircle />, label: waLabel, href: whatsappLink(c.whatsapp) } : undefined,
    });
  if (c.phone2) items.push({ icon: <Phone />, label: ur ? "فون ۲" : "Phone 2", value: formatPhone(c.phone2), href: `tel:${c.phone2.replace(/[^\d+]/g, "")}` });
  if (c.whatsapp && !merge) items.push({ icon: <MessageCircle />, label: waLabel, value: formatPhone(c.whatsapp), href: whatsappLink(c.whatsapp), external: true });
  if (c.email) items.push({ icon: <Mail />, label: ur ? "ای میل" : "Email", value: c.email, href: `mailto:${c.email}` });
  const place = sitePlace(ctx);
  if (place.full) items.push({ icon: <MapPin />, label: ur ? "پتہ" : "Address", value: place.full, dir: "auto", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.fullEn || place.full)}`, external: true });
  return items;
}

/** Phone / WhatsApp / email / address with icons and clickable links. */
export function ContactInfo({
  ctx,
  variant = "list",
  light,
  className,
  iconStyle = "tile",
  mergeWhatsapp,
}: {
  ctx: SiteContext;
  variant?: "list" | "inline" | "cards";
  light?: boolean;
  className?: string;
  iconStyle?: "tile" | "plain";
  /** list variant: one "Phone / WhatsApp" row when both are the same number */
  mergeWhatsapp?: boolean;
}) {
  const items = contactItems(ctx, { mergeWhatsapp: mergeWhatsapp && variant === "list" });
  if (!items.length) return null;
  const iconCls = cn(
    "shrink-0 [&_svg]:size-5",
    iconStyle === "tile"
      ? cn("flex size-11 items-center justify-center rounded-[var(--t-radius)]", light ? "bg-white/10 text-t-dark-fg" : "bg-t-primary/10 text-t-primary")
      : light
        ? "text-t-dark-fg/80"
        : "text-t-primary",
  );
  if (variant === "inline") {
    return (
      <ul className={cn("flex flex-wrap items-center gap-x-5 gap-y-2 text-sm", className)}>
        {items.map((it) => (
          <li key={it.label}>
            <a href={it.href} target={it.external ? "_blank" : undefined} rel="noreferrer" className={cn("inline-flex items-center gap-2 hover:underline", light ? "text-t-dark-fg/85" : "text-t-fg")}>
              <span className={cn("[&_svg]:size-4", light ? "text-t-dark-fg/70" : "text-t-primary")}>{it.icon}</span>
              <bdi dir={it.dir ?? "ltr"}>{it.value}</bdi>
            </a>
          </li>
        ))}
      </ul>
    );
  }
  if (variant === "cards") {
    return (
      <ul className={cn("grid gap-4 sm:grid-cols-2", className)}>
        {items.map((it) => (
          <li key={it.label} className="t-card p-5">
            <a href={it.href} target={it.external ? "_blank" : undefined} rel="noreferrer" className="flex items-start gap-4">
              <span className={iconCls}>{it.icon}</span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide text-t-muted-fg rtl:tracking-normal">{it.label}</span>
                {/* value isolated inside a block that keeps the page direction, so Latin text aligns to the start in RTL */}
                <span className="mt-0.5 block break-words font-medium text-t-fg">
                  <bdi dir={it.dir ?? "ltr"}>{it.value}</bdi>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={cn("space-y-4", className)}>
      {items.map((it) => (
        <li key={it.label} className={it.alt ? "flex items-start gap-2" : undefined}>
          <a href={it.href} target={it.external ? "_blank" : undefined} rel="noreferrer" className={cn("group flex items-start gap-4", it.alt && "min-w-0")}>
            <span className={iconCls}>{it.icon}</span>
            <span className="min-w-0">
              <span className={cn("block text-xs font-semibold uppercase tracking-wide rtl:tracking-normal", light ? "text-t-dark-fg/60" : "text-t-muted-fg")}>{it.label}</span>
              <span className={cn("mt-0.5 block break-words font-medium group-hover:underline", light ? "text-t-dark-fg" : "text-t-fg")}>
                <bdi dir={it.dir ?? "ltr"}>{it.value}</bdi>
              </span>
            </span>
          </a>
          {it.alt ? (
            <a
              href={it.alt.href}
              target="_blank"
              rel="noreferrer"
              aria-label={it.alt.label}
              title={it.alt.label}
              // icon-only control: AA-safe primary shade (`text-t-primary` stays as the hook template recolours
              // match) and the radius rule, so square themes get a square hit area / focus ring
              className={cn(
                "-my-0.5 inline-flex shrink-0 items-center justify-center rounded-[calc(var(--t-radius,9999px)*1000)] p-0.5 transition hover:opacity-80 [&_svg]:size-5",
                light ? "text-t-dark-fg/80" : "text-t-primary [--t-primary:var(--t-ink,var(--t-primary-ink))]",
              )}
            >
              {it.alt.icon}
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
