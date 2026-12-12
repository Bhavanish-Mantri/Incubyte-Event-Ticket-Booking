# AI Conversation History — Outstanding

This directory does not yet contain the complete, unedited AI conversation exports required by the assessment. This README is a recovery guide, not a transcript or substitute. The available workspace did not provide genuine full exports, so no conversations have been reconstructed or summarized here. The requirement remains **NOT DONE**.

The subfolder [`vscode-copilot/`](vscode-copilot/) contains original prompt text and available final-response text recovered from the local Copilot session record. These are text extracts, not byte-for-byte platform exports; line endings and trailing whitespace are normalized and one machine-specific response path is redacted. Those files are explicitly **prompt/response evidence only**, not complete conversation exports; they omit tool calls/results and other session details.

## What must be exported

The assessment requires every AI session used for this project, including relevant unsuccessful attempts and tool exchanges, from each AI tool used. Add the complete Copilot SDK/VS Code, ChatGPT, and Antigravity sessions that were actually used. Do not create sessions that did not happen, and do not omit relevant exchanges.

## Export and placement instructions

1. **VS Code Copilot Chat / Copilot SDK:** open each assessment conversation in chat history and use its export action if available. Save the original export here. If no export action exists, copy the complete conversation, preserving message order and relevant tool calls/results, into one file per session.
2. **ChatGPT:** open the profile menu, go to **Settings → Data Controls → Export Data**, request and download the archive, then locate the complete assessment conversations in the export. Preserve the full conversation records and original message content. Do not commit unrelated personal conversations; if the account export is broad, use an available per-chat export or copy the complete relevant conversation without summarizing it.
3. **Antigravity:** open each relevant project conversation and use its export/download action if available. Otherwise, copy the complete conversation including prompts, responses, tool exchanges, failures, and outputs in original order. Do not replace it with a summary.
4. Put one complete conversation per file in this directory, preserving the native export format where available (`.json`, `.jsonl`, `.md`, or `.txt`). Suggested names:
   - `copilot-assessment-YYYY-MM-DD-01.<original-extension>`
   - `chatgpt-assessment-YYYY-MM-DD-01.<original-extension>`
   - `antigravity-assessment-YYYY-MM-DD-01.<original-extension>`
5. Repeat for every assessment session. Before committing, confirm each file is complete and unedited; redact only credentials, personal information, or local paths if necessary, as allowed by the assessment. Never include passwords, tokens, signing secrets, or unrelated private data.

If a platform has no export feature, the assessment permits pasting a complete copy of the conversation into a file. Keep the original text and order; identify the tool and session/date in the filename or a short label. Do not describe a partial copy as complete.

Until genuine exports are added, neither the AI-history deliverable nor a final submission bundle is complete.
