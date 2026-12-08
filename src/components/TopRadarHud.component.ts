import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core'
import { toAngularSignal } from '@pravosleva/reactive-engine/angular'
import { FlightRadarService } from '../FlightRadarService'

@Component({
  selector: 'app-top-radar-hud',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hud-top" [class.collapsed]="isHudCollapsed()">
      <div class="hud-header">
        <span>🛰️ <strong>ADS-B RADAR (NG 20+)</strong></span>
        @if (isHudCollapsed()) {
          <span
            [class]="backoffMs() > 0 ? 'badge-warn' : 'badge-live'"
            style="font-size: 11px"
          >
            ({{ planes().length }})
          </span>
        }
      </div>

      @if (!isHudCollapsed()) {
        <div class="hud-metrics">
          <span class="hud-item">
            STATUS:
            <span [class]="backoffMs() > 0 ? 'badge-warn' : 'badge-live'">
              {{ modeLabel() }}
            </span>
          </span>
          <span class="hud-item">
            AIRCRAFT: <strong>{{ planes().length }}</strong>
          </span>
          <span class="hud-item">TICK: #{{ pollTick() }}</span>
        </div>
      }

      <div class="hud-controls">
        @if (!isHudCollapsed()) {
          <button
            type="button"
            [class.paused]="isPaused()"
            (click)="radar.togglePause()"
          >
            {{ isPaused() ? '▶ Resume' : '⏸ Pause' }}
          </button>
        }
        <button
          type="button"
          class="btn-ghost"
          [title]="isHudCollapsed() ? 'Expand HUD' : 'Collapse HUD'"
          (click)="radar.toggleHud()"
        >
          {{ isHudCollapsed() ? '▾' : '▴' }}
        </button>
      </div>
    </div>
  `,
})
export class TopRadarHudComponent {
  protected readonly radar = inject(FlightRadarService)
  private readonly destroyRef = inject(DestroyRef)

  protected readonly isHudCollapsed = toAngularSignal(this.radar.isHudCollapsed, this.destroyRef)
  protected readonly backoffMs = toAngularSignal(this.radar.backoffMs, this.destroyRef)
  protected readonly modeLabel = toAngularSignal(this.radar.modeLabel, this.destroyRef)
  protected readonly planes = toAngularSignal(this.radar.planes, this.destroyRef)
  protected readonly pollTick = toAngularSignal(this.radar.pollTick, this.destroyRef)
  protected readonly isPaused = toAngularSignal(this.radar.isPaused, this.destroyRef)
}
