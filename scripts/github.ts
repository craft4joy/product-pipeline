import { execFileSync } from "node:child_process"

/** GitHub could not be asked, or refused; the message says why in words for the PM. */
export class Unreadable extends Error {}

/** A page of GitHub that is not there, or that this login may not see. */
export class NotFound extends Unreadable {}

function problem(error: { code?: string; status?: number; stderr?: string }): Unreadable {
  const text = String(error.stderr ?? "").trim()
  if (error.code === "ENOENT") return new Unreadable("GitHub's command-line tool is missing")
  if (error.status === 4 || /gh auth login|HTTP 401/.test(text)) return new Unreadable("not logged in to GitHub")
  if (/HTTP 403/.test(text)) return new Unreadable("no right to do this in GitHub")
  if (/HTTP 404/.test(text)) return new NotFound("GitHub does not find this repo with your login")
  if (error.code === "ETIMEDOUT" || /error connecting|dial tcp|no such host|timeout|HTTP 5\d\d/i.test(text)) return new Unreadable("GitHub can't be reached")
  return new Unreadable(text.split("\n")[0] || "GitHub's command-line tool failed")
}

/** What `gh` prints. `input` goes to its stdin. */
export function ghText(args: string[], input?: string): string {
  try {
    return execFileSync("gh", args, { encoding: "utf8", input, timeout: 30_000, maxBuffer: 50_000_000, stdio: ["pipe", "pipe", "pipe"] })
  } catch (error) {
    throw problem(error as { code?: string; status?: number; stderr?: string })
  }
}

/** What `gh` prints as JSON; undefined when it prints nothing. */
export function gh(args: string[], input?: string): any {
  const text = ghText(args, input)
  return text.trim() ? JSON.parse(text) : undefined
}

/** The same, but undefined for a page that is not there. */
export function ghIfThere(args: string[]): any {
  try {
    return gh(args)
  } catch (error) {
    if (error instanceof NotFound) return undefined
    throw error
  }
}
