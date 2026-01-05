import { Link } from "react-router-dom";
import { 
  ArrowLeft, 
  Search,
  ShoppingBag, 
  Store, 
  CreditCard, 
  User, 
  MessageCircle,
  Mail,
  ChevronRight
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SEOHead } from "@/components/SEOHead";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";

const helpCategories = [
  {
    icon: ShoppingBag,
    title: "Compras e Pedidos",
    description: "Dúvidas sobre como comprar, acompanhar pedidos e entregas",
    color: "bg-blue-500/10 text-blue-600"
  },
  {
    icon: Store,
    title: "Para Lojistas",
    description: "Cadastro de loja, gestão de produtos e vendas",
    color: "bg-green-500/10 text-green-600"
  },
  {
    icon: CreditCard,
    title: "Pagamentos",
    description: "Formas de pagamento, cupons e descontos",
    color: "bg-purple-500/10 text-purple-600"
  },
  {
    icon: User,
    title: "Conta e Segurança",
    description: "Cadastro, login, senha e privacidade",
    color: "bg-orange-500/10 text-orange-600"
  }
];

const faqItems = {
  customers: [
    {
      question: "Como faço para comprar na Vitrine Digital?",
      answer: "Navegue pelas lojas da sua cidade, escolha os produtos desejados e finalize a compra diretamente com o lojista. Você pode comprar pelo site da loja ou enviar seu pedido pelo WhatsApp. Cada loja tem suas próprias formas de pagamento e entrega."
    },
    {
      question: "Como acompanho meu pedido?",
      answer: "Após realizar um pedido, você receberá atualizações diretamente do lojista por WhatsApp ou email. Se você tem uma conta na Vitrine Digital, também pode ver seus pedidos na seção 'Minha Conta'."
    },
    {
      question: "Como uso cupons de desconto?",
      answer: "Os cupons disponíveis aparecem na página da loja ou na seção de cupons do marketplace. Copie o código do cupom e insira no carrinho de compras antes de finalizar. Cada cupom tem suas regras específicas de uso."
    },
    {
      question: "Como entro em contato com uma loja?",
      answer: "Cada loja tem seu próprio WhatsApp e/ou formulário de contato disponível na página. Você também pode ligar diretamente se a loja disponibilizar um número de telefone."
    },
    {
      question: "Os produtos são de confiança?",
      answer: "A Vitrine Digital verifica os lojistas cadastrados, mas cada loja é responsável por seus produtos e serviços. Recomendamos verificar as avaliações e política da loja antes de comprar."
    }
  ],
  merchants: [
    {
      question: "Como cadastro minha loja na Vitrine Digital?",
      answer: "Acesse 'Para Empresas' no menu, clique em 'Cadastrar Loja' e siga o passo a passo. Você precisará de informações básicas como nome da loja, CNPJ (opcional), endereço e produtos. O cadastro é rápido e você pode começar a vender no mesmo dia."
    },
    {
      question: "Quanto custa usar a plataforma?",
      answer: "Temos planos para todos os tamanhos de negócio, desde o plano gratuito com recursos básicos até planos premium com mais funcionalidades. Acesse a página 'Para Empresas' para ver todos os planos e preços."
    },
    {
      question: "Como recebo os pagamentos das vendas?",
      answer: "Os pagamentos são feitos diretamente entre você e o cliente, através das formas de pagamento que você configurar (PIX, cartão, dinheiro, etc.). A Vitrine Digital não processa pagamentos - você recebe direto do cliente."
    },
    {
      question: "Preciso de conhecimento técnico para usar?",
      answer: "Não! A plataforma foi feita para ser simples. Você consegue cadastrar produtos, gerenciar pedidos e atualizar sua loja sem nenhum conhecimento técnico. Temos tutoriais e suporte para ajudar."
    },
    {
      question: "Como minha loja aparece no marketplace?",
      answer: "Após o cadastro, sua loja fica visível automaticamente para clientes da sua cidade. Você pode melhorar seu posicionamento mantendo seus produtos atualizados, adicionando boas fotos e oferecendo promoções."
    }
  ],
  account: [
    {
      question: "Como recupero minha senha?",
      answer: "Na tela de login, clique em 'Esqueceu sua senha?' e informe seu email. Você receberá um link para criar uma nova senha. Se não receber o email, verifique sua pasta de spam."
    },
    {
      question: "Como excluo minha conta?",
      answer: "Para solicitar a exclusão da sua conta, entre em contato conosco pelo email privacidade@vitrinedigital.com.br. Processaremos sua solicitação conforme a LGPD em até 15 dias úteis."
    },
    {
      question: "Meus dados estão seguros?",
      answer: "Sim! Utilizamos criptografia e seguimos todas as práticas de segurança recomendadas. Seus dados são tratados conforme nossa Política de Privacidade e a LGPD. Nunca vendemos ou compartilhamos seus dados com terceiros."
    },
    {
      question: "Posso ter conta de cliente e de lojista?",
      answer: "Sim! Você pode usar o mesmo email para ter uma conta de cliente (para comprar) e uma conta de lojista (para vender). São acessos separados com funcionalidades diferentes."
    }
  ]
};

