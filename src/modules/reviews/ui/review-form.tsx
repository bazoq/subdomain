"use client";

import * as React from "react";
import Link from "next/link";
import { PenLine, Star } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  ACCOUNT_HINT_COOKIE,
  ACCOUNT_PATHS,
} from "@/server/customer-auth/constants";
import {
  ERR_TEXT,
  Field,
  FormBanner,
  IDLE,
  SubmitButton,
  clearFieldError,
  toState,
  useFocusAfterFail,
  type FormState,
} from "@/modules/accounts/ui/form-kit";
import { loadMyReview, submitReview, type MyReviewState } from "../actions";
import { REVIEW_LIMITS, WRITE_REVIEW_HASH, WRITE_REVIEW_PARAM } from "../rules";
import { reviewMessages, rui } from "../strings";

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
const noSubscribe = () => () => {};
/** JS-readable "signed in" hint (it grants nothing: the action checks the real session). */
const readHint = () =>
  document.cookie
    .split(";")
    .some((c) => c.trim() === `${ACCOUNT_HINT_COOKIE}=1`);
const serverHint = () => null;
const IDLE_RESULT = { ok: false as const, message: "" };

/**
 * "Write a review" on the cached product page. Guests get a sign-in link that comes back here with the form open
 * (?review=1); signed-in customers open an inline form, prefilled with their own review when they wrote one (a second
 * submit edits it and sends it for approval again). Links to "#write-review" (account order page) open it too.
 */
