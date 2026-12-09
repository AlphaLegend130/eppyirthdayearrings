/* ============================================================
   data/jokes.js  —  NICKNAMES, INSIDE JOKES, FUNNY MESSAGES
   Nothing here is invented for you. Every line below is a
   placeholder waiting for your words. The game pulls them in
   at specific moments (listed next to each key).
   ============================================================ */
window.DNY = window.DNY || {};
DNY.data = DNY.data || {};

DNY.data.jokes = {

  // Names you call her. Used as small signature lines where noted.
  nicknames: [
    // 'Earrings', 'your other nickname'
  ],

  // ---- shown in specific places ----------------------------------
  phoneBooth: '[EDIT: the message she hears when she picks up the telephone on 42nd Street]',
  phoneBoothVoiceNote: '',   // optional: 'assets/audio/voicenote.mp3'  (plays inside the booth)

  diner: '[EDIT: what she finds when she looks through the diner window on 42nd Street]',

  receiptMessage: '[EDIT: the funny message printed at the bottom of the sushi receipt]',

  presentJoke: '[EDIT: the inside joke inside the second present]',

  fortune: '[EDIT: the fortune inside the fortune cookie]',

  // ---- free pool (not used by the game unless you reference it) ---
  // Handy place to keep things you want to remember to use.
  insideJokes: [
    // 'text of a joke'
  ],
  sharedMemories: [
    // 'text of a memory'
  ],
  references: [
    // 'a song, a place, a person only the two of you get'
  ]
};
