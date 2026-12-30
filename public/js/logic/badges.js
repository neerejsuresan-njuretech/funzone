// Badges players earn, and the creature stickers they find. Shared with the server so an account can keep them.
// id: [name, what it was for, colour, what is printed on it]
export const MEDALS = {
  first: ['First win', 'Your first level done', '#0b9c8a', '1'], fast: ['Lightning', 'Finished in less than half the usual time', '#ffb400', 'bolt'], back: ['Comeback', 'Won a level that had beaten you twice', '#2f6fed', 'up'],
  s3: ['Hat-trick', '3 levels in a row', '#ff8a3c', '3'], s5: ['On fire', '5 levels in a row', '#f0442f', '5'], s10: ['Unstoppable', '10 levels in a row', '#c2338f', '10'], s20: ['Living legend', '20 levels in a row', '#7a4fe0', '20'],
  l10: ['Ten down', '10 levels done', '#58b947', '10'], l25: ['Quarter century', '25 levels done', '#35a7c8', '25'], l50: ['Half century', '50 levels done', '#2f6fed', '50'], l100: ['Century', '100 levels done', '#7a4fe0', '100'], l250: ['Double and a half', '250 levels done', '#c2338f', '250'], l500: ['Five hundred', '500 levels done', '#f0442f', '500'], l1000: ['One thousand', '1,000 levels done', '#241a3d', '1K'],
  g5: ['Explorer', 'Levels done in 5 different games', '#0b9c8a', '5'], g20: ['All-rounder', 'Levels done in 20 different games', '#ff8a3c', '20'],
  half: ['Halfway up', 'Level 50 of a game', '#35a7c8', '½'], boss: ['Nightmare beaten', 'Won a level from 91 up', '#241a3d', 'star'], top: ['Top of the mountain', 'Level 100 of a game', '#ffb400', 'star'],
};
export const STICKERS = 14;
export const isBadge = (id) => Object.hasOwn(MEDALS, id) || (/^c\d{1,2}$/.test(id) && +id.slice(1) < STICKERS);
