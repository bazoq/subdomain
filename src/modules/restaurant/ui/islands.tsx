"use client";

/*
 * Lazy client islands of modules/restaurant/ui. Server components (templates, module blocks, the
 * barrel) import Client Components from here, never from their files: every Client Component a template can reach
 * lands in the shared layout bundle of all 84 templates, while a `next/dynamic` import is loaded only by pages that
 * render it (server-rendered, chunk preloaded). tests/unit/client-boundaries.test.ts enforces it.
 */
import dynamic from "next/dynamic";

export const CartBar = dynamic(() => import("./cart-bar").then((m) => m.CartBar));
export const CartCountLink = dynamic(() => import("./cart-count").then((m) => m.CartCountLink));
export const CartDrawer = dynamic(() => import("./cart-drawer").then((m) => m.CartDrawer));
export const CheckoutForm = dynamic(() => import("./checkout-form").then((m) => m.CheckoutForm));
export const CustomCakeForm = dynamic(() => import("./custom-cake-form").then((m) => m.CustomCakeForm));
export const ItemCustomizer = dynamic(() => import("./item-customizer").then((m) => m.ItemCustomizer));
export const MenuBrowser = dynamic(() => import("./menu-browser").then((m) => m.MenuBrowser));
export const MenuItemCard = dynamic(() => import("./menu-item-card").then((m) => m.MenuItemCard));
export const OpenBadgeView = dynamic(() => import("./open-badge-client").then((m) => m.OpenBadgeView));
export const OrderLookup = dynamic(() => import("./order-lookup").then((m) => m.OrderLookup));
export const OrderProvider = dynamic(() => import("./order-provider").then((m) => m.OrderProvider));
export const OrderSizeLabel = dynamic(() => import("./order-tracker").then((m) => m.OrderSizeLabel));
export const OrderTracker = dynamic(() => import("./order-tracker").then((m) => m.OrderTracker));
export const ReservationForm = dynamic(() => import("./reservation-form").then((m) => m.ReservationForm));
