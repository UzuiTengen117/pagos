export interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  imagen: string;
  activo: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ProductoFormData {
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  activo: boolean;
}

export type EstadoStock = 'agotado' | 'bajo' | 'disponible';
