# Vitrine Digital 🛍️

Sistema completo de loja virtual (e-commerce) desenvolvido com React, TypeScript, Tailwind CSS e Supabase.

## 📋 Sobre o Projeto

Vitrine Digital é uma plataforma que permite criar e gerenciar lojas virtuais de forma simples e profissional. Com interface moderna e intuitiva, oferece todas as funcionalidades necessárias para vender produtos online.

## ✨ Funcionalidades Principais

### Para Administradores
- **Dashboard Completo**: Métricas em tempo real, gráficos de vendas, taxa de conversão e top produtos
- **Gerenciamento de Produtos**: CRUD completo com suporte a múltiplas imagens, categorias e variações
- **Controle de Pedidos**: Visualização, atualização de status e exportação para CSV
- **Configurações da Loja**: Personalização de cores, logo, banners e informações de contato
- **Sistema de Entrega**: Configuração de zonas de entrega e taxas por cidade
- **Cupons de Desconto**: Criação e gerenciamento de cupons promocionais
- **Notificações em Tempo Real**: Alertas instantâneos para novos pedidos

### Para Clientes
- **Vitrine Moderna**: Interface responsiva e atrativa com carrossel de banners
- **Busca e Filtros**: Pesquisa por nome e filtros por categoria e gênero
- **Carrinho de Compras**: Sistema completo com cálculo automático de frete e descontos
- **Checkout Simplificado**: Processo de compra integrado com WhatsApp
- **Produtos em Destaque**: Seção especial para produtos destacados
- **Trust Seals**: Elementos de confiança para aumentar a conversão

## 🚀 Tecnologias Utilizadas

- **React 18**: Biblioteca JavaScript para interfaces
- **TypeScript**: Tipagem estática para maior segurança
- **Vite**: Build tool moderno e rápido
- **Tailwind CSS**: Framework CSS utility-first
- **Supabase**: Backend completo (database, auth, storage, realtime)
- **React Query**: Gerenciamento de estado e cache
- **Recharts**: Gráficos e visualização de dados
- **Zod**: Validação de formulários
- **Shadcn/ui**: Componentes UI modernos

## 📦 Instalação e Setup

### Pré-requisitos
- Node.js 18+ e npm
- Conta no Supabase (opcional, já configurado via Lovable Cloud)

### Instalação Local

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/vitrine-digital.git

# Entre no diretório
cd vitrine-digital

# Instale as dependências
npm install

# Configure as variáveis de ambiente
# O projeto já vem configurado com Lovable Cloud

# Inicie o servidor de desenvolvimento
npm run dev
```

O projeto estará disponível em `http://localhost:5173`

## 📁 Estrutura do Projeto

```
src/
├── components/
│   ├── admin/          # Componentes do painel administrativo
│   ├── store/          # Componentes da vitrine
│   └── ui/             # Componentes UI reutilizáveis
├── pages/
│   ├── admin/          # Páginas do admin
│   ├── Index.tsx       # Landing page
│   ├── Store.tsx       # Vitrine da loja
│   ├── Login.tsx       # Autenticação
│   └── Signup.tsx      # Cadastro
├── integrations/
│   └── supabase/       # Cliente e tipos Supabase
├── lib/                # Utilitários e helpers
└── hooks/              # Hooks customizados
```

## 🎨 Personalização

### Cores do Tema
As cores podem ser personalizadas no arquivo `src/index.css`:

```css
:root {
  --primary: [sua cor];
  --secondary: [sua cor];
  /* ... */
}
```

### Logo e Identidade Visual
- Logo: Configurável pelo painel admin em Configurações > Aparência
- Banners: Upload de imagens promocionais em Configurações > Aparência
- Cores primárias/secundárias: Ajustáveis no admin

## 🔐 Autenticação e Segurança

- **Row Level Security (RLS)**: Todas as tabelas protegidas
- **Validação de Inputs**: Zod para validação client-side
- **Senha Forte**: Exige maiúsculas, minúsculas e números
- **Session Management**: Gerenciamento automático via Supabase

## 📊 Database Schema

Principais tabelas:
- `stores`: Dados das lojas
- `products`: Catálogo de produtos
- `product_categories`: Categorias de produtos
- `orders`: Pedidos realizados
- `order_items`: Itens dos pedidos
- `discount_coupons`: Cupons de desconto
- `delivery_zones`: Zonas de entrega
- `city_delivery_fees`: Taxas por cidade

## 🚀 Deploy

### Via Lovable (Recomendado)
1. Clique em "Publish" no canto superior direito
2. Sua aplicação estará online em segundos

### Via Vercel/Netlify
```bash
# Build do projeto
npm run build

# A pasta dist/ contém os arquivos estáticos
```

## 📱 Recursos Mobile

- Design 100% responsivo
- Touch-friendly
- Performance otimizada
- PWA-ready (service worker configurado)

## 🛠️ Scripts Disponíveis

```bash
npm run dev          # Servidor de desenvolvimento
npm run build        # Build para produção
npm run preview      # Preview do build
npm run typecheck    # Verificação de tipos TypeScript
```

## 🎯 Roadmap e Melhorias Futuras

- [ ] Integração com gateway de pagamento (Stripe, Mercado Pago)
- [ ] Sistema de reviews e avaliações
- [ ] Chat ao vivo com clientes
- [ ] Programa de fidelidade
- [ ] Multi-idioma
- [ ] App mobile nativo

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo LICENSE para mais detalhes.

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## 📞 Suporte

Para suporte e dúvidas:
- Abra uma issue no GitHub
- Consulte a [documentação do Lovable](https://docs.lovable.dev)
- Entre em contato pelo Discord da comunidade Lovable

## 👨‍💻 Autor

Desenvolvido com ❤️ usando [Lovable](https://lovable.dev)

---

**Loja Demo**: Acesse `/store/loja-modelo` para ver uma loja completa com produtos de exemplo.
