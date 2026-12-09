/* ============================================================
   data/birthday.js  —  THE FILE YOU EDIT MOST
   Everything here is plain text. Save the file, refresh the page.
   Lines that start with "[EDIT" are placeholders: the game shows
   them with a dashed outline so you can spot what is still unwritten.
   ============================================================ */
window.DNY = window.DNY || {};
DNY.data = DNY.data || {};

DNY.data.birthday = {

  // ---- who / when -------------------------------------------------
  recipient: 'EARRINGS',          // the in-game name (shown in capitals)
  age: 18,
  city: 'NEW YORK CITY',
  dateLine: 'DECEMBER 12',        // her birthday, shown on the opening screen
  dateShort: 'DEC 12',            // used on the subway ticket
  weather: 'RAIN / SNOW',
  temperature: '2°C',

  // ---- opening invitation (the envelope) --------------------------
  // Blank string = blank line. This is the suggested copy; change freely.
  invitation: [
    'Dear Earrings,',
    '',
    'An evening has been reserved for you.',
    '',
    'There are places to visit, things to discover,',
    'and a few surprises waiting somewhere in the city.',
    '',
    'Your journey begins now.',
    '',
    'New York is expecting you.'
  ],

  // ---- clues that connect the places ------------------------------
  // These are short game-text notes. Rewrite them in your own voice
  // if you like; they are not personal memories, just signposts.
  clues: {
    flowerSign: [
      'Somewhere on this street the air smells like wet petals.',
      'Follow the green awning.'
    ],
    toSushi: [
      'Something warm is turning in circles,',
      'and it is not the weather.',
      'Look for the paper lanterns.'
    ],
    toChristmas: [
      'The next stop is lit up like a held breath.',
      'Fifth Avenue. Bring your good coat.'
    ],
    toRooftop: [
      'Three small boxes found.',
      'There is one more place, and it is above all of it.'
    ]
  },

  // ---- where each hidden present's contents come from -------------
  // type: 'photo' -> uses a memory id from data/memories.js
  //       'joke'  -> uses a key from data/jokes.js  (jokes.presentJoke)
  //       'note'  -> uses the text below
  presents: [
    { id: 'p1', type: 'photo', memory: 'present-photo' },
    { id: 'p2', type: 'joke',  joke: 'presentJoke' },
    { id: 'p3', type: 'note',
      text: '[EDIT: a short personal note goes here  —  data/birthday.js > presents > p3 > text]' }
  ],

  // ---- sushi mini-game --------------------------------------------
  restaurantName: 'KOTO SUSHI',   // printed at the top of the receipt (letters and numbers only)
  // The third plate. Pick one of: 'tamago', 'ebi', 'inari', 'cucumber'
  sushiThird: 'tamago',
  // Prices are only for the little receipt.
  receiptItems: [
    { id: 'salmon', name: 'SALMON NIGIRI', price: '4.50' },
    { id: 'tuna',   name: 'TUNA MAKI',     price: '5.00' },
    { id: 'third',  name: null,            price: '3.50' }   // name filled in automatically
  ],

  // ---- THE BIRTHDAY LETTER ----------------------------------------
  // Write it between the backticks. Blank lines make paragraphs.
  // Formatting you can use:   **bold**   *italic*   ---   (a divider line)
  letter: `[EDIT ME]

This is where your birthday letter goes.

Open  data/birthday.js  in any text editor, find the word "letter",
and write between the backticks. Line breaks are kept exactly as you type them.

**Bold** and *italic* work. So does a divider:

---

Save the file, refresh the page, and the letter on the rooftop will be yours.`,

  // ---- final reveal ----------------------------------------------
  reveal: {
    title: 'HAPPY BIRTHDAY',
    sub: ['another year of you.', 'another year of memories.']
  }
};
