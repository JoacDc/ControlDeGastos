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
      { path: 'resumen', loadComponent: () => import('./pages/resumen.page').then(m => m.ResumenPage) },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: 'inicio' }
];