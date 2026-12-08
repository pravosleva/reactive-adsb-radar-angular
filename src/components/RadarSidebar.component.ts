import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core'
import { toAngularSignal } from '@pravosleva/reactive-engine/angular'
import { FlightRadarService } from '../FlightRadarService'

@Component({
  selector: 'app-radar-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar" [class.collapsed]="isSidebarCollapsed()">
      <div class="sidebar-header">
        <div style="display: flex; align-items: center; gap: 8px; white-space: nowrap">
          <strong style="font-size: 13px">
            {{ isSidebarCollapsed() ? 'Flights (' + filteredPlanes().length + ')' : 'Tracked Flights' }}
          </strong>
          @if (pinnedHexes().size > 0) {
            <span style="font-size: 11px; color: #f85149; font-weight: 700">
              ● {{ pinnedHexes().size }}
            </span>
          }
        </div>

        <button
          type="button"
          class="btn-ghost"
          [title]="isSidebarCollapsed() ? 'Expand list' : 'Collapse list'"
          (click)="radar.toggleSidebar()"
        >
          {{ isSidebarCollapsed() ? '▴' : '▾' }}
        </button>
      </div>

      @if (!isSidebarCollapsed()) {
        <div style="display: flex; flex-direction: column; flex: 1; min-height: 0">
          <div class="search-row">
            <input
              type="text"
              class="search-box"
              placeholder="Search callsign..."
              [value]="searchQuery()"
              (input)="onSearchInput($event)"
            />
            <button
              type="button"
              class="filter-pill"
              [class.active]="showOnlyPinned()"
              title="Show only pinned flights"
              (click)="radar.toggleOnlyPinned()"
            >
              ● {{ pinnedHexes().size }}
            </button>
          </div>

          @if (selectedPlane(); as plane) {
            <div class="details-card">
              <div>FLIGHT: <strong>{{ plane.callsign }}</strong></div>
              <div>ROUTE: <span>{{ routeInfo() }}</span></div>
              <div>ALT: {{ plane.alt }} ft | GS: {{ plane.gs }} kt</div>
              <div>POS: {{ plane.lat.toFixed(3) }}, {{ plane.lng.toFixed(3) }}</div>
            </div>
          }

          <ul class="plane-list">
            @for (p of filteredPlanes(); track p.hex) {
              <li
                [attr.data-hex]="p.hex"
                class="plane-item"
                [class.selected]="selectedHex() === p.hex"
                (click)="radar.selectPlane(p)"
              >
                <label class="pin-label" (click)="$event.stopPropagation()">
                  <input
                    type="checkbox"
                    class="pin-checkbox"
                    title="Track aircraft on map"
                    [checked]="pinnedHexes().has(p.hex)"
                    (change)="radar.togglePin(p.hex, $event)"
                  />
                  <span>✈ <strong>{{ p.callsign }}</strong></span>
                </label>
                <span style="color: #8b949e">{{ p.alt }} ft</span>
              </li>
            }
          </ul>
        </div>
      }
    </aside>
  `,
})
export class RadarSidebarComponent {
  protected readonly radar = inject(FlightRadarService)
  private readonly destroyRef = inject(DestroyRef)

  protected readonly isSidebarCollapsed = toAngularSignal(this.radar.isSidebarCollapsed, this.destroyRef)
  protected readonly filteredPlanes = toAngularSignal(this.radar.filteredPlanes, this.destroyRef)
  protected readonly pinnedHexes = toAngularSignal(this.radar.pinnedHexes, this.destroyRef)
  protected readonly searchQuery = toAngularSignal(this.radar.searchQuery, this.destroyRef)
  protected readonly showOnlyPinned = toAngularSignal(this.radar.showOnlyPinned, this.destroyRef)
  protected readonly selectedPlane = toAngularSignal(this.radar.selectedPlane, this.destroyRef)
  protected readonly routeInfo = toAngularSignal(this.radar.routeInfo, this.destroyRef)
  protected readonly selectedHex = toAngularSignal(this.radar.selectedHex, this.destroyRef)

  protected onSearchInput(event: Event): void {
    this.radar.searchQuery.value = (event.target as HTMLInputElement).value
  }
}
