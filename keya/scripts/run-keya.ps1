# Starts a Keya build that was made in the cloud and unzipped into
# .build\keya\app (see docs/building.md, "Without administrator rights").
#
#   .\keya\scripts\run-keya.ps1              start Keya
#   .\keya\scripts\run-keya.ps1 D:\some\dir  start Keya on a folder
#
# If the Keya UI module exists in extensions\keya, Keya loads it from there,
# so changes to the UI show up after a window reload, with no new build.
# Settings for this copy are kept in .build\keya\profile, apart from any
# other editor on the machine.

param([string]$Folder)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$app = Join-Path $repo '.build\keya\app'
$exe = Join-Path $app 'Keya.exe'

if (-not (Test-Path $exe)) {
	Write-Host "Keya.exe was not found in $app" -ForegroundColor Yellow
	Write-Host 'Download the zip from the latest "Keya build (Windows)" run and unzip it into that folder.'
	Write-Host 'Steps: docs/building.md, "Without administrator rights".'
	exit 1
}

$profileDir = Join-Path $repo '.build\keya\profile'
$arguments = @(
	"--user-data-dir=`"$(Join-Path $profileDir 'data')`"",
	"--extensions-dir=`"$(Join-Path $profileDir 'extensions')`""
)

$ui = Join-Path $repo 'extensions\keya'
if (Test-Path (Join-Path $ui 'package.json')) {
	$arguments += "--extensionDevelopmentPath=`"$ui`""
}
if ($Folder) {
	$arguments += "`"$((Resolve-Path $Folder).Path)`""
}

Start-Process -FilePath $exe -ArgumentList $arguments
Write-Host "Started $exe"
