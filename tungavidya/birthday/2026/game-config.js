/* Replace these demo rounds and prompts with your personal memories before sharing. */
window.BIRTHDAY_GAME_CONFIG = {
  mapStart: { center: [20, 0], zoom: 2 },
  locations: [
    { title: 'An adventure we took the last time I was here', caption: 'It was SUPER fun!!', photo: './images/northfalls.jpeg', lat: 44.88489, lon: -122.62267 },
    { title: 'The place to get MASALA SODA!!', caption: 'You came here after your white coat ceremony!!', photo: './images/chaat.jpeg', lat: 37.7046132, lon: -121.8659376 },
    { title: 'Adult Yatra!!', caption: 'This was where you first met Vickie!!', photo: './images/grc.jpeg', lat: 27.4966, lon: 77.4626 }
  ],
  prompts: [
    'Name a movie or show we watched together.',
    'Which sweet treat makes an ordinary day better?',
    'Which activity is best for chilling out?'
  ],
  /* More specific answers can be added here, in meters. Unlisted answers score 45 m. */
  answerDepths: {
    'Zindagi Na Milegi Dobara': 30, 'Jet Lag': 60, 'High Potential': 50, 'Bandish Bandits': 40, 'Chennai Express': 35, 'Hera Pheri': 85,
    'boba': 30, 'ice cream': 40, 'chocolate': 50, 'cookies': 45, 'shakes': 60, 'oreos': 45,
    'scrolling': 30, 'instagram': 40, 'sleeping': 45, 'reading': 50, 'watching something': 60, 'walking': 70,
  },
  /* Add the personal birthday letter here when you're ready. */
  birthdayLetter: [
    'Happy birthday Tungavidya!! Thank you for being my best friend. '
    + 'I really appreciate how much patience you have for me and I really admire how well you balance all the different things you have going on. '
    + 'You inspire me to be a better person. Thank you for being such a kind, thoughtful, compassionate, tolerant, fun, and genuine human being. '
    + 'I am very grateful to Krsna for giving me your association and I look forward to spending the rest of this life with you! '
    + 'I pray Sri Sri Nitai Saci Suta continue to bless you.'
    + 'Thank you for being you.'
  ],
  birthdaySignoff: '- Yogadhisa Dasa',
  rarityGoal: 100,
  clueWords: ['UNDER', 'YOUR', 'BED']
};
