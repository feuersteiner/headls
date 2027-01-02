import { command } from "clinguini";
import { add } from "./add/index.ts";

export const change = command({
  name: "change",
  description: "Record selected edits on a task.",
  commands: [add],
});
