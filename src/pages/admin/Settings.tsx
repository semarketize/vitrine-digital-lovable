import { useState } from "react";
import { Store, Phone, Truck, Palette, BarChart3, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";

const Settings = () => {
  const [primaryColor, setPrimaryColor] = useState("#1e40af");
  const [secondaryColor, setSecondaryColor] = useState("#10b981");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Configurações da Loja</h1>
        <p className="text-muted-foreground">Gerencie as configurações da sua loja</p>
      </div>

      <Tabs defaultValue="basic" className="space-y-6">
        <TabsList>
          <TabsTrigger value="basic" className="gap-2">
            <Store className="w-4 h-4" />
            Dados Básicos
          </TabsTrigger>
          <TabsTrigger value="contact" className="gap-2">
            <Phone className="w-4 h-4" />
            Contato
          </TabsTrigger>
          <TabsTrigger value="delivery" className="gap-2">
            <Truck className="w-4 h-4" />
            Entrega
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2">
            <Palette className="w-4 h-4" />
            Aparência
          </TabsTrigger>
          <TabsTrigger value="marketing" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            Marketing
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="store-name">Nome da Loja *</Label>
                  <Input id="store-name" defaultValue="Loja Modelo" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cnpj">CNPJ</Label>
                  <Input id="cnpj" placeholder="00.000.000/0000-00" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="description">Descrição da Loja</Label>
                  <Button variant="outline" size="sm" className="gap-2">
                    <Sparkles className="w-3 h-3" />
                    Gerar com IA
                  </Button>
                </div>
                <Textarea 
                  id="description" 
                  rows={4}
                  defaultValue="Descubra a Loja Modelo, onde a qualidade se une à variedade! Oferecemos um atendimento personalizado para tornar a sua experiência de compra inesquecível. Venha encontrar produtos que encantam e superam suas expectativas! Nós cuidamos de você!"
                />
                <p className="text-xs text-muted-foreground">
                  Uma boa descrição ajuda os clientes a conhecerem melhor sua loja e produtos
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="url">URL da Loja</Label>
                  <Button variant="ghost" size="sm">
                    <Sparkles className="w-3 h-3 mr-2" />
                  </Button>
                </div>
                <Input id="url" defaultValue="loja-modelo" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="delivery" className="space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-6">
              <div>
                <h3 className="font-semibold mb-4">Opções de Retirada</h3>
                <div className="flex items-center justify-between">
                  <Label htmlFor="pickup">Permitir retirada na loja/local</Label>
                  <Switch id="pickup" />
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  Frete por Raio de Distância
                </h3>
                <Button variant="outline" size="sm">
                  + Adicionar Faixa de Entrega
                </Button>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Frete Fixo por Cidade</h3>
                <Button variant="outline" size="sm">
                  + Adicionar Frete por Cidade
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-6">
              <div>
                <h3 className="font-semibold mb-4 flex items-center justify-between">
                  Logo da Loja
                  <Button variant="outline" size="sm" className="gap-2">
                    <Sparkles className="w-3 h-3" />
                    Sugerir Cores
                  </Button>
                </h3>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-lg bg-primary flex items-center justify-center overflow-hidden">
                    <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-primary text-2xl font-bold">
                      L
                    </div>
                  </div>
                  <Button variant="outline">Enviar Logo</Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Recomendado: imagem quadrada (200x200px ou maior) em formato PNG com fundo transparente
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="primary-color">Cor Primária</Label>
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-12 h-12 rounded-lg border border-border"
                      style={{ backgroundColor: primaryColor }}
                    />
                    <Input 
                      id="primary-color" 
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secondary-color">Cor Secundária</Label>
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-12 h-12 rounded-lg border border-border"
                      style={{ backgroundColor: secondaryColor }}
                    />
                    <Input 
                      id="secondary-color" 
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Preview do Tema</h3>
                <div className="flex gap-2">
                  <div 
                    className="w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: primaryColor }}
                  >
                    1º
                  </div>
                  <div 
                    className="w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: secondaryColor }}
                  >
                    2º
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Palette className="w-5 h-5" />
                  Banners Promocionais
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Adicione banners que aparecerão no topo do seu catálogo público
                </p>
                <Button variant="outline" size="sm">
                  + Adicionar Banner
                </Button>
                <div className="mt-4 p-4 bg-muted rounded-lg">
                  <p className="text-sm text-primary">
                    Dica: Use imagens com proporção 3:1 (ex: 1200x400px) para melhor visualização. Os banners aparecerão no topo do seu catálogo público.
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Funcionalidades Extras</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="gender-filter">Habilitar filtro por Gênero</Label>
                    <p className="text-xs text-muted-foreground">
                      Exibe o filtro de gênero (Masculino, Feminino, Unissex) no catálogo.
                    </p>
                  </div>
                  <Switch id="gender-filter" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="marketing" className="space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="gtm-id">Google Tag Manager ID</Label>
                <Input id="gtm-id" placeholder="GTM-XXXXXXX" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fb-pixel">Facebook Pixel ID</Label>
                <Input id="fb-pixel" placeholder="123456789012345" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button size="lg" className="gap-2">
          <Store className="w-4 h-4" />
          Salvar Configurações
        </Button>
      </div>
    </div>
  );
};

export default Settings;
