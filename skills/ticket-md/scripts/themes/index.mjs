// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import concert from './concert.mjs';
import theatre from './theatre.mjs';
import festival from './festival.mjs';
import conference from './conference.mjs';
import cinema from './cinema.mjs';

export const THEMES = Object.fromEntries([concert, theatre, festival, conference, cinema].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'concert';
