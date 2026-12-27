/** Windows shoot out of the skull along a beam, arrive empty, then fill. Shared by the mission and the main screen. */
export const FLY_CSS = `
.uw-fly{animation:uw-fly .62s calc(var(--w)*.14s) cubic-bezier(.16,.9,.24,1) backwards}
.uw-fly::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(transparent 40%,color-mix(in srgb,var(--pk) 55%,transparent) 49%,#fff 50%,transparent 51%) 0 -120%/100% 220% no-repeat;opacity:0;animation:uw-scan .6s calc(var(--w)*.14s + .42s) linear}
.uw-fill>*{animation:uw-in .28s calc(var(--w)*.14s + .68s) backwards}
.uw-away .uw-fly{animation:uw-away .38s calc(var(--w)*.025s) cubic-bezier(.7,0,.9,.4) forwards}
.uw-away .uw-fly::after,.uw-away .uw-fill>*{animation:none}
.uw-away{pointer-events:none}
@keyframes uw-in{from{opacity:0}}
@keyframes uw-fly{
  0%{opacity:0;transform:translate(var(--dx,0),var(--dy,40px)) scale(.04)}
  12%{opacity:1}
  58%{transform:translate(calc(var(--dx,0px)*-.03),calc(var(--dy,0px)*-.03)) scale(1.035);box-shadow:-30px 0 0 -3px color-mix(in srgb,var(--pk) 45%,transparent),30px 0 0 -3px #4cd8ff55}
  76%{transform:none;box-shadow:-10px 0 0 -1px color-mix(in srgb,var(--pk) 40%,transparent),10px 0 0 -1px #4cd8ff44}
}
@keyframes uw-away{30%{opacity:1;box-shadow:-22px 0 0 -2px color-mix(in srgb,var(--pk) 45%,transparent),22px 0 0 -2px #4cd8ff55}to{opacity:0;transform:translate(var(--dx,0),var(--dy,40px)) scale(.03)}}
@keyframes uw-scan{0%{opacity:1;background-position:0 -120%}99%{opacity:1;background-position:0 220%}to{opacity:0}}
.uw-beams{position:absolute;inset:0;z-index:1;pointer-events:none}
.uw-beams i{position:absolute;height:2px;margin-top:-1px;border-radius:2px;transform-origin:0 50%;background:linear-gradient(90deg,#fff,var(--pk) 30%,transparent);box-shadow:0 0 12px var(--pk);opacity:0;animation:uw-beam .7s calc(var(--w)*.14s) ease-out}
@keyframes uw-beam{0%{opacity:1;clip-path:inset(-20px 100% -20px 0)}45%{opacity:1;clip-path:inset(-20px 0 -20px 0)}to{opacity:0;clip-path:inset(-20px 0 -20px 60%)}}
.bm-rows{margin:0;padding:0;list-style:none}
.bm-rows li{display:grid;grid-template-columns:minmax(5.5em,1fr) minmax(0,auto);column-gap:10px;padding:1px 0;animation:bm-row .35s calc(var(--w)*.14s + .7s + var(--i)*.08s) backwards}
.bm-rows span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.9}.bm-rows b{overflow:hidden;text-overflow:ellipsis;max-width:22ch;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.bm-rows .strong{color:#ff9cf5;font-weight:600}.bm-rows.cyan b{color:var(--cy)}
.bm-rows u{grid-column:1/-1;height:2px;margin:1px 0 2px;border-radius:2px;background:#ffffff1a;text-decoration:none;overflow:hidden}
.bm-rows s{display:block;height:100%;max-width:100%;background:var(--pk);transform-origin:left;animation:bm-grow 1.1s calc(var(--w)*.14s + .8s + var(--i)*.1s) backwards}.bm-rows.lime s{background:linear-gradient(90deg,#b7f34d,var(--cy))}
@keyframes bm-row{from{opacity:0;transform:translateX(-8px)}}@keyframes bm-grow{from{transform:scaleX(0)}}
`;

