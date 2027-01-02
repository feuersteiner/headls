import { command } from "clinguini";
import { json, notImplemented, taskId } from "../../utils.ts";

export const approve = command({
  name: "approve",
  description: "Approve the current task review.",
  params: [taskId],
  flags: [json],
  handler: notImplemented,
});
