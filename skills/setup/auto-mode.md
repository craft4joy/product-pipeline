# The choice about auto mode

Offer the PM entries that tell Claude Code's auto mode about pipeline workspaces.

- Never write the user settings yourself; the PM saves
- Nothing from a scan goes into a file of the workspace
- Your own files go into the temp folder, with a path without spaces
- `<script>` below is `<plugin>/skills/setup/scripts/auto-mode.mjs`

## 1. Compare with what is saved

1. `pipeline.yaml` says `auto-mode: no`: ask nothing and go back to `setup`
2. Write every repo of `pipeline.yaml`, also the external sources and the global constitution's, to a repos file, a JSON list of `{ "name", "url", "role", "visibility" }`
   - `visibility` is `public` or `private`: take it from the repo's "Trusted repo" line under `auto-mode:`. Leave it out when there is none, or when that line says "visibility unknown"
   - A repo without a `url`, such as a new global constitution, lies on this computer only: it is `private`, without a question
   - Add no folder: the script reads from `pipeline.yaml` which repos lie outside the workspace, and gives each a "Folder of a pipeline workspace" line
3. Run `node <script> entries . <repos file> > <entries file>` and read the entries file
4. Go on by what it holds:
   - `choice` is `null`: go on with "2. Let the PM choose"
   - A choice, and every list in `new` and `outdated` is empty: ask nothing and go back to `setup`
   - A choice, and something in `new` or `outdated`: "Changed entries" below

## 2. Let the PM choose

Say first:

- What the entries do: auto mode's check learns what a pipeline workspace is, what is routine in it and what needs the PM's yes. Without them, it can stop a build at a routine step, or let something through that the PM would have wanted to be asked about
- The entries go into the PM's user settings, which every project on the machine reads; the guards among them are worded for pipeline workspaces only
- They instruct auto mode's judgement and are not a firm guard. They are the same whatever protections the PM took, because they hold for every pipeline workspace on the computer
- When the PM has saved them from another workspace before, the general entries may already be there, and only this workspace's "Trusted repo" and "Folder of a pipeline workspace" lines are missing

Then ask which one the PM wants:

- **No entries**
- **Only the pipeline's entries** (your suggestion)
- **A scan too:** Claude Code also looks at how the PM works and drafts entries from it

After a no, go to step 5. After a yes, ask in one question which code-writing repos without a `visibility` are public and which are private. Add the answers to the repos file and run `entries` again.

## 3. Prepare the text

Run `echo "$CLAUDE_CODE_ENTRYPOINT"`. `cli` means a terminal, everything else the editor.

### In a terminal

- **With a scan:** ask the PM to type `/auto-mode-setup`, go through its dialog and say "done". Say that limiting the scan to one project limits only what is scanned, not where the entries apply. Wait for the "done"
- Then, and without a scan right away: "As text" below

### In the editor, with a scan

1. Ask three questions in words, each with your suggested answer first:
   - `posture`, how the PM uses Claude Code: `personal`, `open-source`, `enterprise` or `mixed`
   - `scope`, from which projects the entries are drafted: `all` or `project`, this one only. It limits only what is scanned, not where the entries apply
   - `depth`, what else is scanned: `shell` (the shell history), `repos` (the other repos), `both`, or `here` (nothing else)
2. Give the PM this line to paste, with the answers: `/auto-mode-setup --wizard posture=<…> scope=<…> depth=<…> --propose`. It prints a draft and saves nothing. Wait for it; when you cannot see the draft, ask the PM to copy it into the chat
3. Take the draft's `environment`, `soft_deny` and `hard_deny`
4. Leave out lines that say "not found". Reword or leave out what fits only one project, such as its default branch
5. Fill in "The built-in lines", then go on with "The proposal"

### In the editor, without a scan

1. Run `"$CLAUDE_CODE_EXECPATH" auto-mode defaults` and take its `environment`; without these lines the PM's other projects would lose them
2. Leave out the lines marked "None configured"
3. Fill in "The built-in lines", then go on with "The proposal"

