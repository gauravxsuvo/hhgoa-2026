const PREFIXES = [
  "Chief",
  "Head of",
  "Director of",
  "Minister of",
  "VP of",
  "Resident",
  "Certified",
  "Senior",
  "Global Lead,",
];

const NOUNS = [
  "Vibes",
  "Ship Velocity",
  "Midnight Commits",
  "Beach Deploys",
  "Coconut Debugging",
  "Sunset Standups",
  "Chaos & Curl Requests",
  "Terminal Tan Lines",
  "WiFi Whispering",
  "Bug Whispering",
  "Prompt Wrangling",
  "Uptime & Undertow",
  "Merge Conflicts & Monsoons",
  "Espresso & Edge Cases",
  "Hotfixes & High Tides",
  "Demo Day Nerves",
  "Localhost & Low Tide",
  "Rate Limits & Rum",
  "Git Blame & Golden Hour",
  "Pixels & Palm Trees",
];

export function randomBuilderTitle(seedAvoid?: string): string {
  let title = seedAvoid;
  let guard = 0;
  while (title === seedAvoid && guard < 10) {
    const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    title = `${prefix} ${noun}`;
    guard++;
  }
  return title!;
}
