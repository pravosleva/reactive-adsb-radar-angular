import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { FlightRadarService } from '../FlightRadarService'

@Component({
  selector: 'app-radar-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar" [class.collapsed]="radar.isSidebarCollapsed()">
      <div class="sidebar-header">
        <div style="display: flex; align-items: center; gap: 8px; white-space: nowrap">
          <strong style="font-size: 13px">
            {{
              radar.isSidebarCollapsed()
                ? 'Flights (' + radar.filteredPlanes().length + ')'
                : 'Tracked Flights'
            }}
          </strong>
          @if (radar.pinnedHexes().size > 0) {
            <span style="font-size: 11px; color: #f85149; font-weight: 700">
              ● {{ radar.pinnedHexes().size }}
            </span>
          }
        </div>

        <button
          type="button"
          class="btn-ghost"
          [title]="radar.isSidebarCollapsed() ? 'Expand list' : 'Collapse list'"
          (click)="radar.toggleSidebar()"
        >
          {{ radar.isSidebarCollapsed() ? '▴' : '▾' }}
        </button>
      </div>

      @if (!radar.isSidebarCollapsed()) {
        <div style="display: flex; flex-direction: column; flex: 1; min-height: 0">
          <div class="search-row">
            <input
              type="text"
              class="search-box"
              placeholder="Search callsign..."
              [value]="radar.searchQuery()"
              (input)="onSearchInput($event)"
            />
            <button
              type="button"
              class="filter-pill"
              [class.active]="radar.showOnlyPinned()"
              title="Show only pinned flights"
              (click)="radar.toggleOnlyPinned()"
            >
              ● {{ radar.pinnedHexes().size }}
            </button>
          </div>

          @if (radar.selectedPlane(); as plane) {
            <div class="details-card">
              <div>FLIGHT: <strong>{{ plane.callsign }}</strong></div>
              <div>ROUTE: <span>{{ radar.routeInfo() }}</span></div>
              <div>ALT: {{ plane.alt }} ft | GS: {{ plane.gs }} kt</div>
              <div>POS: {{ plane.lat.toFixed(3) }}, {{ plane.lng.toFixed(3) }}</div>
            </div>
          }

          <ul class="plane-list">
            @for (p of radar.filteredPlanes(); track p.hex) {
              <li
                [attr.data-hex]="p.hex"
                class="plane-item"
                [class.selected]="radar.selectedHex() === p.hex"
                (click)="radar.selectPlane(p)"
              >
                <label class="pin-label" (click)="$event.stopPropagation()">
                  <input
                    type="checkbox"
                    class="pin-checkbox"
                    title="Track aircraft on map"
                    [checked]="radar.pinnedHexes().has(p.hex)"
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

  protected onSearchInput(event: Event): void {
    this.radar.searchQuery.set((event.target as HTMLInputElement).value)
  }
}

