import type { VorOrtTeil } from './vorOrt'
import { DACH, KLIMA } from './vorOrtKlimaDach'
import { SOLAR } from './vorOrtSolar'
import { WAERMEPUMPE } from './vorOrtWaerme'

/** Die vier Bereiche von Halora; ein Feld mit gleichem Schlüssel steht nur einmal auf der Seite. */
export const VOR_ORT_BEREICHE: VorOrtTeil[] = [SOLAR, WAERMEPUMPE, KLIMA, DACH]
