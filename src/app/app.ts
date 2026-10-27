import { Component, inject, signal } from '@angular/core';
import {
  RouterOutlet,
  Router,
  NavigationEnd,
  NavigationStart,
  NavigationCancel,
  NavigationError,
} from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';
import { Sidebar } from './components/layout/sidebar/sidebar';
import { Header } from './components/layout/header/header';
import { ToastComponent } from './components/notification/toast';
import { LoaderComponent } from './components/loader/loader';
import { LoadingService } from './services/loading';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, Sidebar, Header, ToastComponent, LoaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('sistema-de-pagos');
  private loadingService = inject(LoadingService);
  sidebarOpen = signal(false);
  showLayout = signal(false);
  pageTitle = signal('Inicio');

  private pageTitles: { [key: string]: string } = {
    '/home': 'Inicio',
    '/pagos': 'Pagos',
    '/inscripciones': 'Inscripciones',
    '/comprobantes': 'Comprobantes de Pago',
    '/alumnos': 'Registro de Alumnos',
    '/profesores': 'Registro de Usuarios',
    '/reembolsos': 'Solicitudes de Reembolso',
    '/precios': 'Precios',
    '/becas': 'Becas',
    '/eventos': 'Eventos',
    '/eventos/reporte': 'Reporte de Inscripciones',
    '/tienda': 'Tienda',
    '/tienda/gestion': 'Gestionar Tienda',
    '/pedidos': 'Pedidos',
    '/alumno/home': 'Mi Resumen',
    '/alumno/eventos': 'Eventos',
    '/alumno/pagos': 'Mis Pagos',
    '/alumno/pedidos': 'Mis Pedidos',
    '/alumno/comprobantes': 'Mis Comprobantes',
  };

  constructor(private router: Router) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationStart))
      .subscribe(() => this.loadingService.show());

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => {
        const navEnd = event as NavigationEnd;
        const isAuth = ['/login', '/forgot-password'].includes(
          navEnd.urlAfterRedirects || navEnd.url,
        );
        this.showLayout.set(!isAuth);
        const url = navEnd.urlAfterRedirects || navEnd.url;
        const ruta = url.split('?')[0];
        const titulo =
          this.pageTitles[ruta] ||
          (ruta.startsWith('/tienda/') ? 'Detalle del Producto' : 'Inicio');
        this.pageTitle.set(titulo);
        this.sidebarOpen.set(false);
        this.loadingService.hide();
      });

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationCancel || event instanceof NavigationError),
      )
      .subscribe(() => this.loadingService.hide());
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
