param(
    [string]$ApiRoot = 'https://nikke-api.pages.dev',
    [int]$ThrottleLimit = 2
)

$ErrorActionPreference = 'Stop'
$fetchScript = Join-Path $PSScriptRoot 'fetch-role-squads.ps1'
$generatorScript = Join-Path $PSScriptRoot 'generate-role-mapping.mjs'

& $fetchScript -ApiRoot $ApiRoot -ThrottleLimit $ThrottleLimit
if (-not $?) { throw '获取部队关系失败，映射表没有更新。' }

$apiArgument = "--api=$ApiRoot"
& node $generatorScript $apiArgument
if ($LASTEXITCODE -ne 0) { throw "角色映射表生成失败，Node 退出码：$LASTEXITCODE" }

& node (Join-Path $PSScriptRoot 'build-main.mjs')
if ($LASTEXITCODE -ne 0) { throw "游戏构建失败，Node 退出码：$LASTEXITCODE" }
