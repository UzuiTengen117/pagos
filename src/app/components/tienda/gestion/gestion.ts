import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Producto, ProductoFormData } from '../../../models/producto.model';
import { TiendaService } from '../../../services/tienda';
import { AuthService } from '../../../services/auth';
import { PermisosService } from '../../../services/permisos';
import { NotificationService } from '../../../services/notification';
import {
  MAX_IMAGEN_PRODUCTO,
  estadoStock,
  etiquetaStock,
  procesarImagenProducto,
  validarImagenProducto,
} from '../../../utils/imagen';
import { paginar } from '../../../utils/paginacion';
import { PaginacionComponent } from '../../paginacion/paginacion';

type FiltroGestion = 'todos' | 'activos' | 'inactivos' | 'agotados' | 'bajo';

const MAX_NOMBRE = 255;
const MAX_DESCRIPCION = 2000;
const MAX_PRECIO = 99999999.99;
const MAX_STOCK = 1000000;

@Component({
  selector: 'app-tienda-gestion',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PaginacionComponent],
  templateUrl: './gestion.html',
  styleUrl: './gestion.scss',
})
export class TiendaGestion implements OnInit {
  private tiendaService = inject(TiendaService);
  private authService = inject(AuthService);
  private permisosService = inject(PermisosService);
  private notificationService = inject(NotificationService);
  private route = inject(ActivatedRoute);

  productos = signal<Producto[]>([]);
  cargando = signal(true);
  errorCarga = signal('');
  busqueda = signal('');
  filtro = signal<FiltroGestion>('todos');
  pagina = signal(1);

  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  showModal = signal(false);
  isEditing = signal(false);
  productoEditandoId = signal<number | null>(null);
  form = signal<ProductoFormData>(this.formVacio());
  formError = signal('');
  guardando = signal(false);

  imagenPreview = signal('');
  imagenActual = signal('');
  imagenSeleccionada = signal<File | null>(null);
  quitandoImagen = signal(false);

  showDeleteModal = signal(false);
  productoToDelete = signal<Producto | null>(null);
  eliminando = signal(false);

  stockGuardando = signal<number | null>(null);

  readonly estadoStock = estadoStock;
  readonly etiquetaStock = etiquetaStock;
  readonly maxImagenMb = MAX_IMAGEN_PRODUCTO / (1024 * 1024);

  stats = computed(() => {
    const lista = this.productos();
    return {
      total: lista.length,
      activos: lista.filter((p) => p.activo).length,
      agotados: lista.filter((p) => p.activo && p.stock <= 0).length,
      bajo: lista.filter((p) => p.activo && p.stock > 0 && p.stock <= 5).length,
    };
  });

  productosFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const filtro = this.filtro();

