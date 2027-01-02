import { command, param } from "clinguini";
import { json, notImplemented, taskFlag } from "../../utils.ts";

export const add = command({
  name: "add",
  description: "Add a reviewer to a task.",
  params: [param({ name: "reviewer", description: "Reviewer ID." })],
  flags: [taskFlag, json],
  handler: notImplemented,
});
