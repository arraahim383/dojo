// Hand-written notes for key moments. Keys are plies (0 = White's first move).
// Every claim here was checked against scripts/analysis.json (Stockfish 16, depth 20) and the board.
// Moves without a hand note get a note generated from the analysis in build-games.mjs.
export const NOTES = {
  'gukesh-carlsen-2025': {
    ending: 'Carlsen resigned after 62.Kf4.',
    moments: {
      6: { label: 'Opening', text: '4.d3 is the Anti-Berlin. Instead of 4.O-O, which allows the well-known Berlin endgame, White keeps a slow Ruy Lopez with c3, h3 and Re1 to follow. Stockfish slightly preferred 4.O-O, but the position stays balanced.' },
      34: { label: 'Plan change', text: '18.d5 closes the centre. With the pawns locked, the fight moves to the wings: Black uses the open b-file and the a-pawn on the queenside, while White looks for play with the knights. Stockfish preferred 18.b4; the position is now level.' },
      65: { label: 'Plan change', text: 'Carlsen sacrifices a knight: 33...Nxh3 34.gxh3 Bxe4 gets two pawns, strips the white king and frees Black\'s central pawns. Stockfish preferred 33...Bxe4 first, but Black stays clearly better (about -3.1).' },
      87: { label: 'Turning point', text: '44...f6 lets White back into the game. Stockfish wanted 44...f5, keeping Black\'s edge near -2.6. After ...f6 it drops to about -1.3, and White\'s rooks become active with Rf3+ and Ra2+.' },
      103: { label: 'Decisive mistake', text: '52...Ne2+?? loses on the spot. After 53.Rxe2+ Kxe2 54.Nxf8, Black has given up the knight and then the rook on f8 (attacked by the knight on d7) for White\'s rook. Stockfish wanted 52...Re8, with a roughly equal game (-0.4). Now White is winning (+5.5).' },
    },
    notes: {},
  },
  'caruana-carlsen-2023': {
    ending: 'Carlsen resigned after 35.Nf6+.',
    moments: {
      6: { label: 'Opening', text: 'French Defence, Steinitz Variation. 4.e5 grabs space and kicks the f6 knight. White will support the e5 pawn with f4 and Nf3, while Black attacks it with ...c5 and ...Nc6. Eval about +0.4.' },
      21: { label: 'Plan change', text: '11...f6 hits back at White\'s e5 pawn, aiming to open the f-file for Black\'s rooks. Stockfish preferred 11...a5, but the game stays close (+0.5).' },
      61: { label: 'Turning point', text: '31...Rc3 looks active, but it lets White\'s knight jump to d7, hitting the knight on b6. Stockfish preferred 31...Nxf4 32.Rexf4 Nd5, keeping it close. White\'s edge grows to about +1.2.' },
      63: { label: 'Decisive mistake', text: '32...Rxb3 grabs a pawn but lets White\'s pieces in. Stockfish wanted 32...Nxf4. Now 33.Nxd5 Nxd5 34.Re5 attacks the d5 knight and White is winning (about +3.7).' },
    },
    notes: {},
  },
  'nakamura-caruana-2024': {
    ending: 'Caruana resigned after 35.Nd5.',
    moments: {
      8: { label: 'Opening', text: 'Ruy Lopez with 5.d3. Nakamura avoids the sharp main lines and goes for a slow manoeuvring game, with the knight heading d2-f1-g3. Stockfish preferred 5.O-O; the eval is about +0.3.' },
      19: { label: 'Plan change', text: '10...d5 is Black\'s central break: Caruana opens the position to free his pieces. Stockfish preferred 10...Bb6, but the game stays level (+0.3).' },
      53: { label: 'Turning point', text: '27...Ng6 retreats. Stockfish wanted 27...Nxg2, a tactical shot that kept the balance. From here White\'s pieces become more active, and the eval rises to about +0.7.' },
      65: { label: 'Decisive mistake', text: '33...b5?? loses. After 34.Ne7+ Kh8 35.Nd5 the knight attacks the queen on f6, and with the knight gone from e7 the white queen on b4 also eyes the knight on f8. Stockfish wanted 33...Bd7. Now White is winning (about +5.9).' },
    },
    notes: {},
  },
  'carlsen-nakamura-2015': {
    ending: 'Nakamura resigned after 78.Bxa4.',
    moments: {
      18: { label: 'Opening', text: 'Slav Defence. After chasing Black\'s light-squared bishop with h3 and g4, Carlsen trades it off with 10.Nxg6 and keeps the bishop pair. Eval about +0.2.' },
      38: { label: 'Plan change', text: '20.Qxf6 trades queens. Carlsen heads for a long endgame where his two bishops can slowly squeeze Black\'s bishop and knight. Eval about +0.3.' },
      123: { label: 'Turning point', text: '62...f6 weakens Black\'s pawns: the f6 pawn becomes a target and later falls to the white king. Stockfish preferred 62...Ne2. White\'s edge grows to about +2.3.' },
      136: { label: 'Turning point', text: '69.f6 lets Black back into the game. Stockfish wanted 69.c6, and White\'s big edge falls to about +0.5.' },
      141: { label: 'Decisive mistake', text: '71...Kf8?? Stockfish\'s holding move was 71...Kg6, which kept the game level (+0.1). After ...Kf8 White\'s king walks in with 72.Ke4 and the passed pawns decide (about +5.5).' },
    },
    notes: {},
  },
  'carlsen-caruana-2013': {
    ending: 'Carlsen resigned after 62...Rf2+.',
    moments: {
      7: { label: 'Opening', text: 'Caruana meets Carlsen\'s quiet Réti setup (Nf3, g3, Bg2) with ...c6 and ...Bg4, a solid Slav-style structure. Eval about +0.3.' },
      32: { label: 'Plan change', text: 'Carlsen gives up a pawn: after 17...Nxc5 18.dxc5 Rxc5 Black is a pawn up, and White counts on queenside pressure with b4 and a3. Stockfish preferred 17.Nc3; the eval tips slightly to Black (-0.3).' },
      97: { label: 'Turning point', text: '49...Rxh4 takes the h-pawn and gives Black a passed h-pawn. The rook endgame is still level, but now one slip decides.' },
      98: { label: 'Decisive mistake', text: '50.Rxf7+? grabs a pawn but lets the black king and h-pawn run: after 50...Kg6 51.Rf6+ Kxg5 52.Rxb6 Black is winning (about -4.5). Stockfish held the balance with 50.Rb8.' },
    },
    notes: {},
  },
  'carlsen-nakamura-2013': {
    ending: 'Nakamura resigned after 31.dxe6.',
    moments: {
      7: { label: 'Opening', text: 'Nakamura chooses a Kalashnikov-style Sicilian: 4...e5 kicks the d4 knight and accepts a hole on d5 in return for active piece play. Eval about +0.4.' },
      29: { label: 'Turning point', text: '15...Nf5 runs into 16.g4. Stockfish preferred 15...hxg3. White\'s edge grows to about +1.1.' },
      30: { label: 'Plan change', text: '16.g4 grabs space with tempo: it chases the f5 knight and starts a kingside pawn storm. Stockfish agrees (+1.1).' },
      41: { label: 'Decisive mistake', text: '21...Ng2 sends the knight deep into White\'s camp, but 22.f6 drives Black\'s bishop back to f8 and White takes over (about +2.7). Stockfish preferred 21...Bf6 (+1.0).' },
    },
    notes: {},
  },
};
