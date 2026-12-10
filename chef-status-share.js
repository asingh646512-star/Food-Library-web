/* Chef Amit's Kitchen: recipe photo card for WhatsApp Status, plus a direct recipe deep link.
   WhatsApp image statuses themselves do not support embedded clickable hyperlinks.
   No external QR services or private keys are used here. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const W=1080, H=1920;
  let currentBlob=null, currentFile=null, currentLink='', currentRecipe=null, modal=null;
  const base = () => new URL('./index.html', window.location.href);
  function recipeLink(recipe) { const url=base(); url.searchParams.set('recipe', String(recipe.id)); return url.href; }
  function drawRoundRect(ctx,x,y,w,h,r) { ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
  function wrapText(ctx, text, maxWidth, maxLines=3) {
    const words = String(text || '').trim().split(/\s+/);
    const lines=[]; let line='';
    for(const word of words) {
      const next=line?line+' '+word:word;
      if(ctx.measureText(next).width>maxWidth && line) { lines.push(line);line=word; } else line=next;
    }
    if(line) lines.push(line);
    if(lines.length>maxLines) { lines.length=maxLines; while(ctx.measureText(lines[maxLines-1]+'…').width>maxWidth && lines[maxLines-1].length>1) lines[maxLines-1]=lines[maxLines-1].slice(0,-1); lines[maxLines-1]+='…'; }
    return lines;
  }
  function loadPhoto(url) {
    return new Promise((resolve, reject) => {
      if(!url) return reject(new Error('No photo'));
      const img=new Image();
      if(!/^data:/i.test(url) && !/^blob:/i.test(url)) img.crossOrigin='anonymous';
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(new Error('Photo cannot be embedded'));
      img.src=url;
    });
  }
  async function renderCard(recipe,link) {
    const canvas=document.createElement('canvas'); canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d');
    if(!c) throw new Error('This phone cannot create a share card');
    let gradient=c.createLinearGradient(0,0,0,H);gradient.addColorStop(0,'#08182f');gradient.addColorStop(1,'#112846');c.fillStyle=gradient;c.fillRect(0,0,W,H);
    // Large, close-up food photograph (photo must be CORS-enabled if hosted elsewhere).
    let drewPhoto=false;
    try {
      const img=await loadPhoto(recipe.image);
      const iw=960,ih=1110,ix=60,iy=240;
      const scale=Math.max(iw/img.width,ih/img.height);
      const dw=img.width*scale, dh=img.height*scale;
      c.save();drawRoundRect(c,ix,iy,iw,ih,48);c.clip();c.drawImage(img,ix+(iw-dw)/2,iy+(ih-dh)/2,dw,dh);c.restore();
      drewPhoto=true;
    } catch(e) {
      c.fillStyle='#263e57';drawRoundRect(c,60,240,960,1110,48);c.fill();
      c.font='bold 56px system-ui'; c.fillStyle='#f4c66e';c.textAlign='center';c.fillText('FOOD LIBRARY',540,780);c.font='36px system-ui';c.fillText('Recipe photo unavailable',540,845);c.textAlign='left';
    }
    c.strokeStyle='#e9b854';c.lineWidth=8;drawRoundRect(c,60,240,960,1110,48);c.stroke();
    // Readable title plaque below image; omit ingredients, method and nutrition.
    c.fillStyle='#f0bc59';c.font='bold 42px Georgia, serif';c.textAlign='center';c.fillText('FOOD LIBRARY',W/2,113);c.textAlign='left';
    c.fillStyle='#b7c6d8';c.font='28px system-ui';c.textAlign='center';c.fillText('PREMIUM RECIPE COLLECTION',W/2,166);c.textAlign='left';
    c.fillStyle='#111f34';drawRoundRect(c,60,1402,960,412,40);c.fill();
    c.strokeStyle='#bd9148';c.lineWidth=3;drawRoundRect(c,60,1402,960,412,40);c.stroke();
    c.fillStyle='#f6ebdb';c.font='bold 73px Georgia, serif';
    const titleLines=wrapText(c,recipe.title || 'Chef’s Special',856,3);
    titleLines.forEach((line,i)=>c.fillText(line,100,1511+i*82));
    const metaY=Math.max(1640, 1511+(titleLines.length-1)*82+78);
    c.font='32px system-ui';c.fillStyle='#d7bf85';
    const detail=[recipe.category,Number(recipe.time)>0?`${recipe.time} min`:null].filter(Boolean).join('  •  ');
    c.fillText(detail.slice(0,45),100,metaY);
    c.fillStyle='#f1c76b';c.font='bold 30px system-ui';c.fillText('OPEN FULL RECIPE IN MY APP',100,1762);
    const host=new URL(link).host;
    c.fillStyle='#d7e1ee';c.font='27px system-ui';c.fillText(host,100,1804);
    // Visible footer invitation; actual clickable link is shared separately.
    c.fillStyle='#aebed0';c.font='25px system-ui';c.textAlign='center';c.fillText('Open the link shared with this status to view the recipe',540,1883);
    const blob=await new Promise((res,rej)=>{try{canvas.toBlob(b=>b?res(b):rej(new Error('Could not export image')),'image/png');}catch(e){rej(e)}});
    return {blob,preview:canvas.toDataURL('image/png'),drewPhoto};
  }
  function createModal() {
    if(modal) return modal;
    const style=document.createElement('style');style.textContent=`
      #chef-status-modal{position:fixed;inset:0;z-index:120000;background:rgba(1,7,21,.94);display:none;align-items:center;justify-content:center;padding:14px;color:#f8eddc;font-family:system-ui,sans-serif}
      #chef-status-modal.open{display:flex}
      #chef-status-dialog{background:#112640;border:1px solid #c49a4a;border-radius:19px;width:min(100%,520px);max-height:94dvh;overflow:auto;padding:17px}
      #chef-status-dialog h2{color:#f1c268;font-size:20px;font-weight:750;margin:0 0 7px}
      #chef-status-dialog .chef-status-preview{display:block;width:180px;max-width:55%;height:auto;max-height:43dvh;object-fit:contain;margin:12px auto;border:1px solid #c69c55;border-radius:9px}
      #chef-status-dialog .chef-status-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0}
      #chef-status-dialog button{padding:11px 9px;border-radius:10px;background:#223d5d;border:1px solid #68829b;color:white;font-size:13px;font-weight:650;cursor:pointer}
      #chef-status-dialog button.primary{background:#f4bb43;border-color:#f4bb43;color:#13233a}
      #chef-status-dialog button:disabled{opacity:.5}
      #chef-status-dialog p{font-size:13px;line-height:1.55;color:#c8d8e8;margin:10px 0}
      #chef-status-url{background:#09182d;border:1px solid #405d7e;padding:9px;font-size:12px;overflow-wrap:anywhere;border-radius:9px}
      #chef-status-message{font-size:12px;color:#ffce75;min-height:20px}`;document.head.appendChild(style);
    modal=document.createElement('div');modal.id='chef-status-modal';modal.setAttribute('role','presentation');
    modal.innerHTML=`<section id="chef-status-dialog" role="dialog" aria-modal="true" aria-labelledby="chef-status-title"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 id="chef-status-title">WhatsApp Status Card</h2><button id="chef-status-close" type="button" aria-label="Close">✕</button></div><p><b>Step 1:</b> नीचे फोटो Preview देखें। <b>Step 2:</b> फोटो डाउनलोड करके WhatsApp → Updates → My Status में लगाएँ।</p><p id="chef-status-message" role="status">Preparing card…</p><img class="chef-status-preview" id="chef-status-preview" alt="Recipe status card preview" hidden><div class="chef-status-actions"><button id="chef-status-share" class="primary" type="button" disabled>Share Photo (WhatsApp)</button><button id="chef-status-download" class="primary" type="button" disabled>Save Status Photo</button><button id="chef-status-copy" type="button">Copy Clickable Link</button><button id="chef-status-wa" type="button">Share Text Link (No Photo)</button></div><div id="chef-status-url"></div><p><b>ध्यान दें:</b> “Share Text Link (No Photo)” केवल टेक्स्ट स्टेटस बनाता है, फोटो नहीं। फोटो लगाने के लिए “Save Status Photo” चुनें। फोटो Status में clickable URL जोड़ना हर WhatsApp पर समर्थित नहीं है—लिंक के लिए अलग Text Status बनाएँ।</p></section>`;
    document.body.appendChild(modal);
    const $=id=>document.getElementById(id);
    $('chef-status-close').onclick=close;
    modal.addEventListener('click',e=>{if(e.target===modal)close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))close()});
    $('chef-status-copy').onclick=async()=>{try{await navigator.clipboard.writeText(currentLink);message('Recipe link copied. Paste it into a WhatsApp Text Status.')}catch(e){message('Copy unavailable. Select the URL below.')}};
    $('chef-status-wa').onclick=()=>{window.open('https://wa.me/?text='+encodeURIComponent('🍽️ '+currentRecipe.title+' — Open full recipe in Food Library:\n'+currentLink),'_blank','noopener')};
    $('chef-status-download').onclick=()=>{if(currentBlob)download(currentBlob)};
    $('chef-status-share').onclick=async()=>{
      if(!currentFile)return;
      if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[currentFile]}))) {
        try{await navigator.share({files:[currentFile],title:currentRecipe.title});message('Photo shared. Choose “My Status” in WhatsApp if available. Share the link separately.');return}catch(e){if(e?.name==='AbortError')return;message('Direct sharing unavailable; download the photo and post it manually.')}
      } else { download(currentBlob);message('Photo downloaded. Add it to WhatsApp Status manually.') }
    };
    return modal;
  }
  function message(t){const el=document.getElementById('chef-status-message');if(el)el.textContent=t}
  function download(blob){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Chef-Amit-Recipe-Status.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function close(){if(modal)modal.classList.remove('open')}
  async function open(recipe){
    if(!recipe||!recipe.id)return;
    createModal();currentRecipe=recipe;currentLink=recipeLink(recipe);currentBlob=null;currentFile=null;
    document.getElementById('chef-status-url').textContent=currentLink;
    document.getElementById('chef-status-preview').hidden=true;
    document.getElementById('chef-status-share').disabled=true;
    document.getElementById('chef-status-download').disabled=true;
    modal.classList.add('open');message('Creating your photo card…');
    try{
      const {blob,preview,drewPhoto}=await renderCard(recipe,currentLink);
      if(!modal.classList.contains('open')||currentRecipe!==recipe)return;
      currentBlob=blob;currentFile=new File([blob],'Chef-Amit-Recipe-Status.png',{type:'image/png'});
      const img=document.getElementById('chef-status-preview');img.src=preview;img.hidden=false;
      document.getElementById('chef-status-share').disabled=false;
      document.getElementById('chef-status-download').disabled=false;
      message(drewPhoto?'Photo card ready. Choose WhatsApp → My Status.':'Card ready, but photo could not be embedded. Try another image or check photo permissions.');
    }catch(e){message('Could not prepare status photo: '+e.message)}
  }
  window.ChefStatusShare={open,recipeLink};
})();
