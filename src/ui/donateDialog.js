// پنجره‌ی حمایت مالی: آدرس کیف پول‌ها با دکمه‌ی کپی
import { toast } from './toast.js';

const EVM = '0x21f8bc609F7d26dC76E91b058e92eeC68558fdA3';
const WALLETS = [
  ['Ethereum', 'ETH · USDT · USDC (Arbitrum · Base · Optimism)', EVM],
  ['BNB Smart Chain (BEP20)', 'BNB · USDT · USDC', EVM],
  ['Solana', 'SOL · USDT · USDC', 'HNjJ5pc9KmgxghmaTq4LQJ1pzUYuTADhweTbWyhBmVfn']
];

const HTML = `
<div class="card dlg">
  <h3>حمایت از SpudCut 🥔</h3>
  <p class="hint">SpudCut رایگانه. اگه به کارت اومد و دلت خواست، می‌تونی یه سیب‌زمینی مهمونم کنی.</p>
  ${WALLETS.map(([net, coins, address], i) => `
  <div class="tmp-row"><span dir="ltr">${net}<br><small>${coins}</small></span><button data-i="${i}">کپی آدرس</button></div>
  <code class="wallet" dir="ltr">${address}</code>`).join('')}
  <p class="hint">⚠️ فقط روی همون شبکه‌ای بفرست که کنار آدرس نوشته؛ وگرنه پول ممکنه گم بشه.</p>
  <div class="dlg-actions"><button data-close>بستن</button></div>
</div>`;

export function createDonateDialog() {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  root.onclick = async (e) => {
    const button = e.target.closest('button');
    if (e.target === root || button?.hasAttribute('data-close')) { root.hidden = true; return; }
    if (!button?.dataset.i) return;
    try {
      await navigator.clipboard.writeText(WALLETS[button.dataset.i][2]);
      toast('آدرس کپی شد ✅');
    } catch {
      toast('کپی نشد؛ آدرس رو نگه دار و دستی کپی کن');
    }
  };
  return { open: () => { root.hidden = false; } };
}
