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
  gallery: { 
    maxWidthOrHeight: 1200,
    maxSizeMB: 1.5,
    initialQuality: 0.85,
  },
  category: { 
    maxWidthOrHeight: 400, 
    maxSizeMB: 0.3,
    initialQuality: 0.9,
  },
  variant: { 
    maxWidthOrHeight: 800,
    maxSizeMB: 0.5,
    initialQuality: 0.85,
  },
};

export type ImageType = keyof typeof COMPRESSION_CONFIGS;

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
 * Usa WebP para máxima compatibilidade (~97% dos navegadores)
 */
export async function compressImage(
  file: File,
  type: ImageType
): Promise<CompressionResult> {
  const config = COMPRESSION_CONFIGS[type] || COMPRESSION_CONFIGS.product;
  const originalSize = file.size;
  
  // Sempre usar WebP para máxima compatibilidade
  const outputFormat = 'image/webp';
  const extension = '.webp';
  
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
    fileType: outputFormat as 'image/webp',
    alwaysKeepResolution: false,
  };

  try {
    let compressedFile: Blob;
    
    // Tentar com Web Worker primeiro, fallback sem worker se CSP bloquear
    try {
      compressedFile = await imageCompression(file, options);
    } catch (workerError) {
      console.warn('Fallback: compressão sem Web Worker', workerError);
      compressedFile = await imageCompression(file, { ...options, useWebWorker: false });
    }
    
    // Criar novo File com extensão correta
    const newFileName = file.name.replace(/\.[^/.]+$/, extension);
    const finalFile = new File([compressedFile], newFileName, {
      type: outputFormat,
    });

    const compressedSize = finalFile.size;
    const savings = originalSize > 0 
      ? Math.round(((originalSize - compressedSize) / originalSize) * 100)
      : 0;

    console.log(`[ImageCompression] ${formatFileSize(originalSize)} → ${formatFileSize(compressedSize)} (${savings}% economia)`);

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
