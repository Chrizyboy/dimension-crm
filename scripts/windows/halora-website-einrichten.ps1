# Anfragen von www.halora.ch direkt ins CRM (Mandat Halora): Schlüssel einmal erzeugen, in Supabase setzen und
# für Cloudflare bereitlegen (einmalig, Chris 18.12.2026).
#
# Aufruf (PowerShell, kein Admin nötig), NACH dem Doppelklick «Dimension Work aktualisieren»:
#   irm https://raw.githubusercontent.com/Chrizyboy/dimension-crm/main/scripts/windows/halora-website-einrichten.ps1 | iex
# Was passiert: neuer Zufallsschlüssel → Supabase-Secret HALORA_WEBSITE_SCHLUESSEL (Edge Function «website-eingang»)
# → kurzer Test, ob die Cloud ihn kennt → URL und Schlüssel nacheinander in der Zwischenablage zum Einfügen in
# Cloudflare (Worker «halora-website», Secrets CRM_WEBHOOK_URL und CRM_WEBHOOK_TOKEN).
# Warum so: Der Schlüssel soll nie im Chat, in Git oder in der App stehen, und von Hand abtippen ist fehleranfällig.
# Ein zweiter Lauf macht einen NEUEN Schlüssel: dann auch in Cloudflare neu eintragen. Vertrag: docs/website-anfrage.md.

$ErrorActionPreference = 'Continue'
$Projekt = 'iklwyrbktotucwewkxlj'
$Url = "https://$Projekt.supabase.co/functions/v1/website-eingang"

function Schritt($text) { Write-Host ''; Write-Host "== $text" -ForegroundColor Cyan }
function Abbruch($text) {
  Write-Host ''; Write-Host "FEHLER: $text" -ForegroundColor Red
  Write-Host 'Bitte Screenshot in den Thread «Halora als zweites Mandat» schicken.'
  Read-Host 'Enter drücken zum Schliessen' | Out-Null
  throw $text
}

# Im Projektordner läuft die Supabase-Version des Projekts ohne neuen Download.
$Ordner = Join-Path $env:USERPROFILE 'dimension-crm'
if (Test-Path $Ordner) { Set-Location $Ordner }

Schritt '1/4 Neuen Schlüssel erzeugen'
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$schluessel = -join ($bytes | ForEach-Object { '{0:x2}' -f $_ })
Write-Host 'Schlüssel erzeugt (wird nicht angezeigt).'

Schritt '2/4 Schlüssel in Supabase eintragen'
npx.cmd supabase secrets set "HALORA_WEBSITE_SCHLUESSEL=$schluessel" --project-ref $Projekt
if ($LASTEXITCODE -ne 0) { Abbruch 'Supabase hat den Schlüssel nicht angenommen (angemeldet? sonst: npx.cmd supabase login).' }

# Ein leerer Aufruf legt keinen Lead an: 400 «unvollstaendig» heisst Schlüssel ok; 401/503 noch nicht übernommen;
# 404 heisst, die Funktion ist noch nicht in der Cloud (zuerst Doppelklick «Dimension Work aktualisieren»).
$ok = $false
$code = 0
foreach ($i in 1..6) {
  Start-Sleep -Seconds 5
  try {
    $null = Invoke-WebRequest -Uri $Url -Method Post -Body '{}' -ContentType 'application/json' `
      -Headers @{ 'Authorization' = "Bearer $schluessel" } -UseBasicParsing
    $ok = $true
  } catch {
    $code = [int]$_.Exception.Response.StatusCode
    if ($code -eq 400) { $ok = $true }
  }
  if ($ok) { break }
}
if (-not $ok -and $code -eq 404) { Abbruch 'Die Funktion website-eingang fehlt in der Cloud. Zuerst Doppelklick «Dimension Work aktualisieren».' }
if (-not $ok) { Abbruch "Die Cloud kennt den Schlüssel nach 30 Sekunden noch nicht (Antwort $code)." }
Write-Host 'Die Cloud kennt den Schlüssel.' -ForegroundColor Green

Schritt '3/4 Cloudflare: Adresse eintragen'
Start-Process 'https://dash.cloudflare.com/?to=/:account/workers-and-pages'
Set-Clipboard -Value $Url
Write-Host 'Im Cloudflare-Dashboard (eben geöffnet):'
Write-Host '  Workers & Pages → halora-website → Settings → Variables and Secrets → Add'
Write-Host '  Type «Secret», Name CRM_WEBHOOK_URL, bei Value Strg+V (die Adresse ist in der Zwischenablage).'
Read-Host 'Wenn eingefügt: Enter drücken' | Out-Null

Schritt '4/4 Cloudflare: Schlüssel eintragen'
Set-Clipboard -Value $schluessel
Write-Host '  Nochmals Add → Type «Secret», Name CRM_WEBHOOK_TOKEN, bei Value Strg+V.'
Write-Host '  Dann unten «Deploy» (bzw. «Save and deploy») klicken.'
Read-Host 'Wenn gespeichert: Enter drücken (die Zwischenablage wird danach geleert)' | Out-Null
Set-Clipboard -Value ' '

Write-Host ''
Write-Host 'Fertig. Probe: auf www.halora.ch/offerte/ eine Testanfrage senden.' -ForegroundColor Green
Write-Host 'Sie erscheint in Dimension Work oben auf «Halora Energie» umgeschaltet unter Leads.'
Read-Host 'Enter drücken zum Schliessen' | Out-Null
