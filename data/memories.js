/* ============================================================
   data/memories.js  —  YOUR PHOTOS, SCREENSHOTS AND MEMORIES
   Put image files in  assets/photos/  and point to them below.
   If an image file is missing the game shows an obvious
   "ADD PHOTO" placeholder with the path it is looking for.

   Each memory:
     id        unique name (used by other data files and the save file)
     image     path relative to index.html, e.g. 'assets/photos/us-01.jpg'
     caption   text under the picture (use '' for none)
     location  optional little place label, e.g. 'Brooklyn Bridge'
     reveal    how it appears:  'polaroid' (develops slowly)
                                'slide'    (slides out of an envelope)
                                'fade'     (simple fade in)
     scene     where it is found: 'street' | 'sushi' | 'christmas' | 'rooftop'
   ============================================================ */
window.DNY = window.DNY || {};
DNY.data = DNY.data || {};

DNY.data.memories = [
  { id: 'newspaper',
    image: 'assets/photos/newspaper.jpg',
    caption: '[EDIT: caption for the newspaper clipping]',
    location: '',
    reveal: 'fade',
    scene: 'street' },

  { id: 'sushi-memory',
    image: 'assets/photos/sushi.jpg',
    caption: '[EDIT: caption for the sushi receipt memory]',
    location: '',
    reveal: 'polaroid',
    scene: 'sushi' },

  { id: 'present-photo',
    image: 'assets/photos/present-photo.jpg',
    caption: '[EDIT: caption for the photo inside the first present]',
    location: '',
    reveal: 'polaroid',
    scene: 'christmas' }

  // Add as many more as you like. They appear on the rooftop table
  // only if the game hands them out (see data/birthday.js presents).
];
