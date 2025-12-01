import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { 
  ShoppingBag, BarChart3, Package, ArrowRight, 
  Smartphone, MapPin, Tag, MessageCircle, 
  UserPlus, MessageSquare, Check, Play
} from "lucide-react";
import logoImage from "@/assets/vitrine-digital-logo.png";
import marketplaceIllustration from "@/assets/marketplace-illustration.png";
import pricingBgPattern from "@/assets/pricing-bg-pattern.png";
import heroBgPattern from "@/assets/hero-bg-pattern.png";
import { motion, useScroll, useTransform } from "framer-motion";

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

const stats = [
  { number: "5000+", label: "Milhares de pessoas alcançadas todos os dias" },
  { number: "200+", label: "Centenas de negócios locais já cadastrados" },
  { number: "50+", label: "Presentes em diversas cidades do Brasil" },
  { number: "1000+", label: "Pedidos gerados diariamente pelo WhatsApp" }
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
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 150]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0]);

  return (
    <>
      <SEOHead 
        title="Para Lojistas - Vitrine Digital" 
        description="Crie sua vitrine digital e coloque o seu negócio na rua mais movimentada do mundo. 100% livre de taxas."
      />
      
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between px-4">
            <Link to="/">
              <img 
                src={logoImage}
                alt="Vitrine Digital" 
                className="h-10 w-auto"
              />
            </Link>
            <div className="flex gap-3">
              <Link to="/para-empresas/auth">
                <Button variant="ghost" size="sm">
                  Entrar
                </Button>
              </Link>
              <Link to="/para-empresas/auth?tab=signup">
                <Button size="sm">
                  Cadastrar
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 md:py-32">
          {/* Animated Background */}
          <motion.div 
            className="absolute inset-0 z-0"
            style={{ y: heroY }}
          >
            <img 
              src={heroBgPattern} 
              alt="" 
              className="w-full h-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/5" />
          </motion.div>

          {/* Floating Elements */}
          <motion.div
            className="absolute top-20 left-10 w-20 h-20 rounded-full bg-primary/10 blur-2xl"
            animate={{
              y: [0, 30, 0],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <motion.div
            className="absolute bottom-20 right-10 w-32 h-32 rounded-full bg-secondary/10 blur-2xl"
            animate={{
              y: [0, -30, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />

          <motion.div 
            className="container px-4 mx-auto relative z-10"
            style={{ opacity: heroOpacity }}
          >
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
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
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
                className="flex flex-wrap gap-4 justify-center pt-4"
              >
                <Link to="/para-empresas/auth">
                  <Button size="lg" variant="outline" className="gap-2">
                    Entrar
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/para-empresas/auth?tab=signup">
                  <Button size="lg" className="gap-2">
                    Cadastrar Minha Loja
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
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
          </motion.div>
        </section>

        {/* Video Section */}
        <section className="py-20 bg-muted/30">
          <div className="container px-4 mx-auto">
            <div className="max-w-4xl mx-auto text-center space-y-8">
              <h2 className="text-3xl md:text-4xl font-bold">Veja como funciona</h2>
              <div className="relative aspect-video rounded-lg overflow-hidden shadow-2xl bg-card border">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center space-y-4">
                    <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                      <Play className="h-10 w-10 text-primary" />
                    </div>
                    <p className="text-muted-foreground">Vídeo de demonstração em breve</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-20">
          <div className="container px-4 mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ 
                    duration: 0.6, 
                    delay: index * 0.15,
                    ease: [0.25, 0.46, 0.45, 0.94]
                  }}
                  whileHover={{ 
                    y: -10, 
                    scale: 1.05,
                    transition: { duration: 0.3 }
                  }}
                >
                  <Card className="text-center">
                    <CardHeader>
                      <CardTitle className="text-4xl font-bold text-primary">{stat.number}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Alcance Mais Clientes */}
        <section className="relative py-20 bg-muted/30 overflow-hidden">
          {/* Parallax Background Elements */}
          <motion.div
            className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl"
            style={{
              y: useTransform(scrollY, [0, 2000], [0, -200])
            }}
          />
          
          <div className="container px-4 mx-auto relative z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="space-y-6"
              >
                <h2 className="text-3xl md:text-4xl font-bold">
                  Seu negócio precisa ser visto para vender, e aqui ele aparece para quem realmente compra.
                </h2>
                <p className="text-lg text-muted-foreground">
                  A Vitrine Digital funciona como um shopping online da sua cidade: pessoas entram, 
                  buscam produtos ou serviços, encontram o seu negócio e você vende sem pagar taxas.
                </p>
                <Link to="/para-empresas/auth?tab=signup">
                  <Button size="lg" className="gap-2">
                    Quero aparecer no marketplace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
                whileHover={{ scale: 1.05 }}
                className="relative group"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-lg blur-xl group-hover:blur-2xl transition-all duration-300" />
                <img 
                  src={marketplaceIllustration} 
                  alt="Marketplace local illustration" 
                  className="relative rounded-lg shadow-2xl border"
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20">
          <div className="container px-4 mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Vantagens de ser parceiro</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Ferramentas completas para você gerenciar e expandir seu negócio
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ 
                    duration: 0.6, 
                    delay: index * 0.1,
                    ease: [0.25, 0.46, 0.45, 0.94]
                  }}
                  whileHover={{ 
                    y: -10,
                    transition: { duration: 0.3 }
                  }}
                >
                  <Card className="h-full hover:shadow-xl transition-shadow duration-300 group">
                    <CardHeader>
                      <motion.div 
                        className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300"
                        whileHover={{ rotate: 360 }}
                        transition={{ duration: 0.6 }}
                      >
                        <benefit.icon className="h-6 w-6 text-primary" />
                      </motion.div>
                      <CardTitle>{benefit.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription>{benefit.description}</CardDescription>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Como Funciona */}
        <section className="py-20 bg-muted/30">
          <div className="container px-4 mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Como funciona</h2>
              <p className="text-lg text-muted-foreground">
                3 passos simples para começar a vender online
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ 
                    duration: 0.6, 
                    delay: index * 0.2,
                    ease: [0.25, 0.46, 0.45, 0.94]
                  }}
                  className="relative"
                >
                  {index < steps.length - 1 && (
                    <div className="hidden md:block absolute top-12 left-[60%] w-[80%] h-0.5 bg-border" />
                  )}
                  <div className="text-center space-y-4">
                    <motion.div 
                      className="relative inline-flex"
                      whileHover={{ scale: 1.1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="w-20 h-20 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold shadow-lg">
                        {step.number}
                      </div>
                    </motion.div>
                    <motion.div 
                      className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center"
                      whileHover={{ rotate: 360, scale: 1.2 }}
                      transition={{ duration: 0.6 }}
                    >
                      <step.icon className="h-6 w-6 text-primary" />
                    </motion.div>
                    <h3 className="text-xl font-semibold">{step.title}</h3>
                    <p className="text-muted-foreground">{step.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-20">
          <div className="container px-4 mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">O que nossos parceiros dizem</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ 
                    duration: 0.6, 
                    delay: index * 0.15,
                    ease: [0.25, 0.46, 0.45, 0.94]
                  }}
                  whileHover={{ 
                    y: -10,
                    transition: { duration: 0.3 }
                  }}
                >
                  <Card className="h-full hover:shadow-xl transition-shadow duration-300">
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
        <section className="relative py-20 bg-muted/30 overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-20">
            <img 
              src={pricingBgPattern} 
              alt="" 
              className="w-full h-full object-cover"
            />
          </div>
          
          <div className="container px-4 mx-auto relative z-10">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Planos e Preços</h2>
              <p className="text-lg text-muted-foreground">
                Escolha o plano ideal para o seu negócio
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Plano Essencial */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
                whileHover={{ 
                  y: -10,
                  transition: { duration: 0.3 }
                }}
              >
                <Card className="h-full hover:shadow-2xl transition-all duration-300">
                  <CardHeader>
                    <CardTitle className="text-2xl">Plano Essencial</CardTitle>
                    <div className="text-4xl font-bold mt-4">
                      R$ 19,90<span className="text-lg font-normal text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-3">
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
                    <Link to="/para-empresas/auth?tab=signup" className="block">
                      <Button variant="outline" size="lg" className="w-full">
                        Começar com este plano
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Plano Profissional */}
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
                whileHover={{ 
                  y: -10, 
                  scale: 1.02,
                  transition: { duration: 0.3 }
                }}
              >
                <Card className="h-full border-primary relative overflow-hidden hover:shadow-2xl transition-all duration-300">
                  <div className="absolute top-4 right-4 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full animate-pulse">
                    Recomendado
                  </div>
                  <CardHeader>
                    <CardTitle className="text-2xl">Plano Profissional</CardTitle>
                    <div className="text-4xl font-bold mt-4">
                      R$ 29,90<span className="text-lg font-normal text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-3">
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
                    <Link to="/para-empresas/auth?tab=signup" className="block">
                      <Button size="lg" className="w-full">
                        Quero vender mais
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20">
          <div className="container px-4 mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl md:text-4xl font-bold">Perguntas Frequentes</h2>
            </div>
            <div className="max-w-3xl mx-auto">
              <Accordion type="single" collapsible className="w-full">
                {faqItems.map((item, index) => (
                  <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="text-left">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent>
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative py-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-secondary" />
          
          {/* Animated Background Elements */}
          <motion.div
            className="absolute inset-0 opacity-10"
            animate={{
              backgroundPosition: ["0% 0%", "100% 100%"],
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              repeatType: "reverse"
            }}
          >
            <div className="absolute top-0 left-1/4 w-72 h-72 bg-white rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-white rounded-full blur-3xl" />
          </motion.div>
          
          <div className="container px-4 mx-auto relative z-10">
            <motion.div 
              className="text-center space-y-8 max-w-3xl mx-auto"
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <h2 className="text-3xl md:text-5xl font-bold text-primary-foreground">
                Pronto para ter seu negócio no shopping digital da sua cidade?
              </h2>
              <Link to="/para-empresas/auth?tab=signup">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button size="lg" variant="secondary" className="gap-2 text-lg px-8 py-6 shadow-xl">
                    Criar Minha Loja Agora
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </motion.div>
              </Link>
            </motion.div>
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
                <h3 className="font-semibold mb-4">Links Úteis</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><Link to="/" className="hover:text-primary">Início</Link></li>
                  <li><Link to="/para-empresas" className="hover:text-primary">Para Lojistas</Link></li>
                  <li><Link to="/para-empresas/auth" className="hover:text-primary">Login</Link></li>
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
                  <li>contato@vitrinedigital.com</li>
                  <li>(00) 0000-0000</li>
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
