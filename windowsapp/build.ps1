# Builds build\Arabic-lab-Windows-Setup.exe on Windows. Needs the .NET SDK and Inno Setup 6. BUILD_NUM is set by GitHub.
$ErrorActionPreference = 'Stop'
$n = if ($env:BUILD_NUM) { $env:BUILD_NUM } else { '1' }
Set-Location $PSScriptRoot
if (Test-Path build) { Remove-Item build -Recurse -Force }
dotnet build ArabicLab.csproj -c Release -o build\app "-p:BuildNum=$n" --nologo
if ($LASTEXITCODE) { exit 1 }
Get-ChildItem build\app -Filter *.xml | Remove-Item
& "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe" /Qp "/DBuildNum=$n" setup.iss
if ($LASTEXITCODE) { exit 1 }
Get-Item build\Arabic-lab-Windows-Setup.exe
