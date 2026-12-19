param(
    [string]$ApiRoot = 'https://nikke-api.pages.dev',
    [int]$ThrottleLimit = 2
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$outputPath = Join-Path $repoRoot 'development\data\role-squad-source.json'
$roster = Invoke-RestMethod -Uri "$ApiRoot/api/nikkes?limit=500" -TimeoutSec 45
$characters = @($roster.characters)

$details = @(
    $characters | ForEach-Object -Parallel {
        $character = $_
        $uri = "$using:ApiRoot/api/nikkes/$($character.id)?fields=resourceId,details.squad"
        $result = $null
        $lastError = $null
        for ($attempt = 0; $attempt -lt 6; $attempt++) {
            try {
                $result = Invoke-RestMethod -Uri $uri -TimeoutSec 30 -ErrorAction Stop
                break
            }
            catch {
                $lastError = $_.Exception.Message
                if ($attempt -lt 5) {
                    Start-Sleep -Milliseconds ([Math]::Min(8000, 500 * [Math]::Pow(2, $attempt)))
                }
            }
        }

        [pscustomobject]@{
            characterId = [int]$character.id
            resourceId = [int]$character.resourceId
            squad = $result.details.squad
            error = if ($result) { $null } else { $lastError }
        }
    } -ThrottleLimit $ThrottleLimit
)

$snapshot = [ordered]@{
    source = "$ApiRoot/api/nikkes/:id?fields=resourceId,details.squad"
    fetchedAt = [DateTime]::UtcNow.ToString('o')
    rosterCount = $characters.Count
    characters = @($details | Sort-Object resourceId)
}

New-Item -ItemType Directory -Path (Split-Path -Parent $outputPath) -Force | Out-Null
$json = ConvertTo-Json -InputObject $snapshot -Depth 10
Set-Content -LiteralPath $outputPath -Value $json -Encoding utf8NoBOM

$failed = @($details | Where-Object { -not $_.squad })
$uniqueSquads = @($details | Where-Object squad | ForEach-Object { $_.squad.key } | Sort-Object -Unique)
[pscustomobject]@{
    RosterCount = $characters.Count
    SquadRecordsFetched = $details.Count - $failed.Count
    MissingSquadRecords = $failed.Count
    UniqueSquads = $uniqueSquads.Count
    Output = $outputPath
    MissingResourceIds = ($failed.resourceId -join ',')
} | ConvertTo-Json -Compress
