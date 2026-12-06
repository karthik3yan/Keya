# Checks that this Windows machine can build Keya. Changes nothing.
#
#   .\keya\scripts\check-prereqs.ps1
#
# Exit code 0 when everything needed is present, 1 otherwise.
# What each item is for, and how to install it: docs/building.md

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$results = New-Object System.Collections.Generic.List[object]

function Add-Result([string]$Name, [bool]$Ok, [string]$Found, [string]$Fix) {
	$results.Add([pscustomobject]@{ Name = $Name; Ok = $Ok; Found = $Found; Fix = $Fix })
}

function Get-VersionOf([string]$Command, [string[]]$Arguments) {
	try {
		$cmd = Get-Command $Command -ErrorAction Stop
		$out = & $cmd.Source @Arguments 2>$null | Select-Object -First 1
		if ($LASTEXITCODE -ne 0 -or -not $out) { return $null }
		return "$out".Trim()
	} catch {
		return $null
	}
}

# --- Node (Keya's own copy, see env.ps1)
$wantNode = (Get-Content (Join-Path $repo '.nvmrc') -Raw).Trim()
$nodeExe = Join-Path $repo '.build\keya\node\node.exe'
$haveNode = if (Test-Path $nodeExe) { (& $nodeExe --version).TrimStart('v') } else { $null }
Add-Result "Node $wantNode (repository copy)" ($haveNode -eq $wantNode) $(if ($haveNode) { $haveNode } else { 'not found' }) 'Run:  . .\keya\scripts\env.ps1'

# --- Git
$git = Get-VersionOf 'git' @('--version')
Add-Result 'Git' ([bool]$git) $(if ($git) { $git } else { 'not found' }) 'Install Git for Windows'

# --- Python 3.9 or newer, for building native modules
$python = $null
foreach ($candidate in @(@('python', @('--version')), @('py', @('-3', '--version')))) {
	$v = Get-VersionOf $candidate[0] $candidate[1]
	if ($v -match 'Python (\d+)\.(\d+)') {
		if ([int]$Matches[1] -eq 3 -and [int]$Matches[2] -ge 9) { $python = $v; break }
		if (-not $python) { $python = "$v (too old)" }
	}
}
$pythonOk = $python -and ($python -notmatch 'too old')
Add-Result 'Python 3.9 or newer' ([bool]$pythonOk) $(if ($python) { $python } else { 'not found' }) 'winget install --id Python.Python.3.12 -e'

# --- C++ build tools with Spectre-mitigated libraries, and a Windows SDK
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$toolsets = @()
$spectre = @()
if (Test-Path $vswhere) {
	$installs = & $vswhere -all -products * -format json | ConvertFrom-Json
	foreach ($install in $installs) {
		$msvc = Join-Path $install.installationPath 'VC\Tools\MSVC'
		if (Test-Path $msvc) {
			foreach ($version in Get-ChildItem $msvc -Directory) {
				$toolsets += "$($install.displayName) / MSVC $($version.Name)"
				if (Test-Path (Join-Path $version.FullName 'lib\spectre\x64')) {
					$spectre += "$($install.displayName) / MSVC $($version.Name)"
				}
			}
		}
	}
}
$buildToolsFix = 'See "C++ build tools" in docs/building.md (needs an administrator window)'
Add-Result 'C++ compiler (MSVC)' ($toolsets.Count -gt 0) $(if ($toolsets) { $toolsets -join '; ' } else { 'no C++ toolset in any Visual Studio install' }) $buildToolsFix
Add-Result 'Spectre-mitigated C++ libraries' ($spectre.Count -gt 0) $(if ($spectre) { $spectre -join '; ' } else { 'not found' }) $buildToolsFix

$sdkRoot = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\Include'
$sdks = if (Test-Path $sdkRoot) { @(Get-ChildItem $sdkRoot -Directory | ForEach-Object Name) } else { @() }
Add-Result 'Windows SDK' ($sdks.Count -gt 0) $(if ($sdks) { $sdks -join ', ' } else { 'not found' }) $buildToolsFix

# --- Path rules from the upstream build guide
Add-Result 'Repository path has no spaces' ($repo -notmatch '\s') $repo 'Move the repository to a path without spaces'
Add-Result 'User profile path is plain ASCII' ($env:USERPROFILE -match '^[\x20-\x7E]+$') $env:USERPROFILE 'Build from an account whose profile path has only ASCII characters'

# --- Disk
$drive = Get-PSDrive ($repo.Substring(0, 1))
$freeGb = [math]::Round($drive.Free / 1GB, 1)
Add-Result 'At least 20 GB free on the repository drive' ($freeGb -ge 20) "$freeGb GB free" 'Free some disk space'

# --- Report
Write-Host ''
foreach ($r in $results) {
	$mark = if ($r.Ok) { '[ ok ]' } else { '[MISSING]' }
	$color = if ($r.Ok) { 'Green' } else { 'Yellow' }
	Write-Host ("{0,-10} {1}" -f $mark, $r.Name) -ForegroundColor $color
	Write-Host ("           found: {0}" -f $r.Found)
	if (-not $r.Ok) { Write-Host ("           fix:   {0}" -f $r.Fix) }
}
$missing = @($results | Where-Object { -not $_.Ok })
Write-Host ''
if ($missing.Count -eq 0) {
	Write-Host 'Ready to build Keya. Next: docs/building.md, "Build and run".' -ForegroundColor Green
	exit 0
}
Write-Host "$($missing.Count) item(s) missing for building on this machine." -ForegroundColor Yellow
Write-Host 'No administrator rights? Keya can be built in the cloud instead and run here:'
Write-Host 'docs/building.md, "A. Without administrator rights".'
exit 1
