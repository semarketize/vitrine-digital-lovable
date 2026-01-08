import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Image as ImageIcon, Plus, Trash2, Edit, Bell, Globe, MapPin, Map, Calendar, Eye, X, RefreshCw, AlertTriangle, CheckCircle2, Loader2, Smartphone, Monitor, Info } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { validateImage, IMAGE_REQUIREMENTS, formatDimensionsHint, type ImageValidationResult } from "@/lib/imageValidation";
import { compressImage, formatFileSize } from "@/lib/imageCompression";
import NotificationsManager from "@/components/superadmin/NotificationsManager";
import FeaturedBannersManager from "@/components/superadmin/FeaturedBannersManager";
import FeaturedStoresManager from "@/components/superadmin/FeaturedStoresManager";

interface MarketingBannerType {
  id: string;
  title: string;
  image_url: string;
  admin_image_url: string | null;
  link_url: string | null;
  position: string | null;
  page_placement: string | null;
  mobile_only: boolean | null;
  is_active: boolean | null;
  display_order: number | null;
  start_date: string | null;
  end_date: string | null;
  has_date_range: boolean | null;
  target_type: string | null;
  target_states: string[] | null;
  target_cities: string[] | null;
  created_at: string | null;
}

interface MarketingPopupType {
  id: string;
  title: string | null;
  content: string | null;
  image_url: string | null;
  image_height: string | null;
  image_link_url: string | null;
  popup_type: string | null;
  button_text: string | null;
  button_url: string | null;
  position: string | null;
  display_frequency: string | null;
  is_active: boolean | null;
  start_date: string | null;
  end_date: string | null;
  has_date_range: boolean | null;
  target_type: string | null;
  target_states: string[] | null;
  target_cities: string[] | null;
  created_at: string | null;
}

const BRAZILIAN_STATES = [
  { value: "AC", label: "Acre" },
  { value: "AL", label: "Alagoas" },
  { value: "AP", label: "Amapá" },
  { value: "AM", label: "Amazonas" },
  { value: "BA", label: "Bahia" },
  { value: "CE", label: "Ceará" },
  { value: "DF", label: "Distrito Federal" },
  { value: "ES", label: "Espírito Santo" },
  { value: "GO", label: "Goiás" },
  { value: "MA", label: "Maranhão" },
  { value: "MT", label: "Mato Grosso" },
  { value: "MS", label: "Mato Grosso do Sul" },
  { value: "MG", label: "Minas Gerais" },
  { value: "PA", label: "Pará" },
  { value: "PB", label: "Paraíba" },
  { value: "PR", label: "Paraná" },
  { value: "PE", label: "Pernambuco" },
  { value: "PI", label: "Piauí" },
  { value: "RJ", label: "Rio de Janeiro" },
  { value: "RN", label: "Rio Grande do Norte" },
  { value: "RS", label: "Rio Grande do Sul" },
  { value: "RO", label: "Rondônia" },
  { value: "RR", label: "Roraima" },
  { value: "SC", label: "Santa Catarina" },
  { value: "SP", label: "São Paulo" },
  { value: "SE", label: "Sergipe" },
  { value: "TO", label: "Tocantins" },
];

// Page placement options for banners
const PAGE_PLACEMENT_OPTIONS = [
  { value: "home", label: "Página Inicial (Home)" },
  { value: "category", label: "Páginas de Categoria" },
  { value: "promotions", label: "Página de Promoções" },
  { value: "coupons", label: "Página de Cupons" },
  { value: "search", label: "Página de Busca" },
  { value: "all", label: "Todas as Páginas Internas" },
];

