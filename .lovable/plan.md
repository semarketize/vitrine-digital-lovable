

## Melhorar leitura de notificações longas

### Problema
No dropdown do sino de notificações, o título é limitado a 1 linha e a mensagem a 2 linhas (`line-clamp-1` / `line-clamp-2`). O usuário não consegue ler o conteúdo completo sem clicar.

### Solução
Adicionar um **modal/sheet de detalhe** que abre ao clicar numa notificação, mostrando o conteúdo completo antes de navegar. Também melhorar o dropdown para mostrar mais texto.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/components/customer/SmartNotificationBell.tsx` | 1) Título passa de `line-clamp-1` para `line-clamp-2`. 2) Mensagem passa de `line-clamp-2` para `line-clamp-3`. 3) Ao clicar, abre um **Sheet** (drawer) com o conteúdo completo da notificação — título, mensagem inteira, data, tipo — com botão "Ir para o link" se houver `link_url`, em vez de navegar direto |
| `src/components/customer/NotificationsTab.tsx` | Mesma lógica: ao clicar numa notificação, abre um Sheet com conteúdo completo em vez de navegar direto. O sheet mostra título, badge de tipo, mensagem completa sem truncamento, data formatada, e botão de ação |

### Detalhes do Sheet de detalhe
- Usa o componente `Sheet` (já existe em `src/components/ui/sheet.tsx`)
- Exibe: ícone + badge do tipo, título em destaque, mensagem completa sem `line-clamp`, data, e botão "Ver mais" / "Ir para a loja" se houver `link_url`
- Marca como lida ao abrir
- Botão de deletar no sheet também

### Impacto
- Experiência muito melhor para mensagens longas
- Sem quebra de funcionalidade — o link continua acessível via botão dentro do sheet

