/** Admin includes write, write includes read, and root admin is owner. */
export type Access = "read" | "write" | "admin";

/**
 * Every scope includes the matched path. `self` covers only that path.
 * `children` adds immediate children and `tree` adds all descendants.
 */
export type Scope = "self" | "children" | "tree";

/** On disk, use the person ID or `team/<id>`. */
export interface Subject {
  readonly kind: "person" | "team";
  readonly id: string;
}

export interface AccessRequest {
  readonly subject: Subject;
  /** Path relative to the organization root. */
  readonly path: string;
  readonly access: Access;
}

export interface Grant {
  readonly subject: Subject;
  /** Glob relative to the directory that declares the grant. */
  readonly path: string;
  readonly access: Access;
  readonly scope: Scope;
}

export interface DirectoryRules {
  readonly exclusive: boolean;
  readonly grants: readonly Grant[];
}

export interface Team {
  readonly id: string;
  /** Person IDs. */
  readonly members: string[];
}

export interface AccessPolicy {
  /** Person IDs. */
  readonly people: string[];
  readonly teams: Team[];
  /** Directory paths relative to the organization root, with "." for root. */
  readonly directories: Readonly<Record<string, DirectoryRules>>;
}

/**
 * Deny unknown subjects and deny by default. Person checks combine personal
 * grants with grants from current team memberships. Team queries consider
 * only grants to that team. Always check actions against current policy for
 * the authenticated person, including actions by delegated agents.
 * Exclusive directories drop inherited grants, including admin.
 * Checks and review requirements still apply.
 */
export type CanAccess = (policy: AccessPolicy, request: AccessRequest) => boolean;