export function ReviewForm({
  productId,
  productSlug,
  lang,
}: {
  productId: string;
  productSlug: string;
  lang: Lang;
}) {
  const hint = React.useSyncExternalStore(noSubscribe, readHint, serverHint);
  const [expired, setExpired] = React.useState(false);
  const signedIn = hint === true && !expired;
  const [open, setOpen] = React.useState(false);
  const [mine, setMine] = React.useState<MyReviewState | null>(null);
  const [state, setState] = React.useState<FormState>(IDLE);
  // the line above the opener: "thanks" after a submit, or an error when the form could not load
  const [notice, setNotice] = React.useState<FormState | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [rating, setRating] = React.useState(0);
  const formRef = React.useRef<HTMLFormElement>(null);
  const bannerRef = React.useRef<HTMLDivElement>(null);
  const openerRef = React.useRef<HTMLButtonElement>(null);
  const signInRef = React.useRef<HTMLAnchorElement>(null);
  const failed = useFocusAfterFail(formRef, bannerRef);
  const formId = `review-form-${productId}`;
  const back = `/shop/${productSlug}?${WRITE_REVIEW_PARAM}=1`;
  const signInHref = `${ACCOUNT_PATHS.login}?next=${encodeURIComponent(back)}`;

  // Where focus goes once the next render is committed. Set just before a state change that replaces the focused
  // element: after an await, React renders on its own schedule, so a requestAnimationFrame can run before the new
  // element exists.
  const focusNext = React.useRef<"opener" | "banner" | "field" | null>(null);
  React.useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "opener") openerRef.current?.focus();
    else if (target === "banner") bannerRef.current?.focus();
    else formRef.current?.querySelector<HTMLElement>("input[name=rating]:checked, input[name=rating]")?.focus();
  });

  const openForm = React.useCallback(async () => {
    setOpen(true);
    setNotice(null);
    setMine(null);
    const res = await loadMyReview(productId).catch(() => null);
    if (!res) {
      // network or server error: close the form (the opener stays for a retry) and say so
      setOpen(false);
      setNotice({ errors: {}, message: t(rui.loadFailed, lang), ok: false });
      focusNext.current = "opener";
      return;
    }
    if (!res.signedIn) {
      // the hint cookie outlived the session: show the sign-in link instead
      setExpired(true);
      setOpen(false);
      return;
    }
    focusNext.current = "field";
    setMine(res);
    if (res.review) setRating(res.review.rating);
  }, [productId, lang]);

  // ?review=1 (back from sign-in) or #write-review (account order page): open the form, or point at the sign-in link.
  // The URL is read once (the ?review=1 marker is then removed); the action runs on the next frame, after hydration.
  const askedRef = React.useRef<boolean | null>(null);
  React.useEffect(() => {
    if (hint === null) return;
    if (askedRef.current === null) {
      const url = new URL(window.location.href);
      askedRef.current =
        url.searchParams.get(WRITE_REVIEW_PARAM) === "1" ||
        url.hash === `#${WRITE_REVIEW_HASH}`;
      if (url.searchParams.has(WRITE_REVIEW_PARAM)) {
        url.searchParams.delete(WRITE_REVIEW_PARAM);
        window.history.replaceState(
          window.history.state,
          "",
          url.pathname + url.search + url.hash,
        );
      }
    }
    if (!askedRef.current) return;
    const frame = requestAnimationFrame(() => {
      askedRef.current = false;
      document.getElementById("reviews")?.scrollIntoView({ block: "start" });
      if (hint) void openForm();
      else signInRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [hint, openForm]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await submitReview(
        IDLE_RESULT,
        new FormData(e.currentTarget),
      );
      if (!res.ok && res.signIn) {
        setExpired(true);
        setOpen(false);
        return;
      }
      const next = toState(res, t(reviewMessages.signIn, lang));
      if (res.ok) {
        setNotice({ errors: {}, message: next.message, ok: true });
        setOpen(false);
        setState(IDLE);
        focusNext.current = "banner";
      } else {
        setState(next);
        failed();
      }
    } catch {
      setState({ errors: {}, message: t(rui.loadFailed, lang), ok: false });
      failed();
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn) {
    return (
      <div className="space-y-2">
        <Link
          ref={signInRef}
          href={signInHref}
          className="t-btn t-btn-outline min-h-11 w-full gap-2 px-5 text-sm sm:w-auto"
        >
          <PenLine className="size-4" aria-hidden="true" />
          {t(hint === null ? rui.write : rui.signIn, lang)}
        </Link>
        <p className="text-xs text-t-muted-fg">{t(rui.signInHint, lang)}</p>
      </div>
    );
  }

  const review = mine?.signedIn ? mine.review : null;
  const statusNote = review
    ? review.status === "PENDING"
      ? rui.pendingNote
      : review.status === "REJECTED"
        ? rui.rejectedNote
        : rui.approvedNote
    : null;
  const err = (name: string) => state.errors[name];

  return (
    <div className="space-y-3">
      {notice ? <FormBanner state={notice} bannerRef={bannerRef} /> : null}
      {!open ? (
        <button
          ref={openerRef}
          type="button"
          aria-expanded={false}
          aria-controls={formId}
          onClick={() => void openForm()}
          className="t-btn t-btn-outline min-h-11 w-full gap-2 px-5 text-sm sm:w-auto"
        >
          <PenLine className="size-4" aria-hidden="true" />
          {t(notice?.ok || review ? rui.edit : rui.write, lang)}
        </button>
      ) : (
        <form
          id={formId}
          ref={formRef}
          noValidate
          onSubmit={(e) => void onSubmit(e)}
          aria-labelledby={`${formId}-title`}
          className="space-y-4 rounded-[var(--t-radius)] border border-t-border bg-t-card p-4 sm:p-5"
        >
          <h3
            id={`${formId}-title`}
            className="font-heading text-lg font-semibold"
          >
            {t(review ? rui.edit : rui.formTitle, lang)}
          </h3>
          {statusNote ? (
            <p className="text-sm text-t-muted-fg">{t(statusNote, lang)}</p>
          ) : null}
          {!mine ? (
            <p role="status" className="text-sm text-t-muted-fg">
              {t(rui.loading, lang)}
            </p>
          ) : null}
          <FormBanner state={state} bannerRef={bannerRef} />
          <input type="hidden" name="productId" value={productId} />
          {/* honeypot: hidden from people, filled by bots */}
          <div
            aria-hidden="true"
            className="absolute -start-[9999px] size-px overflow-hidden"
          >
            <label>
              Website
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                defaultValue=""
              />
            </label>
          </div>

          {/* the fields render once the customer's own review is loaded: typing into them earlier would be lost when the
              loaded values arrive */}
          {mine ? (
            <>
              {/* the group carries the error (focused after a failed submit); radios cannot take aria-invalid */}
              <fieldset
                role="radiogroup"
                aria-labelledby={`${formId}-rating-label`}
                aria-required="true"
                aria-invalid={err("rating") ? true : undefined}
                aria-describedby={
                  err("rating") ? `${formId}-rating-err` : undefined
                }
                tabIndex={-1}
                className="outline-none"
              >
                <legend
                  id={`${formId}-rating-label`}
                  className="mb-1 block text-sm font-medium"
                >
                  {t(rui.rating, lang)}
                  <span aria-hidden="true" className="ms-0.5">
                    *
                  </span>
                </legend>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label
                      key={n}
                      className="flex size-11 cursor-pointer items-center justify-center rounded-[var(--t-radius)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-t-primary"
                    >
                      <input
                        type="radio"
                        name="rating"
                        value={n}
                        checked={rating === n}
                        onChange={() => {
                          setRating(n);
                          setState((s) => clearFieldError(s, "rating"));
                        }}
                        className="sr-only"
                      />
                      <Star
                        className={cn(
                          "size-7",
                          n <= rating
                            ? "fill-current text-amber-500"
                            : "text-t-muted-fg",
                        )}
                        aria-hidden="true"
                      />
                      <span className="sr-only">
                        {n === 1
                          ? t(rui.ratingOptionOne, lang)
                          : fill(t(rui.ratingOption, lang), { s: n })}
                      </span>
                    </label>
                  ))}
                </div>
                {err("rating") ? (
                  <p
                    id={`${formId}-rating-err`}
                    className={cn("mt-1 text-xs", ERR_TEXT)}
                  >
                    {err("rating")}
                  </p>
                ) : null}
              </fieldset>

              <Field
                id={`${formId}-name`}
                name="name"
                label={t(rui.name, lang)}
                state={state}
                lang={lang}
                required
                autoComplete="name"
                minLength={REVIEW_LIMITS.nameMin}
                maxLength={REVIEW_LIMITS.nameMax}
                defaultValue={mine?.signedIn ? mine.name : ""}
                onChange={() => setState((s) => clearFieldError(s, "name"))}
              />
              <Field
                id={`${formId}-title-input`}
                name="title"
                label={t(rui.reviewTitle, lang)}
                state={state}
                lang={lang}
                dir="auto"
                maxLength={REVIEW_LIMITS.titleMax}
                placeholder={t(rui.reviewTitlePh, lang)}
                defaultValue={review?.title ?? ""}
                onChange={() => setState((s) => clearFieldError(s, "title"))}
              />
              <div>
                <label
                  htmlFor={`${formId}-body`}
                  className="mb-1 block text-sm font-medium"
                >
                  {t(rui.body, lang)}
                  <span aria-hidden="true" className="ms-0.5">
                    *
                  </span>
                </label>
                <textarea
                  id={`${formId}-body`}
                  name="body"
                  required
                  dir="auto"
                  rows={5}
                  minLength={REVIEW_LIMITS.bodyMin}
                  maxLength={REVIEW_LIMITS.bodyMax}
                  defaultValue={review?.body ?? ""}
                  aria-invalid={err("body") ? true : undefined}
                  aria-describedby={[
                    `${formId}-body-hint`,
                    err("body") ? `${formId}-body-err` : null,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onChange={() => setState((s) => clearFieldError(s, "body"))}
                  className="t-input min-h-32"
                />
                <p
                  id={`${formId}-body-hint`}
                  className="mt-1 text-xs text-t-muted-fg"
                >
                  {fill(t(rui.bodyHelp, lang), { n: REVIEW_LIMITS.bodyMin })}
                </p>
                {err("body") ? (
                  <p
                    id={`${formId}-body-err`}
                    className={cn("mt-1 text-xs", ERR_TEXT)}
                  >
                    {err("body")}
                  </p>
                ) : null}
              </div>
              <p className="text-xs text-t-muted-fg">
                {t(rui.moderationNote, lang)}
              </p>
            </>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setState(IDLE);
                focusNext.current = "opener";
              }}
              className="t-btn t-btn-ghost min-h-11 px-5 text-sm"
            >
              {t(rui.cancel, lang)}
            </button>
            <SubmitButton
              busy={busy}
              label={t(review ? rui.update : rui.submit, lang)}
              busyLabel={t(rui.loading, lang)}
              disabled={!mine}
              className="min-h-11 sm:w-auto sm:px-6"
            />
          </div>
        </form>
      )}
    </div>
  );
}
