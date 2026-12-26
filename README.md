# Collaborative Editor

Revision numbers help detect stale edits, while a readable diff helps explain what changed. This local editor demonstrates both ideas without pretending to provide live multi-user synchronization.

[![Tests](https://github.com/Ykpern/collaborative-editor/actions/workflows/tests.yml/badge.svg)](https://github.com/Ykpern/collaborative-editor/actions/workflows/tests.yml)

## Run the application

**Runtime:** Node.js 22 and a modern browser; no npm installation required.

```sh
git clone https://github.com/Ykpern/collaborative-editor.git
cd collaborative-editor
node preview_server.js 8000
```

Open <http://127.0.0.1:8000>, use the application controls and select **Generate report** in the reporting panel. For a direct terminal run of the sample:

```sh
node -e "const {analyze}=require('./revision_report.js'); console.log(JSON.stringify(analyze(require('./examples/scenario.json')),null,2))"
```

## A draft with one retained line

Saved revision four contains two lines. The draft retains the first, changes the second and adds a third. The LCS has length one and its edit script reconstructs the draft exactly.

- Whether line changes exist: `true` (`unsaved`)
- Common subsequence length: `1` (`engineeringAnalysis.lcs`)
- Edit script reconstructs draft: `true` (`engineeringAnalysis.verified`)

Input from [`examples/scenario.json`](examples/scenario.json):

```json
{
  "saved": {
    "rev": 4,
    "text": "first\nsecond"
  },
  "draft": "first\nchanged\nthird"
}
```

`saved` contains a revision number and text; `draft` is the proposed document string.

## Try it yourself

Insert a line in the middle rather than replacing it. Compare positional changes with the LCS edit script.

## Revision validation before editing

The revision module compares expected and current revisions before updating saved text. The report compares old and draft lines by position. A separate LCS dynamic-programming algorithm identifies a common subsequence and derives keep, insert and delete operations, then reconstructs the draft to verify its edit script.

A revision check detects a stale save attempt; a diff explains what changed. LCS provides keep/insert/delete operations instead of assuming line numbers always correspond after an insertion.

### Longest-common-subsequence diff

The LCS algorithm builds a bounded dynamic-programming table and reconstructs an edit script that can be checked against the draft.

```mermaid
flowchart TD
    A["Saved and draft line sequences"] --> B{"Table size within analysis limit?"}
    B -->|No| X["Reject oversized diff"]
    B -->|Yes| C["Fill LCS table from end to start"]
    C --> D{"Unprocessed lines remain?"}
    D -->|No| I["Reconstruct draft from keep and insert operations"]
    D -->|Yes| E{"Current lines equal?"}
    E -->|Yes| F["Append keep and advance both indices"]
    E -->|No| G{"Insertion preserves equal or greater LCS?"}
    G -->|Yes| H["Append insert and advance draft index"]
    G -->|No| J["Append delete and advance saved index"]
    F --> D
    H --> D
    J --> D
    I --> K["Check reconstruction against draft"]
    K --> L["Return revision, LCS length and verification"]
```

## Implementation entry points

- [`revision_editor.js`](revision_editor.js) — Validate and compare revision. Code: `update`, `initialize`, `get`, `reload`.
- [`revision_report.js`](revision_report.js) — Diff and reconstruction report (scenario orchestration). Code: `baseAnalyze`, `analyze`, `readData`.
- [`sequence_diff.js`](sequence_diff.js) — Build LCS-based edit script. Code: `inspect`.

## Report snapshots

Generate another report after editing a scenario. [`report_history.js`](report_history.js) compares changed, added and removed fields, including numeric deltas. Ten in-memory snapshots maximum; reload clears them. [`preview_server.js`](preview_server.js) serves [`index.html`](index.html), [`style.css`](style.css) and `GET /api/health`.

## What this prototype does not provide

The editor is local and uses a bounded quadratic diff on line sequences. There is no real server conflict resolver, CRDT or OT implementation.

## Automated checks

Commands in [GitHub Actions](.github/workflows/tests.yml):

```sh
node test_revision_editor.js
node test_revision_report.js
node test_ui.js
node test_sequence_diff.js
node test_preview_server.js
node test_report_history.js
```

[`test_sequence_diff.js`](test_sequence_diff.js) checks the sample invariants, including:

```javascript
assert.equal(result.lcs,1);
assert.equal(result.verified,true);
```
