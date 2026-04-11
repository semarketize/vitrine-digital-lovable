

## Melhorar leitura completa de notificações no Sheet lateral

### Problema atual
O Sheet lateral que abre ao clicar numa notificação não tem rolagem adequada para mensagens longas. O conteúdo fica cortado e o usuário não consegue ler tudo.

### Solução
Corrigir o Sheet de detalhes em ambos os componentes de notificação para garantir leitura completa com rolagem, layout espaçoso e melhor hierarquia visual.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/components/customer/SmartNotificationBell.tsx` | 1) Adicionar `overflow-y-auto` e `max-h-[calc(100vh-2rem)]` ao SheetContent. 2) Envolver o conteúdo da mensagem em `ScrollArea` para rolagem suave. 3) Aumentar tamanho da fonte da mensagem de `text-sm` para `text-base`. 4) Adicionar mais padding e espaçamento para respiração visual. 5) Exibir imagem da notificação se `image_url` existir |
| `src/components/customer/NotificationsTab.tsx` | Mesmas melhorias do Sheet: scroll, fonte maior, espaçamento, imagem |
| `src/components/marketing/NotificationBell.tsx` | Adicionar Sheet de detalhes (igual ao SmartNotificationBell) — atualmente ao clicar navega direto pro link sem mostrar conteúdo completo. Adicionar mesmo padrão de Sheet com leitura completa |

### Detalhes técnicos

**SheetContent melhorado:**
- `className="w-full sm:max-w-lg overflow-y-auto"` (aumentar de `sm:max-w-md` para `sm:max-w-lg`)
- Mensagem com `text-base leading-relaxed whitespace-pre-wrap` (era `text-sm`)
- `ScrollArea` envolvendo o corpo para mensagens muito longas
- Se `image_url` existir, renderizar imagem no topo do Sheet
- Título com `text-xl font-semibold` (era `text-lg`)

**NotificationBell (admin):**
- Adicionar estado `selectedNotification` e Sheet de detalhes
- Ao clicar, abre Sheet em vez de navegar direto (mantém botão "Ver mais" no Sheet)

### Impacto
- Leitura completa garantida para qualquer tamanho de mensagem
- Experiência consistente entre os 3 sinos de notificação
- Sem quebra de funcionalidade

