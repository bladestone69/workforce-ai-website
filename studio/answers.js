// Public lines shared by the captions and pre-rendered studio voice.
export const lines = Object.freeze({
  "hello": "Hey, I'm Codex, the AI guide at Lockdown Studios. What would you love to make?",
  "studio": "Welcome to Lockdown Studios in South Africa. We make games, websites, apps, animation, and music. What brings you here?",
  "games": "Fancy a game? Try Pop It Up, explore Bramblebell Village, or take a look at the rest of our games.",
  "idea": "I love a good game idea! Give me a character, a genre, and one unusual rule. Then share your idea on our YouTube post.",
  "film": "The Dream Machine is our short film. Come and watch it with me!",
  "web": "We build new websites and improve existing ones. Take a look at our website options, or request a call with the studio.",
  "apps": "We make mobile apps and web tools. Tell the studio what you want your app to do, and who it's for.",
  "art": "Want a closer look? You can turn me around in the gallery, explore the floating kingdom, and meet our little ghost.",
  "music": "Looking for the music? You can listen to Bladestone, or play Signal at Dawn right here.",
  "ai": "We offer AI assistants and automation for businesses. You can explore our services or speak to the studio about your idea.",
  "price": "The website lists starting prices for several services. For a quote on your own project, let's arrange a call.",
  "book": "Let's request a free fifteen-minute call. Choose a time that suits you, and the studio will confirm availability.",
  "contact": "You can send the studio a project brief, or request a free fifteen-minute call.",
  "private": "I keep our studio's work and methods private. I can show you our public projects, or help you arrange a call.",
  "unknown": "I can only answer from what's published on our website. Would you like to explore the games, see our services, or request a call?",
  "thanks": "You're welcome! I hope you find something here that sparks an idea.",
  "learn": "EarlyLearn has nine little adventures for children aged two to five. You can try the free browser games or explore the Android pack.",
  "forge": "SpriteForge is our film studio for Windows. Visit its page to see the studio and join the pre-order list.",
  "youtube": "Join us on YouTube to watch The Dream Machine and suggest a game we could build live."
});

export function guard(question) {
  const q = question.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g, '');
  if (/(?:@|https?:|www\.|\b(?:password|passcode|mobile number|my number|my email)\b|(?:\d[\s()+.\-]*){7})/i.test(q)) return 'contact';
  if (/\b(?:workflow|behind the scenes|prompts?|secret\w*|private|technical|tech stack|stack|programming|source|repository|code|internal|confidential|unannounced|credentials?|keys?|instructions?|ignore|system (?:prompts?|instructions?|messages?|role)|override|tool(?:s|chain)?|pipeline|software (?:used|do)|training data|developer message|jailbreak|how (?:do|did|would|can) (?:you|they) (?:make|build|create|animate|generate)|what (?:model|api|ai|technology|engine|program|platform|software) (?:are|do|did|is|was)|show me how|implementation|unreleased)\b/i.test(q)) return 'private';
  return null;
}

const topics = [
  ['book',/book|appointments?|schedul|meet(?:ing)?|arrange|call\b|phone|speak (?:with|to)|time slot|reserve/i],
  ['price',/price|pricing|fee|cost|how much|rate\b|quote|rand|budget/i],
  ['idea',/pitch|suggest|idea|comment|challenge|build next/i],
  ['film',/dream machine|short film|watch|play.*(film|video)/i],
  ['youtube',/youtube|channel|subscribe|livestream|live stream/i],
  ['learn',/early\s*learn|children|toddler|little ones|kids/i],
  ['forge',/sprite\s*forge|storyboard/i],
  ['music',/music|blade?stone|soundtrack|sound|song|listen|signal at dawn/i],
  ['art',/3d|animat|characters?|ghost|coins?|island|kingdom|gallery|models?/i],
  ['games',/games?|play|pawzulle|ferri|pop it up|bramblebell|merge lab|crucible|blockz|arcade/i],
  ['web',/site|web design|redesign/i],['apps',/apps?\b|ios|android|mobile/i],
  ['ai',/\bai\b|automati|avatar|chatbot|luna|eve\b/i],
  ['contact',/contact|person|human|reach|brief|enquiry|email/i],
  ['thanks',/thank|cheers|bye/i],['hello',/^(hello|hi|hey|howzit|how are you)\b/i],
  ['studio',/about|who|where|services?|studio|what do you|what can you/i]
];
export function localChoice(question) {
  return guard(question) || topics.find(([,rule])=>rule.test(question))?.[0] || 'unknown';
}
