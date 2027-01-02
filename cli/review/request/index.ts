import { command } from "clinguini";
import { json, notImplemented, taskId } from "../../utils.ts";

export const request = command({
  name: "request",
  description: "Request review once all required checks pass.",
  params: [taskId],
  flags: [json],
  handler: notImplemented,
});
