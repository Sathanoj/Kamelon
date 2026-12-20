#Requires -Version 5.1
# install.ps1 — Instalação do Motor Kamelon (Windows / PowerShell 5.1+)
#
# Uso (cole no PowerShell, na pasta do projeto):
#   irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1 | iex
#
# Ou, salvando o arquivo:
#   powershell -ExecutionPolicy Bypass -File install.ps1 [destino] [--force] [--dry-run] [--from <pasta>] [--ref <tag>]
#
# Regra: camuflar, não invadir — instala arquivo por arquivo, nunca apaga o que
# não é do motor (ex.: .agents/skills/ suas) e nunca sobrescreve um .vscode/
# que já exista. --force atualiza SÓ arquivos do motor.

$ErrorActionPreference = 'Stop'

$RepoUrl = 'https://github.com/Sathanoj/Kamelon'
$Ref = 'main'
$Core = @('AGENTS.md', '.agents')
# Integracoes: geradas por 'kamelon render' a partir de integrations/kamelon.json.
# $OwnIntegrations e so o fallback estatico (quando Node nao esta disponivel).
$OwnIntegrations = @('.claude-plugin', '.opencode')

$Dest = $null
$Force = $false
$Dry = $false
$From = $null
$RefOverride = $null

function Show-Usage {
    @'
Uso: install.ps1 [destino] [--force] [--dry-run] [--from <pasta>] [--ref <tag>]

  destino    pasta onde o motor será instalado (default: pasta atual)
  --force    atualiza os arquivos DO MOTOR que você modificou.
             NUNCA remove arquivos seus (ex.: skills em .agents/skills/)
             e NUNCA sobrescreve o .vscode/ do projeto.
  --dry-run  mostra o que seria feito, sem escrever nada.
  --from     instala a partir de uma pasta local (sem baixar nada).
  --ref      instala uma tag/versão específica (ex.: v0.0.2). Default: main.
'@
}

# --- Argumentos --------------------------------------------------------------
for ($i = 0; $i -lt $args.Count; $i++) {
    $a = $args[$i]
    switch -Regex ($a) {
        '^--force$' { $Force = $true; continue }
        '^--dry-run$' { $Dry = $true; continue }
        '^--from$' {
            $i++
            if ($i -ge $args.Count) { throw '--from exige um caminho' }
            $From = $args[$i]
            continue
        }
        '^--ref$' {
            $i++
            if ($i -ge $args.Count) { throw '--ref exige uma tag (ex.: --ref v0.0.2)' }
            $RefOverride = $args[$i]
            continue
        }
        '^(-h|--help)$' { Show-Usage; exit 0 }
        '^-' {
            Write-Host "X flag desconhecida: $a"
            Show-Usage
            exit 1
        }
        default {
            if ($Dest) { throw "destino duplicado: '$Dest' e '$a'" }
            $Dest = $a
        }
    }
}
if (-not $Dest) { $Dest = $PWD.Path }
$Dest = [System.IO.Path]::GetFullPath($Dest)

if ($RefOverride) { $Ref = $RefOverride }
if ($From -and $RefOverride) {
    throw 'use --from (pasta local) ou --ref (versao remota), nao os dois.'
}

# --- Origem: pasta local ou download -----------------------------------------
$tmp = $null
$motorDir = $null

