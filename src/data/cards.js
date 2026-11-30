// Curated couple card decks + 28-tile S-shaped board layout

export const BOARD_TILES = [
  { id: 1, type: 'talk', label: 'Start' },
  { id: 2, type: 'dare', label: 'Dare' },
  { id: 3, type: 'sync', label: 'Sync' },
  { id: 4, type: 'talk', label: 'Talk' },
  { id: 5, type: 'mystery', label: 'Mystery' },
  { id: 6, type: 'dare', label: 'Dare' },
  { id: 7, type: 'hug', label: 'Hug' },
  { id: 8, type: 'doodle', label: 'Doodle' },
  { id: 9, type: 'sync', label: 'Sync' },
  { id: 10, type: 'dare', label: 'Dare' },
  { id: 11, type: 'mystery', label: 'Mystery' },
  { id: 12, type: 'talk', label: 'Talk' },
  { id: 13, type: 'dare', label: 'Dare' },
  { id: 14, type: 'sync', label: 'Sync' },
  { id: 15, type: 'hug', label: 'Hug' },
  { id: 16, type: 'talk', label: 'Talk' },
  { id: 17, type: 'dare', label: 'Dare' },
  { id: 18, type: 'doodle', label: 'Doodle' },
  { id: 19, type: 'talk', label: 'Talk' },
  { id: 20, type: 'sync', label: 'Sync' },
  { id: 21, type: 'dare', label: 'Dare' },
  { id: 22, type: 'hug', label: 'Hug' },
  { id: 23, type: 'talk', label: 'Talk' },
  { id: 24, type: 'mystery', label: 'Mystery' },
  { id: 25, type: 'sync', label: 'Sync' },
  { id: 26, type: 'dare', label: 'Dare' },
  { id: 27, type: 'talk', label: 'Talk' },
  { id: 28, type: 'finish', label: 'Finish' },
];

export const TALK_CARDS = [
  { vibe: 'cozy', text: 'What is one tiny thing I do that always makes you smile?' },
  { vibe: 'cozy', text: 'If we could teleport anywhere for coffee right now, where would we go?' },
  { vibe: 'cozy', text: 'Which song instantly reminds you of us?' },
  { vibe: 'funny', text: 'If our relationship were a movie, what would the hilarious title be?' },
  { vibe: 'funny', text: 'What is the weirdest food habit you think I have?' },
  { vibe: 'funny', text: 'Who takes longer to get ready for a date — be honest!' },
  { vibe: 'deep', text: 'What is your favorite memory of us from the last few months?' },
  { vibe: 'deep', text: 'What is one dream you want us to achieve together next year?' },
  { vibe: 'deep', text: 'When did you first realize you really liked me?' },
  { vibe: 'flirty', text: 'What outfit of mine is your absolute favorite?' },
  { vibe: 'flirty', text: 'Describe our ideal cozy weekend in just 3 words.' },
  { vibe: 'flirty', text: 'What is the first thing you want to do when we meet next?' },
];

export const DARE_CARDS = [
  { vibe: 'funny', text: 'Make your partner laugh in 10 seconds on video call!' },
  { vibe: 'funny', text: 'Do your best dramatic movie-trailer voice for 15 seconds.' },
  { vibe: 'cozy', text: 'Give your partner 3 genuine compliments without pausing.' },
  { vibe: 'cozy', text: 'Show the 5th photo in your camera roll and tell its story!' },
  { vibe: 'deep', text: 'Say one thing you are really grateful for about your partner today.' },
  { vibe: 'flirty', text: 'Send your partner a cute wink and a blowing-kiss on camera!' },
  { vibe: 'flirty', text: 'Whisper a sweet secret or compliment to your partner.' },
  { vibe: 'funny', text: 'Hum a romantic song and make your partner guess it in 15 seconds.' },
];

export const HUG_CARDS = [
  { text: 'Virtual Hug! Wrap your arms around yourself and pretend it is me squeezing you tight.' },
  { text: 'Love Check-in! Tell your partner one reason you are proud of them this week.' },
  { text: 'Warm Vibes! Send 5 heart emojis in chat or blow a big kiss right now.' },
];

export const SYNC_CHALLENGES = [
  {
    question: 'Pick our ideal late-night snack!',
    options: ['Pizza 🍕', 'Ice Cream 🍨', 'Momos 🥟', 'Chocolate 🍫'],
  },
  {
    question: 'Where should our next dream trip be?',
    options: ['Mountains 🏔️', 'Beach 🏖️', 'Paris ✨', 'Road Trip 🚗'],
  },
  {
    question: 'Best movie night genre together?',
    options: ['Rom-Com 💖', 'Horror 😱', 'Comedy 😂', 'Sci-Fi 🚀'],
  },
  {
    question: 'Who says "I love you" first most often?',
    options: ['Me! 🙋', 'You! 👉', 'Both Together 💕', 'Depends on Mood 😌'],
  },
  {
    question: 'Morning person or Night owl?',
    options: ['Early Bird 🌅', 'Night Owl 🦉', 'Always Sleepy 😴', 'Coffee First ☕'],
  },
];

export const MYSTERY_TWISTS = [
  { title: 'Lucky Boost!', text: 'Sweet surprise! Move forward +2 bonus steps.', delta: 2 },
  { title: 'Partner Treat!', text: 'Your partner owes you a voice note singing 1 line of a song! (+1 step)', delta: 1 },
  { title: 'Cozy Detour!', text: 'Oops, cuddle break! Move back 1 step.', delta: -1 },
  { title: 'Roll Again!', text: 'Double luck! You get an extra roll right after this.', extraTurn: true, delta: 0 },
];

export const WINNER_WISHES = [
  'Winner gets to pick the next movie we watch together!',
  'Partner must send a 15-second cute voice note right now!',
  'Winner chooses our next virtual date activity!',
  'Partner owes you a handwritten digital love note tonight!',
];

export const DOODLE_PROMPTS = [
  { word: 'Pizza 🍕', options: ['Pizza 🍕', 'Burger 🍔', 'Cake 🎂', 'Taco 🌮'] },
  { word: 'Airplane ✈️', options: ['Airplane ✈️', 'Train 🚂', 'Rocket 🚀', 'Boat ⛵'] },
  { word: 'Coffee ☕', options: ['Coffee ☕', 'Ice Cream 🍨', 'Juice 🧃', 'Donut 🍩'] },
  { word: 'Puppy 🐶', options: ['Puppy 🐶', 'Kitty 🐱', 'Bunny 🐰', 'Bear 🐻'] },
  { word: 'Rainbow 🌈', options: ['Rainbow 🌈', 'Sunset 🌅', 'Moon 🌙', 'Star ⭐'] },
  { word: 'Ring 💍', options: ['Ring 💍', 'Crown 👑', 'Heart ❤️', 'Gift 🎁'] },
];

export function pickRandom(arr, fallback) {
  if (!arr || arr.length === 0) return fallback;
  return arr[Math.floor(Math.random() * arr.length)];
}
