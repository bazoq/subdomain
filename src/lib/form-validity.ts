import type * as React from "react";

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Urdu text for the browser's own required/range/type bubbles (the native text follows the browser locale, so it was English on Urdu pages). */
function urduValidityMessage(v: ValidityState): string {
  if (v.valueMissing) return "براہ کرم یہ خانہ پُر کریں۔";
  if (v.rangeUnderflow || v.rangeOverflow || v.stepMismatch) return "براہ کرم درست حد کے اندر قدر لکھیں۔";
  if (v.tooShort || v.tooLong) return "براہ کرم درست لمبائی کی معلومات لکھیں۔";
  if (v.typeMismatch || v.patternMismatch || v.badInput) return "براہ کرم درست معلومات لکھیں۔";
  return "";
}

function isField(el: EventTarget | null): el is Field {
  return !!el && "setCustomValidity" in (el as object) && "validity" in (el as object);
}

/**
 * Spread on a `<form>` that keeps native constraint validation: on Urdu pages the bubble text becomes Urdu.
 * The custom message is set inside the `invalid` event (before the browser shows the bubble) and cleared on the next
 * input, so the field's real validity is re-checked on every submit. English pages keep the browser's own text.
 */
export function localizedValidityProps(lang: "en" | "ur"): Pick<React.FormHTMLAttributes<HTMLFormElement>, "onInvalidCapture" | "onInputCapture" | "onChangeCapture"> {
  if (lang !== "ur") return {};
  const reset = (e: React.SyntheticEvent) => {
    if (isField(e.target)) e.target.setCustomValidity("");
  };
  return {
    onInvalidCapture: (e) => {
      const el = e.target;
      if (!isField(el)) return;
      el.setCustomValidity("");
      const msg = urduValidityMessage(el.validity);
      if (msg) el.setCustomValidity(msg);
    },
    onInputCapture: reset,
    // selects and date/time pickers can change without an input event in some browsers
    onChangeCapture: reset,
  };
}
