import { command, param } from "clinguini";
import { json, notImplemented } from "../utils.ts";

export const run = command({
  name: "run",
  description: "Run a configured script. Use -- to forward all remaining flags.",
  params: [param({ name: "script", description: "Configured script name." })],
  rest: {
    name: "args",
    optional: true,
    forward: true,
    description: "Arguments to forward.",
  },
  flags: [json],
  handler: notImplemented,
});
