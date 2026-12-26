// زبونه‌های پنل ویژگی‌ها: هر دفعه فقط یه دسته دیده می‌شه تا پنل شلوغ نباشه
const TABS = [
  ['متن', ['insTextSec']],
  ['تصویر', ['insVideoSec']],
  ['صدا', ['insAudioSec']],
  ['سرعت و ترنزیشن', ['insSpeedSec', 'insTrSec']]
];

export function createTabs({ timeline, state }) {
  const bar = document.getElementById('insTabs');
  const $ = (id) => document.getElementById(id);
  let current = 'تصویر';
  function render() {
    const usable = TABS.filter(([, ids]) => ids.some((id) => !$(id).hidden));
    const active = usable.some(([n]) => n === current) ? current : usable[0]?.[0];
    bar.replaceChildren(...usable.map(([name]) => {
      const b = document.createElement('button');
      b.textContent = name;
      b.className = name === active ? 'on' : '';
      b.onclick = () => { current = name; render(); };
      return b;
    }));
    for (const [name, ids] of TABS) for (const id of ids) $(id).classList.toggle('tab-off', name !== active);
  }
  // بعد از خود پنل اجرا می‌شه
  state.subscribe(render);
  timeline.onSelect(render);
  render();
}