### The built-in lines

The text always has a line for internal sharing, sensitive data, production targets, infrastructure and "Trusted repo". For each one that is missing now, take the line from `"$CLAUDE_CODE_EXECPATH" auto-mode defaults`, also when it is marked "None configured".

### The proposal

One JSON object with exactly these keys, all at the top level:

- `environment`: the lines from above, then the pipeline's. Never `"$defaults"`
- `soft_deny` and `hard_deny`: `"$defaults"` first, then the draft's, then the pipeline's
- `allow`, `remove_from_permissions_allow` and `notes`: empty lists
- `"mode": "append"` and `"scope": "all"`

The line on the primary use of Claude Code says: `a product manager who plans and builds software with Claude Code: ideas, specs, documentation and code, in several repos`. When the PM says that the general entries are already there, take of the pipeline's only the "Trusted repo" and "Folder of a pipeline workspace" lines, and no built-in ones.

### As text

In a terminal, and whenever a command is refused or not available:

- Show the text agreed in step 4 when there is one, else the pipeline's entries, one list after the other, for the PM to add in `/permissions`, tab "Auto mode"
- From "Changed entries": only what the PM accepts from `new`, without `$defaults`, which is there already; in the agreed wording when there is one
- Otherwise `soft_deny` and `hard_deny` need `$defaults` as an entry of its own, which keeps Claude Code's built-in entries. So does `environment`, unless the text already holds the built-in lines or the scan's dialog has written them
- Let the PM reword any entry; show the changed text again
- Go on with step 5

## 4. Show it and give the line

1. Write "The proposal" to the proposal file, then show the PM the text of that file, every entry
2. The PM rewords something: write the file and show its text again, until they agree
3. Run `node <script> line <proposal file>` and give the PM the line it prints. When it names problems, solve them in the file and show its text again
4. After any change to the file, show its text and run `line` again; an earlier line saves nothing any more
5. The command is refused or not available: "As text" above

## 5. Remember the choice

Set `choice` in the entries file to `no`, `pipeline` or `scan`; change nothing else in it, also when the PM reworded an entry, and leave the absolute folders: the script saves each as `pipeline.yaml` writes it. A scan that could not run counts as `pipeline`. Then `node <script> saved . <entries file>` writes it into `pipeline.yaml`.

- **No:** save it at once, and say in one line: to change this, delete the `auto-mode` line in `pipeline.yaml` and run `/setup` again
- **Yes, with entries the PM accepted:** save it only when the PM says that the entries are saved; ask, and wait for the answer. Without that word save nothing; the next `/setup` offers them again

Then go back to `setup`.

## Changed entries

The PM said yes on an earlier run, and the pipeline's entries, the code repos, the folders outside or the global constitution have changed since. Do not ask for the choice again, and do not scan.

1. Ask for the `visibility` of new code-writing repos that have none, and run `entries` again
2. Show what is in `new`, say that it goes into the user settings, which every project reads, and ask whether the PM wants it
3. Name what is in `outdated`, for the PM to delete in `/permissions`, tab "Auto mode". The PM may have reworded it there. A "Folder of a pipeline workspace" line shows the folder as `pipeline.yaml` writes it; there it stands with the absolute path
4. For what the PM accepts: in the editor, make "The proposal" from it alone, without built-in lines, then go on with "4. Show it and give the line". In a terminal, go on with "As text"
5. Remember it:
   - **Accepted, all or some:** go on with "5. Remember the choice" only when the PM says that these are saved
   - **All declined, or only outdated ones named:** that counts as answered. Go on with "5. Remember the choice" at once with the `choice` that is there
   - Say in one line that a declined entry will not be offered again until it changes, and an outdated one will not be named again
   - **No entries any more:** save `no`, and say that those saved before stay until the PM deletes them
