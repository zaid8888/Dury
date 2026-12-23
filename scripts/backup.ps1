# Export application schemas to an operator-selected private backup folder.
param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference = 'Stop'
$folder = (Resolve-Path -LiteralPath $Destination).ProviderPath
$root = (Resolve-Path -LiteralPath "$PSScriptRoot\..").ProviderPath
if ($folder -eq $root -or $folder.StartsWith($root+'\',[StringComparison]::OrdinalIgnoreCase)) {
    throw 'Choose a private directory outside the project.'
}
$stamp = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss')
$file = Join-Path $folder "dury-data-$stamp.sql"
if (Test-Path -LiteralPath $file) { throw 'Backup already exists.' }
Push-Location -LiteralPath $root
try {
    & .\node_modules\.bin\supabase.cmd db dump --remote --schema public,dury_private --data-only --use-copy --file $file
    if ($LASTEXITCODE -ne 0 -or (Get-Item -LiteralPath $file).Length -lt 1) { throw 'Export incomplete.' }
    Get-FileHash -LiteralPath $file -Algorithm SHA256
} finally {
    Pop-Location
}
