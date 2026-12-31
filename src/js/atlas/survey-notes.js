/* SOUTHERN EXPANSION: ROM survey data for the 150 ly ring south and east of Melville */
/* Star and planet survey values derive from the MegaMek/MekHQ planetary-systems data (CC BY-NC-SA 4.0), which itself cites BattleTech sourcebooks. */
const TT = (c, d) => ({ B: 0, A: 1, F: 2, G: 3, K: 4, M: 5 })[c] + d / 10,
  ip = (tb, t, lg) => {
    if (t <= tb[0][0]) return tb[0][1];
    for (let i = 1; i < tb.length; i++)
      if (t <= tb[i][0]) {
        const a = tb[i - 1],
          b = tb[i],
          f = (t - a[0]) / (b[0] - a[0]);
        return lg ? Math.exp(Math.log(a[1]) + f * (Math.log(b[1]) - Math.log(a[1]))) : a[1] + f * (b[1] - a[1]);
      }
    return tb[tb.length - 1][1];
  },
  RT = [
    [0.5, 151],
    [2.5, 172],
    [3.2, 183],
    [3.5, 186],
    [4.3, 194],
    [4.7, 198],
    [5.1, 202],
    [5.7, 208]
  ],
  LT = [
    [0.5, 800],
    [2.5, 3.5],
    [3.2, 1],
    [3.5, 0.8],
    [4.3, 0.35],
    [4.7, 0.15],
    [5.1, 0.06],
    [5.7, 0.003]
  ],
  RN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'],
  W = /*@data src/data/survey-notes.json*/;
