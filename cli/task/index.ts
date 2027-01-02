import { command } from "clinguini";
import { add } from "./add/index.ts";
import { close } from "./close/index.ts";
import { list } from "./list/index.ts";
import { show } from "./show/index.ts";

export const task = command({
  name: "task",
  description: "Create, browse and close tasks.",
  commands: [add, list, show, close],
});
