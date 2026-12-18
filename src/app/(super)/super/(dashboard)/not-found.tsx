import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Not found" };

/** 404 inside the super admin shell (unknown tenant id, deleted blog post, …). */
export default function SuperAdminNotFound() {
  return (
    <>
      <PageHeader title="Not found" />
      <EmptyState
        icon={<SearchX />}
        title="This record does not exist"
        description="It was deleted or the link is wrong. It may have been removed by another super user."
        action={
          <Link href="/super" className={buttonVariants({ variant: "outline" })}>
            Back to overview
          </Link>
        }
      />
    </>
  );
}
