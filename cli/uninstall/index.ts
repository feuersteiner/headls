import { command, param } from "clinguini";
import { json, notImplemented } from "../utils.ts";

export const uninstall = command({
  name: "uninstall",
  description: "Remove a package from the project tools.",
  params: [param({ name: "package", description: "Package to remove." })],
  flags: [json],
  handler: notImplemented,
});
