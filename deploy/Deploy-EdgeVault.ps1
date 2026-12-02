<#
.SYNOPSIS
  Sets the Edge IT Vault browser policies for Chrome and/or Edge on this computer.

.DESCRIPTION
  Writes, for each browser you pick:
    - the extension's managed setting environment.base (the vault server URL), under
      <policy root>\3rdparty\extensions\<extension id>\policy\environment
    - optionally an ExtensionInstallForcelist entry "<id>;<update url>"  (-ForceInstall)
    - optionally PasswordManagerEnabled = 0, so the browser stops offering to save
      passwords                                                           (-DisableBrowserPasswordManager)

  Before it changes anything it saves every value it is about to touch to a JSON snapshot in
  the log folder. Rollback-EdgeVault.ps1 uses that snapshot to put the computer back exactly
  as it was.

  It does NOT enroll anyone in emergency access, read any browser password store, or ask for a
  password.

  The extension applies environment.base when it is first installed, so run this before the
  extension is installed (with -ForceInstall that is handled for you: the policy values are
  written before the force-install entry).

.PARAMETER Browsers
  Chrome, Edge, or both. Chromium (HKLM\SOFTWARE\Policies\Chromium) is accepted for testing
  with an open-source Chromium build.

.PARAMETER ChromeExtensionId / EdgeExtensionId
  The 32-letter extension ID in that browser's store. Required for each browser you pick.
  Edge IT Vault is not in either store yet, so there is no default. See README.md.

.PARAMETER Scope
  Machine (HKLM, default; needs an elevated prompt) or User (HKCU, current user only).

.EXAMPLE
  .\Deploy-EdgeVault.ps1 -Browsers Chrome,Edge -ChromeExtensionId <id> -EdgeExtensionId <id> -WhatIf
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [ValidateSet('Chrome', 'Edge', 'Chromium')]
  [string[]]$Browsers = @('Chrome', 'Edge'),

  [ValidatePattern('^[a-p]{32}$')]
  [string]$ChromeExtensionId,

  [ValidatePattern('^[a-p]{32}$')]
  [string]$EdgeExtensionId,

  [ValidatePattern('^[a-p]{32}$')]
  [string]$ChromiumExtensionId,

  [ValidatePattern('^https://')]
  [string]$ServerUrl = 'https://vault.edgeitky.com',

  [switch]$ForceInstall,

  # Store update URLs by default. Set your own only for a self-hosted CRX (see README: untested).
  [ValidatePattern('^https://')]
  [string]$ChromeUpdateUrl = 'https://clients2.google.com/service/update2/crx',

  [ValidatePattern('^https://')]
  [string]$EdgeUpdateUrl = 'https://edge.microsoft.com/extensionwebstorebase/v1/crx',

  [ValidatePattern('^https://')]
  [string]$ChromiumUpdateUrl = 'https://clients2.google.com/service/update2/crx',

  [switch]$DisableBrowserPasswordManager,

  [ValidateSet('Machine', 'User')]
  [string]$Scope = 'Machine',

  [string]$LogDir = 'C:\temp'
)

$ErrorActionPreference = 'Stop'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
New-Item -ItemType Directory -Force -Path $LogDir -WhatIf:$false | Out-Null
$logFile = Join-Path $LogDir "EdgeVault-Deploy-$stamp.log"
$snapshotFile = Join-Path $LogDir "EdgeVault-Deploy-$stamp.snapshot.json"

function Write-Log([string]$Message, [string]$Level = 'INFO') {
  $line = '{0} [{1}] {2}' -f (Get-Date -Format 's'), $Level, $Message
  Add-Content -Path $logFile -Value $line -WhatIf:$false
  if ($Level -eq 'ERROR') { Write-Host $line -ForegroundColor Red }
  elseif ($Level -eq 'WARN') { Write-Host $line -ForegroundColor Yellow }
  else { Write-Host $line }
}

$hive = if ($Scope -eq 'Machine') { 'HKLM:' } else { 'HKCU:' }
$browserInfo = @{
  Chrome   = @{ Root = "$hive\SOFTWARE\Policies\Google\Chrome"; Id = $ChromeExtensionId; UpdateUrl = $ChromeUpdateUrl }
  Edge     = @{ Root = "$hive\SOFTWARE\Policies\Microsoft\Edge"; Id = $EdgeExtensionId; UpdateUrl = $EdgeUpdateUrl }
  Chromium = @{ Root = "$hive\SOFTWARE\Policies\Chromium"; Id = $ChromiumExtensionId; UpdateUrl = $ChromiumUpdateUrl }
}

# Snapshot of everything we touch: values (with what was there before) and keys we created.
$snapshot = [ordered]@{
  Tool      = 'Deploy-EdgeVault.ps1'
  Created   = (Get-Date).ToString('o')
  Computer  = $env:COMPUTERNAME
  Scope     = $Scope
  Values    = New-Object System.Collections.ArrayList
  KeysAdded = New-Object System.Collections.ArrayList
}

function Save-Snapshot {
  if ($WhatIfPreference) { return }
  $snapshot | ConvertTo-Json -Depth 5 | Set-Content -Path $snapshotFile -Encoding UTF8 -WhatIf:$false
}

