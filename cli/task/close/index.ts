import { command } from "clinguini";
import { json, notImplemented, taskId } from "../../utils.ts";

export const close = command({
  name: "close",
  description: "Close a task without applying its changes.",
  params: [taskId],
  flags: [json],
  handler: notImplemented,
});
