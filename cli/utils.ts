import { flag, param, type Handler } from "clinguini";

export const json = flag({
  name: "json",
  type: "boolean",
  description: "Write machine-readable JSON.",
});
export const taskId = param({ name: "id", description: "Task ID." });

export function fail({ flags }: Parameters<Handler>[0], message: string, code: 1 | 2) {
  console.error(flags.json ? JSON.stringify({ error: message }) : message);
  process.exitCode = code;
}

export const notImplemented: Handler = (args) => {
  fail(args, "Command not implemented.", 1);
};
