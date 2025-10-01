import { Headphones, Shield, Truck, CreditCard } from "lucide-react";

const TrustSeals = () => {
  const seals = [
    {
      icon: Headphones,
      title: "Atendimento",
      subtitle: "Humanizado",
    },
    {
      icon: Shield,
      title: "Loja Segura e",
      subtitle: "Verificada",
    },
    {
      icon: Truck,
      title: "Frete",
      subtitle: "Rápido",
    },
    {
      icon: CreditCard,
      title: "Pagamento",
      subtitle: "Facilitado",
    },
  ];

  return (
    <section className="py-12 bg-background border-b border-border">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {seals.map((seal, index) => (
            <div key={index} className="flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <seal.icon className="w-6 h-6 text-foreground" />
              </div>
              <div>
                <div className="font-semibold text-sm">{seal.title}</div>
                <div className="font-semibold text-sm">{seal.subtitle}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustSeals;
