## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

## AG Kit Rules Bridge

This repository uses AG Kit in `.agents/`. Codex can use AG Kit skills directly from `.agents/skills`, but Codex does not natively execute AG Kit rule frontmatter such as `trigger: always_on`, `trigger: model_decision`, or `trigger: glob`. Treat this section as the activation bridge for those rules.

Always apply these AG Kit rules:
- Read `.agents/rules/universal-rules.md` for language handling, clean-code expectations, and global verification posture.
- Read `.agents/rules/request-routing.md` before coding, design, debugging, planning, review, or architecture work so the request is routed to the right AG Kit specialist.
- Read `.agents/rules/core-protocol.md` before implementation work so agent files and required skills are loaded in the intended order.

Load these rules conditionally:
- For code writing, code edits, fixes, refactors, builds, tests, or validation, read `.agents/rules/code-rules.md`.
- For UI, UX, page, component, style, Tailwind, CSS, layout, or visual design work, read `.agents/rules/design-rules.md` before editing UI files.
- For codebase or architecture questions, follow the graphify rules above and `.agents/rules/graphify.md` when extra graphify detail is needed.
- For quick lookup of available agents, skills, scripts, or routing choices, read `.agents/rules/quick-reference.md`.

When AG Kit routing selects a specialist:
- Read the matching file in `.agents/agent/`.
- Inspect its frontmatter for required `skills`.
- For each required skill, read the matching `.agents/skills/<skill>/SKILL.md` first, then only the referenced files needed for the task.
- Prefer Codex skill invocation names such as `$frontend-design`, `$systematic-debugging`, or `$verify-changes` when the matching skill is available in the current session.

For slash-style AG Kit workflows:
- If the user asks for `/create`, `/plan`, `/debug`, `/verify`, `/test`, `/deploy`, `/orchestrate`, or another workflow present in `.agents/workflows/`, read the matching workflow file and follow it as a repo-local workflow.

Keep AG Kit loading scoped:
- Do not read all of `.agents/ARCHITECTURE.md`, all agent files, or all skill folders by default.
- Use `.agents/ARCHITECTURE.md` only when the available agents, skills, scripts, or relationships are unclear after checking `quick-reference.md`.
- If AG Kit's Socratic Gate conflicts with a clear user request to proceed, ask only for missing details that materially affect correctness, safety, or scope.
