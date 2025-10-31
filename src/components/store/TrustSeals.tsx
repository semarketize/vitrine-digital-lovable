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
        <div className="flex gap-8 px-4 py-6 justify-center min-w-max">
          {seals.map((seal, index) => (
            <div key={index} className="flex flex-col items-center gap-2 text-center min-w-[140px]">
              <seal.icon 
                className="w-12 h-12 flex-shrink-0" 
                style={{ color: primaryColor, strokeWidth: 1.5 }} 
              />
              <div className="text-xs font-semibold text-slate-900 uppercase tracking-wide leading-tight">
                {seal.title}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop - All visible */}
      <div className="hidden md:flex items-start justify-center gap-16 py-8 px-4 max-w-6xl mx-auto">
        {seals.map((seal, index) => (
          <div key={index} className="flex flex-col items-center gap-3 text-center flex-1 max-w-[200px]">
            <seal.icon 
              className="w-12 h-12 flex-shrink-0" 
              style={{ color: primaryColor, strokeWidth: 1.5 }} 
            />
            <div className="text-sm font-semibold text-slate-900 uppercase tracking-wide leading-tight">
              {seal.title}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrustSeals;
