# Cat Relay user guide

[中文说明](guide.zh-CN.md) · [Project home](../README.md) · [Security](../SECURITY.md)

Windows x64 beta for handing work between two existing coding sessions. The mentor reviews progress, the worker executes one step and the mentor checks the result. Local and Linux SSH workspaces are supported. No screen reader is required.

The two cats are static silhouettes. Choose coats independently in settings. Eight desks store separate bindings. The service checks for conflicts across active desks within one process.

Windows x64 Setup.exe includes Node and Python. It installs under %LOCALAPPDATA%\Programs\CatRelay\2.4.0-beta.10 with a Start Menu shortcut. Edge, .NET Framework 4.x and provider clients are still required. Check your environment before connecting. Close to tray and quit there. To uninstall, quit, then remove the version directory and shortcut. Both executables are unsigned. Settings are separate from 2.2. For the installer skip to step 3 after configuring any SSH dependencies. On macOS and Linux try node server.js with Node 20+, python3 and a browser. These platforms are experimental and lack native tray integration.



## Recovery and history

Time and stop conditions lets you set a wall-clock limit (0 means unlimited), a similar-plan threshold and acceptance criteria for the mentor. No new tasks start once time expires. In-flight work may continue. After a crash, reopen the desk and select Check and resume. The relay checks saved receipts instead of resending an uncertain request. Inspect both original chats before closing an unresolved run. Use only one service instance.

History stores prompts, paths and replies for the last ten runs per desk. Review SECURITY.md before use. You can delete closed runs or restore a previous PLAN.md after preview. Restoration backs up the current plan and does not change code or progress. Optional update checks require a trusted public GitHub repository in Settings. Installation is manual. The Unix bundle includes a sh start.command launcher.


A five-round SSH test used an existing Antigravity extension conversation as mentor and a Codex CLI worker to build a Python interval library. All 38 tests and an extra 1,000 randomized interval pairs passed. This does not establish overnight reliability or universal client compatibility.

## Quick start

1. Install Node.js 20+, Python 3.6+, Edge and .NET Framework 4.x on Windows. Make node.exe and python.exe available on PATH. For SSH, use an existing trusted, noninteractive OpenSSH connection and Python 3.6+ on the remote host. Sign in to the relevant clients separately.
2. Extract the entire Windows archive. Launch Cat-Relay.exe or run node server.js from the source tree. The launcher is unsigned. Select EN.
3. Choose two existing sessions. Only the local machine is scanned at startup. For SSH, select a host and click Connect. Confirm the worker directory before attaching. Start with one round in a disposable project.
4. Use Auto to review first, or Continue existing plan if Mochi already has PLAN.md. Preview shows the steps without sending anything. Check both sessions and folders first. Take over starts immediately and consumes your account quotas. One round is one worker turn.
5. Both clients resume by ID. Cat Relay sends the first message and subsequent turns automatically. No hook or clipboard is needed. Window contents may lag behind the saved session.
6. PLAN replaces the worker’s PLAN.md after backup. The worker updates PROGRESS.md. COMPLETE ends the relay. BLOCKED requests human attention. Pause and detach do not cancel work already submitted. Closing the window does not stop a running job.

Accounts, permissions and quotas belong to the selected clients. The mentor can receive approximately 12,000 plan and 8,000 progress characters across accounts or hosts. Longer documents include the beginning and end. Plans longer than 12,000 characters receive an appended instruction. Shared Markdown must be UTF-8, no larger than 2 MB per file and not a symlink. Check backups before resuming. Avoid concurrent input into either client.

## Antigravity login

Use Sign in to Antigravity when available, or run the sign-in command shown on the host that owns the chat, then refresh the session list. Extension login may differ from CLI login. If the final browser address contains code=, paste the full callback URL only into the waiting terminal. Keep it private. Open Antigravity network in Settings or the SSH picker. Choose a trusted verified proxy and click Use proxy and recheck. This refreshes login status without dispatching a message. Alternatively test an existing server HTTP proxy or forward a local HTTP proxy to an unused port on a trusted server. Save per SSH alias, or reset with Use SSH environment. Export sanitized diagnostics for support. See SECURITY.md. The relay checks whether agy can list the original ID in the selected client profile and verifies the ID returned by each turn. Check the original conversation before retrying a failed dispatch. An authenticated Antigravity VS Code mentor and Codex CLI worker have been exercised on Linux over SSH. Other combinations are experimental. If you installed an older Stop hook, use the same interpreter and bridge.py --remove-hook with the original workspace to remove it.

Run .\bundle.ps1 after .\release.ps1 to build the installer with verified runtimes. Run .\build.ps1 to build the launcher, or .\release.ps1 for verified source and Windows archives. The runtime uses standard libraries. See SECURITY.md before handling private projects. This independent MIT project is not endorsed by OpenAI, Google or Microsoft.

## Continuing existing chats

Leave the goal blank to continue unfinished work. If Antigravity ended with COMPLETE or BLOCKED and there are no plan or progress notes, enter a new goal for the same chats. The discussion example only fills the form. Transient login and listing failures are retried before dispatch. After a network error during delivery, the relay checks for a matching plugin reply without resending.

Use Hide private info before sharing a screenshot. It hides chat details, paths and messages without pausing a relay.

Model lists preload on SSH connection and stay in memory for about five minutes. Use Refresh list to fetch them again. Once both chats are selected, local keyword rules suggest a mode and round count. Apply fills the settings without sending messages.

## Discussion and open Codex sessions

For games use Discussion. Preview Mochi’s latest request and check the goal before sharing it with both sessions. Marmalade opens a new goal. Select Model on either card to choose a relay model. Queued Codex messages use the active thread model. Change it in the plugin or close that thread first.

Without a new goal or notes, Auto forwards the latest complete Antigravity plugin reply to Mochi when available. Otherwise Marmalade opens the discussion. Each reply from Mochi counts as a round. For a thread with an active writer, a compatible Codex can queue a message in that same thread. Keep the original window open for approvals. Detaching cannot recall queued messages. Resume checks the receipt and thread version before retrying a rejected writer conflict. Pending messages are never automatically resent.

## Stop and resume

Stop and save prevents new dispatches. Wait for the current operation to settle, then choose Check and resume. The original time limit still applies. Closing the reviewed run releases the sessions and ends recovery. Old runs without saved checkpoints cannot be resumed.

## Windows offline updates

For an existing Setup installation, verify the publisher and SHA256 of Update.zip, extract it, finish active relays, quit from the tray and run Cat-Relay-Update.exe. The updater locates the installation via the Start Menu shortcut, copies the current runtimes, checks the new build and switches that shortcut. Preferences, history and the old folder remain available. Re-pin custom shortcuts if necessary. Quit and run the previous executable to go back. Use Setup for runtime upgrades or first installation. Portable users should extract win-x64.zip into a new directory.
