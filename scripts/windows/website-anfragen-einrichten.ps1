# Website-Anfragen direkt ins CRM: Schlüssel einmal erzeugen und in Supabase setzen (einmalig).
#
# Aufruf (PowerShell, kein Admin nötig):
#   irm https://raw.githubusercontent.com/Chrizyboy/dimension-crm/main/scripts/windows/website-anfragen-einrichten.ps1 | iex
# Was passiert: neuer Zufallsschlüssel → Supabase-Secret ANFRAGE_SCHLUESSEL (Edge Functions «anfrage» und «termin»)
# → kurzer Test, ob die Cloud ihn kennt → ein fertiger Befehl für das Web-SSH von Infomaniak in der Zwischenablage.
# Warum so: Der Schlüssel soll nie im Chat, in Git oder in der App stehen, und von Hand abtippen ist fehleranfällig.
# Vertrag und Hintergrund: docs/website-anfrage.md.

$ErrorActionPreference = 'Continue'
$Projekt = 'iklwyrbktotucwewkxlj'
$Url = "https://$Projekt.supabase.co/functions/v1/anfrage"
$Website = '/sites/neu.dimension-solaire.ch'

function Schritt($text) { Write-Host ''; Write-Host "== $text" -ForegroundColor Cyan }
function Abbruch($text) {
  Write-Host ''; Write-Host "FEHLER: $text" -ForegroundColor Red
  Write-Host 'Bitte Screenshot in den Thread «Webseiten-Anfragen» schicken.'
  Read-Host 'Enter drücken zum Schliessen' | Out-Null
  throw $text
}

# Im Projektordner läuft die Supabase-Version des Projekts ohne neuen Download.
$Ordner = Join-Path $env:USERPROFILE 'dimension-crm'
if (Test-Path $Ordner) { Set-Location $Ordner }

Schritt '1/3 Neuen Schlüssel erzeugen'
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$schluessel = -join ($bytes | ForEach-Object { '{0:x2}' -f $_ })
Write-Host 'Schlüssel erzeugt (wird nicht angezeigt).'

Schritt '2/3 Schlüssel in Supabase eintragen'
npx.cmd supabase secrets set "ANFRAGE_SCHLUESSEL=$schluessel" --project-ref $Projekt
if ($LASTEXITCODE -ne 0) { Abbruch 'Supabase hat den Schlüssel nicht angenommen (angemeldet? sonst: npx.cmd supabase login).' }

# Die Cloud kennt den neuen Wert nach wenigen Sekunden. Ein leerer Aufruf legt keinen Lead an:
# 400 «unvollstaendig» heisst Schlüssel ok, 401/503 heisst noch nicht übernommen.
$ok = $false
foreach ($i in 1..6) {
  Start-Sleep -Seconds 5
  try {
    $null = Invoke-WebRequest -Uri $Url -Method Post -Body '{}' -ContentType 'application/json' `
      -Headers @{ 'x-anfrage-schluessel' = $schluessel } -UseBasicParsing
    $ok = $true
  } catch {
    $code = [int]$_.Exception.Response.StatusCode
    if ($code -ne 401 -and $code -ne 503 -and $code -ne 0) { $ok = $true }
  }
  if ($ok) { break }
}
if (-not $ok) { Abbruch 'Die Cloud kennt den Schlüssel nach 30 Sekunden noch nicht.' }
Write-Host 'Die Cloud kennt den Schlüssel.' -ForegroundColor Green

Schritt '3/3 Befehl für die Website in die Zwischenablage'
# Alte ANFRAGE_-Zeilen zuerst weg, damit nach einem zweiten Lauf nur der neue Schlüssel gilt.
$befehl = "cd $Website && git pull --ff-only origin main && sed -i '/^ANFRAGE_/d' .env && " +
  "printf '\nANFRAGE_URL=$Url\nANFRAGE_SCHLUESSEL=$schluessel\n' >> .env && echo FERTIG"
Set-Clipboard -Value $befehl
Start-Process 'https://manager.infomaniak.com'

Write-Host ''
Write-Host 'Jetzt im Infomaniak-Manager (eben geöffnet):' -ForegroundColor Green
Write-Host '  1. Website neu.dimension-solaire.ch → Web-SSH öffnen'
Write-Host '  2. Strg+V, Enter. Es muss «FERTIG» erscheinen.'
Write-Host '  3. Dashboard → Konsolen → «Neu starten».'
Write-Host 'Bis dahin nichts anderes kopieren, sonst ist der Befehl aus der Zwischenablage weg.'
Read-Host 'Enter drücken zum Schliessen' | Out-Null
