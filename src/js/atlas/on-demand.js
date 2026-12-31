// Preparing the atlas (2,600 systems, their planets and neighbours) takes a moment, so it is done when something first asks for it: opening the
// map, or a mission that names a place. Loading the page does not wait for it. Everybody else just uses ATLAS and does not notice.
const ATLAS = (() => {
  let atlas = null,
    hidden = null; // the server's list of hidden systems, if it came before the atlas was needed
  const get = () => {
    if (!atlas) {
      atlas = MAKE_ATLAS();
      if (hidden) atlas.secsync(hidden);
    }
    return atlas;
  };
  return new Proxy(
    {},
    {
      get(_, name) {
        if (!atlas && name === 'stop') return () => {}; // nothing is running yet
        if (!atlas && name === 'secsync') return list => (hidden = list);
        return get()[name];
      }
    }
  );
})();
