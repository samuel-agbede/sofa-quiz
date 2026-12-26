// Small pieces shared by the character drawings. Every character is drawn on a 100 x 100 square.
export const eyes = (y, gap = 11, r = 3.4, c = '#1d1a26') =>
  `<circle cx="${50 - gap}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${50 + gap}" cy="${y}" r="${r}" fill="${c}"/>
   <circle cx="${51 - gap}" cy="${y - 1.2}" r="1.1" fill="#fff"/><circle cx="${51 + gap}" cy="${y - 1.2}" r="1.1" fill="#fff"/>`;
export const cheeks = (y, gap = 18, c = '#ff8f8f') =>
  `<circle cx="${50 - gap}" cy="${y}" r="4.6" fill="${c}" opacity=".65"/><circle cx="${50 + gap}" cy="${y}" r="4.6" fill="${c}" opacity=".65"/>`;
export const smile = (y, w = 9, c = '#1d1a26') =>
  `<path d="M${50 - w} ${y}q${w} ${w * 0.95} ${w * 2} 0" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>`;
export const scarf = (c, d) =>
  `<path d="M20 82q30 14 60 0l3 11q-33 15-66 0z" fill="${c}"/><path d="M60 86l13-2 5 17H64z" fill="${d}"/>`;