export const WINDOWS_CSS = `${FLY_CSS}
.uw{clip-path:inset(-100vh -100vw 0 -100vw);--pk:color-mix(in srgb,var(--acc) 85%,#ff5a4a);--cy:#ffd0b8;position:relative;flex:1 1 0;min-height:0;display:flex;flex-direction:column;padding:0 12px 10px}
.uw>.ph-ico{position:absolute;z-index:3;top:-54px;right:8px;background:var(--glass)}
.uw-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;align-content:start;grid-auto-rows:max-content;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding:2px 0 18px;-webkit-mask:linear-gradient(#000 calc(100% - 20px),transparent);mask:linear-gradient(#000 calc(100% - 20px),transparent)}
.uw-win{position:relative;min-width:0;overflow:hidden;border:1px solid color-mix(in srgb,var(--pk) 70%,transparent);border-radius:12px;background:linear-gradient(160deg,#2a0708e6,#0b0203f2);box-shadow:0 0 20px color-mix(in srgb,var(--pk) 20%,transparent),inset 0 0 26px color-mix(in srgb,var(--pk) 10%,transparent);font-size:14px;line-height:1.4;color:var(--text)}
.uw-win:last-child:nth-child(odd){grid-column:1/-1}
.uw-win header{display:flex;align-items:center;gap:4px;padding:6px 10px;border-bottom:1px solid color-mix(in srgb,var(--pk) 28%,transparent);font-size:12.5px}
.uw-win header i{flex:none;width:5px;height:5px;border-radius:50%;background:var(--pk)}
.uw-win h2{flex:1;min-width:0;margin:0 0 0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:inherit;font-weight:600;letter-spacing:.03em}
.uw-win em{flex:none;font-style:normal;font-size:11px;color:var(--cy)}
.uw-body{padding:8px 11px 11px}.uw-body p{margin:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:7;overflow:hidden;overflow-wrap:anywhere}
.uw-body h3{margin:0 0 4px;font-size:15px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}
.uw-body strong{display:block;font-size:46px;font-weight:300;line-height:1;letter-spacing:-.03em;text-shadow:0 0 26px var(--pk)}
.uw-body .bm-rows{margin-top:4px}.uw-body .bm-rows li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 10px;padding:3px 0}.uw-body .bm-rows u{flex:1 0 100%}.uw-body .bm-rows b{max-width:none;color:var(--cy)}.uw-body .bm-rows span,.uw-body .bm-rows b{white-space:normal;overflow-wrap:anywhere}.uw-body .bm-rows u{height:3px;margin:3px 0 1px}
.ph-show .ph-ideas{display:none}
.ph-show>.ph-core{height:27dvh;min-height:0;margin:0}.jv-orb-skull .ph-show>.ph-core{width:auto;height:30dvh}
.ph-show>.ph-say{margin:0;padding:2px 62px 10px}.ph-show .ph-state{margin:0 0 3px;font-size:12.5px}
.ph-show .ph-head{max-height:4.1em;max-width:none;font-size:16.5px;line-height:1.36;font-weight:400;letter-spacing:0}
@media (min-width:700px){.uw{padding-inline:22px}.uw-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.uw-win,.ph-show .ph-head{font-size:17px}.uw-win header{font-size:14px}.uw-win em{font-size:12.5px}.uw-body h3{font-size:18px}.uw-win:last-child:nth-child(odd){grid-column:auto}}
@media (orientation:landscape) and (min-width:560px){
  .ph-show:not(.ph-seeing){grid-template:auto auto minmax(0,1fr) auto/minmax(0,31%) minmax(0,1fr)}
  .jv-phone .ph-show:not(.ph-seeing)>.ph-core{width:min(40vw,88dvh);height:auto;place-self:end center}
  .ph-show:not(.ph-seeing)>.ph-say{padding:0 60px 8px 12px;align-items:flex-start;text-align:left}
  .ph-show .ph-head{max-height:2.8em}
  .ph-show:not(.ph-seeing)>.uw{grid-row:3}
  .uw-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.uw-win:last-child:nth-child(odd){grid-column:auto}
}
@media (min-width:700px) and (min-height:700px){.uw-win{font-size:20px}.uw-win header{font-size:16px}.uw-win em{font-size:14px}.uw-body{padding:14px 18px 18px}.uw-body h3{font-size:21px}.uw-body strong{font-size:64px}.uw-grid{gap:16px;padding-top:8px;align-content:center}.jv-phone .ph-show .ph-head{font-size:23px}.ph-show .ph-state{font-size:15px}.uw-grid:has(>:nth-child(4)):not(:has(>:nth-child(5))),.uw-grid:not(:has(>:nth-child(3))){grid-template-columns:repeat(2,minmax(0,1fr))}.uw-grid:not(:has(>:nth-child(2))){grid-template-columns:minmax(0,62%);justify-content:center}}
@media (min-width:700px) and (min-height:900px) and (orientation:portrait){.uw .uw-grid.uw-grid:has(>:nth-child(2)){grid-template-columns:repeat(2,minmax(0,1fr));align-content:start}}
@media (orientation:landscape) and (max-height:520px){.uw-win{font-size:13px}.uw-body{padding:6px 9px 8px}.uw-body strong{font-size:36px}.uw-body h3{font-size:13.5px}.ph-show .ph-state{display:none}}
@media (max-height:640px) and (orientation:portrait){.ph-show>.ph-core{display:none}}
@media (prefers-reduced-motion:reduce){.uw *,.uw *::after{animation:none!important}.uw-beams{display:none}}
`;
