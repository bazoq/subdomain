"use client";

import { Check, Trash2, X } from "lucide-react";
import { ActionButton } from "@/components/admin/action-button";
import { deleteReview, moderateReview } from "../admin-actions";

/** Approve / Reject / Delete buttons of one review card (admin). Delete and un-publishing ask for confirmation. */
export function AdminReviewActions({ id, status, canDelete, label }: { id: string; status: string; canDelete: boolean; label: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "APPROVED" ? (
        <ActionButton variant="success" action={() => moderateReview(id, "APPROVED")} aria-label={`Approve and publish the review ${label}`}>
          <Check aria-hidden="true" /> Approve
        </ActionButton>
      ) : null}
      {status !== "REJECTED" ? (
        <ActionButton
          variant="secondary"
          action={() => moderateReview(id, "REJECTED")}
          aria-label={`Reject the review ${label}`}
          confirm={
            status === "APPROVED"
              ? { title: "Un-publish this review?", message: "It disappears from the product page and from the rating. You can approve it again later.", confirmLabel: "Reject" }
              : undefined
          }
        >
          <X aria-hidden="true" /> Reject
        </ActionButton>
      ) : null}
      {canDelete ? (
        <ActionButton
          variant="ghost"
          className="text-red-600"
          action={() => deleteReview(id)}
          aria-label={`Delete the review ${label}`}
          confirm={{ title: "Delete this review?", message: "The review is removed for good. To only hide it, reject it instead.", confirmLabel: "Delete" }}
        >
          <Trash2 aria-hidden="true" /> Delete
        </ActionButton>
      ) : null}
    </div>
  );
}
