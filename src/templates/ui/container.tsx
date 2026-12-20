import type * as React from "react";
import { cn } from "@/lib/utils";

/* Client-safe layout primitive: Client Components import it from here, never from the `@/templates/ui` barrel. */
export function Container({ className, children, as: Tag = "div" }: { className?: string; children: React.ReactNode; as?: "div" | "section" | "nav" | "header" | "footer" }) {
  return <Tag className={cn("t-container", className)}>{children}</Tag>;
}
