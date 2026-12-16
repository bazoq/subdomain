import { describe, expect, it } from "vitest";
import { cartCountLabel, joinList, listSeparator } from "@/modules/shared/i18n-format";
import { trapTarget } from "@/modules/shared/ui/use-dialog-focus";

describe("listSeparator / joinList", () => {
  it("uses the Urdu comma in Urdu and a Latin comma in English", () => {
    expect(listSeparator("en")).toBe(", ");
    expect(listSeparator("ur")).toBe("، ");
    expect(joinList(["Extra cheese", "Olives"], "en")).toBe("Extra cheese, Olives");
    expect(joinList(["اضافی پنیر", "کلاسک ہینڈ ٹاسڈ"], "ur")).toBe("اضافی پنیر، کلاسک ہینڈ ٹاسڈ");
  });
  it("skips empty parts", () => {
    expect(joinList(["A", " ", "", "B"], "en")).toBe("A, B");
    expect(joinList([], "ur")).toBe("");
  });
});

describe("cartCountLabel", () => {
  it("announces the count after the visible label (singular and plural)", () => {
    expect(cartCountLabel("Cart", 2, "en")).toBe("Cart, 2 items");
    expect(cartCountLabel("Cart", 1, "en")).toBe("Cart, 1 item");
    expect(cartCountLabel("Your order", 12, "en")).toBe("Your order, 12 items");
  });
  it("is Urdu with the Urdu comma", () => {
    expect(cartCountLabel("کارٹ", 2, "ur")).toBe("کارٹ، 2 آئٹمز");
    expect(cartCountLabel("کارٹ", 1, "ur")).toBe("کارٹ، 1 آئٹم");
  });
  it("says empty for zero or a bad count", () => {
    expect(cartCountLabel("Cart", 0, "en")).toBe("Cart, empty");
    expect(cartCountLabel("Cart", Number.NaN, "en")).toBe("Cart, empty");
    expect(cartCountLabel("کارٹ", -3, "ur")).toBe("کارٹ، خالی");
  });
  it("groups large counts", () => {
    expect(cartCountLabel("Cart", 1200, "en")).toBe("Cart, 1,200 items");
  });
});

describe("trapTarget (dialog Tab trap)", () => {
  const items = ["close", "link", "checkout"];
  it("wraps Tab from the last item to the first and Shift+Tab from the first to the last", () => {
    expect(trapTarget(items, "checkout", false, true)).toBe("close");
    expect(trapTarget(items, "close", true, true)).toBe("checkout");
  });
  it("leaves moves inside the dialog to the browser", () => {
    expect(trapTarget(items, "close", false, true)).toBeNull();
    expect(trapTarget(items, "link", true, true)).toBeNull();
  });
  it("pulls focus that escaped the dialog back in", () => {
    expect(trapTarget(items, "page-link", false, false)).toBe("close");
    expect(trapTarget(items, "page-link", true, false)).toBe("checkout");
  });
  it("does nothing without focusable items", () => {
    expect(trapTarget([], null, false, false)).toBeNull();
  });
});
