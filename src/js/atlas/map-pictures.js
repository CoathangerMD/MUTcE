const MELMAP = 'data:image/jpeg;base64,/*@b64 src/data/maps/melville.jpg*/';
/* The layouts of Sol's worlds (longitude -180 to 180, north up, WebP). Made from public maps and height models:
   NASA/JPL/USGS mosaics as packed in ESA's planetary-coverage (BSD 3-Clause), NASA's Blue Marble and Natural Earth (public domain), the MOLA shape model of Mars (NASA/GSFC).
   Parts no probe has seen are filled in from their surroundings. */
const SOLMAP = {
  Mercury: '/*@b64 src/data/maps/mercury.webp*/',
  Terra: '/*@b64 src/data/maps/terra.webp*/',
  Terra_h: '/*@b64 src/data/maps/terra-height.webp*/',
  Luna: '/*@b64 src/data/maps/luna.webp*/',
  Mars: '/*@b64 src/data/maps/mars.webp*/',
  Mars_h: '/*@b64 src/data/maps/mars-height.webp*/',
  Jupiter: '/*@b64 src/data/maps/jupiter.webp*/',
  Io: '/*@b64 src/data/maps/io.webp*/',
  Europa: '/*@b64 src/data/maps/europa.webp*/',
  Ganymede: '/*@b64 src/data/maps/ganymede.webp*/',
  Callisto: '/*@b64 src/data/maps/callisto.webp*/',
  Saturn: '/*@b64 src/data/maps/saturn.webp*/',
  Enceladus: '/*@b64 src/data/maps/enceladus.webp*/',
  Titan: '/*@b64 src/data/maps/titan.webp*/',
  Neptune: '/*@b64 src/data/maps/neptune.webp*/',
  Pluto: '/*@b64 src/data/maps/pluto.webp*/',
  Charon: '/*@b64 src/data/maps/charon.webp*/'
};
