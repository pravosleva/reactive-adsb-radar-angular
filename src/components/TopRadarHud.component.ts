import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { FlightRadarService } from '../FlightRadarService'

@Component({
  selector: 'app-top-radar-hud',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hud-top" [class.collapsed]="radar.isHudCollapsed()">
      <div class="hud-header">
        <span>🛰️ <strong>ADS-B RADAR (NG 20+)</strong></span>
        @if (radar.isHudCollapsed()) {
          <span
            [class]="radar.backoffMs() > 0 ? 'badge-warn' : 'badge-live'"
            style="font-size: 11px"
          >
            ({{ radar.planes().length }})
          </span>
        }
      </div>

      @if (!radar.isHudCollapsed()) {
        <div class="hud-metrics">
          <span class="hud-item">
            STATUS:
            <span [class]="radar.backoffMs() > 0 ? 'badge-warn' : 'badge-live'">
              {{ radar.modeLabel() }}
            </span>
          </span>
          <span class="hud-item">
            AIRCRAFT: <strong>{{ radar.planes().length }}</strong>
          </span>
          <span class="hud-item">TICK: #{{ radar.pollTick() }}</span>
        </div>
      }

      <div class="hud-controls">
        @if (!radar.isHudCollapsed()) {
          <button
            type="button"
            [class.paused]="radar.isPaused()"
            (click)="radar.togglePause()"
          >
            {{ radar.isPaused() ? '▶ Resume' : '⏸ Pause' }}
          </button>
        }
        <button
          type="button"
          class="btn-ghost"
          [title]="radar.isHudCollapsed() ? 'Expand HUD' : 'Collapse HUD'"
          (click)="radar.toggleHud()"
        >
          {{ radar.isHudCollapsed() ? '▾' : '▴' }}
        </button>
      </div>
    </div>
  `,
})
export class TopRadarHudComponent {
  protected readonly radar = inject(FlightRadarService)
}

