# Facebook und Instagram direkt aus dem CRM (Chris 28.12.2026): App-ID, Login-Konfiguration und App-Geheimcode der
# Meta-App als Supabase-Secrets setzen (META_APP_ID, META_CONFIG_ID, META_APP_SECRET).
#
# Aufruf (PowerShell, kein Admin nötig), IDs kommen als Argumente, damit sie nicht in Git stehen:
#   & ([scriptblock]::Create((irm <Adresse dieses Skripts>))) -AppId <App-ID> -KonfigId <Konfigurations-ID>
# Den Geheimcode fügt die Person selbst ein (er wird nicht angezeigt und nirgends gespeichert ausser in Supabase).
# Warum so: Geheimcodes nie im Chat, in Git oder in der App; IDs nur einmal tippen. Siehe docs/marketing.md.

param(
  [Parameter(Mandatory = $true)][string]$AppId,
  [Parameter(Mandatory = $true)][string]$KonfigId
)

$ErrorActionPreference = 'Continue'
$Projekt = 'iklwyrbktotucwewkxlj'

function Schritt($text) { Write-Host ''; Write-Host "== $text" -ForegroundColor Cyan }
function Abbruch($text) {
  Write-Host ''; Write-Host "FEHLER: $text" -ForegroundColor Red
  Write-Host 'Bitte Screenshot in den Thread «Werbe-Kontrolle» schicken.'
  Read-Host 'Enter drücken zum Schliessen' | Out-Null
  throw $text
}

# Im Projektordner läuft die Supabase-Version des Projekts ohne neuen Download.
$Ordner = Join-Path $env:USERPROFILE 'dimension-crm'
if (Test-Path $Ordner) { Set-Location $Ordner }

Schritt '1/3 App-ID und Konfiguration in Supabase eintragen'
npx.cmd supabase secrets set "META_APP_ID=$AppId" "META_CONFIG_ID=$KonfigId" --project-ref $Projekt
if ($LASTEXITCODE -ne 0) { Abbruch 'Supabase hat die Werte nicht angenommen (angemeldet? sonst: npx.cmd supabase login).' }
Write-Host 'Eingetragen.' -ForegroundColor Green

Schritt '2/3 App-Geheimcode holen'
Write-Host 'Im Browser öffnet sich die Meta-App. Bei «App-Geheimcode» auf «Anzeigen» klicken und ihn kopieren.'
Start-Process "https://developers.facebook.com/apps/$AppId/settings/basic/"
$sicher = Read-Host 'Geheimcode hier einfügen (Rechtsklick) und Enter' -AsSecureString
$geheim = [System.Net.NetworkCredential]::new('', $sicher).Password.Trim()
if ($geheim.Length -lt 16) { Abbruch 'Das sieht nicht nach einem App-Geheimcode aus (zu kurz).' }

Schritt '3/3 Geheimcode in Supabase eintragen'
npx.cmd supabase secrets set "META_APP_SECRET=$geheim" --project-ref $Projekt
$geheim = $null
if ($LASTEXITCODE -ne 0) { Abbruch 'Supabase hat den Geheimcode nicht angenommen.' }

Write-Host ''
Write-Host 'Fertig. Facebook und Instagram können jetzt im CRM verbunden werden (nach dem grossen Cloud-Update).' -ForegroundColor Green
Read-Host 'Enter drücken zum Schliessen' | Out-Null
