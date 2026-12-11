# Delivery, Documentation and AI Usage Policy

## 1. Mandatory assessment deliverables
- Public Git repository link OR Git bundle link.
- Comprehensive README with:
  - Project explanation
  - Local backend and frontend setup/run instructions
  - Screenshots of final application
  - Exact heading `My AI Usage`
- Test report showing actual test results.
- `prompts/` folder containing complete AI chat history for every session used on the assessment, in original export format where available.

## 2. AI usage and co-authoring
The assessment encourages AI tools but requires transparency.

For every commit where AI assisted with code, tests, debugging, boilerplate or documentation, add a co-author trailer at the end of the commit message, following the assessment's two-blank-line format.

The assessment gives this example format:
```text
feat: Implement user registration endpoint

Used an AI assistant to generate initial boilerplate;
manually reviewed and completed validation.

Co-authored-by: AI Tool Name <AI@users.noreply.github.com>
```

Use the appropriate tool identity and email format for the actual tool. Do not claim human-only authorship if AI contributed.

## 3. Complete AI chat history
- Create `prompts/` at repository root.
- Include every AI session used for the assessment.
- Use exact exports when available (Markdown, JSON, JSONL, TXT, etc.).
- If export is unavailable, paste the complete conversation into a file and identify the tool, as permitted by the assessment.
- Do not summarize, edit, or convert exported history.
- Redact credentials, personal information and local file paths where necessary.
- Do not put secrets, API keys, passwords or tokens in chat exports or repository.

Keep a separate private working log if useful, but it does not replace the complete required conversation history.

## 4. README suggested structure
1. Project Overview
2. Features
3. Technology Stack
4. Architecture
5. Database Design
6. API Endpoints
7. Prerequisites
8. Environment Variables
9. Backend Setup and Run
10. Frontend Setup and Run
11. Admin Bootstrap
12. Running Backend Tests
13. Running Frontend Tests
14. Test Results
15. Screenshots
16. My AI Usage
17. Known Limitations

## 5. Test report template
Create `TEST_REPORT.md` with:
- Date/time of test run
- Git commit hash
- Environment and dependency versions
- Exact command run
- Total/passed/failed/skipped counts
- Coverage only if measured
- Failed tests and resolution
- Frontend build/test outcome
- Manual acceptance walkthrough outcome

Never fabricate pass counts, coverage, or results. If tests have not yet run, mark report as pending.

## 6. Screenshots
Capture real screenshots from the completed application:
- Registration/login
- Events dashboard
- Search/filter
- Booking interaction/success
- My Bookings
- Admin event management
Do not create mock screenshots or claim unfinished screens are complete.

## 7. Repository hygiene
- Commit `.env.example`, not `.env`.
- Ignore virtual environments, node_modules, database files containing real data, caches, build outputs, coverage output and secrets.
- No credentials in source, README, screenshots, logs or prompts.
- Use a fresh repository. Its first commit must be dated after receipt of this assessment.
- Do not reuse/adapt another Incubyte kata repository.
- No plagiarism or copying another developer's repository.

## 8. Submission options
Option A: Public GitHub repository URL.

Option B: Git bundle:
```bash
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle
```
Commit all intended work before creating the bundle. Verify it before submission.

## 9. Optional deployment
A live deployment is optional. If deployed, verify the actual frontend, backend, database persistence, authentication and booking workflows. Include only a working URL.
