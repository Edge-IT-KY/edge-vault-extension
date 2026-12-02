<#
.SYNOPSIS
  Undoes Deploy-EdgeVault.ps1 on this computer.

.DESCRIPTION
  With a snapshot (the default is the newest EdgeVault-Deploy-*.snapshot.json in the log folder):
  puts back every value the deploy changed exactly as it was, removes values the deploy added,
  then removes the registry keys the deploy created if they are empty.

  If several deploys ran, roll back the newest first (run this script once per snapshot,
  newest to oldest). A snapshot is renamed to *.rolledback.json once it has been applied, so it
  is not used twice.

  Without a snapshot (-ExtensionId): removes only Edge IT Vault entries for that extension ID:
  its 3rdparty policy key and its ExtensionInstallForcelist entry. It leaves
  PasswordManagerEnabled alone, because it cannot know what it was before.

.EXAMPLE
  .\Rollback-EdgeVault.ps1
.EXAMPLE
  .\Rollback-EdgeVault.ps1 -SnapshotFile C:\temp\EdgeVault-Deploy-20261202-143000.snapshot.json
.EXAMPLE
  .\Rollback-EdgeVault.ps1 -ExtensionId abcdefghijklmnopabcdefghijklmnop -Browsers Chrome,Edge
#>
[CmdletBinding(SupportsShouldProcess = $true, DefaultParameterSetName = 'Snapshot')]
param(
  [Parameter(ParameterSetName = 'Snapshot')]
  [string]$SnapshotFile,

  [Parameter(ParameterSetName = 'ById', Mandatory = $true)]
  [ValidatePattern('^[a-p]{32}$')]
  [string[]]$ExtensionId,

  [Parameter(ParameterSetName = 'ById')]
  [ValidateSet('Chrome', 'Edge', 'Chromium')]
  [string[]]$Browsers = @('Chrome', 'Edge'),

  [Parameter(ParameterSetName = 'ById')]
  [ValidateSet('Machine', 'User')]
  [string]$Scope = 'Machine',

  [string]$LogDir = 'C:\temp'
)

$ErrorActionPreference = 'Stop'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
New-Item -ItemType Directory -Force -Path $LogDir -WhatIf:$false | Out-Null
$logFile = Join-Path $LogDir "EdgeVault-Rollback-$stamp.log"

function Write-Log([string]$Message, [string]$Level = 'INFO') {
  $line = '{0} [{1}] {2}' -f (Get-Date -Format 's'), $Level, $Message
  Add-Content -Path $logFile -Value $line -WhatIf:$false
  if ($Level -eq 'ERROR') { Write-Host $line -ForegroundColor Red }
  elseif ($Level -eq 'WARN') { Write-Host $line -ForegroundColor Yellow }
  else { Write-Host $line }
}

function Remove-KeyIfEmpty([string]$Path) {
  if (-not (Test-Path $Path)) { return }
  $key = Get-Item $Path
  if ($key.ValueCount -eq 0 -and $key.SubKeyCount -eq 0) {
    if ($PSCmdlet.ShouldProcess($Path, 'Remove empty registry key')) {
      Remove-Item -Path $Path
      Write-Log "Removed empty key $Path"
    }
  } else {
    Write-Log "Kept $Path (it still holds other values or keys)"
  }
}

function Test-Admin {
  ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator)
}

