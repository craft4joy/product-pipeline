# Writing skills

Code: SKILL

### SKILL-1 A skill with best practices for skills
The plugin ships `writing-for-agents`, a skill that holds best practices for texts an AI reads, such as skills. It has the upstream's own name and words; the pipeline adds nothing to it.
Added value: PMs have an out-of-the-box way to create their own skills in their workspace.
Follows: Taken over as it is, unless a deviation adds value

### SKILL-2 Used without being named
When someone asks to create or change a skill, or to change `CLAUDE.md` or `AGENTS.md`, the AI uses `writing-for-agents` without being told to. `setup` writes its block into `CLAUDE.md` or `AGENTS.md` without it, because `setup` gives the form of that block.

### SKILL-3 Works anywhere
`writing-for-agents` needs no feature, no idea and no workspace that is set up; the PM can also start it with its command. It writes no progress line and names no next step, because it is no step of a feature.

### SKILL-4 Best practices, not a walkthrough
`writing-for-agents` asks the PM no fixed list of questions: the PM says what the skill should do, and the AI writes it by the best practices.

### SKILL-5 The plugin's own texts follow the best practices
Every text for the AI that is written or changed in the plugin follows the best practices of `writing-for-agents`: skills, agents, references (the files that several skills read), and the plugin's own wording inside adapted ones. Text taken over unchanged from an upstream is exempt; so are texts for people, such as the README, and the messages of scripts and hooks.

### SKILL-6 Reliable before lean and fast
Where a best practice would make a text of the plugin leaner or a step faster but less reliable, the text stays reliable.

### SKILL-7 An adapted text names its source
Each skill, reference and agent adapted from an upstream says in its own text what it was adapted from. Text taken over unchanged stays as it is.
Added value: very important for future changes and for maintaining the skills.
Follows: What is written down names its source

### SKILL-8 General information stands in the general text
In the plugin's texts for the AI, information stands in the most general text it holds for; a more specific text points to it instead of repeating it.
Follows: One source, never a second one kept by hand