    return this.productos().filter((p) => {
      const coincideTexto =
        !texto ||
        p.nombre.toLowerCase().includes(texto) ||
        p.descripcion.toLowerCase().includes(texto);
      if (!coincideTexto) return false;

      switch (filtro) {
        case 'activos':
          return p.activo;
        case 'inactivos':
          return !p.activo;
        case 'agotados':
          return p.stock <= 0;
        case 'bajo':
          return p.stock > 0 && p.stock <= 5;
        default:
          return true;
      }
    });
  });

  productosPagina = computed(() => paginar(this.productosFiltrados(), this.pagina()));

  ngOnInit(): void {
    this.comprobarPermisos();

    const editar = Number(this.route.snapshot.queryParamMap.get('editar'));
    const abrirId = Number.isInteger(editar) && editar > 0 ? editar : null;
    this.cargar(abrirId);
  }

  cargar(abrirId: number | null = null): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.tiendaService.loadAll().subscribe({
      next: (data) => {
        this.productos.set(data);
        this.cargando.set(false);
        if (abrirId !== null) {
          const producto = data.find((p) => p.id === abrirId);
          if (producto) {
            this.openEditModal(producto);
          }
        }
      },
      error: () => {
        this.productos.set([]);
        this.errorCarga.set('No se pudo cargar el catálogo. Intenta de nuevo.');
        this.cargando.set(false);
      },
    });
  }

  private comprobarPermisos(): void {
    const rol = this.authService.currentUser()?.rol;
    if (rol === 'administrador') {
      this.puedeCrear.set(true);
      this.puedeEditar.set(true);
      this.puedeEliminar.set(true);
      return;
    }

    this.permisosService.getMisPermisos().subscribe({
      next: (res) => {
        const permisos = new Set(res.permisos);
        this.puedeCrear.set(permisos.has('tienda:crear'));
        this.puedeEditar.set(permisos.has('tienda:editar'));
        this.puedeEliminar.set(permisos.has('tienda:eliminar'));
      },
      error: () => {
        this.puedeCrear.set(false);
        this.puedeEditar.set(false);
        this.puedeEliminar.set(false);
      },
    });
  }

  private formVacio(): ProductoFormData {
    return {
      nombre: '',
      descripcion: '',
      precio: 0,
      stock: 0,
      activo: true,
    };
  }

  setBusqueda(valor: string): void {
    this.busqueda.set(valor);
    this.pagina.set(1);
  }

  setFiltro(valor: FiltroGestion): void {
    this.filtro.set(valor);
    this.pagina.set(1);
  }

  actualizar(campo: keyof ProductoFormData, valor: any): void {
    this.form.update((f) => ({ ...f, [campo]: valor }));
  }

  actualizarNumero(campo: keyof ProductoFormData, valor: any): void {
    const numero = valor === '' || valor === null ? 0 : Number(valor);
    this.form.update((f) => ({ ...f, [campo]: Number.isFinite(numero) ? numero : 0 }));
  }

  openCreateModal(): void {
    this.form.set(this.formVacio());
    this.isEditing.set(false);
    this.productoEditandoId.set(null);
    this.formError.set('');
    this.imagenPreview.set('');
    this.imagenActual.set('');
    this.imagenSeleccionada.set(null);
    this.showModal.set(true);
  }

  openEditModal(producto: Producto): void {
    this.form.set({
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: producto.precio,
      stock: producto.stock,
      activo: producto.activo,
    });
    this.isEditing.set(true);
    this.productoEditandoId.set(producto.id);
    this.formError.set('');
    this.imagenPreview.set(producto.imagen || '');
    this.imagenActual.set(producto.imagen || '');
    this.imagenSeleccionada.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    if (this.guardando()) return;
    this.showModal.set(false);
    this.formError.set('');
    this.imagenSeleccionada.set(null);
  }

  private validarFormulario(): string | null {
    const f = this.form();
    if (!f.nombre.trim()) {
      return 'El nombre es requerido';
    }
    if (f.nombre.trim().length > MAX_NOMBRE) {
      return `El nombre no puede superar ${MAX_NOMBRE} caracteres`;
    }
    if ((f.descripcion || '').length > MAX_DESCRIPCION) {
      return `La descripción no puede superar ${MAX_DESCRIPCION} caracteres`;
    }

    const precio = Number(f.precio);
    if (!Number.isFinite(precio) || precio < 0 || precio > MAX_PRECIO) {
      return 'Precio no válido';
    }

    const stock = Number(f.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > MAX_STOCK) {
      return 'Stock no válido';
    }

    return null;
  }

  guardar(): void {
    const puedeGuardar = this.isEditing() ? this.puedeEditar() : this.puedeCrear();
    if (!puedeGuardar) {
      this.formError.set('No tienes permiso para guardar cambios en la tienda.');
      return;
    }

    const error = this.validarFormulario();
    if (error) {
      this.formError.set(error);
      return;
    }

    const f = this.form();
    const datos: ProductoFormData = {
      nombre: f.nombre.trim(),
      descripcion: (f.descripcion || '').trim(),
      precio: Number(f.precio),
      stock: Number(f.stock),
      activo: Boolean(f.activo),
    };
    const archivo = this.imagenSeleccionada();
    const id = this.productoEditandoId();
    const eraEdicion = this.isEditing() && id !== null;

    this.formError.set('');
    this.guardando.set(true);

    const peticion = eraEdicion
      ? this.tiendaService.update(id as number, datos)
      : this.tiendaService.create(datos);

    peticion.subscribe({
      next: (guardado) => this.terminarGuardado(guardado.id, archivo, eraEdicion),
      error: (err) => {
        this.guardando.set(false);
        this.formError.set(err?.error?.message || 'No se pudo guardar el producto.');
      },
    });
  }

  private terminarGuardado(id: number, archivo: File | null, eraEdicion: boolean): void {
    if (!archivo) {
      this.guardando.set(false);
      this.showModal.set(false);
      this.imagenSeleccionada.set(null);
      this.notificationService.success(
        eraEdicion ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.',
      );
      this.cargar();
      return;
    }

    this.subirImagen(id, archivo, eraEdicion);
  }

  private async subirImagen(id: number, archivo: File, eraEdicion: boolean): Promise<void> {
    try {
      const { original, thumb } = await procesarImagenProducto(archivo);
      this.tiendaService.subirImagen(id, original, thumb).subscribe({
        next: () => {
          this.guardando.set(false);
          this.showModal.set(false);
          this.imagenSeleccionada.set(null);
          this.notificationService.success(
            eraEdicion ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.',
          );
          this.cargar();
        },
        error: (err) => {
          this.guardando.set(false);
          this.showModal.set(false);
          this.imagenSeleccionada.set(null);
          this.notificationService.error(
            err?.error?.message || 'El producto se guardó, pero la imagen no se pudo subir.',
          );
          this.cargar();
        },
      });
    } catch {
      this.guardando.set(false);
      this.showModal.set(false);
      this.imagenSeleccionada.set(null);
      this.notificationService.error(
        'El producto se guardó, pero no se pudo procesar la imagen. Intenta con otro archivo.',
      );
      this.cargar();
    }
  }

  onFileSelected(input: HTMLInputElement): void {
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;

    const error = validarImagenProducto(archivo);
    if (error) {
      this.notificationService.error(error);
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      this.imagenSeleccionada.set(archivo);
      this.imagenPreview.set(String(lector.result || ''));
    };
    lector.readAsDataURL(archivo);
  }

  quitarImagen(): void {
    if (this.imagenSeleccionada()) {
      this.imagenSeleccionada.set(null);
      this.imagenPreview.set(this.imagenActual());
      return;
    }

    const id = this.productoEditandoId();
    if (!id) {
      this.imagenPreview.set('');
      return;
    }

    this.quitandoImagen.set(true);
    this.tiendaService.eliminarImagen(id).subscribe({
      next: () => {
        this.quitandoImagen.set(false);
        this.imagenActual.set('');
        this.imagenPreview.set('');
        this.productos.update((lista) =>
          lista.map((p) => (p.id === id ? { ...p, imagen: '' } : p)),
        );
        this.notificationService.success('Imagen eliminada.');
      },
      error: (err) => {
        this.quitandoImagen.set(false);
        this.notificationService.error(err?.error?.message || 'No se pudo eliminar la imagen.');
      },
    });
  }

  ajustarStock(producto: Producto, delta: number): void {
    if (!this.puedeEditar() || this.stockGuardando() !== null) return;

    const nuevoStock = Math.max(0, Math.min(MAX_STOCK, producto.stock + delta));
    if (nuevoStock === producto.stock) return;

    this.actualizarProducto(producto, { ...producto, stock: nuevoStock }, producto.id);
  }

  toggleActivo(producto: Producto): void {
    if (!this.puedeEditar() || this.stockGuardando() !== null) return;
    this.actualizarProducto(producto, { ...producto, activo: !producto.activo }, producto.id);
  }

  private actualizarProducto(
    original: Producto,
    cambios: Producto,
    id: number,
  ): void {
    const datos: ProductoFormData = {
      nombre: cambios.nombre,
      descripcion: cambios.descripcion,
      precio: cambios.precio,
      stock: cambios.stock,
      activo: cambios.activo,
    };

    this.stockGuardando.set(id);
    this.tiendaService.update(id, datos).subscribe({
      next: (actualizado) => {
        this.stockGuardando.set(null);
        this.productos.update((lista) =>
          lista.map((p) =>
            p.id === id
              ? {
                  ...p,
                  nombre: actualizado.nombre,
                  descripcion: actualizado.descripcion,
                  precio: actualizado.precio,
                  stock: actualizado.stock,
                  activo: actualizado.activo,
                }
              : p,
          ),
        );
        if (original.activo !== actualizado.activo) {
          this.notificationService.success(
            actualizado.activo ? 'Producto publicado en la tienda.' : 'Producto oculto de la tienda.',
          );
        }
      },
      error: (err) => {
        this.stockGuardando.set(null);
        this.notificationService.error(
          err?.error?.message || 'No se pudo actualizar el producto.',
        );
      },
    });
  }

  openDeleteModal(producto: Producto): void {
    this.productoToDelete.set(producto);
    this.showDeleteModal.set(true);
  }

  closeDeleteModal(): void {
    if (this.eliminando()) return;
    this.showDeleteModal.set(false);
    this.productoToDelete.set(null);
  }

  eliminar(): void {
    const producto = this.productoToDelete();
    if (!producto) return;

    this.eliminando.set(true);
    this.tiendaService.delete(producto.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.showDeleteModal.set(false);
        this.productoToDelete.set(null);
        this.notificationService.success('Producto eliminado.');
        this.cargar();
      },
      error: (err) => {
        this.eliminando.set(false);
        this.notificationService.error(
          err?.error?.message || 'No se pudo eliminar el producto.',
        );
      },
    });
  }
}
