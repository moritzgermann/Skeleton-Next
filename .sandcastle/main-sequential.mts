// Sequential Reviewer — implement-then-review loop
//
// This template drives a two-phase workflow per issue:
//   Phase 1 (Implement): A sonnet agent picks an open GitHub issue, works on it
//                        on a dedicated branch, commits the changes, and signals
//                        completion.
//   Phase 2 (Review):    A second sonnet agent reviews the branch diff and either
//                        approves it or makes corrections directly on the branch.
//
// The outer loop repeats up to MAX_ITERATIONS times, processing one issue per
// iteration. This is a middle-complexity option between the simple-loop (no review
// gate) and the parallel-planner (concurrent execution with a planning phase).
//
// Usage:
//   npx tsx .sandcastle/main.mts
// Or add to package.json:
//   "scripts": { "sandcastle": "npx tsx .sandcastle/main.mts" }

import * as sandcastle from "@ai-hero/sandcastle";
import { docker } from "@ai-hero/sandcastle/sandboxes/docker";
import { execSync } from "child_process";

// Force English git output so locale-sensitive error checks work correctly.
process.env.LANG = "C";
process.env.LC_ALL = "C";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

// Maximum number of implement→review cycles to run before stopping.
// Each cycle works on one issue. Raise this to process more issues per run.
const MAX_ITERATIONS = 10;

// Hooks run inside the sandbox before the agent starts each iteration.
// npm install ensures the sandbox always has fresh dependencies.
const hooks = {
  sandbox: { onSandboxReady: [{ command: "npm install" }] },
};

// Copy node_modules from the host into the worktree before each sandbox
// starts. Avoids a full npm install from scratch; the hook above handles
// platform-specific binaries and any packages added since the last copy.
const copyToWorktree = ["node_modules"];

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------

for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration++) {
  console.log(`\n=== Iteration ${iteration}/${MAX_ITERATIONS} ===\n`);

  // Give each iteration a unique branch name so the reviewer can target it
  // and the host can merge it after review.
  const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const branch = `sandcastle/sequential/${timestamp}`;

  // Create the branch on the host before handing it to the SDK — the SDK
  // requires the branch to exist before it can create a worktree for it.
  execSync(`git branch ${branch}`, { stdio: "inherit" });

  // -------------------------------------------------------------------------
  // Phase 1: Implement
  //
  // A sonnet agent picks the next open GitHub issue, works on the named
  // branch above, commits the changes, and signals completion.
  //
  // Using a named branch (not merge-to-head) keeps the branch alive on the
  // host so the reviewer can diff it and so we can merge it ourselves below.
  // -------------------------------------------------------------------------
  const implement = await sandcastle.run({
    hooks,
    copyToWorktree,
    sandbox: docker(),
    branchStrategy: { type: "branch", branch },
    name: "implementer",
    maxIterations: 100,
    agent: sandcastle.claudeCode("claude-opus-4-6"),
    promptFile: "./.sandcastle/promts/sequential/implement-prompt.md",
  });

  if (!implement.commits.length) {
    const listOutput = execSync(`git worktree list --porcelain`, { encoding: "utf8" });
    for (const block of listOutput.split("\n\n")) {
      if (!block.includes(`refs/heads/${branch}`)) continue;
      const match = block.match(/^worktree (.+)$/m);
      if (match) {
        try {
          execSync(`git worktree remove --force "${match[1].trim()}"`, { stdio: "inherit" });
        } catch {}
      }
    }
    try { execSync(`git branch -D "${branch}"`, { stdio: "inherit" }); } catch {}

    if (implement.stdout.includes("<promise>COMPLETE</promise>")) {
      console.log("No open issues remaining. Exiting.");
      break;
    }
    console.log("Implementation agent made no commits and no COMPLETE signal. Stopping.");
    break;
  }

  console.log(`\nImplementation complete on branch: ${branch}`);
  console.log(`Commits: ${implement.commits.length}`);

  // -------------------------------------------------------------------------
  // Phase 2: Review
  //
  // A second sonnet agent reviews the diff of the branch produced by Phase 1
  // and either approves it or makes corrections directly on the branch.
  // -------------------------------------------------------------------------
  await sandcastle.run({
    hooks,
    copyToWorktree,
    sandbox: docker(),
    branchStrategy: { type: "branch", branch },
    name: "reviewer",
    maxIterations: 1,
    agent: sandcastle.claudeCode("claude-opus-4-6"),
    promptFile: "./.sandcastle/promts/sequential/review-prompt.md",
    promptArgs: {
      BRANCH: branch,
    },
  });

  console.log("\nReview complete. Merging to main.");

  // -------------------------------------------------------------------------
  // Phase 3: Merge
  //
  // Merge the reviewed branch back to main on the host, then delete it.
  // -------------------------------------------------------------------------
  execSync(`git merge ${branch} --no-edit`, { stdio: "inherit" });

  // Close all sandcastle-in-progress issues now that the branch has been
  // merged into main. There is usually one per iteration, but we loop over
  // all of them to handle edge cases where previous runs left issues unclosed.
  const issuesRaw = execSync(
    `gh issue list --label sandcastle-in-progress --json number --jq '[.[].number]'`,
    { encoding: "utf8" }
  ).trim();
  const issueNumbers: number[] = issuesRaw ? JSON.parse(issuesRaw) : [];
  for (const issueNumber of issueNumbers) {
    execSync(`gh issue close ${issueNumber} --comment "Merged and closed by Sandcastle"`, { stdio: "inherit" });
    execSync(`gh issue edit ${issueNumber} --remove-label "sandcastle-in-progress"`, { stdio: "inherit" });
    console.log(`Closed issue #${issueNumber}`);
  }

  // Worktree must be removed before the branch can be deleted.
  const worktreeList = execSync(`git worktree list --porcelain`, { encoding: "utf8" });
  for (const block of worktreeList.split("\n\n")) {
    if (!block.includes(`refs/heads/${branch}`)) continue;
    const match = block.match(/^worktree (.+)$/m);
    if (match) execSync(`git worktree remove --force "${match[1].trim()}"`, { stdio: "inherit" });
  }

  execSync(`git branch -d ${branch}`, { stdio: "inherit" });

  console.log(`\nMerged and cleaned up branch: ${branch}`);
}

console.log("\nAll done.");
