# Cat Relay · 猫猫接力

[简体中文](README.zh-CN.md) · [User guide](docs/guide.md) · [Security & privacy](SECURITY.md) · [Changelog](CHANGELOG.md)

**Cat Relay connects existing Codex and Antigravity chats to automate planning, coding, and review locally or over SSH.**

Keep the context you already built in both chats. Pick a planner and a worker, preview the handoff, and set a round limit. Cat Relay sends the first message and routes replies until the task finishes, needs your input, or reaches the limit.

![Cat Relay showing two fictional sessions, the handoff preview and a completed review](demo-en.gif)

[Full-size demo](demo-en.gif) · [Workbench screenshot](preview-en.png) · [中文演示](demo.gif) · Windows x64 beta · English and 简体中文 · [MIT](LICENSE)

## Try one round

You need two existing conversations and the corresponding signed-in command-line clients on the machines that own them. Cat Relay resumes sessions by ID. It does not require a screen reader, clipboard automation, or a manually installed hook.

1. **Install** the Windows x64 Setup package from Releases, or [run from source](#run-from-source). Setup bundles Node.js and Python. Windows also needs Edge and .NET Framework 4.x.
2. **Pick two chats.** For example, choose an Antigravity session for Marmalade and a Codex session for Mochi. For a remote chat, select its SSH host and click **Connect**. Check the worker's folder.
3. **Try Discussion** with a one-round limit in disposable chats. Enter a goal such as “Marmalade, suggest a name for a weather app. Mochi, suggest a shorter alternative. Do not use tools or edit files.”
4. **Preview** the sessions and message flow. **Take over** starts sending immediately, using your accounts, permissions and quotas. Follow the replies in the activity feed. Each reply from Mochi counts as one round.

> Messages and project excerpts can cross hosts and provider accounts. Review the [data handling notes](SECURITY.md) before connecting private work. Keep the original clients available for approval prompts.

## Pick a workflow

| Mode | When to use it | What happens |
| --- | --- | --- |
| Mentoring | Implement a feature | Marmalade plans, Mochi implements and tests, then Marmalade reviews. |
| Review | Check an existing change | Marmalade identifies defects and Mochi works through fixes. |
| Discussion | Compare ideas or play a turn-taking game | The cats exchange replies. Cat Relay does not write planning files. |
| Custom instructions | Specify each role's responsibilities | Your instructions guide the same plan, work and review cycle. |

For project work, Cat Relay writes the plan to `PLAN.md` in Mochi's workspace. Mochi is asked to append verified results to `PROGRESS.md`. The next review uses both documents. Previous plans are backed up in `.ai-relay-history/`. Keep an independent backup of your project.

Local rules suggest a mode and round count. **Apply** fills the controls. If only Mochi knows the task, use **Preview Mochi’s latest request** and edit the goal before sharing it.

## Run from source

Use Node.js 20+ and Python 3.6+ on your PATH. The app uses standard libraries. From the repository root run

```sh
node server.js
```

The UI opens in a browser on a random loopback port. Keep the local URL private. Linux and macOS browser support is experimental. For SSH, verify the host key and set up noninteractive OpenSSH access, Python 3 and the required assistant CLI on the remote host. No remote daemon is installed.

## Choose a download

| Release file | Use |
| --- | --- |
| `*-Setup.exe` | First Windows x64 installation or a runtime upgrade |
| `*-Update.zip` | Update an existing Setup installation after quitting from the tray |
| `*-win-x64.zip` | Portable Windows build using your local Node.js and Python |
| `*-unix.zip` | Experimental browser build for Linux and macOS |
| `*-source.zip` | Source, tests and build scripts |

Windows executables are unsigned. Obtain files from a trusted release and compare the SHA-256 digest with `SHA256SUMS.txt`. See the [guide](docs/guide.md) for updates, authentication and troubleshooting.

## Limits and recovery

- Desktop, VS Code and CLI records depend on client storage formats and CLI support. A client window may need a refresh. Linux SSH tests covered existing Antigravity and VS Code Codex conversations. Other combinations can behave differently.
- An open Codex thread may require queue support. Queued messages inherit its model and approvals. Choose a different model in the owning client if needed.
- **Stop and save** prevents new dispatches. Submitted work may still finish. **Check and resume** checks the saved step before continuing. If delivery is unclear, inspect the original chats before retrying.
- **Hide private info** hides details on the workbench. It does not pause work, redact stored records or prevent messages from reaching providers.

## Contribute

See [Contributing](CONTRIBUTING.md) for offline tests and builds. Report vulnerabilities [privately](SECURITY.md#reporting). This independent community project is not affiliated with OpenAI, Google or Microsoft.
