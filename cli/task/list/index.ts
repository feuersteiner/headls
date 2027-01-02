import { command, flag, type Flag } from "clinguini";
import type { TaskStatus } from "../../../src/tasks/index.ts";
import { fail, json, notImplemented } from "../../utils.ts";

const filters = [
  flag({ name: "open", type: "boolean", description: "Show open tasks (default)." }),
  flag({ name: "closed", type: "boolean", description: "Show tasks closed without applying changes." }),
  flag({ name: "done", type: "boolean", description: "Show completed tasks." }),
] satisfies (Flag & { name: "open" | TaskStatus })[];

/** CLI `--open` includes todo, doing and review. `--done` shows completed tasks. */
export type TaskFilter = (typeof filters)[number]["name"];

export const list = command({
  name: "list",
  description: "List visible tasks, newest first.",
  flags: [
    flag({ name: "mine", type: "boolean", description: "Show only tasks you own." }),
    ...filters,
    json,
  ],
  handler(args) {
    if (filters.filter(({ name }) => args.flags[name]).length > 1) {
      return fail(args, "Choose only one of --open, --closed or --done.", 2);
    }
    return notImplemented(args);
  },
});
