# Puts Keya's own copy of Node first on PATH for this PowerShell window only.
# Nothing is installed or changed outside this repository.
#
#   . .\keya\scripts\env.ps1        (note the leading dot)
#
# The Node version is the one upstream pins in .nvmrc. If the copy is missing
# or has a different version, it is downloaded from nodejs.org and its
# checksum is verified.

# This script is dot-sourced, so it runs in your session. Remember your error
# setting and put it back at the end, whatever happens.
$keyaSavedErrorAction = $ErrorActionPreference
$ErrorActionPreference = 'Stop'
try {
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$want = (Get-Content (Join-Path $repo '.nvmrc') -Raw).Trim()
$toolsDir = Join-Path $repo '.build\keya'
$nodeDir = Join-Path $toolsDir 'node'
$nodeExe = Join-Path $nodeDir 'node.exe'

$have = if (Test-Path $nodeExe) { (& $nodeExe --version).TrimStart('v') } else { '' }
if ($have -ne $want) {
	$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
	$name = "node-v$want-win-$arch"
	$zip = Join-Path $toolsDir "$name.zip"
	Write-Host "Getting Node $want for Keya (this copy stays inside the repository)..."
	New-Item -ItemType Directory -Force $toolsDir | Out-Null
	$oldProgress = $ProgressPreference
	$ProgressPreference = 'SilentlyContinue'
	try {
		Invoke-WebRequest -Uri "https://nodejs.org/dist/v$want/$name.zip" -OutFile $zip -UseBasicParsing
		$sums = (Invoke-WebRequest -Uri "https://nodejs.org/dist/v$want/SHASUMS256.txt" -UseBasicParsing).Content
	} finally {
		$ProgressPreference = $oldProgress
	}
	$line = $sums -split "`n" | Where-Object { $_ -match "\s$([regex]::Escape($name))\.zip\s*$" } | Select-Object -First 1
	if (-not $line) { throw "No checksum published for $name.zip" }
	$expected = ($line.Trim() -split '\s+')[0]
	$actual = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
	if ($expected -ne $actual) {
		Remove-Item $zip -Force
		throw "Checksum mismatch for $name.zip. Nothing was installed."
	}
	if (Test-Path $nodeDir) { Remove-Item $nodeDir -Recurse -Force }
	Expand-Archive -Path $zip -DestinationPath $toolsDir
	Rename-Item (Join-Path $toolsDir $name) 'node'
	Remove-Item $zip -Force
}

$parts = $env:Path -split ';' | Where-Object { $_ -and ($_ -ne $nodeDir) }
$env:Path = (@($nodeDir) + $parts) -join ';'
Write-Host "Keya build shell: Node $(node --version) from $nodeDir"
} finally {
	$ErrorActionPreference = $keyaSavedErrorAction
	Remove-Variable keyaSavedErrorAction -ErrorAction SilentlyContinue
}
