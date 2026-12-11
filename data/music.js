/* ============================================================
   data/music.js  —  SONGS FOR EACH SCENE, CUTSCENE AND EVENT
   Easiest way to fill this in: open the Creator panel, Music tab.
   You can also edit it by hand. Each slot looks like:

     'street': { file: 'assets/audio/rain-walk.mp3', title: 'Rain walk', volume: 0.8, loop: true, fade: 1.5 }

   file    path to an mp3 / m4a / ogg in assets/audio/  ('' = nothing set)
   title   optional, shown nowhere important, just a label
   volume  0 to 1, how loud this song is relative to the volume setting (default 1)
   loop    true (default) or false to play once
   fade    seconds to crossfade from the previous song (default 1.5)
   start   optional, start this many seconds into the file
   silent  true = stop the music here (leave file empty)

   How slots combine
   - Scenes: the song starts when you arrive. If a scene has no song, the
     previous song simply carries on.
   - Cutscenes (cine.*): play over the scene change, then the next scene's
     song takes over.
   - Events (photobooth, finale stages, postcard back): sit on top of the
     scene's song and hand it back when they end.
   - The same file in two slots does not restart, it just carries on.
   Slot names: see A.SLOTS in scripts/audio.js, or the Creator's Music tab.
   ============================================================ */
window.DNY = window.DNY || {};
DNY.data = DNY.data || {};

DNY.data.music = {
  // scenes
  'opening': { file: '' }, 'subway': { file: '' }, 'street': { file: '' }, 'florist': { file: '' },
  'sushi': { file: '' }, 'christmas': { file: '' }, 'rooftop': { file: '' }, 'finale': { file: '' },
  // cutscenes
  'cine.dawn': { file: '' }, 'cine.ride': { file: '' }, 'cine.walkRain': { file: '' }, 'cine.walkLantern': { file: '' },
  'cine.taxi': { file: '' }, 'cine.rise': { file: '' }, 'cine.travel': { file: '' },
  // events
  'opening.back': { file: '' }, 'event.news': { file: '' }, 'event.diner': { file: '' }, 'event.phone': { file: '' }, 'event.sign': { file: '' },
  'event.photobooth': { file: '' },
  'finale.ring': { file: '' }, 'finale.call': { file: '' }, 'finale.cake': { file: '' },
  'finale.ride': { file: '' }, 'finale.black': { file: '' }, 'finale.card': { file: '' }
};
