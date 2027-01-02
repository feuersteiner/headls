#!/usr/bin/env node
import { clinguini, command } from "clinguini";
import { change } from "./change/index.ts";
import { check } from "./check/index.ts";
import { init } from "./init/index.ts";
import { install } from "./install/index.ts";
import { review } from "./review/index.ts";
import { reviewer } from "./reviewer/index.ts";
import { run } from "./run/index.ts";
import { task } from "./task/index.ts";
import { uninstall } from "./uninstall/index.ts";

const headls = command({
  name: "headls",
  description: "Manage tasks, changes and reviews.",
  commands: [init, install, uninstall, run, task, change, reviewer, check, review],
  utils: { help: true },
});

await clinguini(headls);

export type { Command as CliCommand } from "clinguini";
export type { TaskFilter } from "./task/list/index.ts";

/** 0 for success, 1 for failure, 2 for invalid arguments. */
export type ExitCode = 0 | 1 | 2;

/** Results go to stdout and errors to stderr in both output modes. */
export interface CliResult {
  readonly exitCode: ExitCode;
  readonly stdout: string;
  readonly stderr: string;
}

/**
 * Bound to the current directory, caller and prompts. Args exclude the executable.
 * Forward extra `run` arguments to the script. Convert selected paths to exact
 * edits before recording a change. Resolve the task's current review ID before
 * approving or rejecting. In plain text and JSON modes, the primitives enforce
 * current permissions and required checks.
 */
export type RunCli = (args: string[]) => Promise<CliResult>;
