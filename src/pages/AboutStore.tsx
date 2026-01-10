import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, MapPin, Phone, ShoppingBag, Heart, Shield, Sparkles } from "lucide-react";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { useStoreRouteContext } from "@/hooks/useStoreRouteContext";

const AboutStore = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { buildStoreUrl } = useStoreRouteContext();

  // Fetch store data - use stores_public view for anonymous access
  const { data: storeResult, isLoading } = useQuery({
    queryKey: ["store", "by-slug", slug],
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 15 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores_public")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      // CRITICAL: Return same format as Store.tsx for cache compatibility
      return { 
        store: data as typeof data & { 
          whatsapp?: string | null; 
          address?: string | null;
          city?: string | null;
          state?: string | null;
        } | null, 
        redirect: null 
      };
    },
  });

  // Extract store from result (compatible with Store.tsx format)
  const store = storeResult?.store;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <LoadingCard />
          <LoadingCard />
          <LoadingCard />
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <ShoppingBag className="w-12 h-12 mx-auto mb-4 text-slate-400" />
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

      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
          <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => navigate(buildStoreUrl(slug || ''))}
              className="rounded-full hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {store.logo_url ? (
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-white ring-2 ring-slate-100 flex-shrink-0">
                  <img
                    src={store.logo_url}
                    alt={store.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold flex-shrink-0"
                  style={{ backgroundColor: primaryColor }}
                >
                  {store.name[0]?.toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="font-bold text-slate-900 text-sm truncate">Sobre Nós</h1>
                <p className="text-xs text-slate-600 truncate">{store.name}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
          {/* Hero Section */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200">
            <div
              className="absolute inset-0 opacity-10"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}80)`,
              }}
            />
            <div className="relative px-6 py-12 md:py-16 text-center">
              <div className="flex justify-center mb-6">
                {store.logo_url ? (
                  <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden bg-white shadow-lg ring-4 ring-white">
                    <img
                      src={store.logo_url}
                      alt={store.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div
                    className="w-20 h-20 md:w-24 md:h-24 rounded-2xl flex items-center justify-center text-white font-bold text-3xl md:text-4xl shadow-lg"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {store.name[0]?.toUpperCase()}
                  </div>
                )}
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">{store.name}</h2>
              {store.description && (
                <p className="text-slate-600 text-lg max-w-2xl mx-auto leading-relaxed">
                  {store.description}
                </p>
              )}
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-slate-200 hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
                  style={{ backgroundColor: `${primaryColor}15` }}
                >
                  <Shield className="w-6 h-6" style={{ color: primaryColor }} />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">Compra Segura</h3>
                <p className="text-sm text-slate-600">
                  Transações protegidas e dados criptografados
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
                  style={{ backgroundColor: `${primaryColor}15` }}
                >
                  <Heart className="w-6 h-6" style={{ color: primaryColor }} />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">Atendimento Premium</h3>
                <p className="text-sm text-slate-600">
                  Suporte dedicado e personalizado
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
                  style={{ backgroundColor: `${primaryColor}15` }}
                >
                  <Sparkles className="w-6 h-6" style={{ color: primaryColor }} />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">Produtos Selecionados</h3>
                <p className="text-sm text-slate-600">
                  Qualidade garantida em cada item
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Contact Information */}
          {(store.whatsapp || store.address || store.city || store.state) && (
            <Card className="border-slate-200">
              <CardContent className="pt-6">
                <h3 className="text-xl font-bold text-slate-900 mb-6">Entre em Contato</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* WhatsApp */}
                  {store.whatsapp && (
                    <a
                      href={`https://wa.me/${store.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group"
                    >
                      <div className="flex items-start gap-4 p-5 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 transition-all border border-green-100 h-full">
                        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0 group-hover:scale-110 transition-transform">
                          <Phone className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 mb-1">WhatsApp</p>
                          <p className="text-sm text-slate-700 font-medium break-all">
                            {store.whatsapp}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">Clique para conversar</p>
                        </div>
                      </div>
                    </a>
                  )}

                  {/* Address */}
                  {(store.address || store.city || store.state) && (
                    <div className="flex items-start gap-4 p-5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 h-full">
                      <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0">
                        <MapPin className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 mb-1">Localização</p>
                        <p className="text-sm text-slate-700 break-words leading-relaxed">
                          {store.address || [store.city, store.state].filter(Boolean).join(' - ')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Mission Section */}
          <Card className="border-slate-200 overflow-hidden">
            <div className="relative">
              <div
                className="absolute top-0 left-0 w-1 h-full"
                style={{ backgroundColor: primaryColor }}
              />
              <CardContent className="pt-6 pl-8">
                <h3 className="text-xl font-bold text-slate-900 mb-4">Nossa Missão</h3>
                <p className="text-slate-600 leading-relaxed text-base">
                  Na <span className="font-semibold text-slate-900">{store.name}</span>, nos dedicamos a oferecer os melhores produtos 
                  e o melhor atendimento aos nossos clientes. Trabalhamos com qualidade, transparência e 
                  compromisso para garantir sua satisfação em cada compra.
                </p>
              </CardContent>
            </div>
          </Card>

          {/* CTA Card */}
          <Card className="border-slate-200 overflow-hidden">
            <div
              className="relative px-6 py-12 text-center"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}10, ${primaryColor}20)`,
              }}
            >
              <div className="relative z-10">
                <ShoppingBag className="w-12 h-12 mx-auto mb-4" style={{ color: primaryColor }} />
                <h3 className="text-2xl font-bold text-slate-900 mb-3">Visite Nossa Loja</h3>
                <p className="text-slate-600 mb-6 max-w-md mx-auto">
                  Explore nossos produtos selecionados e aproveite nossas ofertas especiais
                </p>
                <Button
                  type="button"
                  size="lg"
                  className="text-white hover:opacity-90 shadow-lg h-12 px-8 text-base font-semibold"
                  style={{ backgroundColor: primaryColor }}
                  onClick={() => navigate(buildStoreUrl(slug || ''))}
                >
                  Ver Produtos
                </Button>
              </div>
            </div>
          </Card>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 mt-16">
          <div className="max-w-5xl mx-auto px-4 py-8">
            <div className="flex flex-col items-center gap-4">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="h-10 w-10 object-contain rounded-lg"
                />
              ) : (
                <div
                  className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: primaryColor }}
                >
                  {store.name[0]?.toUpperCase()}
                </div>
              )}
              <p className="text-sm text-slate-600">
                © {new Date().getFullYear()} <span className="font-semibold text-slate-900">{store.name}</span>. 
                Todos os direitos reservados.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
};

export default AboutStore;
