import { command } from "clinguini";
import { add } from "./add/index.ts";

export const reviewer = command({
  name: "reviewer",
  description: "Manage task reviewers.",
  commands: [add],
});
