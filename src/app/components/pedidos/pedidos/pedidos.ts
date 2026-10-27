import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PaginacionComponent } from '../../paginacion/paginacion';
import { paginar, PAGE_SIZE } from '../../../utils/paginacion';
import { PedidosService } from '../../../services/pedidos';
import { PermisosService } from '../../../services/permisos';
import { AuthService } from '../../../services/auth';
import { NotificationService } from '../../../services/notification';
import { EstadoPedido, Pedido, PedidoConDetalles } from '../../../models/pedido.model';
import {
  ESTADOS_PEDIDO,
  etiquetaEstadoPedido,
  etiquetaMetodoPago,
  etiquetaPagoPedido,
} from '../../../utils/pedidos';

type FiltroEstado = 'todos' | EstadoPedido;

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PaginacionComponent],
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.scss',
})
export class Pedidos implements OnInit {
  private pedidosService = inject(PedidosService);
  private permisosService = inject(PermisosService);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  pedidos = signal<Pedido[]>([]);
  cargando = signal(true);
  errorCarga = signal('');
  busqueda = signal('');
  filtroEstado = signal<FiltroEstado>('todos');
  pagina = signal(1);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  showDetalle = signal(false);
  pedidoDetalle = signal<PedidoConDetalles | null>(null);
  cargandoDetalle = signal(false);
  errorDetalle = signal('');
  actualizandoId = signal<number | null>(null);
  showCancelarModal = signal(false);

  showEliminarModal = signal(false);
  pedidoAEliminar = signal<Pedido | null>(null);
  eliminando = signal(false);

  readonly estados = ESTADOS_PEDIDO;
  readonly etiquetaEstado = etiquetaEstadoPedido;
  readonly etiquetaMetodo = etiquetaMetodoPago;
  readonly etiquetaPago = etiquetaPagoPedido;

  stats = computed(() => {
    const lista = this.pedidos();
    return {
      total: lista.length,
      pendientes: lista.filter((p) => p.estado === 'pendiente').length,
      preparacion: lista.filter((p) => p.estado === 'preparacion').length,
      entregados: lista.filter((p) => p.estado === 'entregado').length,
      cancelados: lista.filter((p) => p.estado === 'cancelado').length,
      totalVendido: lista
        .filter((p) => p.estado !== 'cancelado')
        .reduce((suma, p) => suma + p.total, 0),
    };
  });

  pedidosFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const filtro = this.filtroEstado();