if ($From) {
    $motorDir = [System.IO.Path]::GetFullPath($From)
    if (-not (Test-Path (Join-Path $motorDir 'AGENTS.md'))) {
        throw "'--from $From' nao e uma pasta do motor (AGENTS.md nao encontrado)."
    }
    Write-Host "Instalando a partir de: $motorDir"
}
else {
    if (-not (Get-Command tar -ErrorAction SilentlyContinue)) {
        throw 'Requisito nao encontrado: tar (Windows 10 1803+) ou 7-Zip. Alternativa: npm i -g kamelon'
    }
    $tmp = Join-Path $env:TEMP ('kamelon-' + [System.Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $tmp | Out-Null

    try {
        Write-Host "Baixando o motor de $RepoUrl (ref: $Ref) ..."
        $tarball = Join-Path $tmp 'kamelon.tar.gz'
        # Tag (refs/tags) ou branch (refs/heads): tenta tag primeiro.
        try {
            Invoke-WebRequest -Uri "$RepoUrl/archive/refs/tags/$Ref.tar.gz" -OutFile $tarball -UseBasicParsing
        }
        catch {
            try {
                Invoke-WebRequest -Uri "$RepoUrl/archive/refs/heads/$Ref.tar.gz" -OutFile $tarball -UseBasicParsing
            }
            catch {
                throw "ref '$Ref' nao encontrada em $RepoUrl. Confira as versoes em $RepoUrl/releases ou use --ref main."
            }
        }

        $extract = Join-Path $tmp 'src'
        New-Item -ItemType Directory -Path $extract | Out-Null
        & tar -xzf $tarball -C $extract
        if ($LASTEXITCODE -ne 0) { throw "Falha ao extrair o pacote (tar exit $LASTEXITCODE)" }

        # Descoberta dinamica: o GitHub nomeia o diretorio como "<Repo>-<ref>"
        # (ex.: Kamelon-main). Nao assumir caixa/minusculas.
        $motorDir = (Get-ChildItem -Path $extract -Directory |
            Where-Object { Test-Path (Join-Path $_.FullName 'AGENTS.md') } |
            Select-Object -First 1).FullName

        if (-not $motorDir) {
            throw "Pacote invalido: nenhum diretorio com AGENTS.md no download."
        }
    }
    finally {
        # limpeza no fim do script (apos instalar)
    }
}

try {
    if (-not (Test-Path (Join-Path $motorDir 'AGENTS.md'))) {
        throw "Pacote invalido: AGENTS.md nao encontrado em '$motorDir'."
    }

    # --- Instalacao arquivo por arquivo --------------------------------------
    function Get-ItemFiles {
        param($path)
        if (Test-Path $path -PathType Leaf) { return @($path) }
        if (-not (Test-Path $path)) { return @() }
        return @(Get-ChildItem -Path $path -Recurse -File | ForEach-Object { $_.FullName })
    }

    function Invoke-CopyItem {
        param($item)

        $srcItem = Join-Path $motorDir $item
        $dstItem = Join-Path $Dest $item

        if (-not (Test-Path $srcItem)) {
            Write-Host "    X fonte ausente no pacote: $item"
            $script:Missing = $true
            return
        }

        $srcFiles = Get-ItemFiles $srcItem
        $added = 0; $updated = 0; $skipped = 0; $conflicts = 0; $names = @()

        foreach ($srcFile in $srcFiles) {
            $rel = if ($srcFile -eq $srcItem) { '' } else { $srcFile.Substring($srcItem.Length + 1) }
            $dstFile = if ($rel) { Join-Path $dstItem $rel } else { $dstItem }
            if (Test-Path $dstFile) {
                $same = $false
                if (Test-Path $dstFile -PathType Leaf) {
                    $same = ((Get-FileHash $srcFile).Hash -eq (Get-FileHash $dstFile).Hash)
                }
                if ($same) {
                    $skipped++
                }
                elseif ($Force) {
                    if (-not $Dry) {
                        $parent = Split-Path $dstFile -Parent
                        if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Path $parent | Out-Null }
                        Copy-Item $srcFile $dstFile -Force
                    }
                    $updated++
                }
                else {
                    $conflicts++
                    $names += $(if ($rel) { "$item/$rel" } else { $item })
                }
            }
            else {
                if (-not $Dry) {
                    $parent = Split-Path $dstFile -Parent
                    if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Path $parent | Out-Null }
                    Copy-Item $srcFile $dstFile -Force
                }
                $added++
            }
        }

        # Arquivos do usuario dentro do item: contados, nunca apagados.
        $preserved = 0
        if (Test-Path $dstItem -PathType Container) {
            foreach ($dstFile in (Get-ItemFiles $dstItem)) {
                $rel = $dstFile.Substring($dstItem.Length + 1)
                if (-not (Test-Path (Join-Path $srcItem $rel))) { $preserved++ }
            }
        }

        $detail = @()
        if ($added -gt 0) { $detail += "$added novo(s)" }
        if ($updated -gt 0) { $detail += "$updated atualizado(s)" }
        if ($skipped -gt 0) { $detail += "$skipped identico(s)" }
        if ($conflicts -gt 0) { $detail += ("$conflicts conflito(s): " + (($names | Select-Object -First 3) -join ', ')) }
        $detailText = ($detail -join ' / ')

        if ($conflicts -gt 0) {
            Write-Host "    !! conflito (nao sobrescrito): $item - $detailText - use --force"
        }
        elseif ($added -eq 0 -and $updated -eq 0) {
            Write-Host "    = $item (ja presente e identico)"
        }
        elseif ($added -eq 0) {
            Write-Host "    ~ $item ($detailText)"
        }
        else {
            Write-Host "    + $item ($detailText)"
        }
        if ($preserved -gt 0) {
            Write-Host "      . $preserved arquivo(s) seu(s) preservado(s) em $item/"
        }
    }

    # --- Cenario: projeto em andamento ---------------------------------------
    $hasExisting = $false
    if (Test-Path $Dest) {
        foreach ($entry in Get-ChildItem -Path $Dest -Force) {
            if ($entry.Name -in @('.git', 'AGENTS.md', '.agents', '.claude-plugin', '.opencode', '.vscode')) { continue }
            $hasExisting = $true
            break
        }
    }

    if (-not $Dry) { New-Item -ItemType Directory -Path $Dest -Force | Out-Null }

    Write-Host ''
    if ($Dry) {
        Write-Host "Kamelon (dry-run) em: $Dest - nada sera escrito."
    }
    else {
        Write-Host "Kamelon instalado em: $Dest"
    }
    if ($hasExisting) {
        Write-Host '  ! Projeto EM ANDAMENTO detectado - seu codigo NAO sera alterado.'
    }

    $Missing = $false

    Write-Host '  Nucleo (obrigatorio):'
    foreach ($item in $Core) { Invoke-CopyItem $item }

    # --- Integracoes: fonte unica em integrations/kamelon.json ----------------
    # Com Node disponivel, delega ao gerador (mesmo codigo do 'kamelon init');
    # sem Node, cai para a copia estatica dos artefatos versionados.
    function Invoke-RenderIntegrations {
        $cli = Join-Path $motorDir 'bin/kamelon.js'
        $cfg = Join-Path $motorDir 'integrations/kamelon.json'
        $node = Get-Command node -ErrorAction SilentlyContinue
        if ($node -and (Test-Path $cli) -and (Test-Path $cfg)) {
            $renderArgs = @($cli, 'render', '--target', 'opencode,claude,vscode', '--out', $Dest)
            if ($Force) { $renderArgs += '--force' }
            if ($Dry) { $renderArgs += '--dry-run' }
            Write-Host '  Integracoes (OpenCode + Claude Code + Copilot) - via kamelon render:'
            & $node.Source @renderArgs | ForEach-Object { Write-Host "  $_" }
            if ($LASTEXITCODE -ne 0) {
                Write-Host '  X falha ao gerar integracoes com kamelon render.'
                $script:Missing = $true
            }
            return
        }

        Write-Host '  Integracoes (OpenCode + Claude Code) - copia estatica (sem Node ou pacote sem CLI):'
        foreach ($item in $OwnIntegrations) { Invoke-CopyItem $item }

        Write-Host '  Integracao GitHub Copilot (.vscode):'
        $vscodeDir = Join-Path $Dest '.vscode'
        if (Test-Path $vscodeDir) {
            Write-Host '    - pulada: o projeto ja tem .vscode/ (respeitamos sua config).'
            Write-Host "      Para mesclar manualmente, veja 'Integracao GitHub Copilot' no README."
        }
        else {
            Invoke-CopyItem '.vscode/settings.json'
        }
    }

    Invoke-RenderIntegrations

    Write-Host ''
    if ($Missing) {
        Write-Host 'X Pacote incompleto - alguns arquivos do motor nao vieram no pacote.'
        exit 1
    }

    if ($Dry) {
        Write-Host 'Nada foi escrito. Rode sem --dry-run para aplicar.'
    }
    else {
        Write-Host 'Proximo passo: abra o OpenCode / Claude Code / Copilot nesta pasta e diga:'
        Write-Host '  "Inicie o Kamelon"'
    }
}
finally {
    if ($tmp -and (Test-Path $tmp)) {
        Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
    }
}
