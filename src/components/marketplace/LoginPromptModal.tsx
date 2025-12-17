import { useNavigate, useLocation } from "react-router-dom";
import { Gift, Star, Heart, ShoppingBag, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";

export const LoginPromptModal = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showLoginModal, closeLoginModal } = useMarketplaceAuth();

  const handleCreateAccount = () => {
    closeLoginModal();
    navigate(`/cliente/auth?tab=signup&redirect=${encodeURIComponent(location.pathname)}`);
  };

  const handleLogin = () => {
    closeLoginModal();
    navigate(`/cliente/auth?tab=login&redirect=${encodeURIComponent(location.pathname)}`);
  };

  return (
    <Dialog open={showLoginModal} onOpenChange={(open) => !open && closeLoginModal()}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden">
        {/* Header com gradiente */}
        <div className="bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground">
          <DialogHeader>
            <div className="flex justify-center mb-4">
              <div className="bg-white/20 backdrop-blur-sm p-4 rounded-full">
                <Gift className="h-10 w-10 text-white" />
              </div>
            </div>
            <DialogTitle className="text-center text-2xl font-bold text-white">
              Desbloqueie benefícios exclusivos!
            </DialogTitle>
          </DialogHeader>
          <p className="text-center text-white/90 mt-2">
            Para aproveitar ofertas, cupons e o melhor do marketplace, 
            crie sua conta gratuita em segundos.
          </p>
        </div>

        {/* Conteúdo com benefícios */}
        <div className="p-6">
          <div className="space-y-3 mb-6">
            <BenefitItem 
              icon={<Heart className="h-5 w-5 text-rose-500" />}
              text="Salve suas lojas favoritas"
            />
            <BenefitItem 
              icon={<Gift className="h-5 w-5 text-amber-500" />}
              text="Acesse cupons exclusivos de desconto"
            />
            <BenefitItem 
              icon={<Star className="h-5 w-5 text-yellow-500" />}
              text="Receba ofertas personalizadas"
            />
            <BenefitItem 
              icon={<ShoppingBag className="h-5 w-5 text-primary" />}
              text="Histórico de compras e pedidos"
            />
          </div>

          {/* Botões de ação */}
          <div className="space-y-3">
            <Button 
              onClick={handleCreateAccount}
              className="w-full h-12 text-base font-semibold"
              size="lg"
            >
              Criar conta grátis
            </Button>
            <Button 
              onClick={handleLogin}
              variant="outline"
              className="w-full h-12 text-base"
              size="lg"
            >
              Já tenho conta
            </Button>
          </div>

          {/* Texto de confiança */}
          <p className="text-center text-xs text-muted-foreground mt-4">
            É rápido, seguro e totalmente gratuito.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface BenefitItemProps {
  icon: React.ReactNode;
  text: string;
}

const BenefitItem = ({ icon, text }: BenefitItemProps) => (
  <div className="flex items-center gap-3">
    <div className="flex-shrink-0 bg-muted rounded-full p-2">
      {icon}
    </div>
    <span className="text-sm text-foreground">{text}</span>
  </div>
);
