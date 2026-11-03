import { Component } from '@angular/core';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonRouterLink } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { homeOutline, receiptOutline, addCircleOutline, statsChartOutline } from 'ionicons/icons';

@Component({
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonRouterLink],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="inicio" routerLink="/inicio"><ion-icon name="home-outline"></ion-icon><ion-label>Inicio</ion-label></ion-tab-button>
        <ion-tab-button tab="gastos" routerLink="/gastos"><ion-icon name="receipt-outline"></ion-icon><ion-label>Gastos</ion-label></ion-tab-button>
        <ion-tab-button tab="nuevo" routerLink="/nuevo"><ion-icon name="add-circle-outline"></ion-icon><ion-label>Nuevo</ion-label></ion-tab-button>
        <ion-tab-button tab="estadisticas" routerLink="/estadisticas"><ion-icon name="stats-chart-outline"></ion-icon><ion-label>Resumen</ion-label></ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>`
})
export class TabsPage {
  constructor() { addIcons({ homeOutline, receiptOutline, addCircleOutline, statsChartOutline }); }
}