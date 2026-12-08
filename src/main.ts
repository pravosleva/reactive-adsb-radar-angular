import 'leaflet/dist/leaflet.css'
import './styles.css'
import { provideZonelessChangeDetection } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { FlightRadarService } from './FlightRadarService'
import { AppComponent } from './app.component'

const engine = new ReactiveEngine()

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    { provide: ReactiveEngine, useValue: engine },
    { provide: FlightRadarService, useFactory: () => engine.inject(FlightRadarService) },
  ],
}).catch((err) => console.error(err))