export default function HelpCenter() {
  return (
    <>
      <SEOHead
        title="Central de Ajuda - Vitrine Digital"
        description="Encontre respostas para suas dúvidas sobre a Vitrine Digital. FAQ, tutoriais e suporte para clientes e lojistas."
      />

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
          <div className="container max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <img src={vitrineLogo} alt="Vitrine Digital" className="h-8 w-auto" />
            </Link>
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="container max-w-4xl mx-auto px-4 py-8 pb-24 md:pb-8">
          <ScrollArea className="h-full">
            {/* Hero Section */}
            <div className="text-center mb-10">
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                Central de Ajuda
              </h1>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-6">
                Como podemos ajudar você hoje?
              </p>
              
              {/* Search (visual only) */}
              <div className="relative max-w-md mx-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input 
                  placeholder="Buscar ajuda..." 
                  className="pl-10 h-12"
                  disabled
                />
              </div>
            </div>

            {/* Categories */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
              {helpCategories.map((category) => (
                <div 
                  key={category.title}
                  className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className={`w-10 h-10 rounded-lg ${category.color} flex items-center justify-center mb-3`}>
                    <category.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-medium text-sm mb-1">{category.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{category.description}</p>
                </div>
              ))}
            </div>

            {/* FAQ Sections */}
            <div className="space-y-8 mb-12">
              {/* Para Clientes */}
              <section>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-primary" />
                  Perguntas Frequentes - Para Clientes
                </h2>
                <Accordion type="single" collapsible className="w-full">
                  {faqItems.customers.map((item, index) => (
                    <AccordionItem key={index} value={`customer-${index}`}>
                      <AccordionTrigger className="text-left text-sm hover:no-underline">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground text-sm">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>

              {/* Para Lojistas */}
              <section>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Store className="w-5 h-5 text-primary" />
                  Perguntas Frequentes - Para Lojistas
                </h2>
                <Accordion type="single" collapsible className="w-full">
                  {faqItems.merchants.map((item, index) => (
                    <AccordionItem key={index} value={`merchant-${index}`}>
                      <AccordionTrigger className="text-left text-sm hover:no-underline">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground text-sm">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>

              {/* Conta e Segurança */}
              <section>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  Perguntas Frequentes - Conta e Segurança
                </h2>
                <Accordion type="single" collapsible className="w-full">
                  {faqItems.account.map((item, index) => (
                    <AccordionItem key={index} value={`account-${index}`}>
                      <AccordionTrigger className="text-left text-sm hover:no-underline">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground text-sm">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            </div>

            {/* Contact Section */}
            <section className="rounded-lg border bg-card p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Não encontrou o que procura?</h2>
              <p className="text-muted-foreground mb-6">
                Nossa equipe está pronta para ajudar você. Entre em contato:
              </p>
              
              <div className="grid sm:grid-cols-2 gap-4">
                <a 
                  href="https://wa.me/5575992794737?text=Olá! Preciso de ajuda com a Vitrine Digital."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-4 rounded-lg border hover:bg-muted transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">WhatsApp</p>
                    <p className="text-xs text-muted-foreground">(75) 9 9279-4737</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </a>

                <a 
                  href="mailto:contato@vitrinedigital.com.br"
                  className="flex items-center gap-3 p-4 rounded-lg border hover:bg-muted transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <Mail className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">Email</p>
                    <p className="text-xs text-muted-foreground">contato@vitrinedigital.com.br</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </a>
              </div>
            </section>

            {/* Related Links */}
            <div className="border-t pt-6">
              <p className="text-sm text-muted-foreground">
                Veja também:{" "}
                <Link to="/sobre" className="text-primary hover:underline">
                  Sobre Nós
                </Link>
                {" • "}
                <Link to="/termos" className="text-primary hover:underline">
                  Termos de Uso
                </Link>
                {" • "}
                <Link to="/privacidade" className="text-primary hover:underline">
                  Política de Privacidade
                </Link>
                {" • "}
                <Link to="/para-empresas" className="text-primary hover:underline">
                  Para Lojistas
                </Link>
              </p>
            </div>
          </ScrollArea>
        </main>
        
        <BottomNavigation />
      </div>
    </>
  );
}
