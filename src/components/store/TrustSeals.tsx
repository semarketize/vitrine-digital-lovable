import { Headset, ShieldCheck, Truck, CreditCard } from "lucide-react";
import { motion } from "framer-motion";

interface TrustSealsProps {
  store?: any;
}

const TrustSeals = ({ store }: TrustSealsProps) => {
  const primaryColor = store?.primary_color || "#2563eb";
  const seals = [
    { icon: Headset, title: "Atendimento Humanizado" },
    { icon: ShieldCheck, title: "Loja Segura e Verificada" },
    { icon: Truck, title: "Frete Rápido" },
    { icon: CreditCard, title: "Pagamento Facilitado" },
  ];

  return (
    <div className="mb-8 sm:mb-12">
      <div className="md:hidden w-full overflow-hidden relative">
        <div className="flex animate-scroll">
          {[...seals, ...seals, ...seals, ...seals].map((seal, index) => (
            <div key={index} className="flex-shrink-0 w-1/2 px-2">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-white shadow-sm border border-slate-100">
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${primaryColor}15` }}>
                  <seal.icon className="w-5 h-5 flex-shrink-0" style={{ color: primaryColor }} />
                </div>
                <p className="font-bold text-slate-800 text-sm">{seal.title}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute top-0 left-0 bottom-0 w-8 bg-gradient-to-r from-slate-50 to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-slate-50 to-transparent pointer-events-none" />
      </div>
      <div className="hidden md:flex flex-wrap items-center justify-center gap-6 py-8 px-4 bg-gradient-to-r from-slate-50 via-blue-50/30 to-slate-50 rounded-2xl border-2 border-slate-100 shadow-sm">
        {seals.map((seal, index) => (
          <motion.div 
            key={index} 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ delay: index * 0.1 }} 
            className="flex items-center gap-3 px-4 py-2 bg-white rounded-full shadow-md border border-slate-200 hover:shadow-lg transition-shadow duration-200"
          >
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: `${primaryColor}15` }}>
              <seal.icon className="w-5 h-5 flex-shrink-0" style={{ color: primaryColor }} />
            </div>
            <div className="text-left">
              <div className="text-xs text-slate-500 font-medium">Garantia de</div>
              <div className="text-sm font-bold text-slate-700">{seal.title}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default TrustSeals;
