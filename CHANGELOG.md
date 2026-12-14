# Changelog

## 2.4.0-beta.10

- Rename the privacy toggle to Hide private info.
- Fill the activity panel with scrollable events, plan or progress.
- Introduce discussion rules once per chat per run, including across resume.

## 2.4.0-beta.9

- Preload SSH model catalogs, reuse in-flight requests and allow manual refresh.
- Suggest a mode and round count for a selected pair using local rules.

## 2.4.0-beta.8

- Use cat names throughout the interface and relay prompts.
- Add a screenshot view that hides chat details, paths and messages.

## 2.4.0-beta.7

- Explain all four modes and preview the latest user request from Mochi before sharing.
- Start a new discussion with Marmalade when a new goal replaces an old conversation.
- Choose models per side for relay turns. Codex queues retain the active thread model.

## 2.4.0-beta.6

- Keep the current step on manual stop and allow reviewed recovery across restarts.
- Check the final documents without repeating the mentor’s completed review.
- Add tests covering six stop points and the resume button.

## 2.4.0-beta.5

- Surface the current goal, detect completed or blocked plugin conversations and offer a discussion example without sending it.
- Cross-check stale Antigravity summaries against the final transcript step.
- Retry read-only login and session checks. Distinguish network failures before dispatch from unconfirmed delivery and look for matching late replies.

## 2.4.0-beta.4

- Match both VS Code and CLI Codex queue events, including existing receipts waiting for a reply.
- Retry an explicitly unsupported paginated thread with the alternate installed Codex binary after checking for concurrent changes.

## 2.4.0-beta.3

- Hand off existing Antigravity plugin replies in discussion mode.
- Use the original Codex thread queue for active writer conflicts. Match the queued user message and turn before accepting a reply.
- Recover rejected dispatches from earlier builds and count completed worker replies.

## 2.4.0-beta.2

- Detect and test SSH Antigravity proxy candidates, with per-host settings and optional temporary SSH forwarding.
- Separate login and connectivity failures. Refresh session verification without resending tasks.
- Add bilingual network controls and sanitized diagnostic export.

## 2.4.0-beta.1

- Added dispatch receipts, recovery checkpoints, bounded history and PLAN.md restoration.
- Added time limits, similarity checks, acceptance criteria and distinct tray outcomes.
- Added setup guidance, browser-assisted sign-in, optional release checks, an animated demo and a Unix launcher.
- Verified five stages of Python implementation and testing on Linux SSH in this beta.
- Verified three automatic rounds with an Antigravity VS Code mentor and Codex CLI worker on Linux SSH in the preceding beta.

## 2.3.0-beta.8

- Allow an existing remote proxy for Antigravity per SSH host. Show the corresponding login command in the workspace. No changes to shell startup files.

## 2.3.0-beta.7

- Take over starts immediately. Preview remains read-only.
- Added automatic first and subsequent messages for compatible Antigravity profiles using agy. No Stop hook or clipboard required. Checks login, workspace and conversation ID before dispatch.
- Mixed-provider testing requires an authenticated Antigravity profile. Compatibility remains experimental.

## 2.3.0-beta.6

- Removed the secondary English label from the header.

## 2.3.0-beta.5

- Separate Preview and Take over actions, clarify PLAN.md creation and updates, shorten the Chinese name and hide the header version.

## 2.3.0-beta.4

- Restored the Beta 2 workspace and rooms, keeping only the new cat silhouettes.

## 2.3.0-beta.3

- Simplified the workspace and replaced pixel art with static cat silhouettes.

## 2.3.0-beta.2

- Replaced animated cats with two static portraits. Coat selection is preserved.

## 2.3.0-beta.1

- New side-profile pixel cats with walking, sitting, reclining and five coats.
- Eight desks, conflict checks, diagnostics and Windows tray notifications.
- Windows installer with bundled runtimes and experimental browser mode on Unix.
- Optional Stop hook for the mentor. Live client compatibility remains unverified.

## 2.2.0-beta.1

- Seated pixel cats with moving tails, round spectacles and mint headphones.
- Manual SSH connection at startup. The refresh button revisits explicitly connected hosts.
- Optional per-machine loopback proxy mapping, no embedded personal server configuration.
- Antigravity workspace and IDE records are mentor-only. Assisted mode keeps the human send step visible.
- Added synthetic metadata tests, Windows checks, source and portable package manifests, checksums and bilingual documentation.

The assisted flow has been exercised with a real remote mentor and Codex worker in an earlier build. This candidate has local automated checks. A clean Windows test, public CI run and authenticated dual-CLI trial remain outstanding.
