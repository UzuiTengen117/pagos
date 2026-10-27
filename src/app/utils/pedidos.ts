import { EstadoPedido, MetodoPagoPedido } from '../models/pedido.model';

export const ESTADOS_PEDIDO: { valor: EstadoPedido; etiqueta: string }[] = [
  { valor: 'pendiente', etiqueta: 'Pendiente' },
  { valor: 'preparacion', etiqueta: 'En preparación' },
  { valor: 'entregado', etiqueta: 'Entregado' },
  { valor: 'cancelado', etiqueta: 'Cancelado' },
];

const ETIQUETAS_ESTADO: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente',
  preparacion: 'En preparación',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const ETIQUETAS_METODO: Record<MetodoPagoPedido, string> = {
  efectivo: 'Efectivo',
  en_linea: 'En línea',
};

const ETIQUETAS_PAGO: Record<string, string> = {
  pendiente: 'Pago pendiente',
  aprobado: 'Pagado',
  rechazado: 'Pago rechazado',
};

export function etiquetaEstadoPedido(estado: EstadoPedido): string {
  return ETIQUETAS_ESTADO[estado];
}

export function etiquetaMetodoPago(metodo: MetodoPagoPedido): string {
  return ETIQUETAS_METODO[metodo];
}

export function etiquetaPagoPedido(estado: string): string {
  return ETIQUETAS_PAGO[estado] || estado;
}
