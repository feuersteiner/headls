# headls agent guide

- Read README.md before editing.
- Keep changes scoped to this experiment item.
- Keep credentials and runtime data out of Git.
- Document setup and verification commands in README.md.

## Design iterations

Follow the numbered files in order within each version. Wait for approval before moving on.

1. `1-design.md` holds the starting design. Make requested design changes here while questions remain open.
2. `2-open-questions.md` lists the questions. Work through each one with the user and confirm the answer.
3. `3-new-design.md` stays empty until the user and agent have reviewed and validated every answer together.
   Then write the revised design together.
4. `4-milestones.md` turns the approved design into an implementation plan.
5. `5-verdict.md` records the user’s decision to proceed or start another iteration.

## Open Questions

When you ask about open questions, and give 3 options to help the master choose from, you should try to give each option a bit of pseudocode to help them choose with better information.
It can be just an inline json, yaml, or bash cmd.
