import { ChangeDetectionStrategy, Component } from '@angular/core'
import { TopRadarHudComponent } from './components/TopRadarHud.component'
import { RadarSidebarComponent } from './components/RadarSidebar.component'

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TopRadarHudComponent, RadarSidebarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-radar-hud />
    <app-radar-sidebar />
  `,
})
export class AppComponent {}
