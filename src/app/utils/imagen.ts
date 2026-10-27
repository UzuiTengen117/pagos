import { EstadoStock } from '../models/producto.model';

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGEN_PRODUCTO = 10 * 1024 * 1024;

// El backend exige que la miniatura enviada pese como maximo 200KB.
const MAX_THUMB = 200 * 1024;

export function validarImagenProducto(archivo: File): string | null {
  if (!TIPOS_IMAGEN.includes(archivo.type)) {
    return 'Formato no válido. Solo se permiten JPG, PNG y WEBP';
  }
  if (archivo.size > MAX_IMAGEN_PRODUCTO) {
    return 'La imagen no puede superar 10MB';
  }
  return null;
}

export function estadoStock(stock: number): EstadoStock {
  if (stock <= 0) return 'agotado';
  if (stock <= 5) return 'bajo';
  return 'disponible';
}

export function etiquetaStock(stock: number): string {
  const estado = estadoStock(stock);
  if (estado === 'agotado') return 'Agotado';
  if (estado === 'bajo') return 'Últimas piezas';
  return 'Disponible';
}

// Decodifica la imagen una sola vez y genera las dos versiones que guarda el
// backend: la original reescalada (detalle) y el thumbnail (listado). Guardar la
// foto tal como viene del celular haria que el catalogo cargue varios MB por
// producto y que Vercel corte la respuesta.
export async function procesarImagenProducto(
  archivo: File,
): Promise<{ original: File; thumb: File }> {
  const bitmap = await createImageBitmap(archivo);
  const sufijo = Date.now();

  try {
    const original = await generarJpeg(bitmap, 1600, 0.85, `producto-${sufijo}.jpg`);
    const thumb = await generarThumb(bitmap, `producto-thumb-${sufijo}.jpg`);
    return { original, thumb };
  } finally {
    bitmap.close?.();
  }
}

async function generarThumb(bitmap: ImageBitmap, nombre: string): Promise<File> {
  const intentos = [
    { max: 480, calidad: 0.72 },
    { max: 480, calidad: 0.58 },
    { max: 380, calidad: 0.55 },
    { max: 320, calidad: 0.5 },
  ];

  let ultimo: File | null = null;
  for (const intento of intentos) {
    ultimo = await generarJpeg(bitmap, intento.max, intento.calidad, nombre);
    if (ultimo.size <= MAX_THUMB) {
      return ultimo;
    }
  }
  return ultimo as File;
}

async function generarJpeg(
  bitmap: ImageBitmap,
  maxLado: number,
  calidad: number,
  nombre: string,
): Promise<File> {
  const escala = Math.min(1, maxLado / bitmap.width, maxLado / bitmap.height);
  const ancho = Math.max(1, Math.round(bitmap.width * escala));
  const alto = Math.max(1, Math.round(bitmap.height * escala));

  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo procesar la imagen');
  }

  // Fondo blanco: al exportar a JPEG las zonas transparentes se vuelven negras.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(bitmap, 0, 0, ancho, alto);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', calidad);
  });
  if (!blob) {
    throw new Error('No se pudo procesar la imagen');
  }

  return new File([blob], nombre, { type: 'image/jpeg', lastModified: Date.now() });
}
