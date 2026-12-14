$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$version = '2.4.0-beta.10'
foreach ($script in 'engine.js','server.js','updates.js','journal.js','login.js','recovery-test.js','demo.js','ui/ui.js','ui/cats.js','visual-test.js','check-live.js') {
    node --check $script
    if ($LASTEXITCODE) { throw "Syntax check failed for $script" }
}
node recovery-test.js
if ($LASTEXITCODE) { throw 'Recovery tests failed' }
node stress.js
if ($LASTEXITCODE) { throw "Stress tests failed" }
node test.js
if ($LASTEXITCODE) { throw 'Relay tests failed' }
python -B -m unittest test_bridge
if ($LASTEXITCODE) { throw 'Bridge tests failed' }
& .\build.ps1

Add-Type -AssemblyName System.IO.Compression.FileSystem
$dest = New-Item -ItemType Directory -Force -Path (Join-Path $PSScriptRoot 'dist')
function Write-RelayArchive([string]$name,[string[]]$paths) {
    $file=Join-Path $dest "Cat-Relay-$version-$name.zip"
    $tmp=Join-Path $dest ([guid]::NewGuid().ToString()+'.zip')
    $zip=[IO.Compression.ZipFile]::Open($tmp,'Create')
    try {
        foreach ($rel in $paths) {
            $entry=Get-Item -LiteralPath (Join-Path $PSScriptRoot $rel) -Force
            if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Link in release list $rel" }
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$entry.FullName,$rel) | Out-Null
        }
    } finally { $zip.Dispose() }
    $check=[IO.Compression.ZipFile]::OpenRead($tmp)
    try {
        if($check.Entries.Count -ne $paths.Count){throw "Unexpected file count"}
        foreach($item in $check.Entries){
            $stream=$item.Open()
            try { $hash=(Get-FileHash -Algorithm SHA256 -InputStream $stream).Hash } finally { $stream.Dispose() }
            if($hash -ne (Get-FileHash -LiteralPath (Join-Path $PSScriptRoot $item.FullName)).Hash){throw "Hash mismatch"}
        }
    } finally { $check.Dispose() }
    Move-Item -Force -LiteralPath $tmp -Destination $file
    $hash=(Get-FileHash -LiteralPath $file).Hash.ToLowerInvariant()
    "$hash  $([IO.Path]::GetFileName($file))"
}
$common=@('demo.gif','demo-en.gif','preview-en.png','journal.js','login.js','updates.js','README.md','README.en.md','README.zh-CN.md','docs/guide.md','docs/guide.zh-CN.md','preview.png','LICENSE','SECURITY.md','CHANGELOG.md','CONTRIBUTING.md','docs/RELEASING.md','engine.js','server.js','bridge.py','ui/cat.ico','ui/cats.js','ui/index.html','ui/style.css','ui/ui.js')
$source=@('.github/ISSUE_TEMPLATE/bug_report.md','.github/ISSUE_TEMPLATE/feature_request.md','.github/PULL_REQUEST_TEMPLATE.md','Updater.cs','demo.js','recovery-test.js','.github/workflows/draft.yml','start.command','Setup.cs','bundle.ps1','stress.js','Launcher.cs','test.js','test_bridge.py','visual-test.js','check-live.js','build.ps1','release.ps1','.github/workflows/check.yml','.gitignore')
$checksums=@(
    Write-RelayArchive 'source' ($common+$source)
    Write-RelayArchive 'unix' ($common+@('start.command'))
    Write-RelayArchive 'win-x64' ($common+@('Cat-Relay.exe'))
)
$updater=Join-Path $dest 'Cat-Relay-Update.exe'
$portable=Join-Path $dest "Cat-Relay-$version-win-x64.zip"
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /target:winexe /platform:x64 /codepage:65001 /nologo /win32icon:ui\cat.ico "/out:$updater" "/resource:$portable,payload.zip" /reference:Microsoft.CSharp.dll,System.Windows.Forms.dll,System.IO.Compression.dll,System.IO.Compression.FileSystem.dll Updater.cs
if($LASTEXITCODE){throw 'Updater build failed'}
$updateZip=Join-Path $dest "Cat-Relay-$version-Update.zip"
Compress-Archive -LiteralPath $updater -DestinationPath $updateZip -Force
Remove-Item -LiteralPath $updater
$checksums+=((Get-FileHash -LiteralPath $updateZip).Hash.ToLowerInvariant()+"  "+[IO.Path]::GetFileName($updateZip))
$checksums | Set-Content -Encoding ascii (Join-Path $dest 'SHA256SUMS.txt')
$checksums
