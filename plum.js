(()=>{
let list=[],id,mode='Dish',step=0,root,grid;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const btn=(action,label,extra='')=>'<button type="button" data-do="'+action+'" '+extra+'>'+label+'</button>';
const icon=name=>'<i data-lucide="'+name+'"></i>';
function visible(){
 const ids=new Set([...grid.querySelectorAll('[data-recipe-card]')].filter(x=>x.style.display!=='none').map(x=>x.dataset.recipeCard));
 return list.filter(x=>ids.has(String(x.id)));
}
function card(){return [...grid.querySelectorAll('[data-recipe-card]')].find(x=>x.dataset.recipeCard===String(id))}
function render(){
 const rows=visible();
 root.hidden=!rows.length;
 if(!rows.length)return;
 let r=rows.find(x=>x.id===id);
 if(!r){r=rows[0];id=r.id;mode='Dish';step=0}
 const dish=mode==='Dish',special=/^(paneer tikka|पनीर टिक्का)$/i.test(r.title.trim());
 const steps=r.steps||[],ings=r.ingredients||[];
 step=Math.min(step,Math.max(0,steps.length-1));
 const title='<h2>'+esc(r.title)+'</h2>';
 const image=special?'<div class="art '+(dish?(rows.length===1?'plate solo':'plate'):'layers')+'" role="img" aria-label="'+(dish?'Paneer tikka':'Paneer, bell pepper and red onion')+'"></div>':r.image?'<img class="food" src="'+esc(r.image)+'" alt="'+esc(r.title)+'">':'<div class="bowl">🍲</div>';
 const tabs='<div class="switch">'+['Dish','Ingredients'].map(m=>btn(m,m,'aria-pressed="'+(mode===m)+'"')).join('')+'</div>';
 const actions=[['share','share-2','Share'],['like','heart',r.likedByMe?'Liked':'Like'],['comment','message-circle','Comment'],['edit','pencil','Edit'],['del','trash-2','Delete']].filter(([a])=>card()?.querySelector('.btn-'+a));
 const bar='<div class="acts">'+actions.map(([a,i,t])=>btn(a,icon(i)+t)).join('')+'</div>';
 const cooking='<div class="panel" aria-live="polite"><small>STEP '+(step+1)+' / '+steps.length+'</small><p>'+esc(steps[step])+'</p><div>'+btn('back',step?'Previous':'Ingredients')+btn('next',step+1===steps.length?'Finish':'Next →','class="peach"')+'</div></div>';
 const stage='<div class="stage">'+image+(rows.length>1?btn('prevDish','‹','aria-label="Previous recipe"')+btn('nextDish','›','aria-label="Next recipe"'):'')+'</div>';
 root.innerHTML=tabs+(dish?'<div class="pick">✦ Chef’s Pick</div>'+stage+btn('view',title,'class="title"')+'<div class="info">'+esc(r.dietType)+' · '+esc(r.time)+' min'+(r.kcal?' · '+esc(r.kcal)+' kcal':'')+' · '+esc(r.servings)+' servings</div>'+bar:
 title+(mode==='Cook'?cooking:(special?image:'')+'<div class="controls">'+btn('fav',icon('bookmark'),'aria-label="Favorite" aria-pressed="'+!!r.favorite+'"')+btn(steps.length?'cook':'view',steps.length?'Start cooking →':'View recipe →','class="peach"')+btn('share',icon('share-2'),'aria-label="Share"')+'</div><ul>'+ings.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>'))+
 '<div class="latest"><strong>Latest recipes</strong>'+btn('all',grid.classList.contains('compact')?'View all ›':'Compact ‹')+'</div>';
 window.lucide?.createIcons();
}
window.plumUpdate=rows=>{
 list=rows;
 if(!root){
 root=document.getElementById('plum');grid=document.getElementById('recipe-grid');
 new MutationObserver(render).observe(grid,{childList:true});
 new MutationObserver(ms=>{if(ms.some(m=>m.target.hasAttribute('data-recipe-card')))render()}).observe(grid,{subtree:true,attributes:true,attributeFilter:['style']});
 let start;
 root.ontouchstart=e=>{start=e.target.closest('.stage')?e.touches[0]:null};
 root.ontouchend=e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.clientX;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(t.clientY-start.clientY))root.querySelector('[data-do="'+(dx>0?'prevDish':'nextDish')+'"]')?.click();start=null};
 root.onclick=e=>{
 const a=e.target.closest('[data-do]')?.dataset.do;if(!a)return;
 const rows=visible(),i=rows.findIndex(x=>x.id===id);
 if(a==='all'){grid.classList.toggle('compact');render();root.querySelector('.latest').scrollIntoView();return}
 if(a==='Dish'||a==='Ingredients'){mode=a;step=0}
 else if(a.endsWith('Dish')){id=rows[(i+(a==='nextDish'?1:-1)+rows.length)%rows.length].id;step=0}
 else if(a==='cook'){mode='Cook';step=0}
 else if(a==='back'){if(step)step--;else mode='Ingredients'}
 else if(a==='next'){if(++step>=rows[i].steps.length){mode='Dish';step=0}}
 else {card()?.querySelector(a==='view'?'.chef-card-actions .btn-view':'.btn-'+a)?.click();return}
 render();if(root.getBoundingClientRect().top<0)root.scrollIntoView();
 };
 }
};
})();
