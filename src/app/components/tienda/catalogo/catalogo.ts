import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TiendaService } from '../../../services/tienda';
import { AuthService } from '../../../services/auth';
import { PermisosService } from '../../../services/permisos';
import { Producto } from '../../../models/producto.model';
import { estadoStock, etiquetaStock } from '../../../utils/imagen';
import { paginar } from '../../../utils/paginacion';
import { PaginacionComponent } from '../../paginacion/paginacion';

type FiltroStock = 'todos' | 'disponibles' | 'agotados';

@Component({
  selector: 'app-tienda-catalogo',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PaginacionComponent],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.scss',
})
export class TiendaCatalogo implements OnInit {
  private tiendaService = inject(TiendaService);
  private authService = inject(AuthService);
  private permisosService = inject(PermisosService);

  productos = signal<Producto[]>([]);
  cargando = signal(true);
  errorCarga = signal('');
  busqueda = signal('');
  filtroStock = signal<FiltroStock>('todos');
  pagina = signal(1);
  puedeGestionar = signal(false);

  readonly estadoStock = estadoStock;
  readonly etiquetaStock = etiquetaStock;

  ngOnInit(): void {
    this.cargar();
    this.comprobarPermisos();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.tiendaService.loadAll().subscribe({
      next: (data) => {
        this.productos.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.productos.set([]);
        this.errorCarga.set('No se pudo cargar la tienda. Intenta de nuevo.');
        this.cargando.set(false);
      },
    });
  }

  private comprobarPermisos(): void {
    const rol = this.authService.currentUser()?.rol;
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

  get productosFiltrados(): Producto[] {
    const texto = this.busqueda().trim().toLowerCase();
    const filtro = this.filtroStock();

    return this.productos().filter((p) => {
      // Los administradores reciben también los inactivos desde la API, pero el
      // catálogo es la vista de la tienda: ahí solo se muestran los publicados.
      if (!p.activo) return false;

      const coincideTexto =
        !texto ||
        p.nombre.toLowerCase().includes(texto) ||
        p.descripcion.toLowerCase().includes(texto);

      let coincideStock = true;
      if (filtro === 'disponibles') {
        coincideStock = p.stock > 0;
      } else if (filtro === 'agotados') {
        coincideStock = p.stock <= 0;
      }

      return coincideTexto && coincideStock;
    });
  }

  get productosPagina(): Producto[] {
    return paginar(this.productosFiltrados, this.pagina());
  }

  setBusqueda(valor: string): void {
    this.busqueda.set(valor);
    this.pagina.set(1);
  }

  setFiltro(valor: FiltroStock): void {
    this.filtroStock.set(valor);
    this.pagina.set(1);
  }
}
