import { KINDS } from './kinds';
import { money, type Plan } from './plan';

const safe = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** The shop's front page as one HTML file without any script: shown in the app, and yours to share. */
export function shopPage(p: Plan): string {
  const products = p.products.map((x, i) => `<li><div class="pic p${i}"><i></i></div><b>${safe(x.name)}</b><span>${safe(money(x.price))}</span></li>`).join('');
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(p.brand)}</title>
<style>
*{box-sizing:border-box;margin:0}body{background:#07050c;color:#f6f1ff;font:17px/1.5 -apple-system,"Helvetica Neue",sans-serif;-webkit-font-smoothing:antialiased}
.note{background:linear-gradient(90deg,#4b34ff,#d93bff);text-align:center;font-size:13px;font-weight:600;padding:7px}
nav{display:flex;justify-content:space-between;align-items:center;padding:18px 6vw;font-weight:800;letter-spacing:.12em}nav span{font-size:14px;font-weight:500;letter-spacing:0;opacity:.75}
header{display:grid;grid-template-columns:1.1fr 1fr;gap:5vw;align-items:center;padding:7vh 6vw 9vh;background:radial-gradient(70% 90% at 75% 40%,#3a1a8c66,transparent)}
h1{font-size:clamp(40px,7vw,84px);line-height:.98;letter-spacing:-.035em}h1 em{display:block;font-style:normal;color:#aef4ff;text-shadow:0 0 28px #37d5ff}
header p{margin:22px 0 28px;max-width:44ch;opacity:.85}.buy{display:inline-block;padding:14px 26px;border-radius:99px;font-weight:700;background:linear-gradient(90deg,#ff4fd8,#8c5bff);box-shadow:0 0 30px #ff4fd866}
.sign{aspect-ratio:1.35;border-radius:22px;display:grid;place-items:center;background:#0c0918;border:1px solid #ffffff1c}
.sign b{max-width:80%;overflow-wrap:anywhere;text-align:center;font-size:clamp(20px,3.4vw,44px);padding:.5em .8em;border:3px solid #7d8bff;border-radius:18px;text-shadow:0 0 16px #8fa0ff,0 0 40px #5b6bff;box-shadow:0 0 34px #5b6bff,inset 0 0 26px #5b6bff66}
ul{list-style:none;padding:0 6vw 9vh;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px}li b,li span{display:block}li span{opacity:.75}
.pic{aspect-ratio:1.2;border-radius:16px;margin-bottom:12px;display:grid;place-items:center;background:#130d24}.pic i{width:52%;height:34%;border:3px solid #ff5fdc;border-radius:12px;box-shadow:0 0 26px #ff5fdc}.p1 i{border-color:#52e5ff;box-shadow:0 0 26px #52e5ff}.p2 i{border-color:#ffd166;box-shadow:0 0 26px #ffd166}
footer{padding:26px 6vw;border-top:1px solid #ffffff1a;font-size:14px;opacity:.7}
@media(max-width:640px){header{grid-template-columns:1fr}}
</style></head><body>
<div class="note">Entwurf, noch kein Verkauf</div>
<nav>${safe(p.brand)}<span>${p.kind === 'product' ? 'Produkte' : 'Angebote'} &nbsp; Über uns &nbsp; Kontakt</span></nav>
<header><div><h1>${safe(p.headline[0])}<em>${safe(p.headline[1])}</em></h1><p>${safe(p.pitch)}</p><span class="buy">${safe(KINDS[p.kind].button)}</span></div><div class="sign"><b>${safe(p.brand)}</b></div></header>
<ul>${products}</ul>
<footer>${safe(p.brand)} · ${safe(p.slogan)}<br>Impressum · Datenschutz · Widerruf (Platzhalter, vor dem Start ausfüllen)</footer>
</body></html>`;
}
