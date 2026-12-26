# Collaborative Editor

A same-origin text editor with cross-tab synchronization and revision conflict detection.

## Overview

Edit a shared draft across tabs in the same browser. It uses localStorage storage events; remote collaboration, user authentication and CRDT merging are not included.

## Architecture

The frontend consists of semantic HTML, responsive CSS, and a JavaScript model. Pure state-management or validation functions are exported for automated tests. Browser event handlers interact directly with the rendered interface.

## Getting started

From the repository root:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000 in a modern browser. The app does not require npm dependencies.

## Project layout

| File | Purpose |
|---|---|
| index.html | Application layout |
| style.css | Responsive styling |
| app.js | Core logic and interface handlers |
| test_app.js | Automated model tests |

## Testing

```sh
node test_app.js
```

The test suite validates the core domain logic independently of the browser. Browser interaction requires manual smoke testing.

## Limitations and extensions

Edit a shared draft across tabs in the same browser. It uses localStorage storage events; remote collaboration, user authentication and CRDT merging are not included. Potential extensions include improved accessibility, end-to-end browser tests and a production backend when relevant.

## Advanced reporting dashboard

Compare the unsaved editor contents against the saved revision, summarize added, removed and changed lines, and report the precise saved revision.

The additional report panel reads the application's current local state, processes it through an independent data analysis module, and offers an explicit JSON export. No external network requests are required by this feature.

Run both test suites:

    node test_app.js
    node test_advanced.js

The advanced logic lives in advanced.js, the reproducible input in examples/scenario.json, and the independent verification in test_advanced.js.

The browser-side reporting events can additionally be verified with node test_ui.js. This test exercises the report generation and export controls through a minimal DOM adapter; real browser/device compatibility still requires manual testing.
