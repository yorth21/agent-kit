[CmdletBinding()]
param(
    [int]$ApiPort = 5301,
    [string]$ApiProject = '{{ApiProject}}',
    [string]$FrontendDir = 'frontend'
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$apiUrl = "http://localhost:$ApiPort"

function Stop-ProcessTree {
    param($Process)
    if ($null -ne $Process -and -not $Process.HasExited) {
        & taskkill.exe /PID $Process.Id /T /F | Out-Null
    }
}

$frontend = Join-Path $repoRoot $FrontendDir
if (-not (Test-Path (Join-Path $frontend 'node_modules'))) {
    Push-Location $frontend
    try { & npm.cmd ci; if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' } } finally { Pop-Location }
}

$api = $null
$web = $null
try {
    $env:ASPNETCORE_ENVIRONMENT = 'Development'
    $env:API_TARGET = $apiUrl
    $api = Start-Process -FilePath 'dotnet' -ArgumentList @('run', '--project', "`"$(Join-Path $repoRoot $ApiProject)`"", '--urls', $apiUrl) -WorkingDirectory $repoRoot -NoNewWindow -PassThru
    $web = Start-Process -FilePath 'npm.cmd' -ArgumentList @('run', 'dev') -WorkingDirectory $frontend -NoNewWindow -PassThru
    Wait-Process -Id $api.Id, $web.Id -ErrorAction SilentlyContinue
}
finally {
    Stop-ProcessTree $api
    Stop-ProcessTree $web
}
