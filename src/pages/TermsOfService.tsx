import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SEOHead } from "@/components/SEOHead";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";

export default function TermsOfService() {
  return (
    <>
      <SEOHead
        title="Termos de Uso — Vitrine Digital"
        description="Leia os termos e condições de uso do Vitrine Digital: regras de cadastro, responsabilidades de lojistas e clientes, pagamentos e uso da plataforma."
      />

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
          <div className="container max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <img src={vitrineLogo} alt="Vitrine Digital" className="h-8 w-auto" />
            </Link>
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="container max-w-4xl mx-auto px-4 py-8 pb-24 md:pb-8">
          <ScrollArea className="h-full">
            <div className="prose prose-neutral dark:prose-invert max-w-none">
              <h1 className="text-3xl font-bold mb-2">Termos de Uso</h1>
              <p className="text-muted-foreground mb-8">
                Última atualização: 29 de dezembro de 2024
              </p>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">1. Definições</h2>
                <p className="text-muted-foreground mb-4">
                  Para os fins destes Termos de Uso, aplicam-se as seguintes definições:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li><strong>Plataforma:</strong> O sistema Vitrine Digital, incluindo website e aplicações móveis.</li>
                  <li><strong>Usuário:</strong> Qualquer pessoa que acesse ou utilize a Plataforma.</li>
                  <li><strong>Lojista:</strong> Usuário que cadastra sua loja para comercializar produtos.</li>
                  <li><strong>Cliente/Comprador:</strong> Usuário que realiza compras na Plataforma.</li>
                  <li><strong>Conteúdo:</strong> Qualquer informação, texto, imagem ou material disponibilizado na Plataforma.</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">2. Aceitação dos Termos</h2>
                <p className="text-muted-foreground mb-4">
                  Ao acessar ou usar a Vitrine Digital, você concorda em cumprir e ficar vinculado a estes Termos de Uso. 
                  Se você não concordar com qualquer parte destes termos, não deverá usar nossa plataforma.
                </p>
                <p className="text-muted-foreground">
                  Reservamo-nos o direito de modificar estes termos a qualquer momento. As alterações entram em vigor 
                  imediatamente após a publicação. O uso continuado da plataforma após as alterações constitui aceitação dos novos termos.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">3. Uso da Plataforma</h2>
                <h3 className="text-lg font-medium mb-2">3.1 Elegibilidade</h3>
                <p className="text-muted-foreground mb-4">
                  Você deve ter pelo menos 18 anos de idade ou a maioridade legal em sua jurisdição para usar esta plataforma. 
                  Ao usar a Vitrine Digital, você declara que atende a esses requisitos.
                </p>
                
                <h3 className="text-lg font-medium mb-2">3.2 Cadastro</h3>
                <p className="text-muted-foreground mb-4">
                  Para acessar determinadas funcionalidades, você precisará criar uma conta. Você é responsável por:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-4">
                  <li>Fornecer informações precisas e atualizadas</li>
                  <li>Manter a confidencialidade de sua senha</li>
                  <li>Todas as atividades que ocorram em sua conta</li>
                  <li>Notificar-nos imediatamente sobre qualquer uso não autorizado</li>
                </ul>

                <h3 className="text-lg font-medium mb-2">3.3 Condutas Proibidas</h3>
                <p className="text-muted-foreground mb-4">
                  Você concorda em não:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>Usar a plataforma para fins ilegais ou não autorizados</li>
                  <li>Publicar conteúdo falso, enganoso ou fraudulento</li>
                  <li>Violar direitos de propriedade intelectual de terceiros</li>
                  <li>Transmitir vírus ou código malicioso</li>
                  <li>Realizar atividades que prejudiquem o funcionamento da plataforma</li>
                  <li>Assediar, ameaçar ou discriminar outros usuários</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">4. Responsabilidades do Lojista</h2>
                <p className="text-muted-foreground mb-4">
                  Os lojistas são integralmente responsáveis por:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>Veracidade das informações sobre produtos e serviços</li>
                  <li>Qualidade e entrega dos produtos comercializados</li>
                  <li>Cumprimento do Código de Defesa do Consumidor</li>
                  <li>Emissão de notas fiscais quando aplicável</li>
                  <li>Atendimento ao cliente e resolução de reclamações</li>
                  <li>Cumprimento de todas as leis e regulamentos aplicáveis</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">5. Pagamentos e Transações</h2>
                <p className="text-muted-foreground mb-4">
                  As transações de pagamento são realizadas diretamente entre lojistas e compradores através dos meios 
                  de pagamento disponibilizados pelos lojistas. A Vitrine Digital não processa pagamentos nem é 
                  responsável por disputas relacionadas a transações financeiras.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">6. Propriedade Intelectual</h2>
                <p className="text-muted-foreground mb-4">
                  Todo o conteúdo da plataforma, incluindo design, logotipos, textos, gráficos e software, é de 
                  propriedade da Vitrine Digital ou de seus licenciadores e está protegido por leis de propriedade intelectual.
                </p>
                <p className="text-muted-foreground">
                  Ao publicar conteúdo na plataforma, você concede à Vitrine Digital uma licença não exclusiva, 
                  mundial e livre de royalties para usar, reproduzir e exibir esse conteúdo para fins de operação da plataforma.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">7. Limitação de Responsabilidade</h2>
                <p className="text-muted-foreground mb-4">
                  A Vitrine Digital atua como intermediária entre lojistas e compradores, não sendo responsável por:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>Qualidade, segurança ou legalidade dos produtos anunciados</li>
                  <li>Veracidade das informações fornecidas pelos lojistas</li>
                  <li>Capacidade dos lojistas de concluir transações</li>
                  <li>Danos diretos, indiretos, incidentais ou consequenciais</li>
                  <li>Interrupções ou falhas técnicas da plataforma</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">8. Suspensão e Encerramento</h2>
                <p className="text-muted-foreground">
                  Reservamo-nos o direito de suspender ou encerrar sua conta, sem aviso prévio, caso você viole 
                  estes Termos de Uso ou por qualquer outro motivo a nosso exclusivo critério. Você pode 
                  encerrar sua conta a qualquer momento entrando em contato conosco.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">9. Alterações nos Termos</h2>
                <p className="text-muted-foreground">
                  Podemos modificar estes Termos de Uso a qualquer momento. Notificaremos sobre alterações significativas 
                  por email ou através de aviso na plataforma. O uso continuado após as alterações constitui aceitação dos novos termos.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">10. Lei Aplicável e Foro</h2>
                <p className="text-muted-foreground">
                  Estes Termos de Uso são regidos pelas leis da República Federativa do Brasil. Qualquer disputa 
                  será submetida ao foro da comarca de São Paulo/SP, com exclusão de qualquer outro.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">11. Contato</h2>
                <p className="text-muted-foreground mb-4">
                  Para dúvidas sobre estes Termos de Uso, entre em contato:
                </p>
                <p className="text-muted-foreground">
                  <strong>Email:</strong> contato@vitrinedigital.com.br<br />
                  <strong>WhatsApp:</strong> (75) 9 9279-4737
                </p>
              </section>

              <div className="border-t pt-6 mt-8">
                <p className="text-sm text-muted-foreground">
                  Veja também nossa{" "}
                  <Link to="/privacidade" className="text-primary hover:underline">
                    Política de Privacidade
                  </Link>
                </p>
              </div>
            </div>
          </ScrollArea>
        </main>
        
        <BottomNavigation />
      </div>
    </>
  );
}
