import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, MapPin, Phone, Mail, Clock, Store as StoreIcon } from "lucide-react";
import { LoadingCard } from "@/components/ui/loading-skeleton";

const AboutStore = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  // Fetch store data
  const { data: store, isLoading } = useQuery({
    queryKey: ["store", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <LoadingCard />
          <LoadingCard />
          <LoadingCard />
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <StoreIcon className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            <h2 className="text-xl font-bold text-slate-900 mb-2">Loja não encontrada</h2>
            <p className="text-slate-600 mb-4">Não foi possível carregar as informações da loja.</p>
            <Button onClick={() => navigate("/")}>Voltar ao início</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const primaryColor = store.primary_color || "#1e40af";

  return (
    <>
      <SEOHead
        title={`Sobre ${store.name} - Nossa História`}
        description={store.description || `Conheça mais sobre ${store.name}. Saiba nossa história, missão e valores.`}
      />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(`/store/${slug}`)}
              className="rounded-full"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3 flex-1">
              {store.logo_url ? (
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-white ring-1 ring-slate-200">
                  <img
                    src={store.logo_url}
                    alt={store.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: primaryColor }}
                >
                  {store.name[0]?.toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="font-bold text-slate-900">Sobre Nós</h1>
                <p className="text-xs text-slate-600">{store.name}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
          {/* Store Banner/Logo Card */}
          <Card className="overflow-hidden">
            <div
              className="h-32 flex items-center justify-center"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}20, ${primaryColor}40)`,
              }}
            >
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="h-20 w-20 object-contain rounded-lg bg-white/80 p-2"
                />
              ) : (
                <div
                  className="h-20 w-20 rounded-lg flex items-center justify-center text-white font-bold text-3xl"
                  style={{ backgroundColor: primaryColor }}
                >
                  {store.name[0]?.toUpperCase()}
                </div>
              )}
            </div>
            <CardContent className="pt-6 text-center">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">{store.name}</h2>
              {store.description && (
                <p className="text-slate-600 leading-relaxed">{store.description}</p>
              )}
            </CardContent>
          </Card>

          {/* Store Information */}
          <Card>
            <CardContent className="pt-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <StoreIcon className="w-5 h-5" style={{ color: primaryColor }} />
                  Informações da Loja
                </h3>
                <div className="space-y-4">
                  {/* WhatsApp */}
                  {store.whatsapp && (
                    <div className="flex items-start gap-3 p-4 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                      <Phone className="w-5 h-5 text-slate-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 mb-1">WhatsApp</p>
                        <a
                          href={`https://wa.me/${store.whatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-slate-600 hover:underline break-all"
                        >
                          {store.whatsapp}
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Address */}
                  {store.address && (
                    <div className="flex items-start gap-3 p-4 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                      <MapPin className="w-5 h-5 text-slate-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 mb-1">Endereço</p>
                        <p className="text-sm text-slate-600 break-words">{store.address}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Additional Info Section */}
              <div className="pt-6 border-t border-slate-200">
                <h3 className="text-lg font-bold text-slate-900 mb-3">Nossa Missão</h3>
                <p className="text-slate-600 leading-relaxed">
                  Na {store.name}, nos dedicamos a oferecer os melhores produtos e o melhor atendimento aos nossos clientes. 
                  Trabalhamos com qualidade, transparência e compromisso para garantir sua satisfação em cada compra.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* CTA Card */}
          <Card className="overflow-hidden">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <h3 className="text-xl font-bold text-slate-900">Visite Nossa Loja</h3>
                <p className="text-slate-600">
                  Explore nossos produtos e aproveite nossas ofertas especiais
                </p>
                <Button
                  size="lg"
                  className="text-white hover:opacity-90"
                  style={{ backgroundColor: primaryColor }}
                  onClick={() => navigate(`/store/${slug}`)}
                >
                  Ver Produtos
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 mt-12">
          <div className="max-w-4xl mx-auto px-4 py-6 text-center">
            <p className="text-sm text-slate-600">
              © {new Date().getFullYear()} {store.name}. Todos os direitos reservados.
            </p>
          </div>
        </footer>
      </div>
    </>
  );
};

export default AboutStore;
