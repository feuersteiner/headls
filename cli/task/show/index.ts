import { command } from "clinguini";
import { json, notImplemented, taskId } from "../../utils.ts";

export const show = command({
  name: "show",
  description: "Show task details, changes, checks and pending approvals.",
  params: [taskId],
  flags: [json],
  handler: notImplemented,
});
