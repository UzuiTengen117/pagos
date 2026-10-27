import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { Producto, ProductoFormData } from '../models/producto.model';
import { RefreshService } from './refresh';
import { environment } from '../../environments/environment';
import { mapProductoFromBackend, mapProductoToBackend } from '../utils/mappers';

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private http = inject(HttpClient);
  private refreshService = inject(RefreshService);
  private apiUrl = environment.apiUrl;
  private productos = signal<Producto[]>([]);

  // El listado devuelve el thumbnail. El detalle pide la imagen completa.
  loadAll(): Observable<Producto[]> {
    return this.http.get<any[]>(`${this.apiUrl}/productos`).pipe(
      map((data) => data.map(mapProductoFromBackend)),
      map((data) => {
        this.productos.set(data);
        return data;
      }),
    );
  }

  getAll(): Producto[] {
    return this.productos();
  }

  getById(id: number): Observable<Producto> {
    return this.http
      .get<any>(`${this.apiUrl}/productos/${id}`)
      .pipe(map(mapProductoFromBackend));
  }

  create(form: ProductoFormData): Observable<Producto> {
    return this.http
      .post<any>(`${this.apiUrl}/productos/agregar`, mapProductoToBackend(form))
      .pipe(
        map(mapProductoFromBackend),
        tap(() => this.refreshService.refresh()),
      );
  }

  update(id: number, form: ProductoFormData): Observable<Producto> {
    return this.http
      .put<any>(`${this.apiUrl}/productos/editar/${id}`, mapProductoToBackend(form))
      .pipe(
        map(mapProductoFromBackend),
        tap(() => this.refreshService.refresh()),
      );
  }

  delete(id: number): Observable<any> {
    return this.http
      .delete<any>(`${this.apiUrl}/productos/eliminar/${id}`)
      .pipe(tap(() => this.refreshService.refresh()));
  }

  subirImagen(
    id: number,
    original: File,
    thumb?: File,
  ): Observable<{ imagen: string }> {
    const form = new FormData();
    form.append('imagen', original);
    if (thumb) {
      form.append('imagen_thumb', thumb);
    }
    return this.http
      .post<any>(`${this.apiUrl}/productos/${id}/imagen`, form)
      .pipe(tap(() => this.refreshService.refresh()));
  }

  eliminarImagen(id: number): Observable<any> {
    return this.http
      .delete<any>(`${this.apiUrl}/productos/${id}/imagen`)
      .pipe(tap(() => this.refreshService.refresh()));
  }
}