try {
  Write-Log "Edge IT Vault rollback started on $env:COMPUTERNAME as $env:USERNAME. Log: $logFile"
  if ($WhatIfPreference) { Write-Log 'WhatIf: nothing will be changed.' 'WARN' }

  if ($PSCmdlet.ParameterSetName -eq 'Snapshot') {
    if (-not $SnapshotFile) {
      $SnapshotFile = Get-ChildItem -Path $LogDir -Filter 'EdgeVault-Deploy-*.snapshot.json' -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending | Select-Object -First 1 -ExpandProperty FullName
      if (-not $SnapshotFile) { throw "No EdgeVault-Deploy-*.snapshot.json in $LogDir. Use -SnapshotFile or -ExtensionId." }
    }
    Write-Log "Using snapshot $SnapshotFile"
    $snap = Get-Content -Raw -Path $SnapshotFile | ConvertFrom-Json

    $needsAdmin = @($snap.Values | Where-Object { $_.Path -like 'HKLM:*' }).Count + @($snap.KeysAdded | Where-Object { $_ -like 'HKLM:*' }).Count
    if ($needsAdmin -and -not $WhatIfPreference -and -not (Test-Admin)) {
      throw 'This snapshot changed HKLM; run from an elevated prompt (or as SYSTEM from the RMM).'
    }

    # Values: newest change first, so a value touched twice ends at its first "before".
    $values = @($snap.Values)
    [array]::Reverse($values)
    foreach ($v in $values) {
      $target = "$($v.Path)\$($v.Name)"
      if ($v.Existed) {
        if ($PSCmdlet.ShouldProcess($target, "Restore $($v.Type) value '$($v.Value)'")) {
          if (-not (Test-Path $v.Path)) { New-Item -Path $v.Path -Force | Out-Null }
          New-ItemProperty -Path $v.Path -Name $v.Name -Value $v.Value -PropertyType $v.Type -Force | Out-Null
          Write-Log "Restored $target = $($v.Value) ($($v.Type))"
        }
      } elseif (Test-Path $v.Path) {
        $key = Get-Item $v.Path
        if ($key.GetValueNames() -contains $v.Name) {
          if ($PSCmdlet.ShouldProcess($target, 'Remove value added by deploy')) {
            Remove-ItemProperty -Path $v.Path -Name $v.Name
            Write-Log "Removed $target"
          }
        }
      }
    }

    # Keys the deploy created: deepest first, only if empty.
    $keys = @($snap.KeysAdded)
    [array]::Reverse($keys)
    foreach ($k in $keys) { Remove-KeyIfEmpty $k }

    if (-not $WhatIfPreference) {
      $done = $SnapshotFile -replace '\.snapshot\.json$', '.rolledback.json'
      Move-Item -Path $SnapshotFile -Destination $done -Force
      Write-Log "Snapshot marked as applied: $done"
    }
  } else {
    $hive = if ($Scope -eq 'Machine') { 'HKLM:' } else { 'HKCU:' }
    if ($Scope -eq 'Machine' -and -not $WhatIfPreference -and -not (Test-Admin)) {
      throw 'Scope Machine needs an elevated prompt (or run as SYSTEM from the RMM).'
    }
    $roots = @{
      Chrome   = "$hive\SOFTWARE\Policies\Google\Chrome"
      Edge     = "$hive\SOFTWARE\Policies\Microsoft\Edge"
      Chromium = "$hive\SOFTWARE\Policies\Chromium"
    }
    foreach ($b in $Browsers) {
      $root = $roots[$b]
      foreach ($id in $ExtensionId) {
        $extKey = "$root\3rdparty\extensions\$id"
        if (Test-Path $extKey) {
          if ($PSCmdlet.ShouldProcess($extKey, 'Remove Edge IT Vault policy key')) {
            Remove-Item -Path $extKey -Recurse
            Write-Log "Removed $extKey"
          }
        }
        $listKey = "$root\ExtensionInstallForcelist"
        if (Test-Path $listKey) {
          $key = Get-Item $listKey
          foreach ($n in $key.GetValueNames()) {
            $val = "$($key.GetValue($n))"
            if ($val -like "$id;*" -or $val -eq $id) {
              if ($PSCmdlet.ShouldProcess("$listKey\$n", "Remove force-install entry '$val'")) {
                Remove-ItemProperty -Path $listKey -Name $n
                Write-Log "Removed $listKey\$n ($val)"
              }
            }
          }
          Remove-KeyIfEmpty $listKey
        }
      }
      Remove-KeyIfEmpty "$root\3rdparty\extensions"
      Remove-KeyIfEmpty "$root\3rdparty"
    }
    Write-Log 'PasswordManagerEnabled was not touched (no snapshot to restore it from).' 'WARN'
  }

  Write-Log 'Rollback finished. Restart Chrome/Edge (or Reload policies on chrome://policy / edge://policy).'
  exit 0
} catch {
  Write-Log "FAILED: $($_.Exception.Message)" 'ERROR'
  exit 1
}
