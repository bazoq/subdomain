/**
 * Meta description of /contact, from display-formatted numbers ("0321 1234567", see `formatPhone`) and the address
 * in the page language. One number reads "call or WhatsApp <n>" (the site's WhatsApp links fall back to the phone);
 * when the call and WhatsApp numbers differ both are named, so the call number is never given as the WhatsApp one.
 */
export function contactMetaDescription({
  name,
  phone,
  whatsapp,
  address,
  lang,
}: {
  name: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  lang: "en" | "ur";
}): string {
  const call = phone?.trim() ?? "";
  const wa = whatsapp?.trim() ?? "";
  const both = call && wa && call !== wa;
  const one = call || wa;
  if (lang === "ur") {
    const nums = both ? [`فون: ${call}`, `واٹس ایپ: ${wa}`] : one ? [`فون / واٹس ایپ: ${one}`] : [];
    return [`${name} سے رابطہ کریں`, ...nums, address && `پتہ: ${address}`].filter(Boolean).join("۔ ") + "۔";
  }
  const reach = both ? `call ${call} or WhatsApp ${wa}` : one ? `call or WhatsApp ${one}` : "";
  const visit = address ? `${reach ? (both ? ", or visit us at" : " or visit us at") : ": visit us at"} ${address}` : "";
  return `Contact ${name}${reach ? `: ${reach}` : ""}${visit}.`;
}
