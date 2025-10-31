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
              <div className="flex items-center gap-3 p-3 rounded-lg">
                <seal.icon className="w-8 h-8 flex-shrink-0" style={{ color: primaryColor }} />
                <p className="font-bold text-slate-800 text-sm">{seal.title}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute top-0 left-0 bottom-0 w-8 bg-gradient-to-r from-slate-50 to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-slate-50 to-transparent pointer-events-none" />
      </div>
      <div className="hidden md:grid grid-cols-2 lg:grid-cols-4 gap-4">
        {seals.map((seal, index) => (
          <motion.div key={index} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} className="flex items-center gap-4 p-4 rounded-xl bg-white/50">
            <seal.icon className="w-10 h-10 flex-shrink-0" style={{ color: primaryColor }} />
            <p className="font-bold text-slate-900 text-base">{seal.title}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default TrustSeals;
