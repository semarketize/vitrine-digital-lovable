import { Headset, ShieldCheck, Truck, CreditCard } from "lucide-react";

interface TrustSealsProps {
  store?: any;
}

const TrustSeals = ({ store }: TrustSealsProps) => {
  const primaryColor = store?.primary_color || "#ff6b35";
  const seals = [
    { 
      icon: CreditCard, 
      title: "Pagamento Facilitado",
      subtitle: "em até 5x s/ juros"
    },
    { 
      icon: Truck, 
      title: "Frete Rápido",
      subtitle: "entrega expressa"
    },
    { 
      icon: ShieldCheck, 
      title: "Loja Segura e Verificada",
      subtitle: "protegemos seus dados"
    },
    { 
      icon: Headset, 
      title: "Atendimento Humanizado",
      subtitle: "suporte dedicado"
    },
  ];

  return (
    <div className="mb-8 sm:mb-12 bg-white">
      {/* Mobile - Scrolling version */}
      <div className="md:hidden w-full overflow-x-auto">
        <div className="flex gap-8 px-4 py-6 min-w-max">
          {seals.map((seal, index) => (
            <div key={index} className="flex items-center gap-3">
              <seal.icon 
                className="w-12 h-12 flex-shrink-0" 
                style={{ color: primaryColor, strokeWidth: 1.5 }} 
              />
              <div className="text-left">
                <div className="text-sm font-bold text-slate-900 uppercase tracking-wide">{seal.title}</div>
                <div className="text-xs text-slate-500">{seal.subtitle}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop - All visible */}
      <div className="hidden md:flex items-center justify-center gap-12 py-8 px-4">
        {seals.map((seal, index) => (
          <div key={index} className="flex items-center gap-3">
            <seal.icon 
              className="w-12 h-12 flex-shrink-0" 
              style={{ color: primaryColor, strokeWidth: 1.5 }} 
            />
            <div className="text-left">
              <div className="text-sm font-bold text-slate-900 uppercase tracking-wide">{seal.title}</div>
              <div className="text-xs text-slate-500">{seal.subtitle}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrustSeals;
