import { command, flag, param } from "clinguini";
import { json, notImplemented } from "../../utils.ts";

export const add = command({
  name: "add",
  description: "Create a task and return its ID.",
  params: [param({ name: "title", description: "Task title." })],
  flags: [
    flag({ name: "id", type: "string", description: "Choose a task ID." }),
    flag({ name: "owner", type: "string", description: "Assign the task to a person." }),
    flag({ name: "reviewer", type: "string", description: "Add a reviewer by ID." }),
    json,
  ],
  handler: notImplemented,
});
