import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { runHook } from "./lib/hooks.ts"

const guard = (command: string) => runHook("git-guardrails.mjs", { tool_name: "Bash", tool_input: { command } })

const BLOCKED = [
  "git push",
  "git push --force origin main",
  "git -C repos/product-pipeline push",
  "git -c user.name=x --no-pager push",
  "cd x && git push",
  "npm test; git push",
  "git status | cat && (git push)",
  "GIT_SSH_COMMAND=ssh git push",
  "sudo git push",
  "if true; then git push; fi",
  "echo $(git push)",
  'echo "result: $(git push)"',
  `git commit -m "$(cat <<'EOF'\nDon't: a) "quote" it\nEOF\n)" && git push`,
  "git reset --hard",
  "git reset --hard HEAD~1",
  "git clean -f",
  "git clean -fd",
  "git clean -xdf",
  "git clean --force",
  "git branch -D x",
  "git branch --delete --force x",
  "git checkout .",
  "git checkout -- .",
  "git checkout HEAD -- .",
  "git checkout -f",
  "git restore .",
  "git restore --staged --worktree .",
  "git restore :/",
]

const ALLOWED = [
  "git commit -m x",
  'git commit -m "never git push on your own"',
  'echo "git push"',
  "grep -rn 'git reset --hard' docs",
  "cat > notes.md <<'EOF'\ngit push\nEOF",
  "cat > notes.md <<EOF && git status\ngit push\nEOF",
  "# git push",
  `git commit -m "$(cat <<'EOF'\nDon't: a) "quote" it\ngit push\nEOF\n)"`,
  "git status # then git push",
  "git checkout .github/x.yml",
  "git checkout -b x",
  "git checkout main",
  "git restore --staged x",
  "git restore --staged .",
  "git restore src/a.ts",
  "git reset --soft HEAD~1",
  "git reset x",
  "git branch -d x",
  "git clean -n",
  "git clean -nfd",
  "git push --dry-run",
  "git stash push",
  "git log --grep push",
  "bash -c 'git push'", // inside another program: unclear, so it passes
  "bash deploy.sh",
]

describe("git guardrails", () => {
  for (const command of BLOCKED)
    test(`blocks: ${command}`, () => {
      assert.equal(guard(command).decision, "deny")
    })

  for (const command of ALLOWED)
    test(`lets through: ${command.replace(/\n/g, "\\n")}`, () => {
      assert.equal(guard(command).decision, undefined)
    })

  test("a refusal names the rule and the command, and says that the PM can run it", () => {
    const { reason, message } = guard("cd x && git -C y push origin")

    assert.equal(reason, "Git guardrails: `git push` is blocked (git -C y push origin). The PM can run the command.")
    assert.equal(message, reason)
  })

  test("input the hook cannot read lets the action through and names the reason", () => {
    const { decision, message } = runHook("git-guardrails.mjs", "not json")

    assert.equal(decision, undefined)
    assert.match(message ?? "", /^Git guardrails: could not check this action .*it was let through\.$/)
  })

  test("a call without a command passes without a message", () => {
    assert.deepEqual(runHook("git-guardrails.mjs", { tool_name: "Bash", tool_input: {} }), {})
  })
})
