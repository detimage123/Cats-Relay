# Contributing

Use only fake sessions and disposable workspaces for examples. Never commit .env files, client databases, SSH aliases, user directories, real transcripts or compiled launchers.

## Architecture

- Launcher.cs starts the local Node process and opens the application window.
- server.js handles the loopback UI and validates session selections.
- engine.js coordinates the two agents, SSH transport, waiting, conflict detection and round limits.
- bridge.py reads metadata, resumes CLI sessions and manages Markdown files. The same code runs locally and over SSH.
- ui/ contains plain HTML, CSS, JavaScript and original canvas pixel art.

## Local checks

Run node recovery-test.js, node stress.js, node test.js and python -B -m unittest test_bridge. Tests use synthetic sessions and temporary files. Windows PowerShell .\release.ps1 additionally builds the launcher, checks its startup and creates source, Windows portable, Unix and Windows update archives with SHA-256 digests. The Windows CI workflow runs these checks without model access. Run the commands from the repository root. See [Release checklist](docs/RELEASING.md) for the installer and publishing steps.

For optional UI checks, make playwright-core resolvable by Node and set RELAY_BROWSER to an installed Chromium executable. Run node visual-test.js to check language switching, one-click dispatch, manual SSH selection and a narrow viewport. Only use synthetic data in preview.png.

The optional node check-live.js lab-example connects to the supplied SSH alias and reads live metadata. Use a private test host with both providers and existing sessions. Do not run this command in public CI.

To regenerate both English and Chinese GIFs and screenshots, install gifenc 1.0.3 alongside playwright-core, set RELAY_DEMO=1 and run node visual-test.js. It renders only mocked chats. Unset the variable for the full UI suite. The draft workflow must be started manually and never publishes the release.

## Pull requests

Describe the change, expected behavior and tests run. Include screenshots for visual changes and update both languages. Keep preview read-only and verify that both profiles resume the selected IDs. Contributions use the repository MIT license.
