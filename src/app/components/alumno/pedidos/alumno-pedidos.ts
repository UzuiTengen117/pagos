import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PaginacionComponent } from '../../paginacion/paginacion';
import { paginar } from '../../../utils/paginacion';
import { PedidosService } from '../../../services/pedidos';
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
  selector: 'app-alumno-pedidos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PaginacionComponent],
  templateUrl: './alumno-pedidos.html',
  styleUrl: './alumno-pedidos.scss',
})
export class AlumnoPedidos implements OnInit {
  private pedidosService = inject(PedidosService);
  private notificationService = inject(NotificationService);

  pedidos = signal<Pedido[]>([]);
  cargando = signal(true);
  errorCarga = signal('');
  busqueda = signal('');
  filtroEstado = signal<FiltroEstado>('todos');
  pagina = signal(1);

  showDetalle = signal(false);
  pedidoDetalle = signal<PedidoConDetalles | null>(null);
  cargandoDetalle = signal(false);
  errorDetalle = signal('');
  pagandoId = signal<number | null>(null);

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
      totalComprado: lista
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
      return String(pedido.id).includes(texto);
    });
  });

  pedidosPagina = computed(() => paginar(this.pedidosFiltrados(), this.pagina()));

  ngOnInit(): void {
    this.cargar();
  }

  // Al volver de MercadoPago el navegador puede restaurar la pagina desde
  // bfcache con el boton de pago todavia bloqueado. Se limpia el estado y se
  // recargan los pedidos para reflejar el pago aprobado.
  @HostListener('window:pageshow', ['$event'])
  onPageShow(event: PageTransitionEvent): void {
    if (event.persisted) {
      this.pagandoId.set(null);
      this.cargar();
    }
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.pedidosService.getMis().subscribe({
      next: (pedidos) => {
        this.pedidos.set(pedidos);
        this.cargando.set(false);
      },
      error: () => {
        this.pedidos.set([]);
        this.errorCarga.set('No se pudieron cargar tus pedidos. Intenta de nuevo.');
        this.cargando.set(false);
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
    if (this.pagandoId() !== null) return;
    this.showDetalle.set(false);
    this.pedidoDetalle.set(null);
    this.errorDetalle.set('');
  }

  // Un pedido cancelado ya no se cobra y uno aprobado no necesita otro intento.
  puedePagar(pedido: Pedido | PedidoConDetalles): boolean {
    return (
      pedido.metodoPago === 'en_linea' &&
      pedido.pagoEstado !== 'aprobado' &&
      pedido.estado !== 'cancelado'
    );
  }

  pagarEnLinea(pedido: Pedido | PedidoConDetalles): void {
    if (this.pagandoId() !== null) return;

    this.pagandoId.set(pedido.id);
    this.pedidosService.crearPreferencia(pedido.id).subscribe({
      next: (preferencia) => {
        // Al salir a MercadoPago la pagina se descarga: no hay estado que limpiar.
        window.location.href = preferencia.initPoint;
      },
      error: (err) => {
        this.pagandoId.set(null);
        this.notificationService.error(
          err?.error?.message || 'No se pudo iniciar el pago en línea. Intenta de nuevo.',
        );
      },
    });
  }
}
