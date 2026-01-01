import { Link } from "react-router-dom";
import { 
  Instagram, 
  Facebook, 
  Linkedin, 
  Youtube,
  Store,
  Tag,
  Ticket,
  User,
  HelpCircle,
  Building2,
  CreditCard,
  LayoutDashboard,
  BookOpen,
  Phone,
  Info,
  Shield,
  FileText,
  MessageCircle,
  Heart
} from "lucide-react";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";

const socialLinks = [
  { icon: Instagram, href: "https://instagram.com/vitrinedigital", label: "Instagram" },
  { icon: Facebook, href: "https://facebook.com/vitrinedigital", label: "Facebook" },
  { icon: Linkedin, href: "https://linkedin.com/company/vitrinedigital", label: "LinkedIn" },
  { icon: Youtube, href: "https://youtube.com/@vitrinedigital", label: "YouTube" },
];

export function MarketplaceFooter() {
  const { selectedCitySlug } = useMarketplace();
  const cityPath = selectedCitySlug ? `/${selectedCitySlug}` : "";

  const customerLinks = [
    { icon: Store, label: "Encontrar Lojas", href: cityPath || "/" },
    { icon: Tag, label: "Ofertas e Promoções", href: `${cityPath}/promocoes` },
    { icon: Ticket, label: "Cupons de Desconto", href: `${cityPath}/cupons` },
    { icon: User, label: "Minha Conta", href: "/minha-conta" },
    { icon: HelpCircle, label: "Central de Ajuda", href: "/ajuda" },
  ];

  const merchantLinks = [
    { icon: Building2, label: "Cadastre sua Loja", href: "/para-empresas" },
    { icon: CreditCard, label: "Planos e Preços", href: "/para-empresas#planos" },
    { icon: LayoutDashboard, label: "Painel Administrativo", href: "/admin" },
    { icon: BookOpen, label: "Como Funciona", href: "/para-empresas#como-funciona" },
    { icon: Phone, label: "Contato Comercial", href: "/para-empresas#contato" },
  ];

  const institutionalLinks = [
    { icon: Info, label: "Sobre Nós", href: "/sobre" },
    { icon: Shield, label: "Política de Privacidade", href: "/politica-de-privacidade" },
    { icon: FileText, label: "Termos de Uso", href: "/termos-de-uso" },
    { icon: MessageCircle, label: "FAQ", href: "/ajuda#faq" },
  ];

  return (
    <footer className="bg-slate-900 dark:bg-slate-950 text-slate-200 mt-auto">
      {/* Main Content */}
      <div className="container py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
          {/* Column 1: Brand */}
          <div className="space-y-5">
            <Link to="/" className="inline-block">
              <img 
                src={vitrineLogo} 
                alt="Vitrine Digital" 
                className="h-10 w-auto brightness-0 invert"
              />
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed">
              A maior vitrine digital do Brasil. Conectamos você às melhores lojas e ofertas da sua cidade.
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="w-10 h-10 rounded-full bg-slate-800 hover:bg-primary flex items-center justify-center transition-colors duration-200"
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Column 2: For Customers */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">
              Para Você
            </h3>
            <ul className="space-y-3">
              {customerLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-slate-400 hover:text-white transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <link.icon className="w-4 h-4 text-slate-500 group-hover:text-primary transition-colors" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: For Merchants */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">
              Para Lojistas
            </h3>
            <ul className="space-y-3">
              {merchantLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-slate-400 hover:text-white transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <link.icon className="w-4 h-4 text-slate-500 group-hover:text-primary transition-colors" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Institutional */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">
              Institucional
            </h3>
            <ul className="space-y-3">
              {institutionalLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-slate-400 hover:text-white transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <link.icon className="w-4 h-4 text-slate-500 group-hover:text-primary transition-colors" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-800">
        <div className="container py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-500 text-center md:text-left">
              © {new Date().getFullYear()} Vitrine Digital. Todos os direitos reservados.
            </p>
            <p className="text-sm text-slate-500 flex items-center gap-1">
              Feito com <Heart className="w-4 h-4 text-red-500 fill-red-500" /> no Brasil
            </p>
            {/* Mobile social links */}
            <div className="flex items-center gap-3 md:hidden">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="text-slate-500 hover:text-white transition-colors"
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
