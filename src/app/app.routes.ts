import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';
import { permisosGuard } from './guards/permisos.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./components/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./components/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },

  {
    path: 'home',
    loadComponent: () => import('./components/dashboard/home/home').then((m) => m.Home),
    canActivate: [authGuard],
  },
  {
    path: 'pagos',
    loadComponent: () => import('./components/pagos/pagos/pagos').then((m) => m.Pagos),
    canActivate: [authGuard],
  },
  {
    path: 'inscripciones',
    loadComponent: () =>
      import('./components/inscripciones/inscripciones/inscripciones').then((m) => m.Inscripciones),
    canActivate: [authGuard],
  },
  {
    path: 'comprobantes',
    loadComponent: () =>
      import('./components/comprobantes/comprobantes/comprobantes').then((m) => m.Comprobantes),
    canActivate: [authGuard],
  },
  {
    path: 'alumnos',
    loadComponent: () => import('./components/alumnos/alumnos/alumnos').then((m) => m.Alumnos),
    canActivate: [authGuard],
  },
  {
    path: 'perfil',
    loadComponent: () => import('./components/perfil/perfil').then((m) => m.Perfil),
    canActivate: [authGuard],
  },

  {
    path: 'profesores',
    loadComponent: () => import('./components/profesores/profesores').then((m) => m.Profesores),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'usuarios' },
  },
  {
    path: 'precios',
    loadComponent: () => import('./components/precios/precios/precios').then((m) => m.Precios),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'precios' },
  },
  {
    path: 'becas',
    loadComponent: () => import('./components/becas/becas/becas').then((m) => m.Becas),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'becas' },
  },
  {
    path: 'reembolsos',
    loadComponent: () =>
      import('./components/reembolsos/reembolsos/reembolsos').then((m) => m.Reembolsos),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'solicitudes_reembolso' },
  },
  {
    path: 'eventos',
    loadComponent: () => import('./components/eventos/eventos/eventos').then((m) => m.Eventos),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'eventos' },
  },
  {
    path: 'examenes',
    loadComponent: () => import('./components/examenes/examenes/examenes').then((m) => m.Examenes),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'examenes' },
  },
  {
    path: 'examenes/reporte',
    loadComponent: () =>
      import('./components/reporte-examenes/reporte-examenes').then((m) => m.ReporteExamenes),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: {
      roles: ['administrador', 'profesor'],
      permisoModulo: 'examenes',
      permisoAccion: 'ver:reporte_examenes',
    },
  },
  {
    path: 'alumno/examenes',
    loadComponent: () =>
      import('./components/alumno/examenes/alumno-examenes').then((m) => m.AlumnoExamenes),
    canActivate: [authGuard],
  },

  {
    path: 'tienda',
    loadComponent: () =>
      import('./components/tienda/catalogo/catalogo').then((m) => m.TiendaCatalogo),
    canActivate: [authGuard],
  },
  {
    path: 'tienda/gestion',
    loadComponent: () => import('./components/tienda/gestion/gestion').then((m) => m.TiendaGestion),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'tienda', permisoAccion: 'ver' },
  },
  {
    path: 'tienda/:id',
    loadComponent: () => import('./components/tienda/detalle/detalle').then((m) => m.TiendaDetalle),
    canActivate: [authGuard],
  },
  {
    path: 'pedidos',
    loadComponent: () => import('./components/pedidos/pedidos/pedidos').then((m) => m.Pedidos),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: { roles: ['administrador', 'profesor'], permisoModulo: 'tienda', permisoAccion: 'ver' },
  },

  {
    path: 'alumno/home',
    loadComponent: () => import('./components/alumno/home/alumno-home').then((m) => m.AlumnoHome),
    canActivate: [authGuard],
  },
  {
    path: 'alumno/pagos',
    loadComponent: () =>
      import('./components/alumno/pagos/alumno-pagos').then((m) => m.AlumnoPagos),
    canActivate: [authGuard],
  },
  {
    path: 'alumno/comprobantes',
    loadComponent: () =>
      import('./components/alumno/comprobantes/alumno-comprobantes').then(
        (m) => m.AlumnoComprobantes,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'alumno/pedidos',
    loadComponent: () =>
      import('./components/alumno/pedidos/alumno-pedidos').then((m) => m.AlumnoPedidos),
    canActivate: [authGuard],
  },
  {
    path: 'alumno/solicitudes',
    loadComponent: () =>
      import('./components/alumno/solicitudes/alumno-solicitudes').then((m) => m.AlumnoSolicitudes),
    canActivate: [authGuard],
  },
  {
    path: 'alumno/asistencia',
    loadComponent: () =>
      import('./components/alumno/asistencia/alumno-asistencia').then((m) => m.AlumnoAsistencia),
    canActivate: [authGuard],
  },
  {
    path: 'alumno/eventos',
    loadComponent: () =>
      import('./components/alumno/eventos/alumno-eventos').then((m) => m.AlumnoEventos),
    canActivate: [authGuard],
  },
  {
    path: 'asistencia/escanear',
    loadComponent: () =>
      import('./components/escanear/escanear-asistencia').then((m) => m.EscanearAsistencia),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: {
      roles: ['administrador', 'profesor'],
      permisoModulo: 'asistencias',
      permisoAccion: 'ver:tomar_asistencia',
    },
  },
  {
    path: 'asistencia/reporte',
    loadComponent: () =>
      import('./components/reporte-asistencias/reporte-asistencias').then(
        (m) => m.ReporteAsistencias,
      ),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: {
      roles: ['administrador', 'profesor'],
      permisoModulo: 'asistencias',
      permisoAccion: 'ver:reporte_asistencias',
    },
  },
  {
    path: 'eventos/reporte',
    loadComponent: () =>
      import('./components/reporte-inscripciones/reporte-inscripciones').then(
        (m) => m.ReporteInscripciones,
      ),
    canActivate: [authGuard, roleGuard, permisosGuard],
    data: {
      roles: ['administrador', 'profesor'],
      permisoModulo: 'eventos',
      permisoAccion: 'ver:reporte_eventos',
    },
  },
  { path: '**', redirectTo: '/login' },
];
