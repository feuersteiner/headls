/**
 * Removed lines must match the original file at `start`.
 * Line strings retain line endings when present.
 */
export interface Hunk {
  /** One-based original line. Insert before this line, or at line count + 1 to append. */
  readonly start: number;
  readonly removed: string[];
  readonly added: string[];
}

export type FileOperation = "add" | "edit" | "delete";

export interface FileChange {
  /** Path relative to the organization root. */
  readonly path: string;
  readonly operation: FileOperation;
  readonly hunks: Hunk[];
}

export interface AddChangeInput {
  readonly taskId: string;
  readonly title: string;
  /** The CLI selects one or more files. The primitive receives their edits. */
  readonly diff: FileChange[];
  readonly agent?: string;
  readonly model?: string;
}

/**
 * Trusted context supplies the ID, author, timestamp and ancestry.
 * The acting person is always the author, even when an agent did the work.
 */
export interface Change extends AddChangeInput {
  readonly id: string;
  readonly authorId: string;
  /** ISO 8601 timestamp. */
  readonly recordedAt: string;
  /** Immediate predecessors in history, including where parallel work joins. */
  readonly parentIds: string[];
}

/**
 * Bound to the current caller and organization. Recheck permissions and run
 * all required checks on the exact selected edits before recording them.
 * Append one immutable entry for only those edits to the specified task.
 * Other edits stay pending across restarts. Changes stay separate until
 * task completion. Denials and failed checks reject without changing history
 * or losing drafts.
 */
export type AddChange = (input: AddChangeInput) => Promise<Change>;

/**
 * Bound to the current caller and organization. Enforce current read
 * permissions and return history in the task's `changeIds` order.
 */
export type ListChanges = (taskId: string) => Promise<Change[]>;
