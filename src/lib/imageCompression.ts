import imageCompression from 'browser-image-compression';

export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  savings: number;
}

export interface CompressionConfig {
  maxWidthOrHeight: number;
  maxSizeMB: number;
  initialQuality: number;
}

// Configurações por tipo de imagem
const COMPRESSION_CONFIGS: Record<string, CompressionConfig> = {
  product: { 
    maxWidthOrHeight: 1200,
    maxSizeMB: 2,
    initialQuality: 0.85,
  },
  logo: { 
    maxWidthOrHeight: 600, 
    maxSizeMB: 0.5,
    initialQuality: 0.9,
  },
  banner: { 
    maxWidthOrHeight: 1920,
    maxSizeMB: 2, 
    initialQuality: 0.8,
  },
  popup: { 
    maxWidthOrHeight: 800, 
    maxSizeMB: 1,
    initialQuality: 0.85,
  },
};

export type ImageType = keyof typeof COMPRESSION_CONFIGS;

// Cache do suporte a AVIF
let avifSupportCache: boolean | null = null;

/**
 * Detecta se o navegador suporta AVIF
 */
async function supportsAvif(): Promise<boolean> {
  if (avifSupportCache !== null) return avifSupportCache;
  if (typeof window === 'undefined') return false;
  
  const avifData = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKBzgABq0kR/JXfv/gBBgABq0kR/JXfv/gBBgAAAAA';
  
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      avifSupportCache = true;
      resolve(true);
    };
    img.onerror = () => {
      avifSupportCache = false;
      resolve(false);
    };
    img.src = avifData;
  });
}

/**
 * Formata o tamanho do arquivo para exibição
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Comprime uma imagem mantendo as proporções
 * Tenta AVIF primeiro (30-50% menor), fallback para WebP
 */
export async function compressImage(
  file: File,
  type: ImageType
): Promise<CompressionResult> {
  const config = COMPRESSION_CONFIGS[type] || COMPRESSION_CONFIGS.product;
  const originalSize = file.size;
  
  // Determinar formato de saída: AVIF se suportado, senão WebP
  const useAvif = await supportsAvif();
  const outputFormat = useAvif ? 'image/avif' : 'image/webp';
  const extension = useAvif ? '.avif' : '.webp';
  
  // Se já é pequena o suficiente e já está no formato ideal
  if (file.size <= config.maxSizeMB * 1024 * 1024 && file.type === outputFormat) {
    return {
      file,
      originalSize,
      compressedSize: file.size,
      savings: 0,
    };
  }

  const options = {
    maxSizeMB: config.maxSizeMB,
    maxWidthOrHeight: config.maxWidthOrHeight,
    initialQuality: config.initialQuality,
    useWebWorker: true,
    fileType: outputFormat as 'image/webp' | 'image/avif',
    alwaysKeepResolution: false,
  };

  try {
    const compressedFile = await imageCompression(file, options);
    
    // Criar novo File com extensão correta
    const newFileName = file.name.replace(/\.[^/.]+$/, extension);
    const finalFile = new File([compressedFile], newFileName, {
      type: outputFormat,
    });

    const compressedSize = finalFile.size;
    const savings = originalSize > 0 
      ? Math.round(((originalSize - compressedSize) / originalSize) * 100)
      : 0;

    return {
      file: finalFile,
      originalSize,
      compressedSize,
      savings: Math.max(0, savings),
    };
  } catch (error) {
    console.error('Erro ao comprimir imagem:', error);
    // Retorna arquivo original se falhar
    return {
      file,
      originalSize,
      compressedSize: file.size,
      savings: 0,
    };
  }
}

/**
 * Processa múltiplas imagens para upload
 */
export async function compressImages(
  files: File[],
  type: ImageType
): Promise<CompressionResult[]> {
  return Promise.all(files.map(file => compressImage(file, type)));
}

/**
 * Verifica o suporte atual ao formato AVIF
 */
export async function checkAvifSupport(): Promise<boolean> {
  return supportsAvif();
}
