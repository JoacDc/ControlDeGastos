import { Routes } from '@angular/router';
import { TabsPage } from './tabs/tabs.page';

export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      { path: 'inicio', loadComponent: () => import('./pages/inicio.page').then(m => m.InicioPage) },
      { path: 'gastos', loadComponent: () => import('./pages/gastos.page').then(m => m.GastosPage) },
      { path: 'nuevo', loadComponent: () => import('./pages/nuevo.page').then(m => m.NuevoPage) },
      { path: 'estadisticas', loadComponent: () => import('./pages/estadisticas.page').then(m => m.EstadisticasPage) },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: 'inicio' }
];