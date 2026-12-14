# Release checklist

## GitHub About

Cat Relay connects existing Codex and Antigravity chats to automate planning, coding, and review locally or over SSH.

Suggested topics — `codex`, `antigravity`, `ai-agents`, `developer-tools`, `ssh`, `vscode`, `windows`, `workflow-automation`.

## Prepare

- Confirm the MIT license covers the project contributions and review assets. The installer bundles Node.js and Python under their respective licenses in the runtime folders.
- Review the staged diff, commit author and committer addresses, tags and any history intended for publication. Use a public-safe email before committing. Keep session data, SSH settings, environment files and private paths out of the repository.
- Check `updates.js`, `Setup.cs`, `release.ps1`, `bundle.ps1`, `recovery-test.js`, the guides and changelog for consistent versions. Tag the reviewed commit with the matching version when publishing.
- Configure private vulnerability reporting or provide a private contact before inviting security reports.
- Run the offline tests in [Contributing](../CONTRIBUTING.md). Regenerate screenshots and demos only from synthetic fixtures.

## Build on Windows x64

Use a clean checkout. The build requires PowerShell, Node.js, Python and the .NET Framework compiler. Runtime bundling downloads pinned archives and checks hashes and executable signatures.

```powershell
.\release.ps1
.\bundle.ps1
Get-Content dist/SHA256SUMS.txt | ForEach-Object {
    $expected, $name = $_ -split '  ', 2
    if ((Get-FileHash -LiteralPath (Join-Path dist $name) -Algorithm SHA256).Hash -ne $expected) {
        throw "Checksum mismatch for $name"
    }
}
```

Inspect the five release files. Distribute only the versioned archives, installer and checksum file. The source zip uses an explicit file list. GitHub's automatic source archives include every tracked file at the tag, so check those separately.

## Review the draft

- Test first install, portable startup, an update from the previous installer, and rollback on a disposable Windows account. Verify the Start Menu shortcut and runtime licenses.
- With disposable signed-in chats, check one discussion and one file-based run, stop and resume, and confirm there are no duplicate sends. Check SSH separately. Never attach real transcripts to public issues.
- Review the Windows, Linux and macOS check results. Run the manual draft workflow only on a trusted, reviewed commit. It creates a draft prerelease. Confirm the target, tag, notes, hashes and assets before publishing manually.
