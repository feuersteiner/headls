import { command } from "clinguini";
import { approve } from "./approve/index.ts";
import { reject } from "./reject/index.ts";
import { request } from "./request/index.ts";

export const review = command({
  name: "review",
  description: "Request and respond to task reviews.",
  commands: [request, approve, reject],
});
