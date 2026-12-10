# Architecture decision records

An architecture decision record (ADR) keeps one important decision: its context, the options considered, the choice and its consequences. ADRs explain why the code is the way it is.

| # | Decision | Status | Date |
|---|---|---|---|
| [0001](0001-backend-nestjs-typescript.md) | Build the application server with NestJS on Node.js, in TypeScript | Accepted | 2026-11-30 |

## Rules

- One decision per file, named `NNNN-short-title.md`, numbered in order.
- Sections: Context, Decision drivers, Considered options, Decision, Consequences, Confirmation, Pros and cons of the options, Revisit when. Copy [0001](0001-backend-nestjs-typescript.md) as a starting point.
- Status is one of `Proposed`, `Accepted`, `Superseded by NNNN`, `Rejected`.
- **An accepted ADR is not rewritten.** To change a decision, write a new ADR, then set the old one to `Superseded by NNNN`. Fixing typos and links is fine.
- Long comparisons belong in a separate document (for example [backend_technology_selection.md](../backend_technology_selection.md)); the ADR links to it and stays short enough to read in five minutes.
- A decision that starts as a GitHub issue with the `Decision` template ends as an ADR; link the issue in the ADR.
