## Plano: Proteção de Secrets e Remoção de Arquivos .env do GitHub

### Diagnóstico atual

- O `.gitignore` já possui regras de segurança (`.env`, `.env.*`, `*.pem`, `*.key`, etc.) adicionadas em auditoria anterior.
- O arquivo `.env` no root do projeto **ainda está sendo rastreado pelo Git** (`git ls-files` confirma). Ele contém `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Nenhuma chave está hardcoded** no código-fonte (`src/`, `supabase/functions/`). Todas as edge functions usam `Deno.env.get()` corretamente.
- O único ponto de exposição é o `.env` que foi comitado antes das regras do `.gitignore` entrarem em vigor.

### O que será feito

**1. Fortalecer `.gitignore`**
Adicionar padrões adicionais de segurança que ainda não estão cobertos:
- `.vercel/` (pasta de deploy local)
- `coverage/` (relatórios de teste que podem conter dados)
- `*.local.*` e padrões de backup/editores
- `.turbo/`, `.cache/`
- Arquivos de credenciais adicionais: `*.credentials`, `*.secret`

**2. Criar `.env.example`**
- Criar um arquivo `.env.example` com os nomes das variáveis necessárias (sem valores reais).
- Servir como documentação para novos desenvolvedores e evitar que alguém recrie um `.env` real no repositório.

**3. Documentar ação manual necessária**
- Como agente, não posso executar comandos git (`git rm --cached`).
- O arquivo `.env` precisará ser removido do tracking do Git manualmente (fora do escopo do agente) ou via interface do Lovable.

### O que NÃO será feito (já está correto)
- Não há chaves hardcoded no código para remover.
- As edge functions já usam variáveis de ambiente corretamente.
- `client.ts` e `types.ts` são auto-gerados pelo Lovable e não devem ser editados.

### Resultado esperado
- `.gitignore` reforçado contra leaks futuros.
- `.env.example` como template seguro.
- Confirmação de que o código-fonte está limpo de secrets hardcoded.