import { command } from "clinguini";
import { run } from "./run/index.ts";

export const check = command({
  name: "check",
  description: "Check task changes against project rules.",
  commands: [run],
});
