import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { 
  ShoppingBag, BarChart3, Package, ArrowRight, 
  Smartphone, MapPin, Tag, MessageCircle, 
  UserPlus, MessageSquare, Check, ArrowUp, MessageCircleMore,
  Star, TrendingUp, Percent, Banknote, Users
} from "lucide-react";
import logoImage from "@/assets/vitrine-digital-logo.png";
import vitrineIcon from "@/assets/icone-vitrine-digital.webp";
import { motion, useScroll } from "framer-motion";
import { useState, useEffect } from "react";

const businessTypes = [
  "Restaurantes",
  "Barbearias", 
  "Lojas de Roupa",
  "Papelarias",
  "Negócios Varejistas",
  "Salão de Beleza",
  "Prestadores de Serviços",
  "Profissionais Autônomos",
  "Cafeterias",
  "Pet Shops",
  "Farmácias",
  "Academias"
];


const benefits = [
  {
    icon: ShoppingBag,
    title: "Vitrine Online Completa",
    description: "Seu catálogo digital pronto para ser divulgado em qualquer rede social."
  },
  {
    icon: Smartphone,
    title: "Gestão Simplificada",
    description: "Painel intuitivo pelo celular ou computador. Sem frescura. Sem burocracia."
  },
  {
    icon: MapPin,
    title: "Marketplace Local",
    description: "Apareça para clientes da sua cidade, exatamente quando eles estão procurando."
  },
  {
    icon: BarChart3,
    title: "Relatórios e Métricas",
    description: "Saiba o que vende, quem compra e quando comprarão de novo."
  },
  {
    icon: Tag,
    title: "Cupons e Promoções",
    description: "Ferramentas de marketing integradas para atrair novos clientes."
  },
  {
    icon: MessageCircle,
    title: "Integração com WhatsApp",
    description: "O pedido chega direto no seu WhatsApp. Simples, rápido, humano e SEM TAXAS."
  }
];

const steps = [
  {
    icon: UserPlus,
    number: "1",
    title: "Crie sua conta em segundos",
    description: "Basta informar seus dados e confirmar seu cadastro."
  },
  {
    icon: Package,
    number: "2",
    title: "Monte sua vitrine",
    description: "Adicione produtos, serviços, fotos e preços. Você não precisa ter conhecimento técnico."
  },
  {
    icon: MessageSquare,
    number: "3",
    title: "Comece a receber pedidos",
    description: "Seu negócio aparece no marketplace da cidade e os pedidos chegam direto no seu WhatsApp."
  }
];

const testimonials = [
  {
    quote: "Depois que entrei na Vitrine Digital, meu serviço começou a aparecer para muita gente que nem sabia que eu existia.",
    author: "Carlos M.",
    role: "Pedreiro"
  },
  {
    quote: "A plataforma fez meu pequeno comércio parecer grande. Finalmente virei referência na cidade.",
    author: "Juliana",
    role: "Loja de Roupas"
  },
  {
    quote: "O marketplace me trouxe novos clientes e a loja própria facilita divulgar no Instagram.",
    author: "Renata",
    role: "Confeiteira"
  }
];

const faqItems = [
  {
    question: "Quanto custa usar a Vitrine Digital?",
    answer: "Os planos começam em R$ 19,90/mês, sem taxas ocultas."
  },
  {
    question: "Do que preciso para me cadastrar?",
    answer: "Somente nome, e-mail, telefone e os dados do seu negócio."
  },
  {
    question: "Como recebo os pagamentos?",
    answer: "Todo pedido chega direto no seu WhatsApp, onde você finaliza e recebe como preferir."
  },
  {
    question: "Posso personalizar minha loja?",
    answer: "Sim. Você pode alterar fotos, produtos, serviços, horários e promoções."
  },
  {
    question: "Preciso saber tecnologia?",
    answer: "Não. A plataforma é simples e intuitiva."
  },
  {
    question: "O marketplace mostra minha loja para pessoas da minha cidade?",
    answer: "Sim. Ele prioriza buscas locais, aumentando suas chances de venda."
  }
];

