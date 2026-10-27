import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TiendaService } from '../../../services/tienda';
import { AuthService } from '../../../services/auth';
import { PermisosService } from '../../../services/permisos';
import { PedidosService } from '../../../services/pedidos';
import { NotificationService } from '../../../services/notification';
import { Producto } from '../../../models/producto.model';
import { MetodoPagoPedido } from '../../../models/pedido.model';
import { estadoStock, etiquetaStock } from '../../../utils/imagen';

@Component({
  selector: 'app-tienda-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './detalle.html',
  styleUrl: './detalle.scss',
})
export class TiendaDetalle implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);
  private tiendaService = inject(TiendaService);
  private authService = inject(AuthService);
  private permisosService = inject(PermisosService);
  private pedidosService = inject(PedidosService);
  private notificationService = inject(NotificationService);

  producto = signal<Producto | null>(null);
  cargando = signal(true);
  error = signal('');
  noEncontrado = signal(false);
  puedeGestionar = signal(false);
  puedePedir = signal(false);

  showPedidoModal = signal(false);
  cantidad = signal(1);
  metodoPago = signal<MetodoPagoPedido>('efectivo');
  enviandoPedido = signal(false);
  errorPedido = signal('');

  totalPedido = computed(() => Number(this.producto()?.precio || 0) * this.cantidad());

  readonly estadoStock = estadoStock;
  readonly etiquetaStock = etiquetaStock;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.noEncontrado.set(true);
      this.cargando.set(false);
      return;
    }
    this.cargar(id);
    this.comprobarPermisos();
  }

  cargar(id: number): void {
    this.cargando.set(true);
    this.error.set('');
    this.tiendaService.getById(id).subscribe({
      next: (producto) => {
        this.producto.set(producto);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        if (err?.status === 404) {
          this.noEncontrado.set(true);
        } else {
          this.error.set('No se pudo cargar el producto. Intenta de nuevo.');
        }
      },
    });
  }

  private comprobarPermisos(): void {
    const rol = this.authService.currentUser()?.rol;
    // Solo un estudiante tiene un alumno asociado en el backend, y los pedidos
    // se crean siempre a nombre de ese alumno.
    this.puedePedir.set(rol === 'estudiante');
    if (rol === 'administrador') {
      this.puedeGestionar.set(true);
      return;
    }
    if (rol !== 'profesor') {
      return;
    }
    this.permisosService.getMisPermisos().subscribe({
      next: (res) => this.puedeGestionar.set(res.permisos.some((p) => p.startsWith('tienda:'))),
      error: () => this.puedeGestionar.set(false),
    });
  }

  volver(): void {
    this.location.back();
  }

  editar(): void {
    const producto = this.producto();
    if (!producto) return;
    this.router.navigate(['/tienda/gestion'], { queryParams: { editar: producto.id } });
  }

  abrirPedido(): void {
    const producto = this.producto();
    if (!producto || !this.puedePedir() || !producto.activo || producto.stock <= 0) {
      return;
    }
    this.cantidad.set(1);
    this.metodoPago.set('efectivo');
    this.errorPedido.set('');
    this.showPedidoModal.set(true);
  }

  cerrarPedido(): void {
    if (this.enviandoPedido()) return;
    this.showPedidoModal.set(false);
  }

  setCantidad(valor: number | string): void {
    const stock = this.producto()?.stock || 0;
    const cantidad = Math.trunc(Number(valor));
    if (!Number.isFinite(cantidad)) return;
    this.cantidad.set(Math.min(Math.max(cantidad, 1), Math.max(stock, 1)));
  }

  ajustarCantidad(delta: number): void {
    this.setCantidad(this.cantidad() + delta);
  }

  confirmarPedido(): void {
    const producto = this.producto();
    if (!producto || this.enviandoPedido()) return;
    if (this.cantidad() < 1 || this.cantidad() > producto.stock) {
      this.errorPedido.set('La cantidad supera las existencias disponibles.');
      return;
    }

    const cantidad = this.cantidad();
    const metodoPago = this.metodoPago();
    this.enviandoPedido.set(true);
    this.errorPedido.set('');

    this.pedidosService
      .create({
        items: [{ productoId: producto.id, cantidad }],
        metodoPago,
      })
      .subscribe({
        next: (pedido) => {
          // El backend ya descontó el stock en la misma transacción; se refleja
          // aquí para no recargar la vista completa.
          this.producto.update((actual) =>
            actual ? { ...actual, stock: actual.stock - cantidad } : actual,
          );

          if (metodoPago === 'en_linea') {
            this.pedidosService.crearPreferencia(pedido.id).subscribe({
              next: (preferencia) => {
                window.location.href = preferencia.initPoint;
              },
              error: (err) => {
                this.enviandoPedido.set(false);
                this.showPedidoModal.set(false);
                this.notificationService.error(
                  err?.error?.message ||
                    `Tu pedido #${pedido.id} quedó registrado, pero no se pudo iniciar el pago en línea.`,
                );
              },
            });
            return;
          }

          this.enviandoPedido.set(false);
          this.showPedidoModal.set(false);
          this.notificationService.success(
            `Pedido #${pedido.id} creado. Págalo en la recepción de la academia.`,
          );
        },
        error: (err) => {
          this.enviandoPedido.set(false);
          this.errorPedido.set(
            err?.error?.message || 'No se pudo crear el pedido. Intenta de nuevo.',
          );
        },
      });
  }
}
