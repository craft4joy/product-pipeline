import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { runHook } from "./lib/hooks.ts"

const guard = (command: string) => runHook("git-guardrails.mjs", { tool_name: "Bash", tool_input: { command } })

const BLOCKED = [
  "git push --force",
  "git push --force origin main",
  "git -C repos/product-pipeline push --force",
  "git -c user.name=x --no-pager push --force",
  "cd x && git push --force",
  "npm test; git push --force",
  "git status | cat && (git push --force)",
  "GIT_SSH_COMMAND=ssh git push --force",
  "sudo git push --force",
  "if true; then git push --force; fi",
  "echo $(git push --force)",
  'echo "result: $(git push --force)"',
  `git commit -m "$(cat <<'EOF'\nDon't: a) "quote" it\nEOF\n)" && git push --force`,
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
  "git push -f",
  "git push -fu origin x",
  "git push --force-with-lease",
  "git push --force-with-lease=main origin main",
  "git push origin +main",
  "git push origin +HEAD:main",
  "git push --mirror",
  "git push --delete origin x",
  "git push -d origin x",
  "git push origin :x",
  "git push --prune origin",
  "git -C repos/x push --force",
]

const ALLOWED = [
  "git commit -m x",
  'git commit -m "never git push --force on your own"',
  'echo "git push --force"',
  "grep -rn 'git reset --hard' docs",
  "cat > notes.md <<'EOF'\ngit push --force\nEOF",
  "cat > notes.md <<EOF && git status\ngit push --force\nEOF",
  "# git push --force",
  `git commit -m "$(cat <<'EOF'\nDon't: a) "quote" it\ngit push --force\nEOF\n)"`,
  "git status # then git push --force",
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
  "bash -c 'git push --force'", // inside another program: unclear, so it passes
  "bash deploy.sh",
  "git push",
  "git push -u origin feature/x",
  "git -C repos/product-pipeline push",
  "npm test && git push",
  "git push origin HEAD:main",
  "git push -o ci.skip",
  "git push -oforce",
  "git push --force --dry-run",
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

  test("holds in the folder of a repo outside the workspace, as cwd and with -C", () => {
    const decision = (cwd: string, command: string) =>
      runHook("git-guardrails.mjs", { cwd, tool_name: "Bash", tool_input: { command } }, { CLAUDE_PROJECT_DIR: "/work/space" }).decision

    assert.equal(decision("/work/global one", "git push --force"), "deny")
    assert.equal(decision("/work/space", 'git -C "/work/global one" push --force'), "deny")
    assert.equal(decision("/work/global one", "git push"), undefined)
  })

  test("a refusal names the rule and the command, and says that the PM can run it", () => {
    const { reason, message } = guard("cd x && git -C y push --force origin")

    assert.equal(reason, "Git guardrails: `git push --force` is blocked (git -C y push --force origin). The PM can run the command.")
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
