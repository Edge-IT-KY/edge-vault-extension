<#
.SYNOPSIS
  Walks a user through moving saved browser passwords into Edge IT Vault, then securely
  deletes the exported CSV.

.DESCRIPTION
  Guided only. The script never opens, decrypts or reads the browser's password store, and it
  never reads the passwords in the CSV: it checks only the CSV's header line so it knows it has
  the right file.

    1. Opens the browser's password page; the user exports the passwords to a CSV.
    2. Finds that CSV (newest *Passwords*.csv in Downloads from the last 2 hours, or -CsvPath).
    3. Opens the Edge IT Vault import page; the user imports the CSV (format "Chrome" or "Edge").
    4. After the user confirms the import worked, overwrites the CSV with random bytes and
       deletes it. It also offers to delete other browser password CSVs left in Downloads,
       Desktop and Documents.

  Run it in the user's own session (not as SYSTEM): it opens windows and asks questions.
  It never asks for a password.

.EXAMPLE
  .\Import-BrowserPasswords.ps1 -Browser Chrome
.EXAMPLE
  .\Import-BrowserPasswords.ps1 -Browser Edge -CsvPath "$env:USERPROFILE\Downloads\Microsoft Edge Passwords.csv"
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('Chrome', 'Edge')]
  [string]$Browser,

  [string]$CsvPath,

  [ValidatePattern('^https://')]
  [string]$VaultUrl = 'https://vault.edgeitky.com',

  [ValidateRange(1, 7)]
  [int]$OverwritePasses = 3,

  [string]$LogDir = 'C:\temp',

  # Testing only: skip opening windows and answer every question with the given text.
  [string]$Answer
)

$ErrorActionPreference = 'Stop'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$logFile = Join-Path $LogDir "EdgeVault-Import-$stamp.log"

function Write-Log([string]$Message, [string]$Level = 'INFO') {
  $line = '{0} [{1}] {2}' -f (Get-Date -Format 's'), $Level, $Message
  Add-Content -Path $logFile -Value $line
  if ($Level -eq 'ERROR') { Write-Host $line -ForegroundColor Red }
  elseif ($Level -eq 'WARN') { Write-Host $line -ForegroundColor Yellow }
}

function Say([string]$Text) { Write-Host $Text -ForegroundColor Cyan }

function Ask([string]$Prompt) {
  if ($script:Answer) { Write-Host "$Prompt $script:Answer"; return $script:Answer }
  return (Read-Host $Prompt).Trim()
}

function Open-Target([string]$Target, [string]$Exe) {
  if ($script:Answer) { Write-Log "Would open $Target"; return }
  try {
    if ($Exe) { Start-Process -FilePath $Exe -ArgumentList $Target } else { Start-Process $Target }
  } catch {
    Say "Could not open it automatically. Open this yourself: $Target"
  }
}

function Find-BrowserExe([string]$Name) {
  $paths = if ($Name -eq 'Chrome') {
    @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
      "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
      "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe")
  } else {
    @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
      "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")
  }
  $paths | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
}

function Test-PasswordCsv([string]$Path) {
  # Reads the header line only. Chrome and Edge both export: name,url,username,password,note
  $first = Get-Content -LiteralPath $Path -TotalCount 1 -ErrorAction SilentlyContinue
  if (-not $first) { return $false }
  $cols = $first.ToLower().Trim([char]0xFEFF) -split ',' | ForEach-Object { $_.Trim('"', ' ') }
  return ($cols -contains 'url' -and $cols -contains 'username' -and $cols -contains 'password')
}

function Remove-FileSecurely([string]$Path, [int]$Passes) {
  $item = Get-Item -LiteralPath $Path
  $item.IsReadOnly = $false
  $length = $item.Length
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $buffer = New-Object byte[] ([Math]::Min([Math]::Max($length, 1), 1MB))
  for ($p = 1; $p -le $Passes; $p++) {
    $fs = [IO.File]::Open($item.FullName, [IO.FileMode]::Open, [IO.FileAccess]::Write, [IO.FileShare]::None)
    try {
      $remaining = $length
      while ($remaining -gt 0) {
        $rng.GetBytes($buffer)
        $n = [int][Math]::Min($buffer.Length, $remaining)
        $fs.Write($buffer, 0, $n)
        $remaining -= $n
      }
      $fs.Flush($true)
    } finally { $fs.Dispose() }
  }
  $rng.Dispose()
  # Truncate, rename to a random name, then delete, so neither content nor name is left behind.
  [IO.File]::WriteAllBytes($item.FullName, [byte[]]@())
  $randomName = Join-Path $item.DirectoryName ([IO.Path]::GetRandomFileName())
  Move-Item -LiteralPath $item.FullName -Destination $randomName
  Remove-Item -LiteralPath $randomName -Force
  return -not (Test-Path -LiteralPath $Path) -and -not (Test-Path -LiteralPath $randomName)
}

