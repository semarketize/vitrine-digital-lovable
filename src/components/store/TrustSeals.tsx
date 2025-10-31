import { ShieldCheck, Truck, CreditCard, Percent } from "lucide-react";

interface TrustSealsProps {
  store?: any;
}

const TrustSeals = ({ store }: TrustSealsProps) => {
  const primaryColor = store?.primary_color || "#f97316";
  const seals = [
    { icon: CreditCard, title: "PAGUE COM CARTÃO", subtitle: "em até 5x s/ juros" },
    { icon: Percent, title: "DESCONTO", subtitle: "em pagamento à vista" },
    { icon: Truck, title: "FRETE GRÁTIS", subtitle: "compras acima de R$ 400" },
    { icon: ShieldCheck, title: "SITE SEGURO", subtitle: "Protegemos seus dados" },
  ];

  return (
    <div className="mb-8 sm:mb-12">
      <div className="md:hidden w-full overflow-hidden relative">
        <div className="flex animate-scroll">
          {[...seals, ...seals, ...seals, ...seals].map((seal, index) => (
            <div key={index} className="flex-shrink-0 w-1/2 px-2">
              <div className="flex items-center gap-3 p-3 bg-white">
                <seal.icon className="w-10 h-10 flex-shrink-0" style={{ color: primaryColor, strokeWidth: 1.5 }} />
                <div className="text-left">
                  <p className="font-bold text-slate-800 text-xs leading-tight">{seal.title}</p>
                  <p className="text-slate-600 text-xs leading-tight">{seal.subtitle}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute top-0 left-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent pointer-events-none" />
      </div>
      <div className="hidden md:flex items-center justify-center gap-8 lg:gap-12 py-6 px-4 bg-white">
        {seals.map((seal, index) => (
          <div key={index} className="flex items-center gap-3">
            <seal.icon className="w-12 h-12 flex-shrink-0" style={{ color: primaryColor, strokeWidth: 1.5 }} />
            <div className="text-left">
              <p className="font-bold text-slate-800 text-sm leading-tight">{seal.title}</p>
              <p className="text-slate-600 text-sm leading-tight">{seal.subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrustSeals;
