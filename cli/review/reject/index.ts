import { command } from "clinguini";
import { json, notImplemented, taskId } from "../../utils.ts";

export const reject = command({
  name: "reject",
  description: "Return the task for revision.",
  params: [taskId],
  flags: [json],
  handler: notImplemented,
});
