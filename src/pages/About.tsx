import { Link } from "react-router-dom";
import { ArrowLeft, Target, Eye, Heart, Users, Store, MapPin, Sparkles } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SEOHead } from "@/components/SEOHead";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";

export default function About() {
  return (
    <>
      <SEOHead
        title="Sobre Nós - Vitrine Digital"
        description="Conheça a Vitrine Digital: a maior vitrine digital do Brasil, conectando você às melhores lojas e ofertas da sua cidade."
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
            <div className="prose prose-neutral dark:prose-invert max-w-none">
              {/* Hero Section */}
              <div className="text-center mb-12">
                <h1 className="text-3xl md:text-4xl font-bold mb-4">
                  Sobre a Vitrine Digital
                </h1>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                  Conectamos você às melhores lojas e ofertas da sua cidade, 
                  tornando o comércio local mais acessível e digital.
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
                <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                  <Store className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="text-2xl font-bold text-foreground">500+</p>
                  <p className="text-sm text-muted-foreground">Lojas Cadastradas</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                  <MapPin className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="text-2xl font-bold text-foreground">50+</p>
                  <p className="text-sm text-muted-foreground">Cidades Atendidas</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                  <Users className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="text-2xl font-bold text-foreground">10k+</p>
                  <p className="text-sm text-muted-foreground">Usuários Ativos</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="text-2xl font-bold text-foreground">1k+</p>
                  <p className="text-sm text-muted-foreground">Ofertas Diárias</p>
                </div>
              </div>

              {/* Nossa História */}
              <section className="mb-10">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-primary" />
                  Nossa História
                </h2>
                <p className="text-muted-foreground mb-4">
                  A Vitrine Digital nasceu da vontade de democratizar o acesso ao comércio digital 
                  para lojistas de todos os tamanhos. Percebemos que muitos comerciantes locais 
                  tinham dificuldade em alcançar seus clientes online, enquanto consumidores 
                  buscavam opções além das grandes redes.
                </p>
                <p className="text-muted-foreground">
                  Criamos uma plataforma que une o melhor dos dois mundos: a praticidade do 
                  digital com a confiança e proximidade do comércio local. Hoje, somos a maior 
                  vitrine digital do Brasil, presente em dezenas de cidades e ajudando milhares 
                  de lojistas a crescerem seus negócios.
                </p>
              </section>

              {/* Missão, Visão e Valores */}
              <div className="grid md:grid-cols-3 gap-6 mb-10">
                <div className="p-6 rounded-lg bg-card border">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Target className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Nossa Missão</h3>
                  <p className="text-sm text-muted-foreground">
                    Conectar consumidores às melhores lojas e ofertas locais, 
                    promovendo o crescimento do comércio em cada cidade.
                  </p>
                </div>

                <div className="p-6 rounded-lg bg-card border">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Eye className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Nossa Visão</h3>
                  <p className="text-sm text-muted-foreground">
                    Ser a principal plataforma de descoberta de lojas e ofertas 
                    do Brasil, presente em todas as cidades do país.
                  </p>
                </div>

                <div className="p-6 rounded-lg bg-card border">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Heart className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Nossos Valores</h3>
                  <p className="text-sm text-muted-foreground">
                    Transparência, inovação, valorização do comércio local 
                    e compromisso com a experiência do usuário.
                  </p>
                </div>
              </div>

              {/* O que oferecemos */}
              <section className="mb-10">
                <h2 className="text-xl font-semibold mb-4">O que oferecemos</h2>
                
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-muted/50">
                    <h3 className="font-medium mb-2">Para Consumidores</h3>
                    <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                      <li>Descubra lojas incríveis na sua cidade</li>
                      <li>Acesse ofertas e promoções exclusivas</li>
                      <li>Use cupons de desconto verificados</li>
                      <li>Compare preços e produtos facilmente</li>
                      <li>Compre direto pelo WhatsApp ou loja online</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-muted/50">
                    <h3 className="font-medium mb-2">Para Lojistas</h3>
                    <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                      <li>Crie sua loja online em minutos</li>
                      <li>Apareça para milhares de clientes da sua região</li>
                      <li>Gerencie produtos, pedidos e cupons</li>
                      <li>Receba pedidos pelo WhatsApp</li>
                      <li>Acompanhe relatórios de vendas</li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* CTA */}
              <section className="text-center py-8 px-6 rounded-lg bg-primary/5 border border-primary/10 mb-8">
                <h2 className="text-xl font-semibold mb-2">Faça parte da Vitrine Digital</h2>
                <p className="text-muted-foreground mb-4">
                  Seja um lojista ou consumidor, estamos aqui para ajudar você.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link 
                    to="/para-empresas" 
                    className="inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                  >
                    Cadastrar minha loja
                  </Link>
                  <Link 
                    to="/" 
                    className="inline-flex items-center px-4 py-2 rounded-lg border bg-background hover:bg-muted transition-colors"
                  >
                    Explorar lojas
                  </Link>
                </div>
              </section>

              {/* Contato */}
              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">Contato</h2>
                <p className="text-muted-foreground mb-4">
                  Tem dúvidas ou sugestões? Entre em contato conosco:
                </p>
                <p className="text-muted-foreground">
                  <strong>Email:</strong> contato@vitrinedigital.com.br<br />
                  <strong>WhatsApp:</strong> (75) 9 9279-4737
                </p>
              </section>

              <div className="border-t pt-6 mt-8">
                <p className="text-sm text-muted-foreground">
                  Veja também:{" "}
                  <Link to="/termos" className="text-primary hover:underline">
                    Termos de Uso
                  </Link>
                  {" • "}
                  <Link to="/privacidade" className="text-primary hover:underline">
                    Política de Privacidade
                  </Link>
                  {" • "}
                  <Link to="/ajuda" className="text-primary hover:underline">
                    Central de Ajuda
                  </Link>
                </p>
              </div>
            </div>
          </ScrollArea>
        </main>
        
        <BottomNavigation />
      </div>
    </>
  );
}
