# Política de Segurança

## Versões com suporte

| Versão | Suporte |
|--------|---------|
| 0.5.x  | ✅ Correções de segurança |
| 0.4.x  | ✅ Correções de segurança |
| < 0.4  | ❌ Sem suporte |

## Reportar vulnerabilidade

Se encontrar uma vulnerabilidade de segurança:

1. **Não abra uma issue pública.**
2. Envie email para **<jonathassk8@gmail.com>** com:
   - Descrição do problema
   - Passos para reproduzir
   - Impacto potencial
   - (Opcional) sugestão de correção
3. Você receberá confirmação em até 48h.
4. A correção será publicada em uma release de segurança.

## Escopo

- O motor Kamelon executa localmente e **não faz chamadas de rede** (exceto `kamelon upgrade`, que baixa do npm/GitHub).
- Vulnerabilidades nos instaladores (`install.sh`, `install.ps1`) têm prioridade máxima.
- Skills de terceiros em `.agents/skills/` estão fora do escopo do motor — cada skill tem sua própria responsabilidade.
