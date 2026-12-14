$ErrorActionPreference="Stop"
Set-Location -LiteralPath $PSScriptRoot
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /target:winexe /platform:x64 /codepage:65001 /nologo /win32icon:ui\cat.ico /out:Cat-Relay.exe /reference:System.Drawing.dll,System.Windows.Forms.dll Launcher.cs
if ($LASTEXITCODE) { throw 'Build failed' }
$p=Start-Process .\Cat-Relay.exe -ArgumentList '--check' -WindowStyle Hidden -PassThru -Wait
if ($p.ExitCode) { throw 'Launcher test failed' }
"PASS launcher"
