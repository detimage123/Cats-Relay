# Build an offline installer. Runtime archives are downloaded once.
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$version='2.4.0-beta.10'
$cache=New-Item -ItemType Directory -Path .runtime -Force
function Get-RelayAsset($name,$url,$digest){
    $file=Join-Path $cache $name
    if(!(Test-Path -LiteralPath $file)){
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $file
    }
    if((Get-FileHash -LiteralPath $file).Hash -ne $digest){throw "Invalid digest for $name"}
}
Get-RelayAsset 'node.exe' 'https://nodejs.org/dist/v24.14.1/win-x64/node.exe' '58E74BF02FC5BBACC41DCB8BEF089961CD5BDDD37830B87784E4FC624D145D1F'
Get-RelayAsset 'NODE-LICENSE.txt' 'https://raw.githubusercontent.com/nodejs/node/v24.14.1/LICENSE' '4573185D56580DA2B890BA34A85A409257640F1C5632EADE4300137266194D18'
Get-RelayAsset 'python.zip' 'https://www.python.org/ftp/python/3.13.9/python-3.13.9-embed-amd64.zip' '91D828C2DA3A029B41699E918674A0CB379C02CF20DAB9C501306885F837402A'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$staging=Join-Path $cache ('payload-'+[guid]::NewGuid().ToString('N'))
$zip=$staging+'.zip'
Expand-Archive -LiteralPath ".\dist\Cat-Relay-$version-win-x64.zip" -DestinationPath $staging
$node=New-Item -ItemType Directory -Path "$staging\runtime\node" -Force
Copy-Item -LiteralPath "$cache\node.exe","$cache\NODE-LICENSE.txt" -Destination $node
Expand-Archive -LiteralPath "$cache\python.zip" -DestinationPath "$staging\runtime\python"
foreach($binary in "$node\node.exe","$staging\runtime\python\python.exe"){
 if((Get-AuthenticodeSignature -LiteralPath $binary).Status -ne 'Valid'){throw "Invalid signature $binary"}
}
[IO.Compression.ZipFile]::CreateFromDirectory($staging,$zip,[IO.Compression.CompressionLevel]::Fastest,$false)
$setup=Join-Path $PSScriptRoot "dist\Cat-Relay-$version-Setup.exe"
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /target:winexe /platform:x64 /codepage:65001 /nologo /win32icon:ui\cat.ico "/out:$setup" "/resource:$zip,payload.zip" /reference:Microsoft.CSharp.dll,System.Windows.Forms.dll,System.IO.Compression.dll,System.IO.Compression.FileSystem.dll Setup.cs
if($LASTEXITCODE){throw 'Setup build failed'}
$sum=(Get-FileHash $setup).Hash.ToLowerInvariant()+"  "+[IO.Path]::GetFileName($setup)
$manifest=Get-Content dist\SHA256SUMS.txt | Where-Object {$_ -notlike '*-Setup.exe'}
@($manifest)+@($sum) | Set-Content -Encoding ascii dist\SHA256SUMS.txt
$sum
