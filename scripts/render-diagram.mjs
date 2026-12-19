#!/usr/bin/env node
import { execute } from "./cli/execute.mjs";
await execute(process.argv.slice(2));