function Confirm-Key([string]$Path) {
  if (Test-Path $Path) { return }
  $parent = Split-Path $Path -Parent
  Confirm-Key $parent
  if ($PSCmdlet.ShouldProcess($Path, 'Create registry key')) {
    New-Item -Path $Path -Force | Out-Null
    [void]$snapshot.KeysAdded.Add($Path)
    Save-Snapshot
  }
}

function Set-PolicyValue([string]$Path, [string]$Name, $Value, [string]$Type) {
  $before = $null; $beforeType = $null; $existed = $false
  if (Test-Path $Path) {
    $key = Get-Item $Path
    if ($key.GetValueNames() -contains $Name) {
      $existed = $true
      $before = $key.GetValue($Name, $null, 'DoNotExpandEnvironmentNames')
      $beforeType = $key.GetValueKind($Name).ToString()
    }
  }
  if ($existed -and "$before" -eq "$Value" -and $beforeType -eq $Type) {
    Write-Log "Already set: $Path\$Name = $Value"
    return
  }
  Confirm-Key $Path
  if ($PSCmdlet.ShouldProcess("$Path\$Name", "Set $Type value '$Value'")) {
    [void]$snapshot.Values.Add([ordered]@{
        Path = $Path; Name = $Name; Existed = $existed; Type = $beforeType; Value = $before
      })
    Save-Snapshot
    New-ItemProperty -Path $Path -Name $Name -Value $Value -PropertyType $Type -Force | Out-Null
    Write-Log "Set $Path\$Name = $Value ($Type)"
  }
}

try {
  Write-Log "Edge IT Vault deploy started on $env:COMPUTERNAME as $env:USERNAME (scope $Scope). Log: $logFile"
  if ($WhatIfPreference) { Write-Log 'WhatIf: nothing will be changed.' 'WARN' }

  if ($Scope -eq 'Machine' -and -not $WhatIfPreference) {
    $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
      [Security.Principal.WindowsBuiltInRole]::Administrator)
    if (-not $isAdmin) { throw 'Scope Machine writes to HKLM and needs an elevated prompt (or run as SYSTEM from the RMM).' }
  }

  foreach ($b in $Browsers) {
    if (-not $browserInfo[$b].Id) { throw "-${b}ExtensionId is required when $b is in -Browsers." }
  }

  foreach ($b in $Browsers) {
    $info = $browserInfo[$b]
    $id = $info.Id
    Write-Log "--- $b (extension $id) ---"

    # 1. Server URL, read by the extension from chrome.storage.managed (managed_schema.json).
    $envKey = "$($info.Root)\3rdparty\extensions\$id\policy\environment"
    Set-PolicyValue -Path $envKey -Name 'base' -Value $ServerUrl -Type 'String'

    # 2. Optional: stop the browser's own password manager offering to save passwords.
    if ($DisableBrowserPasswordManager) {
      Set-PolicyValue -Path $info.Root -Name 'PasswordManagerEnabled' -Value 0 -Type 'DWord'
    }

    # 3. Optional: force-install. Written last so the server URL is in place first.
    if ($ForceInstall) {
      $listKey = "$($info.Root)\ExtensionInstallForcelist"
      $entry = "$id;$($info.UpdateUrl)"
      $names = @()
      if (Test-Path $listKey) { $names = @((Get-Item $listKey).GetValueNames()) }
      $existingName = $null
      foreach ($n in $names) {
        $v = (Get-Item $listKey).GetValue($n)
        if ("$v" -like "$id;*" -or "$v" -eq $id) { $existingName = $n; break }
      }
      if (-not $existingName) {
        $nums = @($names | Where-Object { $_ -match '^\d+$' } | ForEach-Object { [int]$_ })
        $existingName = if ($nums.Count) { [string](($nums | Measure-Object -Maximum).Maximum + 1) } else { '1' }
      }
      Set-PolicyValue -Path $listKey -Name $existingName -Value $entry -Type 'String'
      if ($info.UpdateUrl -notmatch 'clients2\.google\.com|edge\.microsoft\.com') {
        Write-Log "$b uses a self-hosted update URL. Chrome and Edge on Windows only force-install off-store extensions on domain-joined or cloud-managed browsers. Untested." 'WARN'
      }
    }
  }

  if ($WhatIfPreference) {
    Write-Log 'WhatIf run finished. No snapshot written.'
  } elseif ($snapshot.Values.Count -eq 0 -and $snapshot.KeysAdded.Count -eq 0) {
    Write-Log 'Nothing changed; every value was already set. No snapshot written.'
  } else {
    Save-Snapshot
    Write-Log "Snapshot for rollback: $snapshotFile"
  }
  Write-Log 'Done. Restart Chrome/Edge (or open chrome://policy / edge://policy and click Reload policies) to apply.'
  exit 0
} catch {
  Write-Log "FAILED: $($_.Exception.Message)" 'ERROR'
  if ($snapshot.Values.Count -or $snapshot.KeysAdded.Count) {
    Save-Snapshot
    Write-Log "Partial changes were made. Undo them with: .\Rollback-EdgeVault.ps1 -SnapshotFile `"$snapshotFile`"" 'WARN'
  }
  exit 1
}
