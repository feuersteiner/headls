import { command } from "clinguini";
import { json, notImplemented, taskFlag } from "../../utils.ts";

export const run = command({
  name: "run",
  description: "Run the checks that apply to a task.",
  flags: [taskFlag, json],
  handler: notImplemented,
});
