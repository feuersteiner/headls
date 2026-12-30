export type ReviewDecision = "approved" | "rejected";

export interface ReviewResponse {
  /** Derived from the current caller. Agents share the acting person's identity. */
  readonly reviewerId: string;
  readonly decision: ReviewDecision;
  /** ISO 8601 timestamp. */
  readonly recordedAt: string;
}

/**
 * Relevant changes to the work, dependencies or applicable rules invalidate
 * checks and approvals and return the task to doing. Unrelated edits preserve both.
 */
export interface Review {
  /** Fresh for each request and bound to the exact work under review. */
  readonly id: string;
  readonly taskId: string;
  readonly reviewerIds: string[];
  readonly responses: ReviewResponse[];
  readonly pendingReviewerIds: string[];
  /** Directories that defined removed required checks and still need admin approval. */
  readonly pendingAdminPaths: string[];
}

/**
 * All review operations are bound to the current caller. Only the owner can
 * move a task from doing to review after all applicable checks pass.
 * Task reviewers add to inherited requirements.
 * Removing a required check waives only that check for this task alone.
 */
export type RequestReview = (taskId: string) => Promise<Review>;

/**
 * Only currently eligible reviewers can approve. Reject stale review IDs.
 * Self-approval requires explicit permission under the applicable rules.
 * Approval alone never completes the task.
 */
export type ApproveReview = (reviewId: string) => Promise<Review>;

/**
 * Only currently eligible reviewers can reject. Reject stale review IDs.
 * Rejection returns the task to doing.
 */
export type RejectReview = (reviewId: string) => Promise<Review>;

/**
 * True only in review with all current checks passing and all required approvals,
 * including approval from a current admin of each directory that defined
 * a removed required check.
 */
export type CanCompleteTask = (taskId: string) => Promise<boolean>;