export default function SuperAdminMarketing() {
  const queryClient = useQueryClient();
  const [selectedBanner, setSelectedBanner] = useState<Partial<MarketingBannerType> | null>(null);
  const [selectedPopup, setSelectedPopup] = useState<Partial<MarketingPopupType> | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [adminBannerFile, setAdminBannerFile] = useState<File | null>(null);
  const [adminMobileBannerFile, setAdminMobileBannerFile] = useState<File | null>(null);
  const [mobileBannerFile, setMobileBannerFile] = useState<File | null>(null);
  const [popupFile, setPopupFile] = useState<File | null>(null);
  
  // Banner preview state
  const [bannerPreview, setBannerPreview] = useState({ title: "", imageUrl: "", adminImageUrl: "", adminMobileImageUrl: "", mobileImageUrl: "", linkUrl: "" });
  const [bannerFilePreview, setBannerFilePreview] = useState<string | null>(null);
  const [adminBannerFilePreview, setAdminBannerFilePreview] = useState<string | null>(null);
  const [adminMobileBannerFilePreview, setAdminMobileBannerFilePreview] = useState<string | null>(null);
  const [mobileBannerFilePreview, setMobileBannerFilePreview] = useState<string | null>(null);
  const [bannerValidation, setBannerValidation] = useState<ImageValidationResult | null>(null);
  const [adminBannerValidation, setAdminBannerValidation] = useState<ImageValidationResult | null>(null);
  const [adminMobileBannerValidation, setAdminMobileBannerValidation] = useState<ImageValidationResult | null>(null);
  const [mobileBannerValidation, setMobileBannerValidation] = useState<ImageValidationResult | null>(null);
  const [bannerPosition, setBannerPosition] = useState<string>("marketplace");
  const [bannerPagePlacement, setBannerPagePlacement] = useState<string>("home");
  const [bannerMobileOnly, setBannerMobileOnly] = useState<boolean>(false);
  const [bannerPageFilter, setBannerPageFilter] = useState<string>("all");
  
  // Popup preview state
  const [popupPreview, setPopupPreview] = useState({ 
    popupType: "standard", 
    title: "", 
    content: "", 
    buttonText: "Entendi", 
    imageUrl: "", 
    imageHeight: "h-48",
    imageLinkUrl: ""
  });
  const [popupFilePreview, setPopupFilePreview] = useState<string | null>(null);
  const [popupValidation, setPopupValidation] = useState<ImageValidationResult | null>(null);
  
  // Popup type options
  const POPUP_TYPE_OPTIONS = [
    { value: "standard", label: "Padrão (título, texto e botão)" },
    { value: "image_only", label: "Apenas Imagem (imagem clicável)" },
  ];
  
  // Image height options for popup
  const IMAGE_HEIGHT_OPTIONS = [
    { value: "h-32", label: "Pequena (128px)" },
    { value: "h-48", label: "Média (192px)" },
    { value: "h-64", label: "Grande (256px)" },
  ];
  
  // Geo-targeting state for banners
  const [targetType, setTargetType] = useState<string>("all");
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  
  // Geo-targeting state for popups
  const [popupTargetType, setPopupTargetType] = useState<string>("all");
  const [popupSelectedStates, setPopupSelectedStates] = useState<string[]>([]);
  const [popupSelectedCities, setPopupSelectedCities] = useState<string[]>([]);
  
  // Date range toggle states
  const [bannerHasDateRange, setBannerHasDateRange] = useState(false);
  const [popupHasDateRange, setPopupHasDateRange] = useState(false);
  
  // Compression states
  const [isCompressingBanner, setIsCompressingBanner] = useState(false);
  const [isCompressingAdminBanner, setIsCompressingAdminBanner] = useState(false);
  const [isCompressingMobileBanner, setIsCompressingMobileBanner] = useState(false);
  const [isCompressingPopup, setIsCompressingPopup] = useState(false);

  // Handle marketplace banner file selection with compression and validation
  const handleBannerFileChange = async (file: File | null) => {
    if (!file) {
      setBannerFile(null);
      setBannerValidation(null);
      return;
    }
    
    setIsCompressingBanner(true);
    const toastId = toast.loading("Otimizando imagem do marketplace...");
    
    try {
      const compressionResult = await compressImage(file, 'banner');
      setBannerFile(compressionResult.file);
      
      const result = await validateImage(compressionResult.file, IMAGE_REQUIREMENTS.standardBanner);
      setBannerValidation(result);
      
      toast.dismiss(toastId);
      
      if (compressionResult.savings > 0) {
        toast.success(`✓ Imagem otimizada: ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% menor)`);
      }
      
      if (result.severity === 'error') {
        toast.error(result.message);
      } else if (result.severity === 'warning') {
        toast.warning(result.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    } finally {
      setIsCompressingBanner(false);
    }
  };

  // Handle admin banner file selection with compression and validation
  const handleAdminBannerFileChange = async (file: File | null) => {
    if (!file) {
      setAdminBannerFile(null);
      setAdminBannerValidation(null);
      return;
    }
    
    setIsCompressingAdminBanner(true);
    const toastId = toast.loading("Otimizando imagem do admin...");
    
    try {
      const compressionResult = await compressImage(file, 'banner');
      setAdminBannerFile(compressionResult.file);
      
      const result = await validateImage(compressionResult.file, IMAGE_REQUIREMENTS.standardBanner);
      setAdminBannerValidation(result);
      
      toast.dismiss(toastId);
      
      if (compressionResult.savings > 0) {
        toast.success(`✓ Imagem otimizada: ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% menor)`);
      }
      
      if (result.severity === 'error') {
        toast.error(result.message);
      } else if (result.severity === 'warning') {
        toast.warning(result.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    } finally {
      setIsCompressingAdminBanner(false);
    }
  };

  // Handle admin mobile banner file selection with compression and validation
  const handleAdminMobileBannerFileChange = async (file: File | null) => {
    if (!file) {
      setAdminMobileBannerFile(null);
      setAdminMobileBannerValidation(null);
      return;
    }
    
    const toastId = toast.loading("Otimizando imagem admin mobile...");
    
    try {
      const compressionResult = await compressImage(file, 'banner');
      setAdminMobileBannerFile(compressionResult.file);
      
      const result = await validateImage(compressionResult.file, IMAGE_REQUIREMENTS.mobileBanner);
      setAdminMobileBannerValidation(result);
      
      toast.dismiss(toastId);
      
      if (compressionResult.savings > 0) {
        toast.success(`✓ Imagem otimizada: ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% menor)`);
      }
      
      if (result.severity === 'error') {
        toast.error(result.message);
      } else if (result.severity === 'warning') {
        toast.warning(result.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    }
  };

  // Handle mobile banner file selection with compression and validation
  const handleMobileBannerFileChange = async (file: File | null) => {
    if (!file) {
      setMobileBannerFile(null);
      setMobileBannerValidation(null);
      return;
    }
    
    setIsCompressingMobileBanner(true);
    const toastId = toast.loading("Otimizando imagem mobile...");
    
    try {
      const compressionResult = await compressImage(file, 'banner');
      setMobileBannerFile(compressionResult.file);
      
      const result = await validateImage(compressionResult.file, IMAGE_REQUIREMENTS.mobileBanner);
      setMobileBannerValidation(result);
      
      toast.dismiss(toastId);
      
      if (compressionResult.savings > 0) {
        toast.success(`✓ Imagem otimizada: ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% menor)`);
      }
      
      if (result.severity === 'error') {
        toast.error(result.message);
      } else if (result.severity === 'warning') {
        toast.warning(result.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem mobile");
      console.error(error);
    } finally {
      setIsCompressingMobileBanner(false);
    }
  };

  // Handle popup file selection with compression and validation
  const handlePopupFileChange = async (file: File | null) => {
    if (!file) {
      setPopupFile(null);
      setPopupValidation(null);
      return;
    }
    
    setIsCompressingPopup(true);
    const toastId = toast.loading("Otimizando imagem...");
    
    try {
      const compressionResult = await compressImage(file, 'popup');
      setPopupFile(compressionResult.file);
      
      const result = await validateImage(compressionResult.file, IMAGE_REQUIREMENTS.marketingPopup);
      setPopupValidation(result);
      
      toast.dismiss(toastId);
      
      if (compressionResult.savings > 0) {
        toast.success(`✓ Imagem otimizada: ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% menor)`);
      }
      
      if (result.severity === 'error') {
        toast.error(result.message);
      } else if (result.severity === 'warning') {
        toast.warning(result.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    } finally {
      setIsCompressingPopup(false);
    }
  };

  // Fetch marketplace cities
  const { data: cities } = useQuery({
    queryKey: ["marketplace-cities-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("*")
        .eq("is_active", true)
        .gt("stores_count", 0)
        .order("name", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Fetch banners
  const { data: banners } = useQuery({
    queryKey: ["marketing-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_banners")
        .select("*")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Fetch popups
  const { data: popups } = useQuery({
    queryKey: ["marketing-popups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_popups")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch notifications
  const { data: notifications } = useQuery({
    queryKey: ["marketing-notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_notifications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Reset geo-targeting and preview when banner changes
  useEffect(() => {
    if (selectedBanner) {
      setTargetType(selectedBanner.target_type || "all");
      setSelectedStates(selectedBanner.target_states || []);
      setSelectedCities(selectedBanner.target_cities || []);
      setBannerPosition(selectedBanner.position || "marketplace");
      setBannerHasDateRange(selectedBanner.has_date_range || false);
      setBannerPagePlacement(selectedBanner.page_placement || "home");
      setBannerMobileOnly(selectedBanner.mobile_only || false);
      setBannerPreview({
        title: selectedBanner.title || "",
        imageUrl: selectedBanner.image_url || "",
        adminImageUrl: selectedBanner.admin_image_url || "",
        adminMobileImageUrl: (selectedBanner as any).admin_mobile_image_url || "",
        mobileImageUrl: (selectedBanner as any).mobile_image_url || "",
        linkUrl: selectedBanner.link_url || ""
      });
    } else {
      setTargetType("all");
      setSelectedStates([]);
      setSelectedCities([]);
      setBannerPosition("marketplace");
      setBannerHasDateRange(false);
      setBannerPagePlacement("home");
      setBannerMobileOnly(false);
      setBannerPreview({ title: "", imageUrl: "", adminImageUrl: "", adminMobileImageUrl: "", mobileImageUrl: "", linkUrl: "" });
      setBannerFilePreview(null);
      setAdminBannerFilePreview(null);
      setAdminMobileBannerFilePreview(null);
      setMobileBannerFilePreview(null);
      setAdminBannerFile(null);
      setAdminMobileBannerFile(null);
      setMobileBannerFile(null);
    }
  }, [selectedBanner]);

  // Reset geo-targeting and preview when popup changes
  useEffect(() => {
    if (selectedPopup) {
      setPopupTargetType(selectedPopup.target_type || "all");
      setPopupSelectedStates(selectedPopup.target_states || []);
      setPopupSelectedCities(selectedPopup.target_cities || []);
      setPopupHasDateRange(selectedPopup.has_date_range || false);
      setPopupPreview({
        popupType: selectedPopup.popup_type || "standard",
        title: selectedPopup.title || "",
        content: selectedPopup.content || "",
        buttonText: selectedPopup.button_text || "Entendi",
        imageUrl: selectedPopup.image_url || "",
        imageHeight: selectedPopup.image_height || "h-48",
        imageLinkUrl: selectedPopup.image_link_url || ""
      });
    } else {
      setPopupTargetType("all");
      setPopupSelectedStates([]);
      setPopupSelectedCities([]);
      setPopupHasDateRange(false);
      setPopupPreview({ popupType: "standard", title: "", content: "", buttonText: "Entendi", imageUrl: "", imageHeight: "h-48", imageLinkUrl: "" });
      setPopupFilePreview(null);
    }
  }, [selectedPopup]);

  // Handle marketplace banner file preview
  useEffect(() => {
    if (bannerFile) {
      const url = URL.createObjectURL(bannerFile);
      setBannerFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setBannerFilePreview(null);
  }, [bannerFile]);

  // Handle admin banner file preview
  useEffect(() => {
    if (adminBannerFile) {
      const url = URL.createObjectURL(adminBannerFile);
      setAdminBannerFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setAdminBannerFilePreview(null);
  }, [adminBannerFile]);

  // Handle admin mobile banner file preview
  useEffect(() => {
    if (adminMobileBannerFile) {
      const url = URL.createObjectURL(adminMobileBannerFile);
      setAdminMobileBannerFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setAdminMobileBannerFilePreview(null);
  }, [adminMobileBannerFile]);

  // Handle mobile banner file preview
  useEffect(() => {
    if (mobileBannerFile) {
      const url = URL.createObjectURL(mobileBannerFile);
      setMobileBannerFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setMobileBannerFilePreview(null);
  }, [mobileBannerFile]);

  // Handle popup file preview
  useEffect(() => {
    if (popupFile) {
      const url = URL.createObjectURL(popupFile);
      setPopupFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setPopupFilePreview(null);
  }, [popupFile]);

  // Upload image mutation
  const uploadImage = async (file: File, bucket: string) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  };

  // Create/Update banner mutation
  const saveBannerMutation = useMutation({
    mutationFn: async (data: any) => {
      let imageUrl = data.image_url;
      let adminImageUrl = data.admin_image_url;
      let adminMobileImageUrl = data.admin_mobile_image_url;
      let mobileImageUrl = data.mobile_image_url;

      // Upload marketplace banner if provided
      if (bannerFile) {
        imageUrl = await uploadImage(bannerFile, "marketing-assets");
      }

      // Upload admin banner if provided
      if (adminBannerFile) {
        adminImageUrl = await uploadImage(adminBannerFile, "marketing-assets");
      }

      // Upload admin mobile banner if provided
      if (adminMobileBannerFile) {
        adminMobileImageUrl = await uploadImage(adminMobileBannerFile, "marketing-assets");
      }

      // Upload mobile banner if provided
      if (mobileBannerFile) {
        mobileImageUrl = await uploadImage(mobileBannerFile, "marketing-assets");
      }

      const bannerData = {
        ...data,
        image_url: imageUrl,
        admin_image_url: adminImageUrl,
        admin_mobile_image_url: adminMobileImageUrl,
        mobile_image_url: mobileImageUrl,
        target_type: targetType,
        target_states: targetType === "state" ? selectedStates : [],
        target_cities: targetType === "city" ? selectedCities : [],
        page_placement: bannerPagePlacement,
        mobile_only: bannerMobileOnly,
      };

      if (data.id) {
        const { error } = await supabase
          .from("marketing_banners")
          .update(bannerData)
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketing_banners")
          .insert(bannerData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-banners"] });
      toast.success("Banner salvo com sucesso!");
      setSelectedBanner(null);
      setBannerFile(null);
      setAdminBannerFile(null);
      setAdminMobileBannerFile(null);
      setMobileBannerFile(null);
      setTargetType("all");
      setSelectedStates([]);
      setSelectedCities([]);
      setBannerPosition("marketplace");
      setBannerPagePlacement("home");
      setBannerMobileOnly(false);
    },
    onError: (error) => {
      toast.error("Erro ao salvar banner");
      console.error(error);
    },
  });

  // Delete banner mutation
  const deleteBannerMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketing_banners")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-banners"] });
      toast.success("Banner excluído!");
    },
  });

  // Create/Update popup mutation
  const savePopupMutation = useMutation({
    mutationFn: async (data: any) => {
      let imageUrl = data.image_url;

      if (popupFile) {
        imageUrl = await uploadImage(popupFile, "marketing-assets");
      }

      const popupData = {
        ...data,
        image_url: imageUrl,
        target_type: popupTargetType,
        target_states: popupTargetType === "state" ? popupSelectedStates : [],
        target_cities: popupTargetType === "city" ? popupSelectedCities : [],
      };

      if (data.id) {
        const { error } = await supabase
          .from("marketing_popups")
          .update(popupData)
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketing_popups")
          .insert(popupData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-popups"] });
      toast.success("Pop-up salvo com sucesso!");
      setSelectedPopup(null);
      setPopupFile(null);
      setPopupTargetType("all");
      setPopupSelectedStates([]);
      setPopupSelectedCities([]);
    },
    onError: (error) => {
      toast.error("Erro ao salvar pop-up");
      console.error(error);
    },
  });

  // Delete popup mutation
  const deletePopupMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketing_popups")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-popups"] });
      toast.success("Pop-up excluído!");
    },
  });

  const getGeoTargetBadge = (banner: any) => {
    const type = banner.target_type || "all";
    if (type === "all") {
      return <Badge variant="outline" className="gap-1"><Globe className="h-3 w-3" /> Global</Badge>;
    }
    if (type === "state") {
      const count = banner.target_states?.length || 0;
      return <Badge variant="secondary" className="gap-1"><Map className="h-3 w-3" /> {count} estado{count !== 1 ? "s" : ""}</Badge>;
    }
    if (type === "city") {
      const count = banner.target_cities?.length || 0;
      return <Badge variant="secondary" className="gap-1"><MapPin className="h-3 w-3" /> {count} cidade{count !== 1 ? "s" : ""}</Badge>;
    }
    return null;
  };

  const toggleState = (state: string) => {
    setSelectedStates(prev => 
      prev.includes(state) 
        ? prev.filter(s => s !== state)
        : [...prev, state]
    );
  };

  const toggleCity = (citySlug: string) => {
    setSelectedCities(prev => 
      prev.includes(citySlug) 
        ? prev.filter(c => c !== citySlug)
        : [...prev, citySlug]
    );
  };

  const togglePopupState = (state: string) => {
    setPopupSelectedStates(prev => 
      prev.includes(state) 
        ? prev.filter(s => s !== state)
        : [...prev, state]
    );
  };

  const togglePopupCity = (citySlug: string) => {
    setPopupSelectedCities(prev => 
      prev.includes(citySlug) 
        ? prev.filter(c => c !== citySlug)
        : [...prev, citySlug]
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
          📢 Marketing
        </h1>
        <p className="text-muted-foreground">Gerenciar banners, pop-ups e notificações</p>
      </div>

      <Tabs defaultValue="banners" className="space-y-4">
        <TabsList>
          <TabsTrigger value="banners">Banners</TabsTrigger>
          <TabsTrigger value="featured">Em Destaque</TabsTrigger>
          <TabsTrigger value="featured-stores">Vitrines Famosas</TabsTrigger>
          <TabsTrigger value="popups">Pop-ups</TabsTrigger>
          <TabsTrigger value="notifications">Notificações</TabsTrigger>
        </TabsList>

        {/* Banners Tab */}
        <TabsContent value="banners" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={!!selectedBanner} onOpenChange={(open) => !open && setSelectedBanner(null)}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedBanner({})}>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Banner
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{selectedBanner?.id ? "Editar" : "Novo"} Banner</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    id="banner-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.currentTarget);
                      const startDate = formData.get("start_date") as string;
                      const endDate = formData.get("end_date") as string;
                      saveBannerMutation.mutate({
                        id: selectedBanner?.id,
                        title: formData.get("title"),
                        link_url: formData.get("link_url"),
                        position: bannerPosition,
                        display_order: Number(formData.get("display_order")),
                        is_active: formData.get("is_active") === "on",
                        image_url: selectedBanner?.image_url,
                        admin_image_url: selectedBanner?.admin_image_url,
                        mobile_image_url: (selectedBanner as any)?.mobile_image_url,
                        has_date_range: bannerHasDateRange,
                        start_date: bannerHasDateRange && startDate ? new Date(startDate).toISOString() : null,
                        end_date: bannerHasDateRange && endDate ? new Date(endDate).toISOString() : null,
                      });
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <Label htmlFor="title">Título</Label>
                      <Input 
                        id="title" 
                        name="title" 
                        value={bannerPreview.title}
                        onChange={(e) => setBannerPreview(prev => ({ ...prev, title: e.target.value }))}
                        required 
                      />
                    </div>
                    {/* Position selector - controls which image fields show */}
                    <div>
                      <Label htmlFor="position">Onde exibir</Label>
                      <Select value={bannerPosition} onValueChange={setBannerPosition}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="marketplace">Marketplace</SelectItem>
                          <SelectItem value="admin">Painel Admin</SelectItem>
                          <SelectItem value="both">Ambos</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Page Placement - only for marketplace banners */}
                    {(bannerPosition === "marketplace" || bannerPosition === "both") && (
                      <div className="space-y-2 p-4 border rounded-lg bg-green-50/50 dark:bg-green-950/20">
                        <Label className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-green-600" />
                          Página de Exibição
                        </Label>
                        <Select value={bannerPagePlacement} onValueChange={setBannerPagePlacement}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PAGE_PLACEMENT_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          {bannerPagePlacement === "home" && "Exibido na página inicial de cada cidade"}
                          {bannerPagePlacement === "category" && "Exibido nas páginas de categorias (Restaurantes, Moda, etc.)"}
                          {bannerPagePlacement === "promotions" && "Exibido na página de promoções"}
                          {bannerPagePlacement === "coupons" && "Exibido na página de cupons"}
                          {bannerPagePlacement === "search" && "Exibido na página de busca"}
                          {bannerPagePlacement === "all" && "Exibido em todas as páginas internas (exceto home)"}
                        </p>

                        {/* Mobile Only Toggle */}
                        <div className="flex items-center justify-between pt-2 border-t">
                          <div>
                            <Label htmlFor="mobile_only" className="text-sm">Apenas Mobile</Label>
                            <p className="text-xs text-muted-foreground">
                              Exibir apenas em dispositivos móveis
                            </p>
                          </div>
                          <Switch
                            id="mobile_only"
                            checked={bannerMobileOnly}
                            onCheckedChange={setBannerMobileOnly}
                          />
                        </div>
                      </div>
                    )}

                    {/* Responsive Image System Explanation */}
                    {(bannerPosition === "marketplace" || bannerPosition === "both") && (
                      <div className="p-3 bg-muted/50 rounded-lg border space-y-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Info className="h-4 w-4 text-blue-500" />
                          Como funciona o sistema de imagens
                        </div>
                        <ul className="text-xs text-muted-foreground space-y-1 ml-6 list-disc">
                          <li><strong>Desktop:</strong> Exibida apenas em telas maiores que 768px (computadores e tablets grandes)</li>
                          <li><strong>Mobile:</strong> Exibida apenas em telas menores que 768px (celulares e tablets pequenos)</li>
                          <li>O sistema escolhe automaticamente a imagem correta - nunca são exibidas ao mesmo tempo</li>
                        </ul>
                      </div>
                    )}

                    {/* Marketplace Banner Image - shown for marketplace or both */}
                    {(bannerPosition === "marketplace" || bannerPosition === "both") && (
                      <div className="space-y-2 p-4 border rounded-lg bg-blue-50/50 dark:bg-blue-950/20">
                        <Label className="flex items-center gap-2">
                          <Monitor className="h-4 w-4 text-blue-600" />
                          Imagem Desktop (Marketplace)
                          <Badge variant="outline" className="text-xs font-normal">≥768px</Badge>
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {formatDimensionsHint(IMAGE_REQUIREMENTS.standardBanner)}
                        </p>
                        {(bannerFilePreview || bannerPreview.imageUrl) ? (
                          <div className="mt-2 space-y-2">
                            <div className="relative inline-block">
                              <img 
                                src={bannerFilePreview || bannerPreview.imageUrl} 
                                alt="Preview Marketplace" 
                                className="h-20 rounded border"
                              />
                            </div>
                            {bannerValidation && (
                              <Alert variant={bannerValidation.severity === 'error' ? 'destructive' : 'default'} className="py-2">
                                {bannerValidation.severity === 'error' ? (
                                  <AlertTriangle className="h-4 w-4" />
                                ) : bannerValidation.severity === 'warning' ? (
                                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                                )}
                                <AlertDescription className="text-xs">
                                  {bannerValidation.message}
                                </AlertDescription>
                              </Alert>
                            )}
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => document.getElementById('banner-image-replace')?.click()}
                              >
                                <RefreshCw className="h-3 w-3 mr-1" />
                                Trocar
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setBannerFile(null);
                                  setBannerFilePreview(null);
                                  setBannerValidation(null);
                                  setBannerPreview(prev => ({ ...prev, imageUrl: "" }));
                                  if (selectedBanner) {
                                    setSelectedBanner({ ...selectedBanner, image_url: null });
                                  }
                                }}
                              >
                                <X className="h-3 w-3 mr-1" />
                                Remover
                              </Button>
                            </div>
                            <input
                              id="banner-image-replace"
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleBannerFileChange(e.target.files?.[0] || null)}
                            />
                          </div>
                        ) : (
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleBannerFileChange(e.target.files?.[0] || null)}
                          />
                        )}
                      </div>
                    )}

                    {/* Mobile Banner Image - shown for marketplace or both */}
                    {(bannerPosition === "marketplace" || bannerPosition === "both") && (
                      <div className="space-y-2 p-4 border rounded-lg bg-orange-50/50 dark:bg-orange-950/20">
                        <Label className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-orange-600" />
                          Imagem Mobile (Celular)
                          <Badge variant="outline" className="text-xs font-normal">&lt;768px</Badge>
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {formatDimensionsHint(IMAGE_REQUIREMENTS.mobileBanner)}
                        </p>
                        {(mobileBannerFilePreview || bannerPreview.mobileImageUrl) ? (
                          <div className="mt-2 space-y-2">
                            <div className="relative inline-block">
                              <img 
                                src={mobileBannerFilePreview || bannerPreview.mobileImageUrl} 
                                alt="Preview Mobile" 
                                className="h-20 rounded border"
                              />
                            </div>
                            {mobileBannerValidation && (
                              <Alert variant={mobileBannerValidation.severity === 'error' ? 'destructive' : 'default'} className="py-2">
                                {mobileBannerValidation.severity === 'error' ? (
                                  <AlertTriangle className="h-4 w-4" />
                                ) : mobileBannerValidation.severity === 'warning' ? (
                                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                                )}
                                <AlertDescription className="text-xs">
                                  {mobileBannerValidation.message}
                                </AlertDescription>
                              </Alert>
                            )}
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => document.getElementById('mobile-banner-image-replace')?.click()}
                              >
                                <RefreshCw className="h-3 w-3 mr-1" />
                                Trocar
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setMobileBannerFile(null);
                                  setMobileBannerFilePreview(null);
                                  setMobileBannerValidation(null);
                                  setBannerPreview(prev => ({ ...prev, mobileImageUrl: "" }));
                                  if (selectedBanner) {
                                    setSelectedBanner({ ...selectedBanner, mobile_image_url: null } as any);
                                  }
                                }}
                              >
                                <X className="h-3 w-3 mr-1" />
                                Remover
                              </Button>
                            </div>
                            <input
                              id="mobile-banner-image-replace"
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleMobileBannerFileChange(e.target.files?.[0] || null)}
                            />
                          </div>
                        ) : (
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleMobileBannerFileChange(e.target.files?.[0] || null)}
                          />
                        )}
                      </div>
                    )}

                    {/* Admin Banner Images - shown for admin or both */}
                    {(bannerPosition === "admin" || bannerPosition === "both") && (
                      <div className="space-y-4 p-4 border rounded-lg bg-purple-50/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Monitor className="h-4 w-4 text-purple-600" />
                          <span className="font-medium text-purple-700">Imagens para Painel Admin</span>
                        </div>
                        
                        {/* Admin Desktop */}
                        <div className="space-y-2">
                          <Label className="flex items-center gap-2">
                            <Monitor className="h-4 w-4 text-purple-500" />
                            Desktop
                            <Badge variant="outline" className="text-xs font-normal">≥768px</Badge>
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            {formatDimensionsHint(IMAGE_REQUIREMENTS.standardBanner)}
                          </p>
                          {(adminBannerFilePreview || bannerPreview.adminImageUrl) ? (
                            <div className="mt-2 space-y-2">
                              <div className="relative inline-block">
                                <img 
                                  src={adminBannerFilePreview || bannerPreview.adminImageUrl} 
                                  alt="Preview Admin Desktop" 
                                  className="h-16 rounded border"
                                />
                              </div>
                              {adminBannerValidation && (
                                <Alert variant={adminBannerValidation.severity === 'error' ? 'destructive' : 'default'} className="py-2">
                                  {adminBannerValidation.severity === 'error' ? (
                                    <AlertTriangle className="h-4 w-4" />
                                  ) : adminBannerValidation.severity === 'warning' ? (
                                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                                  ) : (
                                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                                  )}
                                  <AlertDescription className="text-xs">
                                    {adminBannerValidation.message}
                                  </AlertDescription>
                                </Alert>
                              )}
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => document.getElementById('admin-banner-image-replace')?.click()}
                                >
                                  <RefreshCw className="h-3 w-3 mr-1" />
                                  Trocar
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    setAdminBannerFile(null);
                                    setAdminBannerFilePreview(null);
                                    setAdminBannerValidation(null);
                                    setBannerPreview(prev => ({ ...prev, adminImageUrl: "" }));
                                    if (selectedBanner) {
                                      setSelectedBanner({ ...selectedBanner, admin_image_url: null });
                                    }
                                  }}
                                >
                                  <X className="h-3 w-3 mr-1" />
                                  Remover
                                </Button>
                              </div>
                              <input
                                id="admin-banner-image-replace"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleAdminBannerFileChange(e.target.files?.[0] || null)}
                              />
                            </div>
                          ) : (
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleAdminBannerFileChange(e.target.files?.[0] || null)}
                            />
                          )}
                        </div>

                        {/* Admin Mobile */}
                        <div className="space-y-2 pt-3 border-t border-purple-200/50">
                          <Label className="flex items-center gap-2">
                            <Smartphone className="h-4 w-4 text-purple-500" />
                            Mobile (opcional)
                            <Badge variant="outline" className="text-xs font-normal">&lt;768px</Badge>
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            {formatDimensionsHint(IMAGE_REQUIREMENTS.mobileBanner)}
                          </p>
                          {(adminMobileBannerFilePreview || bannerPreview.adminMobileImageUrl) ? (
                            <div className="mt-2 space-y-2">
                              <div className="relative inline-block">
                                <img 
                                  src={adminMobileBannerFilePreview || bannerPreview.adminMobileImageUrl} 
                                  alt="Preview Admin Mobile" 
                                  className="h-16 rounded border"
                                />
                              </div>
                              {adminMobileBannerValidation && (
                                <Alert variant={adminMobileBannerValidation.severity === 'error' ? 'destructive' : 'default'} className="py-2">
                                  {adminMobileBannerValidation.severity === 'error' ? (
                                    <AlertTriangle className="h-4 w-4" />
                                  ) : adminMobileBannerValidation.severity === 'warning' ? (
                                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                                  ) : (
                                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                                  )}
                                  <AlertDescription className="text-xs">
                                    {adminMobileBannerValidation.message}
                                  </AlertDescription>
                                </Alert>
                              )}
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => document.getElementById('admin-mobile-banner-image-replace')?.click()}
                                >
                                  <RefreshCw className="h-3 w-3 mr-1" />
                                  Trocar
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    setAdminMobileBannerFile(null);
                                    setAdminMobileBannerFilePreview(null);
                                    setAdminMobileBannerValidation(null);
                                    setBannerPreview(prev => ({ ...prev, adminMobileImageUrl: "" }));
                                    if (selectedBanner) {
                                      setSelectedBanner({ ...selectedBanner, admin_mobile_image_url: null } as any);
                                    }
                                  }}
                                >
                                  <X className="h-3 w-3 mr-1" />
                                  Remover
                                </Button>
                              </div>
                              <input
                                id="admin-mobile-banner-image-replace"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleAdminMobileBannerFileChange(e.target.files?.[0] || null)}
                              />
                            </div>
                          ) : (
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleAdminMobileBannerFileChange(e.target.files?.[0] || null)}
                            />
                          )}
                        </div>
                      </div>
                    )}

                    <div>
                      <Label htmlFor="link_url">Link (opcional)</Label>
                      <Input 
                        id="link_url" 
                        name="link_url" 
                        value={bannerPreview.linkUrl}
                        onChange={(e) => setBannerPreview(prev => ({ ...prev, linkUrl: e.target.value }))}
                      />
                    </div>

                  {/* Date Range Section */}
                  <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-base font-medium">Período de Vigência</Label>
                        <p className="text-xs text-muted-foreground">
                          {bannerHasDateRange ? "Definir datas de início e término" : "Vitalício (ativo até desativar)"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          id="banner_has_date_range"
                          checked={bannerHasDateRange}
                          onCheckedChange={setBannerHasDateRange}
                        />
                        <Label htmlFor="banner_has_date_range" className="text-sm">
                          {bannerHasDateRange ? "Com período" : "Vitalício"}
                        </Label>
                      </div>
                    </div>
                    
                    {bannerHasDateRange && (
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                          <Label htmlFor="start_date" className="text-sm">Data de início</Label>
                          <Input
                            id="start_date"
                            name="start_date"
                            type="datetime-local"
                            defaultValue={selectedBanner?.start_date ? new Date(selectedBanner.start_date).toISOString().slice(0, 16) : ""}
                          />
                        </div>
                        <div>
                          <Label htmlFor="end_date" className="text-sm">Data de término</Label>
                          <Input
                            id="end_date"
                            name="end_date"
                            type="datetime-local"
                            defaultValue={selectedBanner?.end_date ? new Date(selectedBanner.end_date).toISOString().slice(0, 16) : ""}
                          />
                        </div>
                      </div>
                    )}
                    
                    {!bannerHasDateRange && (
                      <Badge variant="secondary" className="mt-2">
                        <Calendar className="h-3 w-3 mr-1" />
                        Campanha vitalícia
                      </Badge>
                    )}
                  </div>

                  {/* Geo-Targeting Section */}
                  <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                    <Label className="text-base font-medium">Segmentação Geográfica</Label>
                    <RadioGroup value={targetType} onValueChange={setTargetType} className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="all" id="geo-all" />
                        <Label htmlFor="geo-all" className="flex items-center gap-2 cursor-pointer">
                          <Globe className="h-4 w-4" /> Geral (todos veem)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="state" id="geo-state" />
                        <Label htmlFor="geo-state" className="flex items-center gap-2 cursor-pointer">
                          <Map className="h-4 w-4" /> Por Estado
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="city" id="geo-city" />
                        <Label htmlFor="geo-city" className="flex items-center gap-2 cursor-pointer">
                          <MapPin className="h-4 w-4" /> Por Cidade
                        </Label>
                      </div>
                    </RadioGroup>

                    {/* State Selection */}
                    {targetType === "state" && (
                      <div className="space-y-2">
                        <Label className="text-sm text-muted-foreground">Selecione os estados:</Label>
                        <ScrollArea className="h-48 border rounded-md p-3">
                          <div className="grid grid-cols-2 gap-2">
                            {BRAZILIAN_STATES.map((state) => (
                              <div key={state.value} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`state-${state.value}`}
                                  checked={selectedStates.includes(state.value)}
                                  onCheckedChange={() => toggleState(state.value)}
                                />
                                <Label htmlFor={`state-${state.value}`} className="text-sm cursor-pointer">
                                  {state.label} ({state.value})
                                </Label>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                        {selectedStates.length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {selectedStates.length} estado{selectedStates.length !== 1 ? "s" : ""} selecionado{selectedStates.length !== 1 ? "s" : ""}
                          </p>
                        )}
                      </div>
                    )}

                    {/* City Selection */}
                    {targetType === "city" && (
                      <div className="space-y-2">
                        <Label className="text-sm text-muted-foreground">Selecione as cidades:</Label>
                        {cities && cities.length > 0 ? (
                          <ScrollArea className="h-48 border rounded-md p-3">
                            <div className="space-y-2">
                              {cities.map((city) => (
                                <div key={city.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`city-${city.slug}`}
                                    checked={selectedCities.includes(city.slug)}
                                    onCheckedChange={() => toggleCity(city.slug)}
                                  />
                                  <Label htmlFor={`city-${city.slug}`} className="text-sm cursor-pointer">
                                    {city.name} {city.state && `(${city.state})`}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        ) : (
                          <p className="text-sm text-muted-foreground p-3 border rounded-md">
                            Nenhuma cidade cadastrada com lojas ativas.
                          </p>
                        )}
                        {selectedCities.length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {selectedCities.length} cidade{selectedCities.length !== 1 ? "s" : ""} selecionada{selectedCities.length !== 1 ? "s" : ""}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="display_order">Ordem de exibição</Label>
                    <Input
                      id="display_order"
                      name="display_order"
                      type="number"
                      defaultValue={selectedBanner?.display_order || 0}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Menor número = aparece primeiro</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="is_active" name="is_active" defaultChecked={selectedBanner?.is_active !== false} />
                    <Label htmlFor="is_active">Ativo</Label>
                  </div>
                  <Button type="submit" className="w-full" disabled={saveBannerMutation.isPending}>
                    {saveBannerMutation.isPending ? "Salvando..." : "Salvar Banner"}
                  </Button>
                  </form>

                  {/* Banner Preview */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                      <Eye className="h-4 w-4" />
                      Preview em tempo real
                    </div>
                    
                    {/* Side-by-side preview when both images are available */}
                    {(bannerPosition === "marketplace" || bannerPosition === "both") && 
                     (bannerFilePreview || bannerPreview.imageUrl) && 
                     (mobileBannerFilePreview || bannerPreview.mobileImageUrl) ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Monitor className="h-3 w-3" /> Desktop <Badge variant="outline" className="text-[10px] px-1 py-0">≥768px</Badge>
                            </div>
                            <div className="border rounded-lg overflow-hidden bg-muted/20">
                              <img 
                                src={bannerFilePreview || bannerPreview.imageUrl} 
                                alt="Desktop Preview" 
                                className="w-full aspect-[1920/300] object-cover"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Smartphone className="h-3 w-3" /> Mobile <Badge variant="outline" className="text-[10px] px-1 py-0">&lt;768px</Badge>
                            </div>
                            <div className="border rounded-lg overflow-hidden bg-muted/20">
                              <img 
                                src={mobileBannerFilePreview || bannerPreview.mobileImageUrl} 
                                alt="Mobile Preview" 
                                className="w-full aspect-[1080/500] object-cover"
                              />
                            </div>
                          </div>
                        </div>
                        {bannerPreview.title && (
                          <div className="text-sm font-medium text-center">{bannerPreview.title}</div>
                        )}
                      </div>
                    ) : (
                      <div className="border rounded-lg overflow-hidden bg-muted/20">
                        {(bannerFilePreview || bannerPreview.imageUrl) ? (
                          <div className="relative">
                            <img 
                              src={bannerFilePreview || bannerPreview.imageUrl} 
                              alt="Preview do banner"
                              className="w-full h-48 object-cover"
                            />
                            {bannerPreview.title && (
                              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                                <p className="text-white font-medium truncate">{bannerPreview.title}</p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="h-48 flex flex-col items-center justify-center text-muted-foreground gap-2">
                            <ImageIcon className="h-12 w-12" />
                            <p className="text-sm">Selecione uma imagem</p>
                          </div>
                        )}
                      </div>
                    )}
                    
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p><strong>Título:</strong> {bannerPreview.title || "Não definido"}</p>
                      <p><strong>Link:</strong> {bannerPreview.linkUrl || "Sem link"}</p>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Filter by Page */}
          <div className="flex items-center gap-4 mb-4">
            <Label className="text-sm whitespace-nowrap">Filtrar por página:</Label>
            <Select value={bannerPageFilter} onValueChange={setBannerPageFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as páginas</SelectItem>
                {PAGE_PLACEMENT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {banners
              ?.filter((banner) => bannerPageFilter === "all" || banner.page_placement === bannerPageFilter)
              .map((banner) => {
              const now = new Date();
              const startDate = banner.start_date ? new Date(banner.start_date) : null;
              const endDate = banner.end_date ? new Date(banner.end_date) : null;
              const isScheduled = startDate && startDate > now;
              const isExpired = endDate && endDate < now;
              
              const formatDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
              const getPageLabel = (placement: string) => PAGE_PLACEMENT_OPTIONS.find(p => p.value === placement)?.label || placement;
              
              return (
                <Card key={banner.id} className={isExpired ? "opacity-60" : ""}>
                  <CardHeader className="p-0 relative">
                    <img src={banner.image_url} alt={banner.title} className="w-full h-40 object-cover rounded-t-lg" />
                    {isScheduled && (
                      <Badge className="absolute top-2 left-2 bg-yellow-500">Agendado</Badge>
                    )}
                    {isExpired && (
                      <Badge className="absolute top-2 left-2 bg-red-500">Expirado</Badge>
                    )}
                    {banner.mobile_only && (
                      <Badge className="absolute top-2 right-2 bg-purple-500">📱 Mobile Only</Badge>
                    )}
                    {(banner as any).mobile_image_url && !banner.mobile_only && (
                      <Badge className="absolute top-2 right-2 bg-orange-500 flex items-center gap-1">
                        <Smartphone className="h-3 w-3" /> Responsivo
                      </Badge>
                    )}
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium truncate">{banner.title}</h3>
                      <Badge variant={banner.is_active ? "default" : "secondary"}>
                        {banner.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      <Badge variant="outline" className="text-xs">{banner.position}</Badge>
                      <Badge variant="outline" className="text-xs bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300">
                        {getPageLabel(banner.page_placement || "home")}
                      </Badge>
                      {getGeoTargetBadge(banner)}
                      <Badge variant="outline" className="text-xs">Ordem: {banner.display_order}</Badge>
                    </div>
                    {(startDate || endDate) && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                        <Calendar className="h-3 w-3" />
                        {startDate && endDate ? (
                          <span>{formatDate(startDate)} até {formatDate(endDate)}</span>
                        ) : startDate ? (
                          <span>A partir de {formatDate(startDate)}</span>
                        ) : endDate ? (
                          <span>Até {formatDate(endDate)}</span>
                        ) : null}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setSelectedBanner(banner)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => deleteBannerMutation.mutate(banner.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Featured Banners Tab */}
        <TabsContent value="featured" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Banners em Destaque</CardTitle>
              <CardDescription>
                Carrossel de banners horizontais exibidos na seção "Em Destaque" do marketplace, acima das ofertas do dia.
                No desktop mostra 3 banners, no mobile mostra 1 + início do próximo.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FeaturedBannersManager />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Popups Tab */}
        <TabsContent value="popups" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={!!selectedPopup} onOpenChange={(open) => !open && setSelectedPopup(null)}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedPopup({})}>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Pop-up
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{selectedPopup?.id ? "Editar" : "Novo"} Pop-up</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    id="popup-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.currentTarget);
                      const startDate = formData.get("popup_start_date") as string;
                      const endDate = formData.get("popup_end_date") as string;
                      const isImageOnly = popupPreview.popupType === "image_only";
                      
                      savePopupMutation.mutate({
                        id: selectedPopup?.id,
                        popup_type: popupPreview.popupType,
                        title: isImageOnly ? null : (formData.get("title") || null),
                        content: isImageOnly ? null : (formData.get("content") || null),
                        button_text: isImageOnly ? null : formData.get("button_text"),
                        button_url: isImageOnly ? null : formData.get("button_url"),
                        image_link_url: isImageOnly ? popupPreview.imageLinkUrl || null : null,
                        position: formData.get("position"),
                        display_frequency: formData.get("display_frequency"),
                        is_active: formData.get("is_active") === "on",
                        image_url: selectedPopup?.image_url,
                        image_height: isImageOnly ? null : popupPreview.imageHeight,
                        has_date_range: popupHasDateRange,
                        start_date: popupHasDateRange && startDate ? new Date(startDate).toISOString() : null,
                        end_date: popupHasDateRange && endDate ? new Date(endDate).toISOString() : null,
                      });
                    }}
                    className="space-y-4"
                  >
                    {/* Popup Type Selector */}
                    <div>
                      <Label htmlFor="popup-type">Tipo de Pop-up</Label>
                      <Select 
                        value={popupPreview.popupType} 
                        onValueChange={(value) => setPopupPreview(prev => ({ ...prev, popupType: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {POPUP_TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Standard popup fields */}
                    {popupPreview.popupType === "standard" && (
                      <>
                        <div>
                          <Label htmlFor="popup-title">Título</Label>
                          <Input 
                            id="popup-title" 
                            name="title" 
                            value={popupPreview.title}
                            onChange={(e) => setPopupPreview(prev => ({ ...prev, title: e.target.value }))}
                            required 
                          />
                        </div>
                        <div>
                          <Label htmlFor="content">Conteúdo</Label>
                          <Textarea 
                            id="content" 
                            name="content" 
                            value={popupPreview.content}
                            onChange={(e) => setPopupPreview(prev => ({ ...prev, content: e.target.value }))}
                            required 
                          />
                        </div>
                      </>
                    )}
                    {/* Image field - required for image_only, optional for standard */}
                    <div>
                      <Label htmlFor="popup-image">
                        Imagem {popupPreview.popupType === "image_only" ? "(obrigatório)" : "(opcional)"}
                      </Label>
                      <p className="text-xs text-muted-foreground mb-2">
                        {formatDimensionsHint(IMAGE_REQUIREMENTS.marketingPopup)}
                      </p>
                      {(popupFilePreview || popupPreview.imageUrl) ? (
                        <div className="mt-2 space-y-2">
                          <div className="relative inline-block">
                            <img 
                              src={popupFilePreview || popupPreview.imageUrl} 
                              alt="Preview" 
                              className="h-24 rounded border"
                            />
                          </div>
                          {popupValidation && (
                            <Alert variant={popupValidation.severity === 'error' ? 'destructive' : 'default'} className="py-2">
                              {popupValidation.severity === 'error' ? (
                                <AlertTriangle className="h-4 w-4" />
                              ) : popupValidation.severity === 'warning' ? (
                                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                              )}
                              <AlertDescription className="text-xs">
                                {popupValidation.message}
                              </AlertDescription>
                            </Alert>
                          )}
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => document.getElementById('popup-image-replace')?.click()}
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              Trocar
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                setPopupFile(null);
                                setPopupFilePreview(null);
                                setPopupValidation(null);
                                setPopupPreview(prev => ({ ...prev, imageUrl: "" }));
                                if (selectedPopup) {
                                  setSelectedPopup({ ...selectedPopup, image_url: null });
                                }
                              }}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Remover
                            </Button>
                          </div>
                          <input
                            id="popup-image-replace"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePopupFileChange(e.target.files?.[0] || null)}
                          />
                        </div>
                      ) : (
                        <Input
                          id="popup-image"
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePopupFileChange(e.target.files?.[0] || null)}
                        />
                      )}
                    </div>
                    
                    {/* Image link URL - only for image_only type */}
                    {popupPreview.popupType === "image_only" && (
                      <div>
                        <Label htmlFor="image_link_url">Link da Imagem (opcional)</Label>
                        <p className="text-xs text-muted-foreground mb-1">Se preenchido, a imagem será clicável</p>
                        <Input 
                          id="image_link_url" 
                          value={popupPreview.imageLinkUrl}
                          onChange={(e) => setPopupPreview(prev => ({ ...prev, imageLinkUrl: e.target.value }))}
                          placeholder="https://exemplo.com/pagina"
                        />
                      </div>
                    )}
                    
                    {/* Image height selector - only for standard type with image */}
                    {popupPreview.popupType === "standard" && (popupFilePreview || popupPreview.imageUrl) && (
                      <div>
                        <Label htmlFor="image_height">Altura da Imagem</Label>
                        <Select 
                          value={popupPreview.imageHeight} 
                          onValueChange={(value) => setPopupPreview(prev => ({ ...prev, imageHeight: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {IMAGE_HEIGHT_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    
                    {/* Button fields - only for standard type */}
                    {popupPreview.popupType === "standard" && (
                      <>
                        <div>
                          <Label htmlFor="button_text">Texto do Botão</Label>
                          <Input 
                            id="button_text" 
                            name="button_text" 
                            value={popupPreview.buttonText}
                            onChange={(e) => setPopupPreview(prev => ({ ...prev, buttonText: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="button_url">Link do Botão (opcional)</Label>
                          <Input id="button_url" name="button_url" defaultValue={selectedPopup?.button_url} />
                        </div>
                      </>
                    )}
                    <div>
                      <Label htmlFor="popup-position">Onde exibir</Label>
                      <Select name="position" defaultValue={selectedPopup?.position || "marketplace"}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="marketplace">Marketplace</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="both">Ambos</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="display_frequency">Frequência</Label>
                      <Select name="display_frequency" defaultValue={selectedPopup?.display_frequency || "once"}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="once">Uma vez</SelectItem>
                          <SelectItem value="session">Por sessão</SelectItem>
                          <SelectItem value="always">Sempre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Date Range Section for Popups */}
                    <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-base font-medium">Período de Vigência</Label>
                          <p className="text-xs text-muted-foreground">
                            {popupHasDateRange ? "Definir datas de início e término" : "Vitalício (ativo até desativar)"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            id="popup_has_date_range"
                            checked={popupHasDateRange}
                            onCheckedChange={setPopupHasDateRange}
                          />
                          <Label htmlFor="popup_has_date_range" className="text-sm">
                            {popupHasDateRange ? "Com período" : "Vitalício"}
                          </Label>
                        </div>
                      </div>
                      
                      {popupHasDateRange && (
                        <div className="grid grid-cols-2 gap-4 pt-2">
                          <div>
                            <Label htmlFor="popup_start_date" className="text-sm">Data de início</Label>
                            <Input
                              id="popup_start_date"
                              name="popup_start_date"
                              type="datetime-local"
                              defaultValue={selectedPopup?.start_date ? new Date(selectedPopup.start_date).toISOString().slice(0, 16) : ""}
                            />
                          </div>
                          <div>
                            <Label htmlFor="popup_end_date" className="text-sm">Data de término</Label>
                            <Input
                              id="popup_end_date"
                              name="popup_end_date"
                              type="datetime-local"
                              defaultValue={selectedPopup?.end_date ? new Date(selectedPopup.end_date).toISOString().slice(0, 16) : ""}
                            />
                          </div>
                        </div>
                      )}
                      
                      {!popupHasDateRange && (
                        <Badge variant="secondary" className="mt-2">
                          <Calendar className="h-3 w-3 mr-1" />
                          Campanha vitalícia
                        </Badge>
                      )}
                    </div>

                    {/* Geo-Targeting Section for Popups */}
                    <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                      <Label className="text-base font-medium">Segmentação Geográfica</Label>
                      <RadioGroup value={popupTargetType} onValueChange={setPopupTargetType} className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="all" id="popup-geo-all" />
                          <Label htmlFor="popup-geo-all" className="flex items-center gap-2 cursor-pointer">
                            <Globe className="h-4 w-4" /> Geral (todos veem)
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="state" id="popup-geo-state" />
                          <Label htmlFor="popup-geo-state" className="flex items-center gap-2 cursor-pointer">
                            <Map className="h-4 w-4" /> Por Estado
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="city" id="popup-geo-city" />
                          <Label htmlFor="popup-geo-city" className="flex items-center gap-2 cursor-pointer">
                            <MapPin className="h-4 w-4" /> Por Cidade
                          </Label>
                        </div>
                      </RadioGroup>

                      {/* State Selection */}
                      {popupTargetType === "state" && (
                        <div className="space-y-2">
                          <Label className="text-sm text-muted-foreground">Selecione os estados:</Label>
                          <ScrollArea className="h-48 border rounded-md p-3">
                            <div className="grid grid-cols-2 gap-2">
                              {BRAZILIAN_STATES.map((state) => (
                                <div key={state.value} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`popup-state-${state.value}`}
                                    checked={popupSelectedStates.includes(state.value)}
                                    onCheckedChange={() => togglePopupState(state.value)}
                                  />
                                  <Label htmlFor={`popup-state-${state.value}`} className="text-sm cursor-pointer">
                                    {state.label} ({state.value})
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                          {popupSelectedStates.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {popupSelectedStates.length} estado{popupSelectedStates.length !== 1 ? "s" : ""} selecionado{popupSelectedStates.length !== 1 ? "s" : ""}
                            </p>
                          )}
                        </div>
                      )}

                      {/* City Selection */}
                      {popupTargetType === "city" && (
                        <div className="space-y-2">
                          <Label className="text-sm text-muted-foreground">Selecione as cidades:</Label>
                          {cities && cities.length > 0 ? (
                            <ScrollArea className="h-48 border rounded-md p-3">
                              <div className="space-y-2">
                                {cities.map((city) => (
                                  <div key={city.id} className="flex items-center space-x-2">
                                    <Checkbox
                                      id={`popup-city-${city.slug}`}
                                      checked={popupSelectedCities.includes(city.slug)}
                                      onCheckedChange={() => togglePopupCity(city.slug)}
                                    />
                                    <Label htmlFor={`popup-city-${city.slug}`} className="text-sm cursor-pointer">
                                      {city.name} {city.state && `(${city.state})`}
                                    </Label>
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                          ) : (
                            <p className="text-sm text-muted-foreground p-3 border rounded-md">
                              Nenhuma cidade cadastrada com lojas ativas.
                            </p>
                          )}
                          {popupSelectedCities.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {popupSelectedCities.length} cidade{popupSelectedCities.length !== 1 ? "s" : ""} selecionada{popupSelectedCities.length !== 1 ? "s" : ""}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch id="popup-active" name="is_active" defaultChecked={selectedPopup?.is_active !== false} />
                      <Label htmlFor="popup-active">Ativo</Label>
                    </div>
                    <Button type="submit" className="w-full" disabled={savePopupMutation.isPending}>
                      {savePopupMutation.isPending ? "Salvando..." : "Salvar Pop-up"}
                    </Button>
                  </form>

                  {/* Popup Preview - Identical to GlobalPopup */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                      <Eye className="h-4 w-4" />
                      Preview em tempo real
                    </div>
                    <div className="relative border rounded-lg overflow-hidden bg-background shadow-lg sm:max-w-md mx-auto">
                      {/* Close button - style changes based on popup type */}
                      <button
                        type="button"
                        className={`absolute right-3 top-3 z-10 rounded-full p-1.5 transition-colors ${
                          popupPreview.popupType === "image_only"
                            ? "bg-black/50 text-white hover:bg-black/70"
                            : "bg-background/80 backdrop-blur-sm text-muted-foreground hover:text-foreground hover:bg-background"
                        }`}
                      >
                        <X className="h-4 w-4" />
                      </button>

                      {popupPreview.popupType === "image_only" ? (
                        /* Image-only preview */
                        (popupFilePreview || popupPreview.imageUrl) ? (
                          <div className="relative">
                            <img 
                              src={popupFilePreview || popupPreview.imageUrl} 
                              alt="Preview"
                              className="w-full h-auto"
                            />
                            {popupPreview.imageLinkUrl && (
                              <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                                🔗 Clicável
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="h-48 flex flex-col items-center justify-center text-muted-foreground gap-2">
                            <ImageIcon className="h-12 w-12" />
                            <p className="text-sm">Selecione uma imagem</p>
                          </div>
                        )
                      ) : (
                        /* Standard popup preview */
                        <>
                          {/* Hero image - same as GlobalPopup */}
                          {(popupFilePreview || popupPreview.imageUrl) && (
                            <div className="w-full">
                              <img 
                                src={popupFilePreview || popupPreview.imageUrl} 
                                alt="Preview"
                                className={`w-full object-cover ${popupPreview.imageHeight}`}
                              />
                            </div>
                          )}

                          {/* Content - same as GlobalPopup */}
                          <div className="p-6 space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight">
                              {popupPreview.title || "Título do pop-up"}
                            </h2>
                            
                            <p className="text-muted-foreground leading-relaxed">
                              {popupPreview.content || "Conteúdo do pop-up aparecerá aqui..."}
                            </p>

                            <Button className="w-full">
                              {popupPreview.buttonText || "Entendi"}
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-4">
            {popups?.map((popup) => {
              const now = new Date();
              const startDate = popup.start_date ? new Date(popup.start_date) : null;
              const endDate = popup.end_date ? new Date(popup.end_date) : null;
              const isScheduled = startDate && startDate > now;
              const isExpired = endDate && endDate < now;
              
              const formatDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
              
              return (
                <Card key={popup.id} className={isExpired ? "opacity-60" : ""}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CardTitle>{popup.popup_type === "image_only" ? "Pop-up de Imagem" : popup.title || "Sem título"}</CardTitle>
                        {isScheduled && <Badge className="bg-yellow-500">Agendado</Badge>}
                        {isExpired && <Badge className="bg-red-500">Expirado</Badge>}
                      </div>
                      <Badge variant={popup.is_active ? "default" : "secondary"}>
                        {popup.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-1">
                      <Badge variant={popup.popup_type === "image_only" ? "secondary" : "outline"}>
                        {popup.popup_type === "image_only" ? "🖼️ Apenas Imagem" : "📄 Padrão"}
                      </Badge>
                      <Badge variant="outline">{popup.position}</Badge>
                      <Badge variant="outline">{popup.display_frequency}</Badge>
                      {getGeoTargetBadge(popup)}
                    </div>
                    {(startDate || endDate) && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                        <Calendar className="h-3 w-3" />
                        {startDate && endDate ? (
                          <span>{formatDate(startDate)} até {formatDate(endDate)}</span>
                        ) : startDate ? (
                          <span>A partir de {formatDate(startDate)}</span>
                        ) : endDate ? (
                          <span>Até {formatDate(endDate)}</span>
                        ) : null}
                      </div>
                    )}
                  </CardHeader>
                  <CardContent>
                    {popup.popup_type === "image_only" ? (
                      <div className="space-y-2 mb-4">
                        {popup.image_url && (
                          <img src={popup.image_url} alt="Pop-up" className="h-20 rounded border object-cover" />
                        )}
                        {popup.image_link_url && (
                          <p className="text-xs text-muted-foreground">🔗 Link: {popup.image_link_url}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm mb-4 line-clamp-2">{popup.content || "Sem conteúdo"}</p>
                    )}
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setSelectedPopup(popup)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Editar
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => deletePopupMutation.mutate(popup.id)}>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Excluir
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Featured Stores Tab */}
        <TabsContent value="featured-stores" className="space-y-4">
          <FeaturedStoresManager />
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-4">
          <NotificationsManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
