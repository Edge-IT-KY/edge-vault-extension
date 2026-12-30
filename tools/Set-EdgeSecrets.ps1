<#
.SYNOPSIS
  Stores the Microsoft Edge Add-ons API credentials as GitHub secrets, so every new extension version uploads to
  Edge Add-ons by itself (.github/workflows/publish-edge.yml).

.DESCRIPTION
  Run once on Jeff's PC, after the first version is submitted by hand in Partner Center:

      powershell -ExecutionPolicy Bypass -File tools\Set-EdgeSecrets.ps1

  Before running it:
    Partner Center (partner.microsoft.com/dashboard/microsoftedge) > Publish API > Create API credentials.
    Copy the Client ID and the API key from that page (the key is shown once).

  What it does:
    - Asks for the Client ID and the API key. Typing shows one * per character.
    - Sets EDGE_CLIENT_ID and EDGE_API_KEY in the GitHub environment "edge-store" on Edge-IT-KY/edge-vault-extension
      through the GitHub CLI. Create that environment first (Settings > Environments), limited to the main branch.
      Values go to gh on stdin, never on the command line, and are not printed.

  Afterwards: save both in the Edge IT vault as "Microsoft Edge Add-ons API (Edge IT Vault)" with the expiry date
  Partner Center shows. When the key expires, create a new one and run this again.

  Needs: the GitHub CLI (gh), signed in with access to Edge-IT-KY/edge-vault-extension.
#>
[CmdletBinding()]
param([string]$Repo = 'Edge-IT-KY/edge-vault-extension')
$ErrorActionPreference = 'Stop'

function Read-Masked([string]$Prompt) {
    # Shows one * per character so you can see how much you have typed.
    Write-Host -NoNewline "${Prompt}: "
    $sb = New-Object System.Text.StringBuilder
    while ($true) {
        $k = [Console]::ReadKey($true)
        if ($k.Key -eq 'Enter') { Write-Host ''; break }
        if ($k.Key -eq 'Backspace') {
            if ($sb.Length -gt 0) { [void]$sb.Remove($sb.Length - 1, 1); Write-Host -NoNewline "`b `b" }
            continue
        }
        if ([char]::IsControl($k.KeyChar)) { continue }
        [void]$sb.Append($k.KeyChar)
        Write-Host -NoNewline '*'
    }
    return $sb.ToString().Trim()
}

function Set-Secret([string]$Name, [string]$Value) {
    $Value | gh secret set $Name --env edge-store --repo $Repo
    if ($LASTEXITCODE -ne 0) { throw "gh could not set $Name" }
    Write-Host "  set $Name"
}

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'The GitHub CLI (gh) is not installed: winget install GitHub.cli, then gh auth login.' }

$clientId = Read-Masked 'Client ID'
$apiKey = Read-Masked 'API key'
if (-not $clientId -or -not $apiKey) { throw 'Both the Client ID and the API key are needed.' }

Set-Secret 'EDGE_CLIENT_ID' $clientId
Set-Secret 'EDGE_API_KEY' $apiKey
Write-Host ''
Write-Host 'Done. Edge Add-ons updates will now upload after every merge (Actions > Publish to Edge Add-ons).'
