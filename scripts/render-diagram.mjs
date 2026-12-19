#!/usr/bin/env node
import { execute } from "./cli/execute.mjs";
process.exitCode = (await execute(process.argv.slice(2))) ?? 0;
