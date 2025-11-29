import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { Package, BarChart3, ShoppingBag, ArrowRight } from "lucide-react";
import logoImage from "@/assets/vitrine-digital-logo.png";

export default function ForMerchants() {
  return (
    <>
      <SEOHead 
        title="Para Lojistas - Vitrine Digital" 
        description="Crie sua loja online completa e faça parte do marketplace local"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
        <div className="container px-4 py-16 mx-auto">
          <div className="flex flex-col items-center text-center space-y-8 max-w-4xl mx-auto">
            <img 
              src={logoImage}
              alt="Vitrine Digital" 
              className="h-16 w-auto"
            />
            
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Sua Loja Online Completa
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl">
              Faça parte do maior marketplace local e alcance mais clientes na sua cidade
            </p>

            <div className="flex flex-wrap gap-4 justify-center pt-4">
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
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mt-20 max-w-5xl mx-auto">
            <div className="flex flex-col items-center text-center space-y-4 p-6 rounded-lg border bg-card">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <ShoppingBag className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">Catálogo Público</h3>
              <p className="text-muted-foreground">
                Vitrine online com seus produtos, categorias e detalhes completos
              </p>
            </div>

            <div className="flex flex-col items-center text-center space-y-4 p-6 rounded-lg border bg-card">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Package className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">Painel Admin</h3>
              <p className="text-muted-foreground">
                Gerencie produtos, pedidos, cupons e muito mais
              </p>
            </div>

            <div className="flex flex-col items-center text-center space-y-4 p-6 rounded-lg border bg-card">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">Analytics</h3>
              <p className="text-muted-foreground">
                Acompanhe vendas, produtos mais vendidos e performance
              </p>
            </div>
          </div>

          <div className="text-center mt-16">
            <p className="text-sm text-muted-foreground">
              Já tem uma conta?{" "}
              <Link to="/para-empresas/auth" className="text-primary hover:underline">
                Fazer login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
