import "server-only";
import { AuthError } from "@/server/auth/guards";
import { dbErrorMessage } from "@/server/db";
import { fail, type ActionResult } from "@/lib/action-result";
import { errorFields, log } from "@/lib/log";

/**
 * Failure result for a super admin Server Action's `catch`. Only messages that are meant for the user reach the
 * browser: guard errors (AuthError) and the plain-language database messages of `dbErrorMessage` (duplicate,
 * missing record, linked data, concurrent change). Anything else is logged with its details as `super.<what>_failed`
 * and answered with a generic sentence, so Prisma invocation text, SQL or stack fragments never reach the page.
 */
export function superFailure(e: unknown, what: string): ActionResult<never> {
  if (e instanceof AuthError) return fail(e.message);
  log.error(`super.${what}_failed`, errorFields(e));
  return fail(dbErrorMessage(e));
}
