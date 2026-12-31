// Nur für Tests: ein erfundener Strich als kleines PNG (24 × 8), statt einer Unterschrift. Echte Unterschriften kommen
// nie in dieses Repository, auch nicht in Tests.
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAABgAAAAICAYAAADjoT9jAAAAG0lEQVR42mOQlZX/D8IMtAYwi0YtG7Vs8FkGADRbHukidEB7AAAAAElFTkSuQmCC'

/** Das Bild als Bytes. */
export const pruefBild = (): Uint8Array => Uint8Array.from(atob(PNG), (z) => z.charCodeAt(0))
