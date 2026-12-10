/* V11: fullscreen recipe photo lightbox. Local UI only, no data changes. */
(() => {
  'use strict';
  const styles = document.createElement('style');
  styles.textContent = `
  .chef-photo-lightbox{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;flex-direction:column;background:rgba(3,9,20,.96);color:#fff;padding:68px 12px 52px;box-sizing:border-box}
  .chef-photo-lightbox.is-open{display:flex}
  .chef-photo-lightbox img{max-width:100%;max-height:calc(100dvh - 180px);object-fit:contain;border-radius:10px;box-shadow:0 10px 45px #0008;transition:transform .15s;touch-action:pinch-zoom}
  .chef-photo-lightbox.zoomed img{transform:scale(1.65);cursor:zoom-out}
  .chef-photo-lightbox .chef-photo-close,.chef-photo-lightbox .chef-photo-zoom{position:absolute;top:15px;border:1px solid #64748b;background:#152942;color:white;border-radius:12px;padding:10px 16px;font:bold 15px system-ui;cursor:pointer}
  .chef-photo-lightbox .chef-photo-close{right:15px}.chef-photo-lightbox .chef-photo-zoom{left:15px}
  .chef-photo-lightbox figcaption{font:600 15px/1.4 system-ui;text-align:center;max-width:90%;margin-top:14px}
  body.chef-photo-lock{overflow:hidden}
  `;
  document.head.appendChild(styles);
  const overlay=document.createElement('div');
  overlay.className='chef-photo-lightbox';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','Recipe photo viewer');
  overlay.innerHTML='<button type="button" class="chef-photo-zoom" aria-label="Zoom photo">＋ Zoom</button><button type="button" class="chef-photo-close" aria-label="Close photo">✕ Close</button><img alt="Enlarged recipe photo"><figcaption></figcaption>';
  document.body.appendChild(overlay);
  const image=overlay.querySelector('img');
  const caption=overlay.querySelector('figcaption');
  let previousFocus=null;
  function close(){overlay.classList.remove('is-open','zoomed');document.body.classList.remove('chef-photo-lock');image.removeAttribute('src');if(previousFocus&&previousFocus.isConnected)previousFocus.focus();}
  function open(trigger){
    const preview=trigger.querySelector('img');
    if(!preview||!preview.getAttribute('src'))return;
    previousFocus=document.activeElement;
    image.src=preview.src;
    image.alt=preview.alt||'Recipe photo';
    caption.textContent=preview.alt||'Recipe photo';
    overlay.classList.remove('zoomed');
    overlay.classList.add('is-open');
    document.body.classList.add('chef-photo-lock');
    overlay.querySelector('.chef-photo-close').focus();
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-photo-id]');
    if(trigger){e.preventDefault();open(trigger);}
  });
  overlay.querySelector('.chef-photo-close').addEventListener('click',close);
  overlay.querySelector('.chef-photo-zoom').addEventListener('click',()=>overlay.classList.toggle('zoomed'));
  image.addEventListener('click',()=>overlay.classList.toggle('zoomed'));
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  document.addEventListener('keydown',e=>{
    if(!overlay.classList.contains('is-open'))return;
    if(e.key==='Escape')close();
    if(e.key==='Tab'){
      const controls=[overlay.querySelector('.chef-photo-zoom'),overlay.querySelector('.chef-photo-close')];
      if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls[1].focus();}
      else if(!e.shiftKey&&document.activeElement===controls[1]){e.preventDefault();controls[0].focus();}
    }
  });
})();
