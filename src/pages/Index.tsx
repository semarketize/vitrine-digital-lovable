import { Link } from "react-router-dom";
import { Store, ShoppingBag, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEOHead } from "@/components/SEOHead";

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-[hsl(var(--primary))] flex items-center justify-center p-4">
      <SEOHead
        title="Vitrine Digital - Sua Loja Online Completa"
        description="Crie sua loja online em minutos. Gerencie produtos, vendas e clientes em uma plataforma moderna e intuitiva. Comece grátis agora!"
        type="website"
      />
      <div className="max-w-4xl w-full text-center space-y-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-3 mb-6">
            <Store className="w-16 h-16 text-white" />
            <div className="text-left">
              <div className="text-4xl font-bold text-white">Vitrine</div>
              <div className="text-4xl font-bold text-white">Digital</div>
            </div>
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
            Sua Loja Online Completa
          </h1>
          <p className="text-xl text-white/90 max-w-2xl mx-auto">
            Gerencie produtos, vendas e clientes em uma plataforma moderna e intuitiva
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-12">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white">
            <ShoppingBag className="w-12 h-12 mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-2">Catálogo Público</h3>
            <p className="text-white/80">
              Vitrine completa para seus clientes navegarem e comprarem
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white">
            <Store className="w-12 h-12 mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-2">Painel Admin</h3>
            <p className="text-white/80">
              Gerencie produtos, pedidos e configurações facilmente
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white">
            <TrendingUp className="w-12 h-12 mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-2">Analytics</h3>
            <p className="text-white/80">
              Acompanhe vendas e métricas do seu negócio
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mt-12">
          <Link to="/store/loja-modelo">
            <Button size="lg" className="bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-2 text-lg px-8">
              <ShoppingBag className="w-5 h-5" />
              Ver Loja Demo
            </Button>
          </Link>
          <Link to="/admin">
            <Button size="lg" variant="outline" className="bg-white/20 hover:bg-white/30 text-white border-white/40 gap-2 text-lg px-8">
              <Store className="w-5 h-5" />
              Painel Admin
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Index;