    return this.pedidos().filter((pedido) => {
      if (filtro !== 'todos' && pedido.estado !== filtro) return false;
      if (!texto) return true;
      return pedido.alumno.toLowerCase().includes(texto) || String(pedido.id).includes(texto);
    });
  });

  pedidosPagina = computed(() => paginar(this.pedidosFiltrados(), this.pagina()));

  ngOnInit(): void {
    this.comprobarPermisos();
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.pedidosService.getAll().subscribe({
      next: (pedidos) => {
        this.pedidos.set(pedidos);
        this.cargando.set(false);
      },
      error: () => {
        this.pedidos.set([]);
        this.errorCarga.set('No se pudieron cargar los pedidos. Intenta de nuevo.');
        this.cargando.set(false);
      },
    });
  }

  private comprobarPermisos(): void {
    const rol = this.authService.currentUser()?.rol;
    if (rol === 'administrador') {
      this.puedeEditar.set(true);
      this.puedeEliminar.set(true);
      return;
    }
    this.permisosService.getMisPermisos().subscribe({
      next: (res) => {
        this.puedeEditar.set(res.permisos.includes('tienda:editar'));
        this.puedeEliminar.set(res.permisos.includes('tienda:eliminar'));
      },
      error: () => {
        this.puedeEditar.set(false);
        this.puedeEliminar.set(false);
      },
    });
  }

  contarEstado(estado: EstadoPedido): number {
    return this.pedidos().filter((p) => p.estado === estado).length;
  }

  setBusqueda(valor: string): void {
    this.busqueda.set(valor);
    this.pagina.set(1);
  }

  setFiltro(filtro: FiltroEstado): void {
    this.filtroEstado.set(filtro);
    this.pagina.set(1);
  }

  abrirDetalle(pedido: Pedido): void {
    this.showDetalle.set(true);
    this.pedidoDetalle.set(null);
    this.errorDetalle.set('');
    this.cargandoDetalle.set(true);
    this.pedidosService.getById(pedido.id).subscribe({
      next: (detalle) => {
        this.pedidoDetalle.set(detalle);
        this.cargandoDetalle.set(false);
      },
      error: (err) => {
        this.errorDetalle.set(err?.error?.message || 'No se pudo cargar el detalle del pedido.');
        this.cargandoDetalle.set(false);
      },
    });
  }

  cerrarDetalle(): void {
    if (this.actualizandoId() !== null) return;
    this.showDetalle.set(false);
    this.showCancelarModal.set(false);
    this.pedidoDetalle.set(null);
    this.errorDetalle.set('');
  }

  abrirCancelacion(): void {
    if (this.actualizandoId() !== null) return;
    this.showCancelarModal.set(true);
  }

  confirmarCancelacion(): void {
    this.cambiarEstado('cancelado');
  }

  cambiarEstado(estado: EstadoPedido): void {
    const pedido = this.pedidoDetalle();
    if (!pedido || this.actualizandoId() !== null) return;

    this.actualizandoId.set(pedido.id);
    this.pedidosService.cambiarEstado(pedido.id, estado).subscribe({
      next: (actualizado) => {
        this.pedidoDetalle.set({
          ...actualizado,
          alumno: pedido.alumno,
          detalles: pedido.detalles,
        });
        this.pedidos.update((lista) =>
          lista.map((p) =>
            p.id === actualizado.id ? { ...p, ...actualizado, alumno: p.alumno } : p,
          ),
        );
        this.actualizandoId.set(null);
        this.showCancelarModal.set(false);
        this.notificationService.success(this.mensajeCambio(estado, pedido.id));
      },
      error: (err) => {
        this.actualizandoId.set(null);
        this.showCancelarModal.set(false);
        this.notificationService.error(
          err?.error?.message || 'No se pudo actualizar el estado del pedido.',
        );
      },
    });
  }

  private mensajeCambio(estado: EstadoPedido, id: number): string {
    switch (estado) {
      case 'preparacion':
        return `Pedido #${id} en preparación.`;
      case 'entregado':
        return `Pedido #${id} marcado como entregado.`;
      case 'cancelado':
        return `Pedido #${id} cancelado. El stock se devolvió a la tienda.`;
      default:
        return `Pedido #${id} reactivado. El stock se descontó de nuevo.`;
    }
  }

  abrirEliminacion(pedido: Pedido): void {
    if (this.eliminando()) return;
    this.pedidoAEliminar.set(pedido);
    this.showEliminarModal.set(true);
  }

  cerrarEliminacion(): void {
    if (this.eliminando()) return;
    this.showEliminarModal.set(false);
    this.pedidoAEliminar.set(null);
  }

  confirmarEliminacion(): void {
    const pedido = this.pedidoAEliminar();
    if (!pedido || this.eliminando()) return;

    this.eliminando.set(true);
    this.pedidosService.eliminar(pedido.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.showEliminarModal.set(false);
        this.pedidoAEliminar.set(null);
        this.pedidos.update((lista) => lista.filter((p) => p.id !== pedido.id));

        if (this.pedidoDetalle()?.id === pedido.id) {
          this.showDetalle.set(false);
          this.showCancelarModal.set(false);
          this.pedidoDetalle.set(null);
        }

        const totalPaginas = Math.max(1, Math.ceil(this.pedidosFiltrados().length / PAGE_SIZE));
        this.pagina.update((pagina) => Math.min(pagina, totalPaginas));

        this.notificationService.success(
          pedido.estado === 'cancelado'
            ? `Pedido #${pedido.id} eliminado.`
            : `Pedido #${pedido.id} eliminado. El stock se devolvió a la tienda.`,
        );
      },
      error: (err) => {
        this.eliminando.set(false);
        this.notificationService.error(err?.error?.message || 'No se pudo eliminar el pedido.');
      },
    });
  }
}
