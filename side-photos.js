(() => {
  'use strict';
  const pairs = [[1,2],[3,4],[5,6],[7,8],[9,10],[2,5],[4,7],[1,8]];
  const labels = [/регистрация|вход в аккаунт/i,/история ваших вкусов|история запросов/i,/что приготовим сегодня|начните со вкуса/i,/какого вкуса вам хочется/i,/ваши любимые рецепты/i,/какую текстуру выбираете/i,/ваши рецепты готовы/i,/ваш профиль/i];
  const pics = ['left','right'].map(side => {
    const img = document.createElement('img');
    img.className = 'artichoke-side-photo'; img.dataset.side = side; img.alt = ''; img.setAttribute('aria-hidden','true'); document.body.append(img); return img;
  });
  const visible = el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  let frame = 0;
  function update() {
    frame=0;
    const headings = [...document.querySelectorAll('h1,h2,h3')].filter(visible);
    const idx=labels.findIndex(re=>headings.some(h=>re.test(h.textContent)));
    const pair=pairs[idx < 0 ? 2 : idx];
    pics.forEach((img,i)=>{const src=`images/decor/photo-${String(pair[i]).padStart(2,'0')}.webp`; if(img.getAttribute('src')!==src)img.src=src;});
    // Keep side photos outside visible central interactive content.
    const targets=[...document.querySelectorAll('h1,h2,h3,button,input,select,textarea,article,form, [class*="card"]')].filter(visible).map(el=>el.getBoundingClientRect()).filter(r=>r.bottom>80&&r.top<innerHeight&&r.width>0&&r.height>0);
    const width=Math.min(innerWidth*.16,260), margin=18;
    pics.forEach((img,i)=>{const left=i===0?margin:innerWidth-margin-width,right=left+width;const fit=innerWidth>=1280&&!targets.some(r=>r.left<right+12&&r.right>left-12&&r.top<innerHeight*.825&&r.bottom>innerHeight*.175);const val=fit?'yes':'no'; if(img.dataset.fit!==val)img.dataset.fit=val;});
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update);}
  new MutationObserver(records=>{if(records.some(r=>!pics.includes(r.target)))schedule();}).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
  window.addEventListener('resize',schedule); window.addEventListener('scroll',schedule,{passive:true}); schedule();
})();
