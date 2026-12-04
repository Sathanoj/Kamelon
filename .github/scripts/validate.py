#!/usr/bin/env python3
"""Health-check do Motor Kamelon (sem dependências externas).

Valida que o motor está íntegro para distribuição:
1. JSONs de integração (.vscode, .claude-plugin, .opencode) parseiam.
2. Todos os SKILL.md possuem frontmatter (name + description).
3. Referências cruzadas entre protocolos resolvem para arquivos existentes.
4. Referências a templates assets/ resolvem para arquivos existentes.

Uso: python3 .github/scripts/validate.py
Exit code: 0 = motor íntegro; 1 = problemas encontrados.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]  # raiz do repositório (.github/scripts/ -> .. -> ..)
errors: list[str] = []
checks = 0


def check(ok: bool, label: str) -> None:
    global checks
    checks += 1
    if not ok:
        errors.append(f"[FAIL] {label}")


def main() -> int:
    # 1. JSONs de integração
    for jf in (
        "package.json",
        ".vscode/settings.json",
        ".claude-plugin/marketplace.json",
        ".opencode/opencode.json",
    ):
        path = ROOT / jf
        try:
            json.loads(path.read_text())
            check(True, f"JSON válido: {jf}")
        except Exception as exc:  # noqa: BLE001
            check(False, f"JSON inválido: {jf} ({exc})")

    # 2. Frontmatter dos SKILL.md
    skill_files = sorted((ROOT / ".agents").rglob("SKILL.md"))
    if not skill_files:
        check(False, "Nenhum SKILL.md encontrado em .agents/")
    for sf in skill_files:
        rel = sf.relative_to(ROOT)
        text = sf.read_text()

        m = re.match(r"^---\s*\n(.*?)\n---", text, re.S)
        if not m:
            check(False, f"Sem frontmatter: {rel}")
            continue
        fm = m.group(1)
        has_name = re.search(r"^name:\s*[^\s].*$", fm, re.M)
        has_desc = re.search(r"^description:\s*[^\s].*$", fm, re.M)
        ok = bool(has_name and has_desc)
        check(ok, f"Frontmatter {'ok' if ok else 'incompleto (name/description)'}: {rel}")

        # 3. Referências cruzadas entre protocolos
        for full in re.findall(r"\.agents/protocols/[0-9a-z\-]+(?:/SKILL\.md)?", text):
            target = ROOT / full if full.endswith(".md") else ROOT / (full + "/SKILL.md")
            check(target.is_file(), f"Referência quebrada em {rel}: {full}")

        # 4. Referências a templates assets/ (relativas ao diretório do SKILL.md)
        for asset in re.findall(r"`?assets/[A-Za-z0-9\-]+\.md`?", text):
            asset = asset.strip("`")
            target = sf.parent / asset
            check(target.is_file(), f"Template ausente em {rel}: {asset}")

    # Saída
    print(f"Health-check Kamelon: {checks} verificações, {len(errors)} falhas.")
    for e in errors:
        print(e)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())