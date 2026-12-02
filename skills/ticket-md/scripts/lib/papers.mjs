// Paper sizes in millimetres, portrait, and ticket sizes on them.
// Tickets are 180 mm wide on every paper, so one design fits A4 and US Letter.
// Their height depends on how many go on a page.

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';

export const TICKET_W = 180;
/** Ticket height in mm for 3, 4 or 5 tickets on a page. */
export const TICKET_H = { 3: 80, 4: 62, 5: 49 };
export const PER_PAGE = [3, 4, 5];
export const DEFAULT_PER_PAGE = 4;
/** The gap between tickets on a sheet, where the guillotine cuts run. */
export const GAP = 6;
/** The single-ticket page: one ticket with a 4 mm bleed-free margin. */
export const SINGLE = { w: TICKET_W + 8, h: TICKET_H[4] + 8 };
