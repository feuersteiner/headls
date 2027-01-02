import { command, param } from "clinguini";
import { json, notImplemented } from "../utils.ts";

export const install = command({
  name: "install",
  description: "Install all configured tools or add a package.",
  params: [param({ name: "package", optional: true, description: "Package to add." })],
  flags: [json],
  handler: notImplemented,
});
