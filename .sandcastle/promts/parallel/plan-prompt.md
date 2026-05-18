# ISSUES

Here are the open issues in the repo:

<issues-json>

!`gh issue list --state open --label sandcastle --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`

</issues-json>

# TASK

Analyze the open issues and build a dependency graph. For each issue, determine whether it **blocks** or **is blocked by** any other open issue.

An issue B is **blocked by** issue A if:

- B requires code or infrastructure that A introduces
- B and A modify overlapping files or modules, making concurrent work likely to produce merge conflicts
- B's requirements depend on a decision or API shape that A will establish

An issue is **unblocked** if it has zero blocking dependencies on other open issues.

**Skip any issue that already has the `sandcastle-in-progress` label** — it is being worked on by another Sandcastle instance.

For each unblocked issue, assign a branch name using the format `sandcastle/issue-{id}-{slug}`.

# CLAIM

After selecting the unblocked issues, **immediately claim each one** by running both commands:

```
gh issue edit {id} --add-label "sandcastle-in-progress" --remove-label "sandcastle"
```

Do this for every issue in your plan before outputting the `<plan>` block. This prevents other Sandcastle instances from picking up the same issues.

# OUTPUT

Output your plan as a JSON object wrapped in `<plan>` tags:

<plan>
{"issues": [{"id": "42", "title": "Fix auth bug", "branch": "sandcastle/issue-42-fix-auth-bug"}]}
</plan>

Include only unblocked issues. If every issue is blocked (or all candidates are already claimed), output:

<plan>
{"issues": []}
</plan>
