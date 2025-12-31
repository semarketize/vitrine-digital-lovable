import { Link } from "react-router-dom";
import { 
  Instagram, 
  Facebook, 
  Youtube, 
  Globe, 
  Phone, 
  Mail, 
  Clock,
  Shield,
  CheckCircle,
  MessageCircle,
  MapPin
} from "lucide-react";
import { formatBusinessHours } from "@/lib/businessHours";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

interface StoreFooterProps {
  store: {
    id: string;
    name: string;
    slug: string;
    logo_url?: string | null;
    description?: string | null;
    primary_color?: string | null;
    whatsapp?: string | null;
    phone?: string | null;
    contact_email?: string | null;
    business_hours?: Record<string, { open: string; close: string }> | null;
    cnpj?: string | null;
    city?: string | null;
    state?: string | null;
    payment_methods?: string[] | null;
    youtube_url?: string | null;
  };
  socialLinks?: {
    instagram_url?: string | null;
    facebook_url?: string | null;
    tiktok_url?: string | null;
    website_url?: string | null;
  };
  hasCoupons?: boolean;
}

const formatCNPJ = (cnpj: string) => {
  const cleaned = cnpj.replace(/\D/g, '');
  if (cleaned.length !== 14) return cnpj;
  return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
};

const formatPhone = (phone: string) => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  }
  if (cleaned.length === 10) {
    return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return phone;
};

const PaymentIcon = ({ method }: { method: string }) => {
  const iconClass = "w-8 h-6 rounded bg-white/10 flex items-center justify-center text-xs font-medium";
  
  switch (method) {
    case 'pix':
      return <div className={iconClass} title="PIX">PIX</div>;
    case 'money':
      return <div className={iconClass} title="Dinheiro">💵</div>;
    case 'credit':
      return <div className={iconClass} title="Cartão de Crédito">💳</div>;
    case 'debit':
      return <div className={iconClass} title="Cartão de Débito">💳</div>;
    case 'boleto':
      return <div className={iconClass} title="Boleto">📄</div>;
    default:
      return null;
  }
};

