## Problema

A aba **Integrações** já existe em `src/pages/admin/Settings.tsx` (com GTM, Facebook Pixel e API Marketize), mas a página de Configurações abre por padrão em uma tela de "cards de visão geral" (`SettingsOverview`) e só renderiza a barra de abas (`TabsList`) **depois** que o usuário clica em algum card. Como nenhum card leva visualmente para "Integrações" de forma clara, o usuário não encontra a aba. Por isso ele relata "não aparece em canto nenhum".

## Solução

Reorganizar `Settings.tsx` para que a barra de abas — incluindo **Integrações** — fique sempre visível no topo, com uma aba "Resumo" como primeira (preservando o painel de progresso atual).

### Mudanças

1. **`src/pages/admin/Settings.tsx`**
   - Remover o early-return `if (!activeTab) return <SettingsOverview .../>`.
   - Definir tab default como `"overview"` quando a URL não tem `?tab=`.
   - Adicionar `<TabsTrigger value="overview">Resumo</TabsTrigger>` como **primeira** aba na `TabsList`.
   - Adicionar `<TabsContent value="overview">` envolvendo o `<SettingsOverview .../>` existente (que continua navegando para outras abas via `handleNavigateToSection`).
   - Adicionar entradas em ambos os blocos de título/descrição do header para `activeTab === 'overview'` ("Configurações da Loja" / "Visão geral e progresso").
   - Remover o botão "voltar" (`ChevronLeft`) quando `activeTab === 'overview'` (ou simplesmente sempre exibir o header padrão; o botão volta deixa de fazer sentido — substituir por nada nesse caso).
   - Garantir que `handleBackToOverview` agora seta `"overview"` em vez de `null`.

2. **`src/components/admin/settings/SettingsOverview.tsx`**
   - Sem mudança funcional. Continua sendo renderizado dentro da nova aba "Resumo".

3. **Aba Integrações (já existente, linhas 1853–1884)**
   - Mantida como está: bloco "Pixels e rastreamento" (GTM + Facebook Pixel) com `handleSaveMarketing`, seguido de `<IntegrationsTab />` (gerar/revogar API key Marketize + URL da API).

4. **Sidebar / deep links**
   - Continuam apontando para `/admin/settings?tab=integrations` — agora a aba está sempre visível e selecionada corretamente.

### Resultado

Ao abrir `/admin/settings`, o usuário verá imediatamente a barra de abas: **Resumo · Básico · Contato · Integrações · Entrega · Visual · Push · Pagamentos · Logs**. Clicar em "Integrações" (ou abrir `/admin/settings?tab=integrations`) mostra GTM, Facebook Pixel e a seção Marketize com botão **Gerar API key** e lista de chaves para revogar.

## Detalhes técnicos

- Estado: `useState<string>("overview")` em vez de `string | null`.
- `normalizeSettingsTab` passa a retornar `"overview"` quando recebe `null`.
- `setSearchParams({})` ao selecionar Resumo (URL limpa) — opcional, mantém UX atual.
- Nenhuma mudança no schema de banco; tabela `external_api_keys` e colunas `google_tag_manager_id` / `facebook_pixel_id` em `stores` já existem.
