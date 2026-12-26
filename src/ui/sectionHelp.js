import { tourDir } from './tourDir.js';
// دکمه‌ی ❔ هر بخش: آموزش همون بخش (ویدیو + توضیح کوتاه)
const TOPICS = {
  motion: ['حرکت و کی‌فریم', [['motion', 'کلیپ رو انتخاب کن. سر پخش رو ببر اول، «گذاشتن کلید» رو بزن. بعد سر پخش رو ببر جلو و جا یا اندازه رو عوض کن؛ خودش کلید تازه می‌ذاره.']]],
  preset: ['حالت آماده و پس‌زمینه', [['preset', 'از «حالت آماده» یکی رو انتخاب کن. اگه کنار تصویر خالی موند، «پس‌زمینه‌ی رنگی» رو بزن و رنگ بده.']]],
  shot: ['عکس از کادر', [['shot', 'سر پخش رو ببر رو صحنه، «عکس از کادر» رو بزن، بعد عکس رو کپی یا ذخیره کن و تو چت بده.']]],
  translate: ['ترجمه‌ی زیرنویس', [['translate', '«ترجمه کن» مترجم خود دستگاه رو دانلود و اجرا می‌کنه. اگه دستگاهت ضعیفه، «ترجمه با هوش مصنوعی دیگه»: کپی، بده به چت، جواب رو بچسبون، «جایگذاری».']]],
  rate: ['امتیاز دستگاه', [['rate', '«اجازه می‌دم» رو بزن تا تست بگیره. آخرش امتیاز ۱ تا ۱۰ و اینکه دستگاه حداقل لازم رو داره یا نه رو می‌گه.']]],
  media: ['رسانه', [['import', 'فایلت رو وارد کن. با + دوباره می‌ره رو تایم‌لاین و با 🗑 از برنامه پاک می‌شه.']]],
  preview: ['صفحه‌ی پخش', [['preview', 'خط زیر تصویر رو بکش یا «تصویر بزرگ» رو بزن. اگه همه‌چی تنگ بود: Ctrl و منفی (برگشت: Ctrl و صفر).']]],
  timeline: ['تایم‌لاین', [['cut', 'خط‌کش ← برش ← انتخاب تیکه‌ی اضافه ← حذف. «برگرد» اشتباه رو پس می‌گیره.']]],
  props: ['ویژگی‌های کلیپ', [
    ['numbers', 'اول یه کلیپ رو انتخاب کن. عدد رو تو خونه بنویس و Enter بزن.'],
    ['green', 'پرده‌ی سبز: ترک ویدیوی تازه، فایل سبز رو ببر ردیف بالا، تو «تصویر» تیک پرده‌ی سبز.'],
    ['audio', 'زبونه‌ی «صدا»: میزان صدا، بی‌صدا، فید، زیرنویس خودکار و جدا کردن صدا.'],
    ['speed', 'زبونه‌ی «سرعت و ترنزیشن»: سرعت کلیپ و افکت ورود و خروج.']]],
  text: ['متن', [['text', '«T+ متن» رو بزن، بعد تو پنل متن رو بنویس و استایل و جاش رو عوض کن.']]],
  export: ['اکسپورت', [['export', 'کیفیت رو انتخاب کن، «شروع اکسپورت» و آخرش «ذخیره». (رو لپ‌تاپ اول جای ذخیره رو می‌پرسه.)']]],
  ai: ['فرمان متنی', [['ai', 'بنویس چی می‌خوای ← (دلبخواه) 📸 عکس از کادر ← کپی متن ← تو چت بچسبون ← جواب رو برگردون ← فهرست رو ببین ← «اجرا کن». با یه ↶ همه‌ش برمی‌گرده.']]],
  silence: ['حذف سکوت', [['silence', 'کلیپ رو انتخاب کن، زبونه‌ی «صدا»، دکمه‌ی حذف سکوت. اشتباه شد ↶ بزن.']]],
  subs: ['زیرنویس خودکار', [['audio', 'زبان و مدل رو انتخاب کن و «شروع». اگه مدل دانلود نشد، بخش «دستی بده» رو باز کن.']]]
};

// برای بخش‌هایی که بعداً ساخته می‌شن (مثل کارت تست)
export let addHelp = () => {};

export function createSectionHelp() {
  const root = document.createElement('div');
  root.className = 'dlg-back help';
  root.hidden = true;
  document.body.appendChild(root);
  const close = () => { root.hidden = true; root.replaceChildren(); };

  function open(key) {
    const [title, items] = TOPICS[key];
    const card = document.createElement('div');
    card.className = 'card dlg';
    card.innerHTML = `<h3>❔ آموزش ${title}</h3>${items.map(([file, text]) => `<p>${text}</p><video src="${tourDir()}${file}.mp4" controls muted loop playsinline></video>`).join('')}<button class="primary">فهمیدم</button>`;
    card.querySelector('button').onclick = close;
    root.replaceChildren(card);
    root.hidden = false;
    card.querySelector('video').play()?.catch(() => {});
  }

  const add = (host, key, label = '❔') => {
    if (!host) return;
    const b = document.createElement('button');
    b.className = 'q';
    b.textContent = label;
    b.title = `آموزش ${TOPICS[key][0]}`;
    b.onclick = (e) => { e.preventDefault(); open(key); };
    host.append(b);
  };
  addHelp = add;
  const dialogTitle = (id) => document.getElementById(id)?.closest('.dlg').querySelector('h3');

  add(document.querySelector('.workspace .side h3'), 'media');
  add(document.querySelector('.transport'), 'preview');
  add(document.querySelector('.tl-tools'), 'timeline', '❔ تایم‌لاین');
  add(document.querySelector('#props h3'), 'props');
  add(document.querySelector('label[for=insText]'), 'text');
  add(dialogTitle('exStart'), 'export');
  add(dialogTitle('sdGo'), 'subs');
  add(dialogTitle('aiRun'), 'ai');
  add(document.querySelector('#insSilence summary'), 'silence');
  add(document.querySelector('#insMotion summary'), 'motion');
  add(document.querySelector('#insPresetLabel'), 'preset');
  add(document.querySelector('#aiShot'), 'shot', '❔ عکس');
  add(dialogTitle('trGo'), 'translate');
}
