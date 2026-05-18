// Manual reviewer — runs the review phase on a given branch.
//
// Usage:
//   npx tsx .sandcastle/review.mts <branch>
//
// Example:
//   npx tsx .sandcastle/review.mts sandcastle/sequential/20260504174940

import * as sandcastle from "@ai-hero/sandcastle";
import { docker } from "@ai-hero/sandcastle/sandboxes/docker";
import { execSync } from "child_process";

process.env.LANG = "C";
process.env.LC_ALL = "C";

const branch = process.argv[2];
if (!branch) {
  console.error("Usage: npx tsx .sandcastle/review.mts <branch>");
  process.exit(1);
}

const hooks = {
  sandbox: { onSandboxReady: [{ command: "npm install" }] },
};

console.log(`\nReviewing branch: ${branch}\n`);

await sandcastle.run({
  hooks,
  copyToWorktree: ["node_modules"],
  sandbox: docker(),
  branchStrategy: { type: "branch", branch },
  name: "reviewer",
  maxIterations: 1,
  agent: sandcastle.claudeCode("claude-opus-4-6"),
  promptFile: "./.sandcastle/promts/sequential/review-prompt.md",
  promptArgs: { BRANCH: branch },
});

console.log("\nReview complete. Merging to main.");
execSync(`git merge ${branch} --no-edit`, { stdio: "inherit" });
execSync(`git branch -d ${branch}`, { stdio: "inherit" });
console.log(`\nMerged and cleaned up branch: ${branch}`);
