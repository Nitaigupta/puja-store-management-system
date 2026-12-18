// Festivals raise demand for puja items. The scanner multiplies expected sales by `boost`
// when a festival is within the next 14 days.
// Dates below are approximate examples; confirm them from an official panchang and update each year.
export const FESTIVALS = [
  { name: 'Makar Sankranti', date: '2027-01-14', boost: 1.6 },
  { name: 'Maha Shivratri', date: '2027-03-06', boost: 1.8 },
  { name: 'Holi', date: '2027-03-22', boost: 1.7 },
];

export function upcomingFestival(now = new Date(), withinDays = 14) {
  return FESTIVALS
    .map((f) => ({ ...f, inDays: Math.ceil((new Date(f.date) - now) / 864e5) }))
    .filter((f) => f.inDays >= 0 && f.inDays <= withinDays)
    .sort((a, b) => a.inDays - b.inDays)[0] || null;
}
export const festivalBoost = (now) => upcomingFestival(now)?.boost || 1;