export const StoreFooter = ({ store, socialLinks, hasCoupons }: StoreFooterProps) => {
  const currentYear = new Date().getFullYear();
  const primaryColor = store.primary_color || '#3b82f6';
  
  // Check if there's any social link
  const hasSocialLinks = socialLinks?.instagram_url || 
    socialLinks?.facebook_url || 
    socialLinks?.tiktok_url || 
    socialLinks?.website_url || 
    store.youtube_url;

  // Check if there's contact info
  const hasContactInfo = store.phone || store.whatsapp || store.contact_email;

  // Format business hours for display
  const formattedHours = store.business_hours ? formatBusinessHours(store.business_hours) : null;

  // Payment methods
  const paymentMethods = store.payment_methods || ['pix', 'money'];

  return (
    <footer 
      className="w-full mt-8 text-white"
      style={{ backgroundColor: primaryColor }}
    >
      <div className="container mx-auto px-4 py-8 lg:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1 - Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {store.logo_url ? (
                <img 
                  src={store.logo_url} 
                  alt={store.name} 
                  className="w-12 h-12 rounded-lg object-cover bg-white/10"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center text-xl font-bold">
                  {store.name.charAt(0).toUpperCase()}
                </div>
              )}
              <h3 className="text-xl font-bold">{store.name}</h3>
            </div>
            
            {store.description && (
              <p className="text-sm text-white/80 line-clamp-3">
                {store.description}
              </p>
            )}

            {/* Social Links */}
            {hasSocialLinks && (
              <div className="flex items-center gap-3 pt-2">
                {socialLinks?.instagram_url && (
                  <a 
                    href={socialLinks.instagram_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    aria-label="Instagram"
                  >
                    <Instagram className="w-5 h-5" />
                  </a>
                )}
                {socialLinks?.facebook_url && (
                  <a 
                    href={socialLinks.facebook_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    aria-label="Facebook"
                  >
                    <Facebook className="w-5 h-5" />
                  </a>
                )}
                {socialLinks?.tiktok_url && (
                  <a 
                    href={socialLinks.tiktok_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    aria-label="TikTok"
                  >
                    <TikTokIcon className="w-5 h-5" />
                  </a>
                )}
                {store.youtube_url && (
                  <a 
                    href={store.youtube_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    aria-label="YouTube"
                  >
                    <Youtube className="w-5 h-5" />
                  </a>
                )}
                {socialLinks?.website_url && (
                  <a 
                    href={socialLinks.website_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    aria-label="Website"
                  >
                    <Globe className="w-5 h-5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Column 2 - Institutional */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Institucional</h4>
            <ul className="space-y-2">
              <li>
                <Link 
                  to={`/store/${store.slug}/sobre`}
                  className="text-sm text-white/80 hover:text-white transition-colors"
                >
                  Sobre Nós
                </Link>
              </li>
              <li>
                <Link 
                  to="/privacidade"
                  className="text-sm text-white/80 hover:text-white transition-colors"
                >
                  Política de Privacidade
                </Link>
              </li>
              <li>
                <Link 
                  to="/termos"
                  className="text-sm text-white/80 hover:text-white transition-colors"
                >
                  Termos de Uso
                </Link>
              </li>
              {hasCoupons && (
                <li>
                  <Link 
                    to={`/store/${store.slug}?cupons=1`}
                    className="text-sm text-white/80 hover:text-white transition-colors"
                  >
                    Cupons de Desconto
                  </Link>
                </li>
              )}
              {store.whatsapp && (
                <li>
                  <a 
                    href={`https://wa.me/${store.whatsapp.replace(/\D/g, '')}?text=Olá! Vim pela loja online.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-white/80 hover:text-white transition-colors"
                  >
                    Fale Conosco
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Column 3 - Contact & Hours */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Atendimento</h4>
            
            {hasContactInfo && (
              <ul className="space-y-3">
                {store.phone && (
                  <li className="flex items-center gap-2 text-sm text-white/80">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <a href={`tel:${store.phone.replace(/\D/g, '')}`} className="hover:text-white transition-colors">
                      {formatPhone(store.phone)}
                    </a>
                  </li>
                )}
                {store.whatsapp && (
                  <li className="flex items-center gap-2 text-sm text-white/80">
                    <MessageCircle className="w-4 h-4 flex-shrink-0" />
                    <a 
                      href={`https://wa.me/${store.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      WhatsApp
                    </a>
                  </li>
                )}
                {store.contact_email && (
                  <li className="flex items-center gap-2 text-sm text-white/80">
                    <Mail className="w-4 h-4 flex-shrink-0" />
                    <a href={`mailto:${store.contact_email}`} className="hover:text-white transition-colors truncate">
                      {store.contact_email}
                    </a>
                  </li>
                )}
              </ul>
            )}

            {/* Business Hours */}
            {formattedHours && (
              <div className="pt-2">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm font-medium">Horário de Funcionamento</span>
                </div>
                <div className="text-xs text-white/70 space-y-1">
                  {formattedHours.split('\n').slice(0, 4).map((line, idx) => (
                    <p key={idx}>{line}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Location */}
            {(store.city || store.state) && (
              <div className="flex items-center gap-2 text-sm text-white/80 pt-2">
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span>
                  {[store.city, store.state].filter(Boolean).join(' - ')}
                </span>
              </div>
            )}
          </div>

          {/* Column 4 - Payment & Security */}
          <div className="space-y-4">
            <div>
              <h4 className="text-lg font-semibold mb-3">Formas de Pagamento</h4>
              <div className="flex flex-wrap gap-2">
                {paymentMethods.map((method) => (
                  <PaymentIcon key={method} method={method} />
                ))}
              </div>
            </div>

            <div className="pt-4">
              <h4 className="text-lg font-semibold mb-3">Segurança</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-white/80">
                  <CheckCircle className="w-4 h-4 text-green-300" />
                  <span>Loja Verificada</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-white/80">
                  <Shield className="w-4 h-4 text-green-300" />
                  <span>Compra Segura</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-1">
              <span>© {currentYear} {store.name}.</span>
              {store.cnpj && (
                <span>CNPJ: {formatCNPJ(store.cnpj)}</span>
              )}
              <span>Todos os direitos reservados.</span>
            </div>
            <div className="flex items-center gap-1">
              <span>Tecnologia</span>
              <Link 
                to="/" 
                className="font-medium text-white/80 hover:text-white transition-colors"
              >
                Vitrine Digital
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
