import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SEOHead } from "@/components/SEOHead";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";

export default function PrivacyPolicy() {
  return (
    <>
      <SEOHead
        title="Política de Privacidade — Vitrine Digital"
        description="Saiba como o Vitrine Digital coleta, usa, armazena e protege seus dados pessoais em conformidade com a LGPD, e quais são os seus direitos como usuário."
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
              <h1 className="text-3xl font-bold mb-2">Política de Privacidade</h1>
              <p className="text-muted-foreground mb-8">
                Última atualização: 29 de dezembro de 2024
              </p>

              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-8">
                <p className="text-sm text-muted-foreground m-0">
                  Esta Política de Privacidade foi elaborada em conformidade com a Lei Geral de Proteção de Dados 
                  Pessoais (LGPD - Lei nº 13.709/2018) e visa informar como coletamos, usamos, armazenamos e 
                  protegemos seus dados pessoais.
                </p>
              </div>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">1. Quais Dados Coletamos</h2>
                <p className="text-muted-foreground mb-4">
                  Coletamos os seguintes dados pessoais:
                </p>
                
                <h3 className="text-lg font-medium mb-2">1.1 Dados de Identificação</h3>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-4">
                  <li>Nome completo</li>
                  <li>Endereço de email</li>
                  <li>Número de telefone/WhatsApp</li>
                  <li>CPF ou CNPJ (quando necessário)</li>
                </ul>

                <h3 className="text-lg font-medium mb-2">1.2 Dados de Endereço</h3>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-4">
                  <li>CEP</li>
                  <li>Rua, número e complemento</li>
                  <li>Bairro, cidade e estado</li>
                </ul>

                <h3 className="text-lg font-medium mb-2">1.3 Dados de Uso</h3>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-4">
                  <li>Histórico de compras e pedidos</li>
                  <li>Produtos visualizados e favoritados</li>
                  <li>Interações com lojas</li>
                  <li>Avaliações e comentários</li>
                </ul>

                <h3 className="text-lg font-medium mb-2">1.4 Dados Técnicos</h3>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>Endereço IP</li>
                  <li>Tipo de navegador e dispositivo</li>
                  <li>Cookies e tecnologias similares</li>
                  <li>Dados de localização (quando autorizado)</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">2. Como Usamos Seus Dados</h2>
                <p className="text-muted-foreground mb-4">
                  Utilizamos seus dados pessoais para as seguintes finalidades:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li><strong>Prestação de serviços:</strong> Gerenciar sua conta, processar pedidos e entregas</li>
                  <li><strong>Comunicação:</strong> Enviar atualizações sobre pedidos, promoções e novidades</li>
                  <li><strong>Personalização:</strong> Melhorar sua experiência com recomendações relevantes</li>
                  <li><strong>Segurança:</strong> Prevenir fraudes e proteger sua conta</li>
                  <li><strong>Análise:</strong> Entender como nossa plataforma é utilizada para melhorá-la</li>
                  <li><strong>Conformidade legal:</strong> Cumprir obrigações legais e regulatórias</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">3. Base Legal para Tratamento</h2>
                <p className="text-muted-foreground mb-4">
                  O tratamento de seus dados pessoais é realizado com base nas seguintes hipóteses legais previstas na LGPD:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li><strong>Execução de contrato:</strong> Para prestação dos serviços contratados</li>
                  <li><strong>Consentimento:</strong> Para marketing e comunicações promocionais</li>
                  <li><strong>Legítimo interesse:</strong> Para melhorias na plataforma e segurança</li>
                  <li><strong>Cumprimento de obrigação legal:</strong> Para atender exigências legais</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">4. Compartilhamento de Dados</h2>
                <p className="text-muted-foreground mb-4">
                  Seus dados podem ser compartilhados com:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li><strong>Lojistas:</strong> Para processamento e entrega de pedidos (nome, telefone, endereço)</li>
                  <li><strong>Prestadores de serviços:</strong> Empresas que nos auxiliam (hospedagem, email, analytics)</li>
                  <li><strong>Autoridades:</strong> Quando exigido por lei ou ordem judicial</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Não vendemos ou alugamos seus dados pessoais para terceiros.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">5. Seus Direitos (LGPD)</h2>
                <p className="text-muted-foreground mb-4">
                  Conforme a LGPD, você tem os seguintes direitos:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li><strong>Confirmação e Acesso:</strong> Saber se tratamos seus dados e acessá-los</li>
                  <li><strong>Correção:</strong> Corrigir dados incompletos, inexatos ou desatualizados</li>
                  <li><strong>Anonimização ou Bloqueio:</strong> Solicitar anonimização de dados desnecessários</li>
                  <li><strong>Portabilidade:</strong> Receber seus dados em formato estruturado</li>
                  <li><strong>Eliminação:</strong> Solicitar a exclusão de dados tratados com consentimento</li>
                  <li><strong>Revogação:</strong> Revogar consentimento a qualquer momento</li>
                  <li><strong>Informação:</strong> Saber com quem compartilhamos seus dados</li>
                  <li><strong>Oposição:</strong> Opor-se ao tratamento em determinadas circunstâncias</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Para exercer seus direitos, entre em contato através do email: <strong>privacidade@vitrinedigital.com.br</strong>
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">6. Retenção de Dados</h2>
                <p className="text-muted-foreground mb-4">
                  Mantemos seus dados pessoais pelo tempo necessário para:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>Enquanto sua conta estiver ativa</li>
                  <li>Para cumprir obrigações legais (ex: 5 anos para dados fiscais)</li>
                  <li>Para resolver disputas e fazer cumprir nossos acordos</li>
                  <li>Dados de pedidos: 5 anos após a conclusão</li>
                  <li>Logs de acesso: 6 meses conforme Marco Civil da Internet</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">7. Segurança dos Dados</h2>
                <p className="text-muted-foreground mb-4">
                  Implementamos medidas técnicas e organizacionais para proteger seus dados:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>Criptografia de dados em trânsito (HTTPS/TLS)</li>
                  <li>Criptografia de senhas com algoritmos seguros</li>
                  <li>Controle de acesso baseado em funções</li>
                  <li>Monitoramento contínuo de segurança</li>
                  <li>Backups regulares e seguros</li>
                  <li>Treinamento de equipe em proteção de dados</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">8. Cookies</h2>
                <p className="text-muted-foreground mb-4">
                  Utilizamos cookies e tecnologias similares para:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li><strong>Cookies essenciais:</strong> Funcionamento básico da plataforma</li>
                  <li><strong>Cookies de preferências:</strong> Lembrar suas escolhas</li>
                  <li><strong>Cookies de analytics:</strong> Entender como você usa nossa plataforma</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Você pode gerenciar cookies através das configurações do seu navegador.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">9. Menores de Idade</h2>
                <p className="text-muted-foreground">
                  Nossa plataforma não é destinada a menores de 18 anos. Não coletamos intencionalmente dados de 
                  menores. Se tomarmos conhecimento de que coletamos dados de menor, tomaremos medidas para excluí-los.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">10. Alterações nesta Política</h2>
                <p className="text-muted-foreground">
                  Podemos atualizar esta Política de Privacidade periodicamente. Notificaremos sobre alterações 
                  significativas por email ou aviso na plataforma. Recomendamos revisar esta página regularmente.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">11. Encarregado de Dados (DPO)</h2>
                <p className="text-muted-foreground mb-4">
                  Para questões relacionadas à proteção de dados, entre em contato com nosso Encarregado:
                </p>
                <p className="text-muted-foreground">
                  <strong>Email:</strong> dpo@vitrinedigital.com.br<br />
                  <strong>Endereço:</strong> [Endereço da empresa]
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-xl font-semibold mb-4">12. Contato</h2>
                <p className="text-muted-foreground mb-4">
                  Para dúvidas sobre esta Política de Privacidade:
                </p>
                <p className="text-muted-foreground">
                  <strong>Email:</strong> privacidade@vitrinedigital.com.br<br />
                  <strong>WhatsApp:</strong> (75) 9 9279-4737
                </p>
              </section>

              <div className="border-t pt-6 mt-8">
                <p className="text-sm text-muted-foreground">
                  Veja também nossos{" "}
                  <Link to="/termos" className="text-primary hover:underline">
                    Termos de Uso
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
