

## Gerar descrições com IA para Produtos e Perfil da Loja

### O que será feito
Adicionar um botão "Gerar com IA ✨" ao lado do campo de descrição em dois locais: cadastro/edição de produtos e perfil do marketplace. O botão chama uma edge function que usa Lovable AI para gerar descrições contextualizadas.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `supabase/functions/generate-description/index.ts` | **Novo** — Edge function que recebe contexto (tipo, nome, categoria, segmento) e retorna descrição gerada via Lovable AI |
| `src/components/admin/ProductDialog.tsx` | Adicionar botão "Gerar com IA ✨" abaixo do campo Descrição. Envia nome do produto + categoria para a edge function e preenche o textarea |
| `src/components/admin/marketplace-only/MarketplaceProfileForm.tsx` | Adicionar botão "Gerar com IA ✨" abaixo do campo Descrição. Envia nome da loja + segmento + cidade para a edge function |

### Detalhes

**Edge Function `generate-description`:**
- Valida JWT para proteger créditos de IA
- Aceita `{ type: "product" | "store", name, category?, segment?, city? }`
- Usa `google/gemini-3-flash-preview` via Lovable AI Gateway
- Prompt para produto: gera descrição de venda curta e persuasiva com base no nome e categoria
- Prompt para loja: gera descrição profissional do negócio com base no nome, segmento e cidade
- Retorna `{ description: string }`
- Trata erros 429/402 com mensagens amigáveis

**ProductDialog.tsx (linha ~756-759):**
- Adicionar estado `isGeneratingDescription` e `generatedDescription`
- Converter campo descrição de `defaultValue` para controlado (`value` + `onChange`) para poder preenchê-lo programaticamente
- Botão com ícone `Sparkles` + texto "Gerar com IA", estado loading enquanto gera
- Ao clicar, pega o nome do produto do input e a categoria selecionada, chama a edge function e preenche o textarea

**MarketplaceProfileForm.tsx (linha ~460-471):**
- Botão "Gerar com IA ✨" (desabilitado quando `useStoreData` está ativo)
- Envia `formData.name`, `formData.business_segment`, `formData.city` para a edge function
- Preenche `formData.description` com o resultado

