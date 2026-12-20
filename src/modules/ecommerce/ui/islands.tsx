"use client";

/*
 * Lazy client islands of modules/ecommerce/ui. Server components (templates, module blocks, the
 * barrel) import Client Components from here, never from their files: every Client Component a template can reach
 * lands in the shared layout bundle of all 84 templates, while a `next/dynamic` import is loaded only by pages that
 * render it (server-rendered, chunk preloaded). tests/unit/client-boundaries.test.ts enforces it.
 */
import dynamic from "next/dynamic";

export const AddToCart = dynamic(() => import("./add-to-cart").then((m) => m.AddToCart));
export const CartButton = dynamic(() => import("./cart-button").then((m) => m.CartButton));
export const CartDrawer = dynamic(() => import("./cart-drawer").then((m) => m.CartDrawer));
export const CartLine = dynamic(() => import("./cart-line").then((m) => m.CartLine));
export const CartPage = dynamic(() => import("./cart-page").then((m) => m.CartPage));
export const CartProvider = dynamic(() => import("./cart-provider").then((m) => m.CartProvider));
export const CheckoutForm = dynamic(() => import("./checkout-form").then((m) => m.CheckoutForm));
export const OrderTracker = dynamic(() => import("./order-tracker").then((m) => m.OrderTracker));
export const PaymentStatusChip = dynamic(() => import("./payment-panel").then((m) => m.PaymentStatusChip));
export const PaymentPanel = dynamic(() => import("./payment-panel").then((m) => m.PaymentPanel));
export const ProductGallery = dynamic(() => import("./product-gallery").then((m) => m.ProductGallery));
export const QuickAddButton = dynamic(() => import("./quick-add").then((m) => m.QuickAddButton));
export const ShopFilters = dynamic(() => import("./shop-filters").then((m) => m.ShopFilters));
