"use client";

import * as React from "react";
import { useActionState } from "react";
import { Eye, EyeOff, Lock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { idle, type ActionResult } from "@/lib/action-result";

/**
 * Sign-in form of the tenant admin and the super admin. The server message (always the same generic text for a wrong
 * user / password / lock, see src/server/auth/actions.ts) is announced (role="alert"), linked to both fields and
 * moves focus back to the username so a keyboard / screen-reader user can retry at once. The typed username is kept
 * after a failed attempt (React 19 resets uncontrolled form fields after an action).
 */
export function LoginForm({
  action,
  title,
  subtitle,
  next,
}: {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  title: string;
  subtitle?: string;
  next?: string;
}) {
  const [state, formAction, pending] = useActionState(action, idle);
  const [username, setUsername] = React.useState("");
  const [show, setShow] = React.useState(false);
  const userRef = React.useRef<HTMLInputElement>(null);
  const errorId = React.useId();
  const failed = Boolean(state.message && !state.ok);

  // after a failed attempt: focus the username (its value is kept) so the user can correct and resubmit
  React.useEffect(() => {
    if (failed) userRef.current?.focus();
  }, [state, failed]);

  return (
    <form action={formAction} className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
      </div>
      <div id={errorId} role="alert" aria-live="assertive">
        {failed ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.message}</p> : null}
      </div>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <Label htmlFor="username">Username</Label>
        <div className="relative">
          <User className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input
            ref={userRef}
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={64}
            className="ps-9"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-invalid={failed || undefined}
            aria-describedby={failed ? errorId : undefined}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={200}
            className="pe-11 ps-9"
            aria-invalid={failed || undefined}
            aria-describedby={failed ? errorId : undefined}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute end-0.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            aria-controls="password"
          >
            {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
      <Button type="submit" className="w-full" size="lg" loading={pending}>
        Sign in
      </Button>
    </form>
  );
}
