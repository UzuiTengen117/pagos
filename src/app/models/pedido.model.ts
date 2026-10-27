export type MetodoPagoPedido = 'efectivo' | 'en_linea';
export type EstadoPedido = 'pendiente' | 'preparacion' | 'entregado' | 'cancelado';

export interface PedidoItemFormData {
  productoId: number;
  cantidad: number;
}

export interface PedidoFormData {
  items: PedidoItemFormData[];
  metodoPago: MetodoPagoPedido;
  notas?: string;
}

export interface Pedido {
  id: number;
  alumnoId: number;
  alumno: string;
  estado: EstadoPedido;
  total: number;
  notas: string;
  metodoPago: MetodoPagoPedido;
  pagoEstado: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PedidoDetalle {
  id: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  nombre: string;
}

export interface PedidoConDetalles extends Pedido {
  detalles: PedidoDetalle[];
}

export interface PreferenciaPago {
  initPoint: string;
  preferenceId: string;
}
