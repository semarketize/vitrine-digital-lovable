import { Headset, ShieldCheck, Truck, CreditCard } from "lucide-react";

interface TrustSealsProps {
  store?: any;
}

const TrustSeals = ({ store }: TrustSealsProps) => {
  const primaryColor = store?.primary_color || "#ff6b35";
  const seals = [
    { 
      icon: CreditCard, 
      title: "Pagamento Facilitado"
    },
    { 
      icon: Truck, 
      title: "Frete Rápido"
    },
    { 
      icon: ShieldCheck, 
      title: "Loja Segura e Verificada"
    },
    { 
      icon: Headset, 
      title: "Atendimento Humanizado"
    },
  ];

  return (
    <div className="mb-8 sm:mb-12 w-full">
      {/* Mobile - Scrolling version */}
      <div className="md:hidden w-full overflow-x-auto">
        <div className="flex gap-6 px-4 py-6 justify-start min-w-max">
          {seals.map((seal, index) => (
            <div key={index} className="flex items-center gap-3">
              <seal.icon 
                className="w-10 h-10 flex-shrink-0" 
                style={{ color: primaryColor, strokeWidth: 1.5 }} 
              />
              <div className="text-xs font-semibold text-slate-900 uppercase tracking-wide leading-tight max-w-[120px]">
                {seal.title}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop - All visible */}
      <div className="hidden md:flex items-center justify-center gap-8 py-8 px-4 max-w-5xl mx-auto">
        {seals.map((seal, index) => (
          <div key={index} className="flex items-center gap-3">
            <seal.icon 
              className="w-10 h-10 flex-shrink-0" 
              style={{ color: primaryColor, strokeWidth: 1.5 }} 
            />
            <div className="text-sm font-semibold text-slate-900 uppercase tracking-wide leading-tight max-w-[140px]">
              {seal.title}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrustSeals;
