import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import {
  EstadoPedido,
  Pedido,
  PedidoConDetalles,
  PedidoDetalle,
  PedidoFormData,
  PreferenciaPago,
} from '../models/pedido.model';
import { environment } from '../../environments/environment';

function mapPedidoFromBackend(data: any): Pedido {
  return {
    id: data.id,
    alumnoId: data.alumno_id,
    alumno: data.alumno || '',
    estado: data.estado,
    total: Number(data.total),
    notas: data.notas || '',
    metodoPago: data.metodo_pago,
    pagoEstado: data.pago_estado,
    createdAt: data.created_at ? new Date(data.created_at) : undefined,
    updatedAt: data.updated_at ? new Date(data.updated_at) : undefined,
  };
}

function mapDetalleFromBackend(data: any): PedidoDetalle {
  return {
    id: data.id,
    productoId: data.producto_id,
    cantidad: Number(data.cantidad),
    precioUnitario: Number(data.precio_unitario),
    nombre: data.nombre,
  };
}

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // El backend arma el pedido a nombre del alumno de la sesion: el id del alumno
  // nunca viaja en el body.
  create(form: PedidoFormData): Observable<Pedido> {
    return this.http
      .post<any>(`${this.apiUrl}/pedidos`, {
        items: form.items.map((item) => ({
          producto_id: item.productoId,
          cantidad: item.cantidad,
        })),
        metodo_pago: form.metodoPago,
        ...(form.notas ? { notas: form.notas } : {}),
      })
      .pipe(map(mapPedidoFromBackend));
  }

  // Devuelve el init_point de Checkout Pro para redirigir al alumno a pagar.
  crearPreferencia(pedidoId: number): Observable<PreferenciaPago> {
    return this.http.post<any>(`${this.apiUrl}/pedidos/${pedidoId}/pago/preferencia`, {}).pipe(
      map((data) => ({
        initPoint: data.init_point,
        preferenceId: data.preference_id,
      })),
    );
  }

  // Listado del administrador, con el nombre del alumno ya resuelto.
  getAll(): Observable<Pedido[]> {
    return this.http
      .get<any[]>(`${this.apiUrl}/pedidos`)
      .pipe(map((data) => data.map(mapPedidoFromBackend)));
  }

  getById(id: number): Observable<PedidoConDetalles> {
    return this.http.get<any>(`${this.apiUrl}/pedidos/${id}`).pipe(
      map((data) => ({
        ...mapPedidoFromBackend(data),
        detalles: (data.detalles || []).map(mapDetalleFromBackend),
      })),
    );
  }

  // Pedidos del alumno de la sesion. El backend filtra por el usuario del token,
  // asi que aqui no se manda ningun id.
  getMis(): Observable<Pedido[]> {
    return this.http
      .get<any[]>(`${this.apiUrl}/pedidos/mis`)
      .pipe(map((data) => data.map(mapPedidoFromBackend)));
  }

  cambiarEstado(id: number, estado: EstadoPedido): Observable<Pedido> {
    return this.http
      .put<any>(`${this.apiUrl}/pedidos/${id}/estado`, { estado })
      .pipe(map(mapPedidoFromBackend));
  }

  eliminar(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/pedidos/${id}`);
  }
}
