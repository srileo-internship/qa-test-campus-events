#!/usr/bin/env node
// Checks the tools this project needs and writes docs/00-onboarding/environment.md.
//
// Run it with `npm run check:env` (or `node scripts/check-environment.mjs`) from anywhere
// in the repository. It uses only Node.js itself, so it works before `npm ci`.
// It exits with code 1 when a required tool is missing or too old.
// Everything from the `## Notes` heading to the end of the file is yours: the script
// carries it over unchanged each time it rewrites the report.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const reportPath = path.join(root, "docs", "00-onboarding", "environment.md");
const isWindows = process.platform === "win32";

// The Node.js major version the pipeline uses, from .nvmrc.
const pipelineNodeMajor = readPipelineNodeMajor();

const checks = [
  { tool: "Git", required: true, commands: [["git", "--version"]], minimum: "2.30.0" },
  {
    tool: "Node.js",
    required: true,
    commands: [["node", "--version"]],
    minimum: "22.13.0",
    expectedMajor: pipelineNodeMajor,
  },
  { tool: "npm", required: true, commands: [["npm", "--version"]], minimum: "10.0.0" },
  {
    tool: "Docker or Podman",
    required: true,
    commands: [
      ["docker", "--version"],
      ["podman", "--version"],
    ],
  },
  { tool: "PostgreSQL client (psql)", required: false, commands: [["psql", "--version"]] },
  { tool: "Visual Studio Code", required: false, commands: [["code", "--version"]] },
];

const rows = checks.map(runCheck);
const failures = rows.filter((row) => row.failed);
const checkedAt = new Date();

const report = renderReport(rows, failures, checkedAt) + readNotesSection();
mkdirSync(path.dirname(reportPath), { recursive: true });
writeFileSync(reportPath, report, "utf8");

printSummary(rows, failures);
process.exitCode = failures.length > 0 ? 1 : 0;

// ---------------------------------------------------------------------------

/** Returns the existing `## Notes` section to the end of the file, or an empty one. */
function readNotesSection() {
  const emptyNotes = [
    "## Notes",
    "",
    "_Your own notes, kept when the script runs again: problems you met while installing and how you solved them, anything you set up differently (for example Podman instead of Docker), and anything still not working with your plan to fix it._",
    "",
  ].join("\n");
  if (!existsSync(reportPath)) return emptyNotes;

  const previous = readFileSync(reportPath, "utf8").replace(/\r\n/g, "\n");
  const start = previous.search(/^## Notes[ \t]*$/m);
  if (start === -1) return emptyNotes;
  const notes = previous.slice(start);
  return notes.endsWith("\n") ? notes : `${notes}\n`;
}

function readPipelineNodeMajor() {
  const nvmrc = path.join(root, ".nvmrc");
  if (!existsSync(nvmrc)) return undefined;
  const match = readFileSync(nvmrc, "utf8").match(/\d+/);
  return match ? Number(match[0]) : undefined;
}

/** Runs a command without a shell where possible and returns its output, or null. */
function run(command, args) {
  const options = { encoding: "utf8", timeout: 20_000, windowsHide: true };
  // On Windows, npm and code are .cmd files, which only start through a shell.
  // The commands are fixed strings from this file, never user input.
  const result = isWindows
    ? spawnSync([command, ...args].join(" "), { ...options, shell: true })
    : spawnSync(command, args, options);
  if (result.error || result.status !== 0) return null;
  return `${result.stdout ?? ""}\n${result.stderr ?? ""}`.trim();
}

function parseVersion(output) {
  const match = output.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  return match ? match.slice(1, 4).map((part) => Number(part ?? 0)) : null;
}

function compareVersions(a, b) {
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  }
  return 0;
}

function runCheck(check) {
  for (const [command, ...args] of check.commands) {
    const output = run(command, args);
    if (output === null) continue;

    const version = parseVersion(output);
    const versionText = version ? version.join(".") : output.split("\n")[0];
    const found = check.commands.length > 1 ? `${command} ${versionText}` : versionText;

    if (check.minimum && version && compareVersions(version, parseVersion(check.minimum)) < 0) {
      return {
        ...check,
        found,
        status: `Too old: ${check.minimum} or later is needed`,
        failed: check.required,
      };
    }
    if (check.expectedMajor && version && version[0] !== check.expectedMajor) {
      return {
        ...check,
        found,
        status: `Works, but the pipeline uses ${check.expectedMajor} (see .nvmrc)`,
        failed: false,
      };
    }
    return { ...check, found, status: "OK", failed: false };
  }

  return {
    ...check,
    found: "Not found",
    status: check.required ? "Missing: install it" : "Not found (optional)",
    failed: check.required,
  };
}

function describeOperatingSystem() {
  const arch = os.arch();
  if (process.platform === "darwin") {
    const version = run("sw_vers", ["-productVersion"]);
    return `macOS ${version ?? os.release()} (${arch})`;
  }
  if (isWindows) {
    return `${os.version()} (build ${os.release()}, ${arch})`;
  }
  if (process.platform === "linux") {
    try {
      const release = readFileSync("/etc/os-release", "utf8");
      const name = release.match(/^PRETTY_NAME="?([^"\n]+)"?/m)?.[1];
      if (name) return `${name} (kernel ${os.release()}, ${arch})`;
    } catch {
      // Fall through to the generic description.
    }
  }
  return `${os.type()} ${os.release()} (${arch})`;
}

function cell(text) {
  return String(text).replace(/\|/g, "\\|");
}

function renderReport(rows, failures, checkedAt) {
  const date = checkedAt.toISOString().slice(0, 10);
  const timestamp = `${checkedAt.toISOString().slice(0, 16).replace("T", " ")} UTC`;
  const lines = [
    "# Environment check",
    "",
    "Purpose: proof that your laptop has the toolchain this project needs. Reviewed at gate G0.",
    "",
    `Written by \`npm run check:env\` (\`scripts/check-environment.mjs\`) on ${date}. Do not edit the System, Tools and Result sections by hand: fix what the table reports, run the script again and commit the result. Write your own notes under Notes; the script keeps that section.`,
    "",
    "## System",
    "",
    "| Item | Value |",
    "| --- | --- |",
    `| Operating system | ${cell(describeOperatingSystem())} |`,
    `| Date of the check | ${timestamp} |`,
    `| Node.js running this script | ${process.version} |`,
    "",
    "## Tools",
    "",
    "| Tool | Required | Found version | Status |",
    "| --- | --- | --- | --- |",
    ...rows.map(
      (row) =>
        `| ${cell(row.tool)} | ${row.required ? "Yes" : "No"} | ${cell(row.found)} | ${cell(row.status)} |`,
    ),
    "",
    "## Result",
    "",
    failures.length === 0
      ? "All required tools were found."
      : `${failures.length} required tool${failures.length === 1 ? " is" : "s are"} missing or too old: ${failures.map((row) => row.tool).join(", ")}. Install ${failures.length === 1 ? "it" : "them"} from the links in the toolkit, then run \`npm run check:env\` again.`,
    "",
    "", // A blank line before the Notes section that follows.
  ];
  return lines.join("\n");
}

function printSummary(rows, failures) {
  const width = Math.max(...rows.map((row) => row.tool.length));
  for (const row of rows) {
    const mark = row.failed ? "FAIL" : row.status === "OK" ? " ok " : "note";
    console.log(`[${mark}] ${row.tool.padEnd(width)}  ${row.found}  ${row.status}`);
  }
  console.log("");
  console.log(`Wrote ${path.relative(root, reportPath)}`);
  if (failures.length > 0) {
    console.log(`${failures.length} required tool(s) missing or too old.`);
  }
}
