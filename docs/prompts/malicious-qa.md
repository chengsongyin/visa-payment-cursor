# Pattern A — Malicious QA (Test Coverage)

Copy into Cursor Chat / Agent with the target source file attached.

```text
Act as a malicious, senior QA automation engineer specializing in high-concurrency payment systems.
Review the attached [Language, e.g., TypeScript/Node.js] function/module that handles [payment webhook | case decision | idempotent ingest].
Write 10 comprehensive unit tests using [Testing Framework, e.g., Vitest/Jest].
Do not just test the happy path. Explicitly write test cases for:
1. Integer overflow and underflow on the transaction amount (and negative / non-finite values).
2. Null, malformed, or missing Idempotency Keys in the header (or equivalent correlation id).
3. Network timeout simulation during the database (or persistence) write path.
4. Duplicate identical payloads sent within 5 milliseconds of each other.
5. Concurrent mutations of the same case/transaction id.
Generate complete, mock-heavy test code without placeholders.
```

## Fill-in for this repo (CaseForge)

```text
Act as a malicious, senior QA automation engineer specializing in high-concurrency payment systems.
Review the attached TypeScript module under src/ that handles [case decision / analyst override / webhook ingest].
Write 10 comprehensive unit tests using Vitest.
Do not just test the happy path. Explicitly write test cases for:
1. Integer overflow and underflow on money/amount fields.
2. Null, malformed, or missing Idempotency-Key / case id.
3. Timeout or rejection on any mocked persistence or external call.
4. Duplicate identical payloads within 5ms (assert single side effect).
5. Parallel overrides on the same case id.
Generate complete, mock-heavy test code without placeholders.
```
