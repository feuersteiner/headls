import type { FileChange } from "../changes/index.ts";

export interface Check {
  /** Configured script name. */
  readonly name: string;
  /** Directory whose `.config.headls` defines the check. */
  readonly directory: string;
}

export type CheckResult =
  | { readonly check: Check; readonly passed: true }
  | {
      readonly check: Check;
      readonly passed: false;
      readonly message?: string;
    };

/**
 * Without a diff, check the current task on demand or before review.
 * With a diff, check exactly those edits on top of the current task.
 * Enforce the caller's current permissions. Select checks only from trusted
 * current `.config.headls` files at the root and in applicable directories.
 * Inherited checks apply even under `exclusive`. Checks run in isolation
 * with read access to all files. Their edits stay isolated.
 *
 * Return results in order, stopping at the first failure. On failure, preserve
 * drafts and history and block recording changes or requesting review.
 * Removing a required check waives only that check for this task and requires
 * approval from an admin of its defining directory before task completion.
 */
export type RunChecks = (
  taskId: string,
  diff?: FileChange[],
) => Promise<CheckResult[]>;
