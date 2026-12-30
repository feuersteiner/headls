/** CLI `--open` includes todo, doing and review. `--done` shows completed tasks. */
export type TaskStatus = "todo" | "doing" | "done" | "review" | "closed";

export interface Task {
  readonly id: string;
  readonly title: string;
  readonly creatorId: string;
  readonly ownerId: string;
  readonly reviewerIds: string[];
  readonly acceptanceTests: string[];
  readonly changeIds: string[];
  readonly status: TaskStatus;
}

/**
 * Tasks start in `todo` with no changes. The authenticated creator owns the task
 * by default. Reviewers and acceptance tests default to empty lists.
 * Explicit IDs must be unique. For omitted IDs, use the kebab-case title and
 * append a random number only on collision until the ID is unique.
 */
export interface AddTaskInput {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly ownerId?: string;
  readonly reviewerIds?: string[];
  readonly tests?: string[];
}

export type TaskEvent =
  | "added"
  | "started"
  | "review-requested"
  | "review-approved"
  | "review-rejected"
  | "review-expired"
  | "completed"
  | "closed";

/**
 * Pure transition for validated events only. `added` creates a task in todo
 * and is invalid for an existing task. `started` moves todo to doing.
 * `review-requested` moves doing to review when the owner requests review after checks pass.
 * `review-approved` records one reviewer's decision and keeps the task in review.
 * Review returns to doing when a reviewer asks for changes (`review-rejected`)
 * or relevant edits require fresh review (`review-expired`).
 * Unrelated edits preserve checks and approvals.
 * Only `completed` moves review to done, after checks pass, all required
 * approvals are in place and changes are applied.
 * `closed` ends active work without applying changes.
 * Closed and done are terminal. Invalid transitions return undefined.
 */
export type NextTaskStatus = (
  status: TaskStatus,
  event: TaskEvent,
) => TaskStatus | undefined;
