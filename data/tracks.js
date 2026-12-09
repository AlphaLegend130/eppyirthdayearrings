/* ============================================================
   data/tracks.js  —  THE JUKEBOX
   No music is included (so no copyrighted files are shipped).
   Add your own songs to  assets/audio/  and list them here.

   Each track:
     title    shown in the jukebox
     file     path, e.g. 'assets/audio/song-one.mp3'   (mp3 / m4a work on iPad)
     scene    optional: make this the default song for one scene
              ('subway' | 'street' | 'florist' | 'sushi' | 'christmas' | 'rooftop')
              the rooftop is where a softer song works best
     ambient  optional: a quieter or looped alternative for that scene
   Until you add files the game plays only its own built-in weather,
   subway and restaurant ambience (generated live, no files).
   ============================================================ */
window.DNY = window.DNY || {};
DNY.data = DNY.data || {};

DNY.data.tracks = [
  // { title: 'My first song',     file: 'assets/audio/song-01.mp3', scene: null },
  // { title: 'Walking in the rain', file: 'assets/audio/song-02.mp3', scene: 'street' },
  // { title: 'Something soft',    file: 'assets/audio/song-03.mp3', scene: 'rooftop', ambient: '' }
];
