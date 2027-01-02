import { command, flag, param } from "clinguini";
import { json, notImplemented, taskFlag } from "../../utils.ts";

export const add = command({
  name: "add",
  description: "Save edits from one or more files as a change.",
  params: [param({ name: "title", description: "Change title." })],
  rest: { name: "files", description: "Paths to the edited files." },
  flags: [
    taskFlag,
    flag({ name: "agent", type: "string", description: "Record the agent name." }),
    flag({ name: "model", type: "string", description: "Record the model name." }),
    json,
  ],
  handler: notImplemented,
});
