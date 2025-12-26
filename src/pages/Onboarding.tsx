import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Loader2, Store, Palette, CheckCircle } from "lucide-react";

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    whatsapp: '',
    description: '',
    logo_url: '',
    primary_color: '#3b82f6',
    secondary_color: '#10b981',
  });

  const [slugError, setSlugError] = useState('');

  const validateSlug = async (slug: string) => {
    if (!slug) {
      setSlugError('');
      return false;
    }

    const normalized = slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
    
    if (normalized !== slug) {
      setSlugError('Use apenas letras minúsculas, números e hífen');
      return false;
    }

    const { data, error } = await supabase
      .from('stores')
      .select('id')
      .eq('slug', slug)
      .single();

    if (data) {
      setSlugError('Este slug já está em uso');
      return false;
    }

    setSlugError('');
    return true;
  };

  const handleNext = async () => {
    if (step === 1) {
      if (!formData.name || !formData.slug || !formData.whatsapp) {
        toast.error('Preencha todos os campos obrigatórios');
        return;
      }

      const isValidSlug = await validateSlug(formData.slug);
      if (!isValidSlug) return;
    }

    if (step < 3) {
      setStep(step + 1);
    } else {
      await handleCreateStore();
    }
  };

  const handleCreateStore = async () => {
    setIsLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('Usuário não autenticado');
        return;
      }

      const { error } = await supabase.from('stores').insert({
        user_id: user.id,
        name: formData.name,
        slug: formData.slug,
        whatsapp: formData.whatsapp,
        description: formData.description || null,
        logo_url: formData.logo_url || null,
        primary_color: formData.primary_color,
        secondary_color: formData.secondary_color,
      });

      if (error) throw error;

      // Adicionar role de admin para o dono da loja (ignorar erro de duplicata)
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ 
          user_id: user.id, 
          role: 'admin' as const 
        });
      
      // Ignorar erro de duplicata (código 23505)
      if (roleError && !roleError.message.includes('duplicate')) {
        console.warn('Erro ao adicionar role:', roleError);
      }

      toast.success('Loja criada com sucesso!');
      localStorage.setItem('firstTimeUser', 'true');
      navigate('/admin');
    } catch (error: any) {
      console.error('Error creating store:', error);
      toast.error(error.message || 'Erro ao criar loja');
    } finally {
      setIsLoading(false);
    }
  };

  const progress = (step / 3) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Store className="h-6 w-6" />
              <CardTitle>Criar Sua Loja</CardTitle>
            </div>
            <span className="text-sm text-muted-foreground">
              Etapa {step} de 3
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </CardHeader>

        <CardContent className="space-y-6">
          {step === 1 && (
            <>
              <CardDescription>
                Vamos começar com as informações básicas da sua loja
              </CardDescription>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome da Loja *</Label>
                  <Input
                    id="name"
                    placeholder="Minha Loja"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="slug">URL da Loja (slug) *</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm text-muted-foreground">vitrinedigital.com/store/</span>
                    <Input
                      id="slug"
                      placeholder="minha-loja"
                      value={formData.slug}
                      onChange={(e) => {
                        const value = e.target.value.toLowerCase();
                        setFormData({ ...formData, slug: value });
                        validateSlug(value);
                      }}
                      className={slugError ? 'border-destructive' : ''}
                    />
                  </div>
                  {slugError && (
                    <p className="text-sm text-destructive mt-1">{slugError}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="whatsapp">WhatsApp *</Label>
                  <Input
                    id="whatsapp"
                    placeholder="(00) 00000-0000"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <CardDescription>
                Personalize a aparência da sua loja
              </CardDescription>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="description">Descrição da Loja</Label>
                  <Textarea
                    id="description"
                    placeholder="Conte um pouco sobre sua loja..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="primary">Cor Primária</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        id="primary"
                        type="color"
                        value={formData.primary_color}
                        onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                        className="h-10 w-20"
                      />
                      <Input
                        type="text"
                        value={formData.primary_color}
                        onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                        placeholder="#3b82f6"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="secondary">Cor Secundária</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        id="secondary"
                        type="color"
                        value={formData.secondary_color}
                        onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                        className="h-10 w-20"
                      />
                      <Input
                        type="text"
                        value={formData.secondary_color}
                        onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                        placeholder="#10b981"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <CardDescription>
                Revise as informações e confirme a criação da sua loja
              </CardDescription>

              <div className="space-y-4 bg-muted/50 p-4 rounded-lg">
                <div>
                  <p className="text-sm font-medium">Nome</p>
                  <p className="text-sm text-muted-foreground">{formData.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">URL</p>
                  <p className="text-sm text-muted-foreground">
                    vitrinedigital.com/store/{formData.slug}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium">WhatsApp</p>
                  <p className="text-sm text-muted-foreground">{formData.whatsapp}</p>
                </div>
                {formData.description && (
                  <div>
                    <p className="text-sm font-medium">Descrição</p>
                    <p className="text-sm text-muted-foreground">{formData.description}</p>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="flex justify-between pt-4">
            {step > 1 && (
              <Button variant="outline" onClick={() => setStep(step - 1)} disabled={isLoading}>
                Voltar
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={isLoading}
              className="ml-auto"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : step === 3 ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Criar Loja
                </>
              ) : (
                'Próximo'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
