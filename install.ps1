#Requires -Version 5.1
# install.ps1 — Instalação do Motor Kamelon (Windows / PowerShell 5.1+)
#
# Uso (cole no PowerShell, na pasta do projeto):
#   irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1 | iex
#
# Ou, salvando o arquivo:
#   powershell -ExecutionPolicy Bypass -File install.ps1 [--force]
#
# Regra: camuflar, não invadir — o motor adiciona SUAS pastas e NUNCA altera
# configs do projeto (ex.: .vscode/ do desenvolvedor). --force não sobrescreve
# um .vscode/ que já exista.

$ErrorActionPreference = 'Stop'

$RepoUrl = 'https://github.com/Sathanoj/Kamelon'
$Ref = 'main'
$Core = @('AGENTS.md', '.agents')
$OwnIntegrations = @('.claude-plugin', '.opencode')
$Force = ($args -contains '--force')

$tmp = Join-Path $env:TEMP ('kamelon-' + [System.Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tmp | Out-Null

function Install-KamelonItem {
    param($item)
    $srcItem = Join-Path $motorDir $item
    $dstItem = Join-Path $PWD.Path $item

    # cria a pasta-pai se o item for um arquivo (ex.: .vscode/settings.json)
    $parent = Split-Path $dstItem -Parent
    if (-not (Test-Path $parent)) {
        New-Item -ItemType Directory -Path $parent | Out-Null
    }

    if (Test-Path $dstItem) {
        if ($Force) {
            Remove-Item $dstItem -Recurse -Force
            Copy-Item $srcItem $dstItem -Recurse -Force
            Write-Host "  + reescrito (force): $item"
        }
        else {
            Write-Host "  !! conflito (existente, NAO sobrescrito): $item  - use --force para substituir"
        }
    }
    else {
        Copy-Item $srcItem $dstItem -Recurse -Force
        Write-Host "  + instalado: $item"
    }
}

try {
    Write-Host "Baixando o motor de $RepoUrl ..."
    $tarball = Join-Path $tmp 'kamelon.tar.gz'
    Invoke-WebRequest -Uri "$RepoUrl/archive/refs/heads/$Ref.tar.gz" -OutFile $tarball -UseBasicParsing

    $src = Join-Path $tmp 'src'
    New-Item -ItemType Directory -Path $src | Out-Null
    tar -xzf $tarball -C $src
    $motorDir = Join-Path $src "kamelon-$Ref"

    if (-not (Test-Path $motorDir)) {
        throw "Estrutura inesperada no download: $motorDir"
    }

    # Cenário: projeto em andamento?
    $hasExisting = $false
    foreach ($entry in Get-ChildItem -Path $PWD.Path -Force) {
        if ($entry.Name -in @('.git', 'AGENTS.md', '.agents', '.claude-plugin', '.opencode', '.vscode')) {
            continue
        }
        $hasExisting = $true
        break
    }
    if ($hasExisting) {
        Write-Host ''
        Write-Host '! Projeto EM ANDAMENTO detectado - seu codigo NAO sera alterado.'
        Write-Host '  Apenas o motor sera adicionado. Conflitos sao pulados com aviso.'
        Write-Host ''
    }
    Write-Host "Instalando em: $($PWD.Path)"

    Write-Host '  Nucleo (obrigatorio):'
    foreach ($item in $Core) { Install-KamelonItem $item }

    Write-Host '  Integracoes (OpenCode + Claude Code):'
    foreach ($item in $OwnIntegrations) { Install-KamelonItem $item }

    Write-Host '  Integracao GitHub Copilot (.vscode):'
    $vscodeDir = Join-Path $PWD.Path '.vscode'
    if (Test-Path $vscodeDir) {
        Write-Host '  - pulada: o projeto ja tem .vscode/ (respeitamos sua config).'
        Write-Host "    Para mesclar manualmente, veja 'Integracao GitHub Copilot' no README."
    }
    else {
        Install-KamelonItem '.vscode/settings.json'
    }

    Write-Host ''
    Write-Host 'Proximo passo: abra o OpenCode / Claude Code / Copilot nesta pasta e diga:'
    Write-Host '  "Inicie o Kamelon"'
}
finally {
    Remove-Item $tmp -Recurse -Force
}