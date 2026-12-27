export const CSS = `
.jv-mission{background:radial-gradient(90% 80% at 50% 45%,#3a0640,#12021a 62%,#07010b)!important}
.jv-mission:has(.bm-red){background:#050102!important}
.jv-mission .ph>:not(.ph-core){display:none!important}
.jv-mission .ph-core{position:absolute!important;grid-area:auto!important;margin:0!important;transition:left .9s cubic-bezier(.6,0,.1,1),top .9s cubic-bezier(.6,0,.1,1),width .9s cubic-bezier(.6,0,.1,1);left:-2vw;top:22%;width:23vw!important;transform:none}
.jv-mission:has(.bm-red) .ph-core{left:calc(50% - min(50vw,46dvh))!important;top:8dvh!important;width:min(100vw,92dvh)!important}
.bm{--pk:#ff2bea;--cy:#4cd8ff;--fs:clamp(10.5px,1.55vmin + 4.6px,16px);position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;color:#fbeaff;font:400 var(--fs)/1.4 "Geist Variable",system-ui,sans-serif;
  padding:max(env(safe-area-inset-top),8px) max(env(safe-area-inset-right),12px) max(env(safe-area-inset-bottom),8px) max(env(safe-area-inset-left),12px)}
.bm-red{--pk:#ff2436}
.bm h1,.bm h2,.bm h3,.bm p,.bm ul,.bm ol,.bm dl,.bm dd,.bm pre{margin:0;padding:0;list-style:none}
.bm button{font:inherit;color:inherit}
.bm-top{flex:none;display:flex;align-items:center;gap:6px;min-height:40px;padding-right:50px}
.bm-top>b{letter-spacing:.14em;white-space:nowrap}.bm-top>small{flex:1;min-width:0;max-width:46ch;margin-inline:auto;font-size:.82em;line-height:1.25;opacity:.75;text-align:center}
.bm-top>div{padding:3px 9px;border:1px solid #ffffff24;border-radius:7px;background:#0b0210a8;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.bm-top>div span{display:block;font-size:.74em;font-weight:400;opacity:.75}.bm-top>div:nth-of-type(2){color:#ff7af0}.bm-top>div:nth-of-type(4){color:var(--cy)}
.bm-x{position:absolute;z-index:4;top:max(env(safe-area-inset-top),6px);right:max(env(safe-area-inset-right),8px);display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:#ffffff1c}
.bm-stages{clip-path:inset(-100vh -100vw 0 -100vw);position:relative;flex:1;min-height:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);margin:8px 0 8px calc(19vw - env(safe-area-inset-left))}
.bm-stage{grid-area:1/1;min-width:0;min-height:0;display:grid;gap:8px}
.uw-behind{opacity:.2;filter:saturate(.6);transition:opacity .6s}
.bm-toast{position:absolute;z-index:4;top:calc(max(env(safe-area-inset-top),8px) + 48px);right:max(env(safe-area-inset-right),12px);padding:7px 14px!important;border:1.5px solid var(--pk);border-radius:9px;background:#7a0c70f2;box-shadow:0 0 30px #ff2bea80;font-weight:700;pointer-events:none;opacity:0;animation:bm-toast 3.4s .7s}
.bm-toast small{display:block;font-weight:400;opacity:.9}@keyframes bm-toast{0%{opacity:0;transform:translateX(60px)}8%,85%{opacity:1;transform:none}}
.bm-top>strong{padding:3px 9px;border:1px solid #ffe45c80;border-radius:99px;color:#ffe45c;font-size:.86em;white-space:nowrap;box-shadow:0 0 12px #ffe45c40}.bm-top>b span{display:block;font-size:.72em;font-weight:400;letter-spacing:.3em;opacity:.7;text-transform:uppercase}
.bm-wave{flex:none;display:flex;align-items:center;gap:2px;height:22px}.bm-wave i{width:2.5px;height:100%;border-radius:2px;background:var(--pk);transform:scaleY(.12);transition:transform .2s}.jv-speaking .bm-wave i{animation:bm-wave .45s infinite alternate}@keyframes bm-wave{to{transform:scaleY(var(--h))}}
.bm-colours{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.9em}.bm-colours span{display:flex;align-items:center;gap:5px}.bm-colours i{width:1.1em;height:1.1em;border:1px solid #ffffff59;border-radius:4px}
.bm-code{height:100%;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden}.bm-code pre{overflow-wrap:anywhere;color:#9df0c4!important;font-size:.86em!important}.bm-code i{display:inline-block;width:.55em;height:1em;vertical-align:-.15em;background:#fff;animation:bm-dot .3s infinite alternate}
.bm-market{grid-template:"a m d" 1fr "b m e" 1.15fr "c g f" 1.05fr/1fr 1fr 1fr}
.bm-brand{grid-template:"a d d d e" .8fr "b d d d e" 1fr "c f f g g" 1.15fr/1.5fr 1fr 1fr 1fr .62fr}
.bm-suppliers{grid-template-areas:"a a a b b b c c c d d d h h h" "e e e e e k k k k k f f f f f";grid-template-rows:minmax(0,1.1fr) minmax(0,1fr);grid-template-columns:repeat(15,minmax(0,1fr))}
.bm-marketing{grid-template:"v v v c" 1.2fr "w w w d" 1fr/1fr 1fr 1fr 1.05fr}
.bm-automation{grid-template:"a" auto "j" 1fr/1fr}
.bm-done{grid-template:"a b s" 1.5fr "a c s" 1fr/1fr 1fr 1.25fr}
.bm-panel{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;border:1px solid color-mix(in srgb,var(--pk) 62%,transparent);border-radius:9px;background:linear-gradient(160deg,#22062ad9,#0c0212e6);box-shadow:0 0 18px #ff2bea1f,inset 0 0 24px #ff2bea12;transition:border-color .4s}
.bm-panel.done{border-color:var(--cy);box-shadow:0 0 18px #4cd8ff33}
.bm-panel>header{flex:none;display:flex;align-items:center;gap:4px;padding:5px 9px;border-bottom:1px solid #ff2bea2e;font-size:.84em;letter-spacing:.05em}
.bm-panel>header i{flex:none;width:5px;height:5px;border-radius:50%;background:var(--pk)}.bm-panel>header i:nth-child(3){background:var(--cy)}
.bm-panel>header b{flex:1;min-width:0;margin-left:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bm-panel>header em{flex:none;padding:0 5px;border:1px solid #ffb3a866;border-radius:4px;color:#ffc4bb;font-size:.86em;font-style:normal}
.bm-in{flex:1;min-height:0;overflow:hidden;padding:6px 9px}.bm-in h3{font-size:1.06em;font-weight:600}.bm-in pre{font:.94em/1.45 ui-monospace,Menlo,monospace;color:#ffc9f8;white-space:pre-wrap}
.bm-in ol{counter-reset:n}.bm-in ol li{counter-increment:n;padding-left:1.5em;text-indent:-1.5em}.bm-in ol li::before{content:counter(n) ".";display:inline-block;width:1.5em;text-indent:0;color:var(--pk)}
.bm-clip u{height:2px;margin:1px 0 2px;border-radius:2px;background:#ffffff1a;text-decoration:none;overflow:hidden}
.bm-trend{width:100%;height:calc(100% - 1.7em);min-height:24px}.bm-trend polyline{fill:none;stroke:var(--pk);stroke-width:2;vector-effect:non-scaling-stroke;animation:bm-in 1.4s}.bm-trend .two{stroke:#fff;opacity:.6}
.bm-mid{grid-area:m;min-height:0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-align:center}
.bm-mid p{opacity:.75}.bm-mid h2{font-size:1.75em;line-height:1.15;font-weight:700;text-wrap:balance;overflow-wrap:anywhere;text-shadow:0 0 22px var(--pk);animation:bm-pop .7s 3s backwards}
.bm-globe{flex:0 1 auto;min-height:0;width:min(100%,38vh)}.bm-globe line,.bm-globe .mer{fill:none;stroke:#ffb0fa;stroke-width:1;opacity:.55;vector-effect:non-scaling-stroke}.bm-globe .mer{transform-origin:center;animation:bm-mer 8s linear infinite}
@keyframes bm-mer{from{transform:scaleX(1)}50%{transform:scaleX(0)}to{transform:scaleX(-1)}}
.bm-gauge{display:block;height:100%;max-width:100%;margin:auto}.bm-gauge path{fill:none;stroke:#ffffff1f;stroke-width:12;stroke-dasharray:100}.bm-gauge .on{stroke:var(--pk);stroke-dashoffset:var(--v);animation:bm-gauge 1.8s .5s backwards}.bm-gauge text{fill:#fff;font-size:19px;font-weight:700;text-anchor:middle}
@keyframes bm-gauge{from{stroke-dashoffset:100}}
.bm-logo{display:flex;align-items:center;gap:10px;padding:2px 0 6px}.bm-logo i{flex:none;display:grid;place-items:center;width:2.3em;height:2.3em;border:2px solid var(--cy);border-right-color:var(--pk);border-bottom-color:var(--pk);border-radius:.6em;font:800 1.15em/1 "Geist Variable",sans-serif;color:#ff8df4;box-shadow:0 0 14px #ff2bea80}
.bm-logo div{min-width:0}.bm-logo b{display:block;overflow:hidden;text-overflow:ellipsis;font-size:1.45em;line-height:1.15;letter-spacing:.05em}.bm-logo span{opacity:.8}
.bm-stamp{position:absolute;right:8px;bottom:7px;padding:1px 7px;border:1.5px solid #ffb3a8;border-radius:4px;color:#ffc4bb;background:#1c0620;font-size:.84em;font-weight:700;transform:rotate(-4deg);animation:bm-stamp .3s 1.7s backwards}
@keyframes bm-stamp{from{opacity:0;transform:rotate(-4deg) scale(2)}}
.bm-shop{position:relative;height:100%;overflow:hidden;border-radius:6px;background:#07050c}
.bm-shop iframe{position:absolute;inset:0;border:0;transform-origin:0 0;pointer-events:none}
.bm-shop{--k:.36}.bm-shop iframe{width:calc(100%/var(--k));height:calc(100%/var(--k));transform:scale(var(--k))}.bm-shop.phone{--k:.26}
.bm-videos,.bm-ads{min-height:0;min-width:0;display:grid;gap:8px}.bm-videos{grid-area:v;grid-template-columns:repeat(5,1fr)}.bm-ads{grid-area:w;grid-template-columns:repeat(4,1fr)}
.bm-clip,.bm-ad{height:100%;display:flex;flex-direction:column;gap:3px}.bm-clip b,.bm-ad b{line-height:1.2;overflow-wrap:anywhere}
.bm-videos .bm-in{padding:7px;background:radial-gradient(90% 60% at 50% 50%,#d31bd0,transparent)}.bm-clip>i{flex:1;align-self:center;width:62%;max-height:1.9em;margin:auto;border:2px solid #ff9cf5;border-radius:6px;box-shadow:0 0 16px var(--pk)}
.bm-clip u{flex:none}.bm-clip s{display:block;height:100%;background:var(--cy)}.bm-clip small{font-size:.86em}
.bm-ads .bm-in{background:linear-gradient(170deg,#3a22d8,#15061f 75%)}.bm-ads>:last-child .bm-in{background:none}.bm-ad>i{flex:1;min-height:0;max-width:52%;align-self:center;aspect-ratio:.62;margin-bottom:3px;border:2px solid #ff5fdc;border-radius:7px;box-shadow:0 0 16px #6a5bff}
.bm-feed{height:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:3px}.bm-feed i{border-radius:3px;background:linear-gradient(140deg,#ff2bea,#5b0a72)}.bm-feed i:nth-child(3n+2){background:linear-gradient(140deg,#cfe6ff,#7b6bd6)}
.bm-flow{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0}.bm-flow b{position:relative;flex:1;min-width:0;padding:8px 4px;border:1.5px solid var(--pk);border-radius:8px;background:#0b0210;text-align:center;box-shadow:0 0 12px #ff2bea55}
.bm-flow b+b::before{content:"";position:absolute;right:calc(100% + 1px);top:calc(50% - 2.5px);width:5px;height:5px;border-radius:50%;background:#fff;box-shadow:0 0 8px #fff;animation:bm-dot 1.1s infinite alternate}@keyframes bm-dot{from{opacity:.2}}
.bm-jobs{grid-area:j;min-height:0;display:grid;gap:8px;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(0,1fr)}
.bm-check{display:grid;place-items:center}.bm-check .bm-panel{width:min(100%,46em)}.bm-check ul{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:8px 0}
.bm-check li{padding:7px 11px;border:1px solid #ffffff1f;border-radius:7px;transition:all .3s}.bm-check .ok{border-color:var(--cy);background:#1577c94d}
.bm-last{position:absolute;inset:0 0 0 17vw;display:grid;place-items:center;pointer-events:none;z-index:2;font-size:60vmin;font-weight:800;line-height:1;opacity:.5;color:#ff9cf5;text-shadow:0 0 60px var(--pk),0 0 18px var(--pk);animation:bm-num 1s}
@keyframes bm-num{from{opacity:.85;transform:scale(1.25)}}
.bm-complete{position:absolute;inset:0;z-index:3;display:grid;place-items:center;align-content:center;pointer-events:none;font-size:min(9vw,15vh);font-weight:800;line-height:1.02;letter-spacing:.02em;text-align:center;text-transform:uppercase;text-shadow:0 0 40px var(--pk);opacity:0;animation:bm-flash 2.6s}
@keyframes bm-flash{0%{opacity:0;transform:scale(1.5)}12%,70%{opacity:1;transform:none}}
.bm-open{grid-area:s;display:grid;min-width:0;min-height:0;padding:0;border:0;background:none;text-align:left}
.bm-foot{flex:none;display:flex;align-items:center;gap:14px;min-height:44px}.bm-foot>span{min-width:11em;color:var(--pk);font-weight:700}
.bm-bar{position:relative;flex:1;height:5px;border-radius:3px;background:repeating-linear-gradient(90deg,transparent 0 calc(20% - 1px),#ffffff80 calc(20% - 1px) 20%),#ffffff1f}.bm-bar i{display:block;height:100%;border-radius:3px;background:var(--pk);box-shadow:0 0 14px var(--pk)}
.bm-foot time{font-size:1.9em;font-weight:800;font-variant-numeric:tabular-nums;text-shadow:0 0 16px var(--pk)}
.bm-skip,.bm-acts button{min-height:44px;padding:0 16px;border:1px solid #ffffff33;border-radius:22px;background:#ffffff14}
.bm-acts{flex:1;display:flex;align-items:center;justify-content:flex-end;gap:8px}.bm-acts small{margin-right:auto;font-size:.92em;opacity:.8}.bm-acts button{display:inline-flex;align-items:center;gap:7px;font-weight:600;background:color-mix(in srgb,var(--pk) 40%,#12021a)}
.bm-intro{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 0 6px;text-align:center;text-shadow:0 2px 14px #000,0 0 5px #000}
.bm-intro h1{font-size:2em;font-weight:700;line-height:1.15;text-transform:uppercase}.bm-intro h1 em{display:block;color:#ff5260;font-style:normal;letter-spacing:.2em;font-size:.8em;animation:bm-dot .5s 6 alternate}
.bm-intro dl{display:grid;grid-template-columns:auto auto;gap:2px 34px;font-size:1.3em;letter-spacing:.08em;text-align:left;text-transform:uppercase}.bm-intro dd{color:#ff7a84;text-align:right;font-weight:600}.bm-intro dt,.bm-intro dd{animation:bm-row .4s .5s backwards}.bm-intro dt:nth-of-type(n+2),.bm-intro dd:nth-of-type(n+2){animation-delay:1.4s}.bm-intro dt:nth-of-type(n+3),.bm-intro dd:nth-of-type(n+3){animation-delay:2.3s}
.bm-intro>strong{position:absolute;inset:0;display:grid;place-items:center;font-size:58vmin;font-weight:800;line-height:1;animation:bm-num2 .85s}.bm-intro>.go{animation:bm-num2 .85s}.bm-intro>.go::before{content:"";position:fixed;inset:0;z-index:-1;background:#ffe9ef;animation:bm-burst .85s forwards}.bm-intro>.go{color:#ff2436;text-shadow:none}
@keyframes bm-num2{from{opacity:0;transform:scale(1.6)}30%{opacity:1;transform:none}}@keyframes bm-burst{from{opacity:0}25%{opacity:.85}to{opacity:.2}}
.bm-full{position:absolute;inset:0;z-index:5;background:#07050c}.bm-full iframe{width:100%;height:100%;border:0}.bm-full .bm-x{background:#000b}
@keyframes bm-in{from{opacity:0}}@keyframes bm-pop{from{opacity:0;transform:translateY(10px) scale(.96)}}
@media (orientation:landscape){.bm-suppliers>:nth-child(-n+5) li{grid-template-columns:auto minmax(0,1fr);justify-items:end}.bm-suppliers>:nth-child(-n+5) span{justify-self:start}.bm-suppliers>:nth-child(-n+5) u{justify-self:stretch}.bm-suppliers>:nth-child(-n+5) header i{display:none}}
@media (max-width:950px){.bm-top>small{font-size:10px}.bm-top>b{font-size:.92em}}
@media (orientation:landscape){.bm-rows.wide{display:grid;grid-template-columns:1fr 1fr;column-gap:26px}}
/* iPhone on its side: fewer panels, so that none is cut off */
@media (orientation:landscape) and (max-height:520px){
  /* no room for all at once: the second wave of windows takes the place of the first */
  .bm-market{grid-template:"a m d" 1fr "b m e" 1.08fr/1fr .95fr 1fr}
  .bm-market>:nth-child(3){grid-area:a!important}.bm-market>:nth-child(5){grid-area:b!important}.bm-market>:nth-child(8){grid-area:d!important}
  .bm-market>:nth-child(3),.bm-market>:nth-child(5),.bm-market>:nth-child(8){--w:32!important;z-index:1;background:#180519}
  .bm-brand{grid-template:"a d d d e" minmax(0,1.04fr) "b d d d e" minmax(0,1fr) "c f f g g" minmax(0,1.04fr)/1.5fr 1fr 1fr 1fr .62fr}
  .bm-brand .bm-logo{padding:0 0 3px}.bm-brand .bm-logo span,.bm-brand>:nth-child(2) li:nth-child(n+3),.bm-brand>:nth-child(3) li:nth-child(n+3){display:none}.bm-brand .bm-colours{font-size:.8em;gap:2px 7px}.bm-brand .bm-colours span{gap:3px}.bm-brand .bm-rows li{padding:0;line-height:1.3}.bm-brand>:nth-child(6) ul{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}
  .bm-suppliers .bm-rows li{padding:0;line-height:1.3}.bm-brand .bm-logo b{font-size:1.25em}.bm-jobs .bm-in pre,.bm-jobs .bm-in li{line-height:1.2}.bm-jobs .bm-in h3{line-height:1.25}.bm-jobs .bm-in{padding:2px 8px}

  .bm-panel>header{padding:3px 8px}.bm-in{padding:4px 8px}.bm-market .bm-rows li{padding:0;line-height:1.3}
  .bm-marketing .bm-in ol li:nth-child(n+5){display:none}.bm-marketing .bm-in li{line-height:1.25}
}
@media (orientation:portrait),(max-width:559px){
  .bm{--fs:clamp(12px,1.6vw + 6px,17px)}
  .jv-mission .ph-core{left:calc(50% - 15dvh);top:calc(env(safe-area-inset-top) + 96px);width:30dvh!important}
  .jv-mission:has(.bm-red) .ph-core{left:calc(50% - 58vw)!important;top:16dvh!important;width:116vw!important}
  .bm-top{flex-wrap:wrap;gap:5px}.bm-top>b{flex:1 0 100%;padding:12px 0 4px}.bm-top>small{order:9;flex:1 0 100%;max-width:none;font-size:11px}.bm-top{padding-right:0}.bm-top>b{padding-right:50px}.bm-top>div{flex:1;padding:3px 7px}
  .bm-stages{margin:23dvh 0 8px}.bm-stage{display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}.bm-stage>*{flex:none}
  .bm-mid{order:-1}.bm-globe{width:34vw}.bm-trend{height:60px}.bm-gauge{height:90px}.bm-shop{height:44vw}.bm-shop.phone{width:36vw;height:58vw;margin:auto}
  .bm-panel:has(.bm-stamp) .bm-in{padding-bottom:30px}
  .bm-videos{grid-template-columns:repeat(5,42vw);overflow-x:auto}.bm-videos .bm-clip{height:42vw}.bm-ads{grid-template-columns:1fr 1fr}.bm-ad,.bm-feed{height:34vw}
  .bm-jobs{grid-template-columns:1fr 1fr;grid-auto-rows:auto}.bm-code{height:150px}.bm-top>b span{display:none}.bm-top>strong{position:absolute;top:calc(env(safe-area-inset-top) + 21px);right:62px}.bm-toast{top:calc(max(env(safe-area-inset-top),8px) + 104px)}.bm-wave{height:18px}.bm-check{flex:1!important}.bm-check ul{grid-template-columns:1fr}.bm-last{inset:20dvh 0 0}
  .bm-foot{flex-wrap:wrap;gap:4px 12px}.bm-foot>span{min-width:0;flex:1}.bm-bar{order:-1;flex:1 0 100%}.bm-foot>span:has(+.bm-acts){display:none}.bm-acts{flex-wrap:wrap}.bm-acts small{flex:1 0 100%}.bm-acts button{flex:1;justify-content:center}
}
@media (prefers-reduced-motion:reduce){.bm *,.bm *::before{animation-duration:.01s!important;animation-delay:0s!important}.bm-complete{display:none}}
@media (prefers-reduced-motion:reduce) and (orientation:landscape) and (max-height:520px){.bm-market>:nth-child(3),.bm-market>:nth-child(5),.bm-market>:nth-child(8){display:none}}
`;