try {
  Write-Log "Edge IT Vault password import helper started on $env:COMPUTERNAME as $env:USERNAME ($Browser). Log: $logFile"
  $downloads = Join-Path $env:USERPROFILE 'Downloads'

  if (-not $CsvPath) {
    $exe = Find-BrowserExe $Browser
    $page = if ($Browser -eq 'Chrome') { 'chrome://password-manager/settings' } else { 'edge://settings/passwords' }
    Say ''
    Say "Step 1 of 3: export your saved passwords from $Browser."
    if ($Browser -eq 'Chrome') {
      Say '  In the Google Password Manager window that opens: Settings > Export passwords > Download file.'
    } else {
      Say '  In the Edge passwords page that opens: open the "..." (More actions) or Settings menu and choose Export passwords.'
    }
    Say "  Save the file in your Downloads folder ($downloads). Keep the name it suggests."
    if ($exe) { Open-Target $page $exe } else { Say "  $Browser was not found here. Open $page in $Browser yourself." }
    Write-Log "Step 1: asked the user to export from $page"
    [void](Ask 'Press Enter after the file is saved')

    $since = (Get-Date).AddHours(-2)
    $CsvPath = Get-ChildItem -LiteralPath $downloads -Filter '*.csv' -ErrorAction SilentlyContinue |
      Where-Object { $_.LastWriteTime -ge $since -and $_.Name -match 'password' } |
      Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
    if (-not $CsvPath) {
      $typed = Ask 'I could not find it in Downloads. Paste the full path of the CSV (or press Enter to stop)'
      if (-not $typed) { throw 'No CSV file given. Nothing was changed.' }
      $CsvPath = $typed.Trim('"')
    }
  }

  if (-not (Test-Path -LiteralPath $CsvPath)) { throw "File not found: $CsvPath" }
  if (-not (Test-PasswordCsv $CsvPath)) { throw "$CsvPath does not look like a browser password export (no url/username/password header). Nothing was deleted." }
  $size = (Get-Item -LiteralPath $CsvPath).Length
  Write-Log "Using export $CsvPath ($size bytes; contents not read)"

  Say ''
  Say 'Step 2 of 3: import the file into Edge IT Vault.'
  Say "  In the vault page that opens: sign in, then Tools > Import data."
  Say "  File format: $Browser. Choose file: $CsvPath"
  Say '  Click Import data and check that the number of imported items looks right.'
  Open-Target "$VaultUrl/#/tools/import" $null
  Write-Log 'Step 2: opened the vault import page'

  $ok = Ask 'Did the import finish and look right? Type YES to delete the CSV, anything else to keep it'
  if ($ok -ne 'YES') {
    Write-Log "User did not confirm the import (answered '$ok'). CSV kept at $CsvPath" 'WARN'
    Say ''
    Say "The CSV was NOT deleted. It holds every password in plain text: $CsvPath"
    Say 'Run this script again with -CsvPath once the import is done, or delete the file yourself.'
    exit 2
  }

  Say ''
  Say 'Step 3 of 3: deleting the CSV securely.'
  if (Remove-FileSecurely -Path $CsvPath -Passes $OverwritePasses) {
    Write-Log "Overwrote ($OverwritePasses passes), truncated, renamed and deleted $CsvPath"
    Say '  Done.'
  } else {
    throw "Could not confirm $CsvPath was deleted. Check the folder and delete it by hand."
  }

  # Other password exports left lying around?
  $folders = @($downloads, (Join-Path $env:USERPROFILE 'Desktop'), [Environment]::GetFolderPath('MyDocuments')) | Select-Object -Unique
  $others = foreach ($f in $folders) {
    Get-ChildItem -LiteralPath $f -Filter '*.csv' -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -match 'password' -and (Test-PasswordCsv $_.FullName) }
  }
  foreach ($o in @($others)) {
    if (-not $o) { continue }
    $del = Ask "Also found $($o.FullName). Type YES to securely delete it too"
    if ($del -eq 'YES') {
      if (Remove-FileSecurely -Path $o.FullName -Passes $OverwritePasses) { Write-Log "Also deleted $($o.FullName)" }
    } else {
      Write-Log "Kept $($o.FullName) (user chose to keep it)" 'WARN'
    }
  }

  Say ''
  Say 'All set. Two more things to finish the move:'
  Say "  - Check the Recycle Bin: if you ever deleted a password CSV the normal way, empty it."
  Say "  - Your passwords are still saved in $Browser too. Once you are happy with Edge IT Vault, remove them from $Browser's password page."
  Say '  (On SSD drives, Windows cannot guarantee overwritten data is gone from the disk. BitLocker keeps it unreadable.)'
  Write-Log 'Finished.'
  exit 0
} catch {
  Write-Log "FAILED: $($_.Exception.Message)" 'ERROR'
  exit 1
}
