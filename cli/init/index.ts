import { command } from "clinguini";
import { json, notImplemented } from "../utils.ts";

export const init = command({
  name: "init",
  description: "Start a local organization in the current directory.",
  flags: [json],
  handler: notImplemented,
});
