# VS Code GitHub Copilot Prompt Evidence

## What this folder contains

These files preserve the original user prompt text from the one available local VS Code Copilot session for this repository. Where the local turn record contains an assistant response, its stored response text is included after the prompt. File headings identify the source and delimit the two fields. These are text extracts, not byte-for-byte platform exports; line endings and trailing whitespace were normalized, and one machine-specific path in the final assistant response is redacted and called out in that file. Prompt wording has not been substantively rewritten.

The source was the local session-store `turns` record for the project session created on 2026-12-11. The repository's Git commit messages and checkpoint notes were also inspected, but they are summaries or commit metadata, not original prompts, so they are not represented as prompts here.

## Evidence files

| File | Original prompt |
|---|---|
| `01-read-master-prompt.txt` | Request to read the assessment's Antigravity master prompt file. |
| `02-start-phases-0-1.txt` | The `go` instruction to proceed with the already-discussed Phase 0/1 work. |
| `03-phase-2-models-and-schemas.txt` | Phase 2 models, schemas, constraints, tests, and CLI requirements. |
| `04-phase-3-authentication-and-rbac.txt` | Phase 3 authentication, JWT, authorization, security, and TDD requirements. |
| `05-phase-4-event-apis.txt` | Phase 4 event API, validation, authorization, and TDD requirements. |
| `06-phase-5-booking-and-cancellation.txt` | Phase 5 booking, cancellation, transaction, and concurrency requirements. |
| `07-phase-6-frontend-auth-and-discovery.txt` | Phase 6 frontend foundation, authentication, and event-discovery requirements. |
| `08-phase-7-booking-and-admin-ui.txt` | Phase 7 booking, cancellation, and admin UI requirements. |
| `09-phase-8-e2e-and-security-review.txt` | Phase 8 end-to-end verification, integration, and security-review requirements. |
| `10-phase-9-documentation-and-evidence.txt` | Phase 9 README, screenshots, test report, AI-history, acceptance, and submission requirements. |
| `11-final-submission-preparation.txt` | The final submission-preparation master prompt. |
| `12-unpaired-partial-input.txt` | A raw local-store entry (`gi`) with no assistant response; included as an unpaired record, not counted as a project instruction. |

Each evidence file labels the prompt as **original user text** and labels any paired assistant text as an **available stored response**. An assistant response is included only when a response field exists in the local turn record.

## Important limitations

- These are prompt/response records, **not complete AI conversation exports**.
- The local turn record provides user messages and final assistant response text, but not the complete sequence of tool calls, tool results, intermediate assistant messages, or all session metadata.
- A partial `gi` input appears as a separate local turn with no assistant response; it is not present in the available conversation transcript and is preserved separately as an unpaired record, not as a project instruction.
- No separate ChatGPT or Antigravity conversation export was found in the available workspace. `docs/10_ANTIGRAVITY_MASTER_PROMPT.md` is an existing project instruction document, not a Copilot conversation export.
- The current request to assemble this evidence was made after the project-development prompts and is not included in the development-prompt inventory.
- Complete, unedited histories for every AI session/tool used remain outstanding. Do not describe this folder as satisfying that mandatory export requirement.

See [`../README.md`](../README.md) for recovery instructions for complete conversation histories.
