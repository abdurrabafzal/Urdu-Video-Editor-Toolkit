# Contributing to UrduCut

A useful report includes a small, invented SRT example, the current output, the expected output and the browser or Node.js version. For a spelling suggestion, explain the sentence and dialect. Remove personal details from every example.

1. Reproduce the problem using the smallest possible input.
2. Edit the relevant source. The dictionary lives in `roman.js`. Timing and clip logic live in `core.js`. Project import and export live in `project.js`. The browser interface uses `app.js`, `shell.html`, `style.css` and `scene.svg`.
3. Add a focused test in `editor.test.js`.
4. Run `node build.js` and `node --test editor.test.js` with Node.js 20 or newer.
5. Open the rebuilt index.html. Check the affected control in a narrow window and on a desktop. Include that build with your change.
6. Describe the user-visible effect in the pull request and mention any limitations you found.

Use original or suitably licensed sample text. No raw interviews, client footage, credentials or exported project files should be committed. Keep browser processing local. Contributions use the project's MIT license.