export default function ForMerchants() {
  const { scrollYProgress } = useScroll();
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showStickyCTA, setShowStickyCTA] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setShowBackToTop(scrollY > 500);
      
      // Show sticky CTA after hero, hide when plans section is visible
      const heroHeight = 700;
      const plansSection = document.getElementById("planos");
      const plansSectionTop = plansSection?.offsetTop || 0;
      setShowStickyCTA(scrollY > heroHeight && scrollY < plansSectionTop - 200);

      // Update active section for navigation
      const sections = ["vantagens", "como-funciona", "planos", "faq"];
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 100 && rect.bottom >= 100) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const elementPosition = element.offsetTop - offset;
      window.scrollTo({ top: elementPosition, behavior: "smooth" });
    }
  };

  return (
    <>
      <SEOHead 
        title="Para Lojistas - Vitrine Digital" 
        description="Crie sua vitrine digital e coloque o seu negócio na rua mais movimentada do mundo. 100% livre de taxas."
      />
      
      <div className="min-h-screen bg-background">
        {/* Scroll Progress Indicator */}
        <motion.div
          className="fixed top-0 left-0 right-0 h-1 bg-primary z-[60] origin-left"
          style={{ scaleX: scrollYProgress }}
        />

        {/* Header with Anchor Navigation */}
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between px-4">
            <Link to="/">
              <img 
                src={logoImage}
                alt="Vitrine Digital" 
                className="h-10 w-auto"
              />
            </Link>
            
            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
              <button
                onClick={() => scrollToSection("vantagens")}
                className={`hover:text-primary transition-colors ${activeSection === "vantagens" ? "text-primary" : "text-muted-foreground"}`}
              >
                Vantagens
              </button>
              <button
                onClick={() => scrollToSection("como-funciona")}
                className={`hover:text-primary transition-colors ${activeSection === "como-funciona" ? "text-primary" : "text-muted-foreground"}`}
              >
                Como Funciona
              </button>
              <button
                onClick={() => scrollToSection("planos")}
                className={`hover:text-primary transition-colors ${activeSection === "planos" ? "text-primary" : "text-muted-foreground"}`}
              >
                Preços
              </button>
              <button
                onClick={() => scrollToSection("faq")}
                className={`hover:text-primary transition-colors ${activeSection === "faq" ? "text-primary" : "text-muted-foreground"}`}
              >
                FAQ
              </button>
            </nav>

            <div className="flex gap-3">
              <Link to="/para-empresas/auth">
                <Button variant="ghost">
                  Entrar
                </Button>
              </Link>
              <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer">
                <Button className="gap-2">
                  <MessageCircle className="h-4 w-4" />
                  Cadastrar
                </Button>
              </a>
            </div>
          </div>
        </header>

        {/* Sticky Floating CTA */}
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: showStickyCTA ? 0 : 100, opacity: showStickyCTA ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 hidden md:block"
        >
          <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer">
            <Button size="lg" className="gap-2 shadow-2xl hover:scale-105 transition-transform">
              <MessageCircle className="h-5 w-5" />
              Cadastrar Minha Loja
            </Button>
          </a>
        </motion.div>

        {/* Mobile Sticky CTA */}
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: showStickyCTA ? 0 : 100 }}
          transition={{ duration: 0.3 }}
          className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background border-t p-4 shadow-lg"
        >
          <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer">
            <Button size="lg" className="w-full gap-2">
              <MessageCircle className="h-5 w-5" />
              Cadastrar Minha Loja
            </Button>
          </a>
        </motion.div>

        {/* Back to Top Button */}
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: showBackToTop ? 1 : 0, opacity: showBackToTop ? 1 : 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className={`fixed ${showStickyCTA ? 'bottom-24 md:bottom-6' : 'bottom-6'} right-6 z-40 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 transition-transform flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`}
          aria-label="Voltar ao topo"
        >
          <ArrowUp className="h-5 w-5" />
        </motion.button>

        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-primary/10 py-24 md:py-32">
          <div className="container px-4 mx-auto">
            <div className="flex flex-col items-center text-center space-y-8 max-w-4xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-block"
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-semibold">
                  <span>100% LIVRE DE TAXAS</span>
                </div>
              </motion.div>
              
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-4xl md:text-6xl font-bold tracking-tight"
              >
                Crie sua vitrine digital e coloque o seu negócio na{" "}
                <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                  rua mais movimentada do mundo
                </span>
              </motion.h1>
              
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-xl text-muted-foreground max-w-3xl"
              >
                Conecte o seu negócio a centenas de clientes da sua região e tenha mais visibilidade, 
                autoridade e pedidos chegando direto no seu WhatsApp todos os dias
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex flex-wrap gap-4 justify-center pt-6"
              >
                <Link to="/para-empresas/auth">
                  <Button size="lg" variant="outline" className="gap-2">
                    Entrar
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer">
                  <Button size="lg" className="gap-2">
                    <MessageCircle className="h-5 w-5" />
                    Cadastrar Minha Loja
                  </Button>
                </a>
              </motion.div>

              {/* Business Types Carousel */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="w-full overflow-hidden mt-12"
              >
                <div className="flex gap-4 animate-scroll whitespace-nowrap">
                  {[...businessTypes, ...businessTypes].map((business, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-4 py-2 bg-card border rounded-full text-sm font-medium"
                    >
                      {business}
                    </span>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Video Demo Section */}
        <section className="py-24 bg-muted/30">
          <div className="container px-4 mx-auto">
            <div className="max-w-4xl mx-auto space-y-12">
              <div className="text-center space-y-6">
                <h2 className="text-3xl md:text-4xl font-bold">Veja como funciona</h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                  Assista ao vídeo e descubra como é fácil criar sua loja e começar a vender.
                </p>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="relative aspect-video rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-br from-primary/20 to-primary/5 border"
              >
                {/* Video Placeholder - Replace with actual video embed */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-primary/90 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform shadow-xl">
                    <svg 
                      className="w-8 h-8 text-primary-foreground ml-1" 
                      fill="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                  <p className="text-muted-foreground font-medium">Clique para assistir ao vídeo</p>
                </div>
                
                {/* Decorative elements */}
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-yellow-400" />
                  <div className="w-3 h-3 rounded-full bg-green-400" />
                </div>
                
                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
              </motion.div>
              
              <div className="flex flex-wrap justify-center gap-8 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  <span>Sem conhecimento técnico</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  <span>Configuração em minutos</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  <span>Suporte incluso</span>
                </div>
              </div>
            </div>
          </div>
        </section>


        {/* Alcance Mais Clientes */}
        <section className="py-24 bg-muted/30">
          <div className="container px-4 mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="space-y-8"
              >
                <h2 className="text-3xl md:text-4xl font-bold">
                  Seu negócio precisa ser visto para vender, e aqui ele aparece para quem realmente compra.
                </h2>
                <p className="text-lg text-muted-foreground">
                  A Vitrine Digital funciona como um shopping online da sua cidade: pessoas entram, 
                  buscam produtos ou serviços, encontram o seu negócio e você vende sem pagar taxas.
                </p>
                <div className="pt-6">
                  <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer">
                    <Button size="lg" className="gap-2">
                      <MessageCircle className="h-5 w-5" />
                      Quero aparecer no marketplace
                    </Button>
                  </a>
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="relative flex items-center justify-center py-12"
              >
                {/* Container principal com padding para os cards */}
                <div className="relative w-72 h-72 md:w-80 md:h-80">
                  {/* Círculos decorativos */}
                  <div className="absolute inset-0 rounded-full border-2 border-dashed border-primary/10" />
                  <div className="absolute inset-6 rounded-full border-2 border-dashed border-primary/15" />
                  <div className="absolute inset-12 rounded-full border-2 border-dashed border-primary/20" />
                  
                  {/* Ícone central com pulse */}
                  <motion.div 
                    className="absolute inset-0 flex items-center justify-center"
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                  >
                    <div className="rounded-full shadow-xl overflow-hidden ring-4 ring-primary/20">
                      <img 
                        src={vitrineIcon} 
                        alt="Vitrine Digital" 
                        className="h-28 w-28 md:h-36 md:w-36 object-cover"
                      />
                    </div>
                  </motion.div>

                  {/* Cards em grid ao redor - posicionamento orgânico */}
                  {/* Venda no WhatsApp - Superior Direito */}
                  <motion.div
                    className="absolute -top-4 right-0 translate-x-[50%]"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
                  >
                    <div className="bg-card rounded-xl shadow-lg px-4 py-2.5 flex items-center gap-2 border">
                      <Banknote className="h-4 w-4 text-primary flex-shrink-0" />
                      <span className="text-sm font-medium whitespace-nowrap">Venda no WhatsApp</span>
                    </div>
                  </motion.div>

                  {/* Alcance mais Clientes - Esquerda (fora do círculo) */}
                  <motion.div
                    className="absolute bottom-[22%] -left-6 -translate-x-full"
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 3.1, ease: "easeInOut", delay: 0.4 }}
                  >
                    <div className="bg-card rounded-xl shadow-lg px-4 py-2.5 flex items-center gap-2 border">
                      <Users className="h-4 w-4 text-primary flex-shrink-0" />
                      <span className="text-sm font-medium whitespace-nowrap">Alcance mais Clientes</span>
                    </div>
                  </motion.div>

                  {/* Gestão do Negócio - Inferior Direito */}
                  <motion.div
                    className="absolute -bottom-6 right-0 translate-x-[30%]"
                    animate={{ y: [0, -7, 0] }}
                    transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut", delay: 0.8 }}
                  >
                    <div className="bg-card rounded-xl shadow-lg px-4 py-2.5 flex items-center gap-2 border">
                      <TrendingUp className="h-4 w-4 text-primary flex-shrink-0" />
                      <span className="text-sm font-medium whitespace-nowrap">Gestão do Negócio</span>
                    </div>
                  </motion.div>

                  {/* Sem Taxas - Esquerda Superior (um pouco abaixo do topo) */}
                  <motion.div
                    className="absolute top-[15%] left-0 -translate-x-[35%]"
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut", delay: 1.2 }}
                  >
                    <div className="bg-card rounded-xl shadow-lg px-4 py-2.5 flex items-center gap-2 border">
                      <Percent className="h-4 w-4 text-primary flex-shrink-0" />
                      <span className="text-sm font-medium whitespace-nowrap">Sem Taxas</span>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section id="vantagens" className="py-24 scroll-mt-20">
          <div className="container px-4 mx-auto">
            <div className="text-center space-y-6 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Vantagens de ser parceiro</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Ferramentas completas para você gerenciar e expandir seu negócio
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg hover:scale-[1.02] transition-all duration-300 group cursor-pointer">
                    <CardHeader>
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                        <benefit.icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="flex items-center justify-between">
                        {benefit.title}
                        <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription className="text-base">{benefit.description}</CardDescription>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Como Funciona */}
        <section id="como-funciona" className="py-24 bg-muted/30 scroll-mt-20">
          <div className="container px-4 mx-auto">
            <div className="text-center space-y-6 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Como funciona</h2>
              <p className="text-lg text-muted-foreground">
                3 passos simples para começar a vender online
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-12 max-w-5xl mx-auto">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="relative"
                >
                  {index < steps.length - 1 && (
                    <div className="hidden md:block absolute top-12 left-[60%] w-[80%] h-[2px] bg-primary/30" />
                  )}
                  <div className="text-center space-y-6">
                    <div className="relative inline-flex">
                      <div className="w-20 h-20 rounded-full bg-primary text-primary-foreground flex flex-col items-center justify-center shadow-lg">
                        <step.icon className="h-8 w-8 mb-1" />
                        <span className="text-xs font-bold">Passo {step.number}</span>
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold">{step.title}</h3>
                    <p className="text-muted-foreground">{step.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-24">
          <div className="container px-4 mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">O que nossos parceiros dizem</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="h-full">
                    <CardHeader>
                      <div className="text-4xl text-primary mb-2">"</div>
                      <CardDescription className="text-base italic">
                        {testimonial.quote}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="font-semibold">{testimonial.author}</div>
                      <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Plans and Pricing */}
        <section id="planos" className="py-24 bg-muted/30 scroll-mt-20">
          <div className="container px-4 mx-auto">
            <div className="text-center space-y-6 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Planos e Preços</h2>
              <p className="text-lg text-muted-foreground">
                Escolha o plano ideal para o seu negócio
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Plano Essencial */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
              >
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="text-2xl">Plano Essencial</CardTitle>
                    <div className="text-4xl font-bold mt-6">
                      R$ 19,90<span className="text-lg font-normal text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Loja própria</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Catálogo digital</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Recebimento por WhatsApp</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Presença no marketplace</span>
                      </div>
                    </div>
                    <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse no Plano Essencial da Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer" className="block">
                      <Button variant="outline" size="lg" className="w-full gap-2 hover:scale-105 transition-transform">
                        <MessageCircle className="h-5 w-5" />
                        Cadastrar Minha Loja
                      </Button>
                    </a>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Plano Profissional */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <Card className="h-full border-primary relative overflow-hidden">
                  <div className="absolute top-4 right-4 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
                    Recomendado
                  </div>
                  <CardHeader>
                    <CardTitle className="text-2xl">Plano Profissional</CardTitle>
                    <div className="text-4xl font-bold mt-6">
                      R$ 29,90<span className="text-lg font-normal text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Tudo do Essencial</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Loja em destaque no marketplace</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Relatórios avançados</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Cupons e promoções</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>Suporte prioritário</span>
                      </div>
                    </div>
                    <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse no Plano Profissional da Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer" className="block">
                      <Button size="lg" className="w-full gap-2 hover:scale-105 transition-transform">
                        <MessageCircle className="h-5 w-5" />
                        Cadastrar Minha Loja
                      </Button>
                    </a>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-24 scroll-mt-20">
          <div className="container px-4 mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Perguntas Frequentes</h2>
            </div>
            <div className="max-w-3xl mx-auto space-y-8">
              <Accordion type="single" collapsible className="w-full">
                {faqItems.map((item, index) => (
                  <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="text-left text-base font-semibold hover:text-primary">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-base text-muted-foreground">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>

              {/* Still Have Questions */}
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-6">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <MessageCircleMore className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">Ainda tem dúvidas?</h3>
                        <p className="text-sm text-muted-foreground">Entre em contato pelo WhatsApp ou e-mail</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <a href="mailto:contato@vitrinedigital.com">
                        <Button variant="outline" size="lg" className="gap-2">
                          Enviar E-mail
                        </Button>
                      </a>
                      <a href="https://wa.me/5575992794737" target="_blank" rel="noopener noreferrer">
                        <Button size="lg" className="gap-2">
                          <MessageCircle className="h-5 w-5" />
                          WhatsApp
                        </Button>
                      </a>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative py-24 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-secondary" />
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-1/4 w-72 h-72 bg-white rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-white rounded-full blur-3xl" />
          </div>
          <div className="container px-4 mx-auto relative z-10">
            <div className="text-center space-y-16 max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-5xl font-bold text-primary-foreground">
                Pronto para ter seu negócio no shopping digital da sua cidade?
              </h2>
              <div>
                <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer">
                  <Button size="xl" variant="secondary" className="gap-2 text-lg hover:scale-105 transition-transform">
                    <MessageCircle className="h-5 w-5" />
                    Cadastrar Minha Loja
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t bg-muted/30 py-12">
          <div className="container px-4 mx-auto">
            <div className="grid md:grid-cols-4 gap-8 mb-8">
              <div className="space-y-4">
                <img 
                  src={logoImage}
                  alt="Vitrine Digital" 
                  className="h-10 w-auto"
                />
                <p className="text-sm text-muted-foreground">
                  A plataforma completa para lojistas venderem online
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-4">Links Rápidos</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><Link to="/" className="hover:text-primary transition-colors">Início</Link></li>
                  <li><button onClick={() => scrollToSection("vantagens")} className="hover:text-primary transition-colors">Vantagens</button></li>
                  <li><button onClick={() => scrollToSection("como-funciona")} className="hover:text-primary transition-colors">Como Funciona</button></li>
                  <li><button onClick={() => scrollToSection("planos")} className="hover:text-primary transition-colors">Preços</button></li>
                  <li><Link to="/para-empresas/auth" className="hover:text-primary transition-colors">Login</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-4">Legal</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><a href="#" className="hover:text-primary">Termos de Uso</a></li>
                  <li><a href="#" className="hover:text-primary">Política de Privacidade</a></li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-4">Contato</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>
                    <a href="mailto:contato@vitrinedigital.com" className="hover:text-primary transition-colors">
                      contato@vitrinedigital.com
                    </a>
                  </li>
                  <li>
                    <a href="https://wa.me/5575992794737" className="hover:text-primary transition-colors">
                      (75) 9 9279-4737
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="pt-8 border-t text-center text-sm text-muted-foreground">
              <p>&copy; 2025 Vitrine Digital. Todos os direitos reservados.</p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
