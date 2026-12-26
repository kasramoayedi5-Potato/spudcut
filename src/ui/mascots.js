// صفحه‌ی امتیاز: سگ و گربه و دیالوگ‌ها (امتیاز ۰-۴ سگ، ۵ هر دو، ۶-۱۰ گربه)
const DOG = [
  ['کی پی‌سی خفن می‌خواد وقتی رفیق خفن داره؟', 'Who needs a beefy PC when you have a beefy friendship?'],
  ['غمت نباشه! تا رندر تموم شه پیشت می‌مونم.', "Don't worry! I'll stay with you while it renders!"],
  ['گربه باز داره ادا درمیاره. ولش کن.', 'The cat is being dramatic again. Ignore him.'],
  ['خوش اومدی! پنجه‌هام گِلیه ولی دلم پاکه.', 'Welcome! Muddy paws, clean heart.'],
  ['دستگاهت آرومه؟ منم بعد ناهار همینم.', 'Slow machine? Same, after lunch.'],
];
const CAT = [
  ['بالاخره یکی با سطح و سلیقه.', 'Finally, someone with standards.'],
  ['اوه، سخت‌افزار خوش‌سلیقه‌ای داری.', 'Ah, excellent taste in hardware.'],
  ['استثنائاً این دستگاه رو با حضورم مفتخر می‌کنم.', 'I shall make an exception and grace this machine with my presence.'],
  ['بد نیست. تاجم رو به‌خاطرش برنمی‌دارم ولی بد نیست.', "Not bad. I won't remove my crown for it, but not bad."],
  ['فقط مواظب باش اون سگ گِلی نزدیکش نشه.', 'Just keep that muddy dog away from it.'],
];
const BOTH = [
  [['هی! خوش اومدی! خوش اومدی!', 'HEY! Welcome! Welcome!'], ['هوم. قابل‌قبوله. منم سلام می‌کنم.', 'Hmm. Acceptable. I suppose I shall greet you too.']],
  [['من اول دیدمش!', 'I saw them first!'], ['دیدن مهم نیست. شکوه مهمه.', 'Seeing is nothing. Grandeur is everything.']],
  [['نصف امتیاز مال منه!', 'Half of that score is mine!'], ['همون نصفِ گِلیش.', 'The muddy half.']],
];
const RARE_DOG = ['یه استخون قایم کرده بودم، مال تو. (به گربه نگو)', "I saved you a bone. (Don't tell the cat.)"];
const RARE_CAT = ['...باشه. یک بار، فقط یک بار، تحت تأثیر قرار گرفتم.', '...Fine. Once, and only once, I am impressed.'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function mascotResult(score, verdict, device) {
  let en = false;
  try { en = localStorage.getItem('spudcut-lang') === 'en'; } catch {}
  const say = (who, line) => `<p class="m-say m-${who}">${line[en ? 1 : 0]}</p>`;
  const pic = (who) => `<img class="m-pic m-${who}" src="img/${who}.webp" alt="">`;
  const rare = Math.random() < 0.08;
  const who = score <= 4 ? ['dog'] : score >= 6 ? ['cat'] : ['dog', 'cat'];
  const lines = who.length === 2 ? pick(BOTH).map((l, i) => say(who[i], l)).join('')
    : say(who[0], who[0] === 'dog' ? (rare ? RARE_DOG : pick(DOG)) : (rare && score >= 9 ? RARE_CAT : pick(CAT)));
  const box = document.createElement('div');
  box.className = 'm-box';
  box.innerHTML = `<div class="m-stage">${who.includes('dog') ? pic('dog') : ''}<div class="m-score" dir="ltr"><b>${score}</b><small>/10</small></div>${who.includes('cat') ? pic('cat') : ''}</div>${lines}<p><b>${verdict}</b></p>`;
  const label = document.createElement('p');
  label.className = 'm-label';
  label.textContent = en ? `Your ${device === 'کامپیوتر' ? 'computer' : 'device'} score` : `امتیاز ${device}ت`;
  box.prepend(label);
  const num = box.querySelector('.m-score b');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let n = 0;
    num.textContent = 0;
    const t = setInterval(() => { num.textContent = Math.min(++n, score); if (n >= score) clearInterval(t); }, 110);
  }
  return box;
}
