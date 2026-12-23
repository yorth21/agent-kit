[CmdletBinding()]
param(
    [string]$OutputDir = 'artifacts/publish',
    [string]$Configuration = 'Release',
    [string]$Runtime = '{{Runtime}}',
    [string]$ApiProject = '{{ApiProject}}',
    [string]$ConnectionEnv = 'ConnectionStrings__Default',
    [switch]$SkipFrontend
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot
try {
    if (-not [System.IO.Path]::IsPathRooted($OutputDir)) {
        $OutputDir = Join-Path $repoRoot $OutputDir
    }
    $appDir = Join-Path $OutputDir 'app'
    $bundlePath = Join-Path $OutputDir 'efbundle.exe'

    if (Test-Path $appDir) { Remove-Item $appDir -Recurse -Force }
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null

    $publishArgs = @('-c', $Configuration, '-r', $Runtime, '--self-contained', 'false', '-o', $appDir)
    if ($SkipFrontend) { $publishArgs += '-p:SkipFrontendBuild=true' }

    dotnet publish $ApiProject @publishArgs
    if ($LASTEXITCODE -ne 0) { throw "dotnet publish failed ($LASTEXITCODE)." }

    dotnet tool restore
    if ($LASTEXITCODE -ne 0) { throw "dotnet tool restore failed ($LASTEXITCODE)." }

    $previous = [Environment]::GetEnvironmentVariable($ConnectionEnv)
    if ([string]::IsNullOrWhiteSpace($previous)) {
        [Environment]::SetEnvironmentVariable($ConnectionEnv, 'Host=localhost;Database=design_time_placeholder')
    }
    try {
        dotnet ef migrations bundle --project $ApiProject --configuration $Configuration --runtime $Runtime --self-contained -o $bundlePath --force
        if ($LASTEXITCODE -ne 0) { throw "dotnet ef migrations bundle failed ($LASTEXITCODE)." }
    }
    finally {
        [Environment]::SetEnvironmentVariable($ConnectionEnv, $previous)
    }

    $dll = Join-Path $appDir ((Split-Path -Leaf $ApiProject) + '.dll')
    Write-Host "Version:          $((Get-Item $dll).VersionInfo.ProductVersion)"
    Write-Host "App folder:       $appDir"
    Write-Host "Migration bundle: $bundlePath"
}
finally {
    Pop-Location
}
