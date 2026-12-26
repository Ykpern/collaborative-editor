# Collaborative Editor

[![Tests](https://github.com/Ykpern/collaborative-editor/actions/workflows/tests.yml/badge.svg)](https://github.com/Ykpern/collaborative-editor/actions/workflows/tests.yml)

Revision numbers help detect stale edits, while a readable diff helps explain what changed. This local editor demonstrates both ideas without pretending to provide live multi-user synchronization.

## How it works

The revision module compares expected and current revisions before updating saved text. The report compares old and draft lines by position. A separate LCS dynamic-programming algorithm identifies a common subsequence and derives keep, insert and delete operations, then reconstructs the draft to verify its edit script.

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

## Getting started

**Requirements:** Node.js 22 and a modern browser. The repository has no third-party package installation step.

```sh
git clone https://github.com/Ykpern/collaborative-editor.git
cd collaborative-editor
```

Start the local preview server:

```sh
node preview_server.js 8000
```

Visit <http://127.0.0.1:8000>. Use the application controls or sample data as appropriate, select **Generate report** in the reporting panel and export the report as JSON. Generate a second report to inspect field-level changes.

The reporting function can also run directly against the fixture without a browser:

```sh
node -e "const {analyze}=require('./revision_report.js'); console.log(JSON.stringify(analyze(require('./examples/scenario.json')),null,2))"
```

## Input and sample results

`saved` contains a revision number and text; `draft` is the proposed document string.

| Field | Shape in the fixture |
| --- | --- |
| `saved` | object (2 keys) |
| `draft` | string |

The shipped input in `examples/scenario.json` is reproduced below.

```json
{
  "saved": {
    "rev": 4,
    "text": "first\nsecond"
  },
  "draft": "first\nchanged\nthird"
}
```

### What to look for in the report

The values below come from an actual local run of the shipped fixture. Arrays and long objects are summarized where necessary; the full command output contains every field. Timings, random IDs or platform-dependent measurements can vary.

| Result field | Meaning | Sample result |
| --- | --- | --- |
| `unsaved` | Whether line changes exist | `true` |
| `engineeringAnalysis.lcs` | Common subsequence length | `1` |
| `engineeringAnalysis.verified` | Edit script reconstructs draft | `true` |

The `engineeringAnalysis` section comes from `sequence_diff.js`. It uses the assumptions described in the implementation notes above.

### Experiment

Insert a line in the middle rather than replacing it. Compare positional changes with the LCS edit script.

## Repository map

| File or directory | Responsibility |
| --- | --- |
| [`revision_editor.js`](revision_editor.js) | Validate and compare revision. |
| [`revision_report.js`](revision_report.js) | Parse the current scenario and assemble the primary and independent reports. |
| [`sequence_diff.js`](sequence_diff.js) | Build LCS-based edit script. |
| [`examples/scenario.json`](examples/scenario.json) | Reproducible input used by the report and tests. |
| `index.html` / `style.css` | Browser interface and responsive styling. |
| `report_history.js` | Bounded in-memory report snapshots and field-level diff. |
| `preview_server.js` | Loopback preview with a static asset allowlist and health endpoint. |
| `test_*` | Standalone core tests plus scenario, analysis and integration verification. |
| `.github/workflows/tests.yml` | CI commands for the repository. |

## Preview and report history

The preview server binds to loopback and serves a fixed set of application files. `GET /api/health` provides a simple local health response. The application runs in the browser, where the reporter keeps a bounded history of up to ten snapshots in memory and computes added, removed or changed fields (including numeric deltas). The history is discarded on page reload.

## Tests

The scenario and `sequence_diff.js` tests check sample-specific behavior, the merged report and preservation of the input. The report-controller test uses a minimal DOM adapter, while the preview-server test makes real loopback HTTP requests. Report-history tests verify snapshots and field differences.

A regression check from [`test_sequence_diff.js`](test_sequence_diff.js) pins the following sample expectations (excerpt):

```javascript
assert.equal(result.lcs,1);
assert.equal(result.verified,true);
```

Run the same standalone test scripts configured in GitHub Actions:

```sh
node test_revision_editor.js
node test_revision_report.js
node test_ui.js
node test_sequence_diff.js
node test_preview_server.js
node test_report_history.js
```

## Scope and trade-offs

The editor is local and uses a bounded quadratic diff on line sequences. There is no real server conflict resolver, CRDT or OT implementation.
