# Agent Operating Rules

## Instructions Maintenance Rule

- Treat `instructions/` as the project's durable written spec for LLM agents.
- After **every** implemented change or new feature, update the relevant Markdown file in `instructions/`.
- Document chat, CLI, and other agent-interface requests as written specs when they change behavior, architecture, UI rules, workflows, or agent expectations.
- Keep instruction files concise, explicit, task-oriented, and easy for LLM agents to scan.
- Split an instruction file when it grows too large or mixes unrelated concerns.
- Replace stale or superseded guidance instead of duplicating conflicting rules.
- Capture durable rules and decisions only; avoid transient implementation notes.

## Before Implementation

- Read the relevant instruction files before changing product behavior, architecture, UI/UX, workflows, or agent expectations.
- Preserve existing repository patterns unless the user explicitly asks for a different approach.

## After Implementation

- Validate meaningful code changes with the appropriate local build, typecheck, test, or runtime check.
- Include required `instructions/` updates in the same change set as the implementation.
