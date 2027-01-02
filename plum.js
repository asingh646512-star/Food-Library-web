(()=>{
let list=[],id,mode='Dish',step=0,root,grid;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const btn=(action,label,extra='')=>'<button type="button" data-do="'+action+'" '+extra+'>'+label+'</button>';
const icon=name=>'<i data-plum-icon="'+name+'"></i>';
function visible(){
 const ids=new Set([...grid.querySelectorAll('[data-recipe-card]')].filter(x=>x.style.display!=='none').map(x=>x.dataset.recipeCard));
 return list.filter(x=>ids.has(String(x.id)));
}
function card(){return [...grid.querySelectorAll('[data-recipe-card]')].find(x=>x.dataset.recipeCard===String(id))}
const foods=[
'paneer|panir|पनीर','butter|makkhan|मक्खन','tomato|tamatar|टमाटर','onion|pyaz|pyaaz|प्याज|प्याज़','cashew|kaju|काजू','ginger garlic|garlic ginger|अदरक लहसुन',
'cream|malai|curd|yoghurt|yogurt|dahi|क्रीम|दही|मलाई','toast|bread|sourdough|ब्रेड','avocado|एवोकाडो','egg|anda|अंडा|अंडे','lemon|nimbu|नींबू|निम्बू','chilli flakes|chili flakes|red pepper flakes',
'rice|chawal|चावल','vegetables|veggies|सब्जियां|सब्जियाँ','fried onion|birista|तला प्याज','ghee|घी','masala|spice mix|मसाला','chicken|murgh|चिकन|मुर्गा',
'capsicum|bell pepper|shimla mirch|शिमला मिर्च','carrot|gajar|गाजर','mushroom|मशरूम','potato|aloo|आलू','noodle|chow mein|नूडल्स','garlic|lahsun|लहसुन',
'coriander|cilantro|dhania|dhaniya|धनिया','green chilli|green chili|hari mirch|हरी मिर्च','fish|salmon|मछली','shrimp|prawn|झींगा','broccoli|ब्रोकली','cucumber|kheera|खीरा',
'chocolate|चॉकलेट','strawberry|strawberries|स्ट्रॉबेरी','mango|aam|आम','corn|sweetcorn|मक्का|भुट्टा','peas|matar|mutter|मटर','spinach|palak|पालक',
'chilli|chili|chillies|chilies|mirch|मिर्च','ginger|adrak|अदरक','turmeric|haldi|हल्दी','cumin|jeera|जीरा','pepper|peppercorn|काली मिर्च','salt|namak|नमक',
'oil|tel|तेल','flour|atta|maida|मैदा|आटा','sugar|चीनी','lentil|dal|daal|दाल','chickpea|chana|छोले|चना','kidney bean|rajma|राजमा',
'lamb|mutton|goat meat|meat|beef|मटन','fries|फ्राइज़','cabbage|पत्ता गोभी','spring onion|scallion|green onion|हरा प्याज','pasta|penne|macaroni|पास्ता','cheese|cheddar|चीज़',
'mint|pudina|पुदीना','basil|तुलसी','lime','banana|केला','coconut|नारियल','apple|सेब',
'soy sauce|soya sauce|सोया सॉस','milk|दूध','honey|शहद','almond|badam|बादाम','raisin|kishmish|किशमिश','saffron|kesar|केसर',
'cauliflower|gobhi|gobi|फूलगोभी|फूल गोभी','lettuce|लेट्यूस','eggplant|aubergine|brinjal|बैंगन','beetroot|beet|चुकंदर','green bean|french bean|beans|बीन्स','tofu|टोफू'];
const aliases=foods.flatMap((names,i)=>names.split('|').map(n=>[n,i])).sort((a,b)=>b[0].length-a[0].length);
function matchFood(line){
 const words=' '+String(line).toLowerCase().replace(/[^a-z\u0900-\u097f]+/g,' ').trim()+' ';
 if(/stock|broth|extract|essence|peanut butter|coconut milk|coconut oil|ginger powder|garlic powder|onion powder|rice flour|corn flour|cornflour|cornstarch|chilli powder|chili powder|cocoa powder|coriander powder|cumin powder|baking powder|baking soda|ice cream/.test(words))return;
 if(words.includes(' unsalted butter ')||words.includes(' salted butter '))return 1;
 if(words.includes(' potatoes '))return 21;
 if(words.includes(' tomatoes '))return 2;
 if(words.includes(' cottage cheese '))return 0;
 return aliases.find(([n])=>words.includes(' '+n+' ')||words.includes(' '+n+'s '))?.[1];
}
function stack(lines,r){
 const custom=new Map(String(r.ingredientPhotos||'').split('\n').map(x=>x.split('|').map(v=>v.trim())));
 const tiers=lines.map(label=>{
 const link=custom.get(String(label).trim());
 const k=matchFood(label);
 let art='';
 if(link&&/^https:\/\/[^\s]+$/i.test(link))art='<img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(link)+'" alt="" onerror="this.replaceWith(document.createTextNode(\'Photo unavailable\'))">';
 else if(k!=null){
 const i=k%36;
 const y=(k<36?[1.7,21.6,41.4,60.6,79.8,99.7]:[1.5,21.8,40.9,60.1,79.9,99.7])[Math.floor(i/6)];
 art='<i class="crop sheet'+(k<36?'A':'B')+'" style="background-position:'+((i%6)*20)+'% '+y+'%"></i>';
 }
 return '<div class="tier"><span>'+esc(label)+'</span><b aria-hidden="true">'+(art||'<small class="missing-photo">Photo not added</small>')+'</b></div>';
 }).join('');
 return tiers?'<div class="tower">'+tiers+'<div class="stand"></div></div>':'';
}
function render(){
 const rows=visible();
 root.hidden=!rows.length;
 if(!rows.length)return;
 let r=rows.find(x=>x.id===id);
 if(!r){r=rows[0];id=r.id;mode='Dish';step=0}
 const dish=mode==='Dish',special=!r.ingredientPhotos && /^(paneer tikka|पनीर टिक्का)$/i.test(r.title.trim());
 const steps=r.steps||[],ings=r.ingredients||[];
 step=Math.min(step,Math.max(0,steps.length-1));
 const title='<h2>'+esc(r.title)+'</h2>';
 const pos=rows.indexOf(r);
 const photo=(x,cl)=>(x.heroImage||x.image)?'<img decoding="async" class="'+cl+'" fetchpriority="'+(cl==='mainDish'?'high':'low')+'" src="'+esc(x.heroImage||x.image)+'" alt="'+esc(x.title)+'">':'<span class="'+cl+'">🍲</span>';
 const sides=rows.length>1?photo(rows[(pos+rows.length-1)%rows.length],'preview leftDish')+photo(rows[(pos+1)%rows.length],'preview rightDish'):'';
 const image=special?'<div class="art '+(dish?(rows.length===1?'plate solo':'plate'):'layers')+'" role="img" aria-label="'+(dish?'Paneer tikka':'Paneer, bell pepper and red onion')+'"></div>':dish?'<div class="showcase">'+sides+'<div class="stand"></div>'+photo(r,'mainDish')+'</div>':stack(ings,r);
 const tabs='<div class="switch">'+['Dish','Ingredients'].map(m=>btn(m,m,'aria-pressed="'+(mode===m)+'"')).join('')+'</div>';
 const actions=[['share','share-2','Share'],['like','heart',r.likedByMe?'Liked':'Like'],['comment','message-circle','Comment'],['edit','pencil','Edit'],['del','trash-2','Delete']].filter(([a])=>card()?.querySelector('.btn-'+a));
 const bar='<div class="acts">'+actions.map(([a,i,t])=>btn(a,icon(i)+t)).join('')+'</div>';
 const cooking='<div class="panel" aria-live="polite"><small>STEP '+(step+1)+' / '+steps.length+'</small><p>'+esc(steps[step])+'</p><div>'+btn('back',step?'Previous':'Ingredients')+btn('next',step+1===steps.length?'Finish':'Next →','class="peach"')+'</div></div>';
 const stage='<div class="stage">'+image+(rows.length>1?btn('prevDish','‹','aria-label="Previous recipe"')+btn('nextDish','›','aria-label="Next recipe"'):'')+'</div>';
 root.innerHTML=tabs+(dish?'<div class="pick">✦ Chef’s Pick</div>'+stage+btn('view',title,'class="title"')+'<div class="info">'+esc(r.dietType)+' · '+esc(r.time)+' min'+(r.kcal?' · '+esc(r.kcal)+' kcal':'')+' · '+esc(r.servings)+' servings</div>'+bar:
 title+(mode==='Cook'?cooking:image+'<div class="controls">'+btn('fav',icon('bookmark'),'aria-label="Favorite" aria-pressed="'+!!r.favorite+'"')+btn(steps.length?'cook':'view',steps.length?'Start cooking →':'View recipe →','class="peach"')+btn('share',icon('share-2'),'aria-label="Share"')+'</div><ul>'+ings.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>'))+
 '<div class="latest"><strong>Latest recipes</strong>'+btn('all',grid.classList.contains('compact')?'View all ›':'Compact ‹')+'</div>';
 window.lucide?.createIcons({nameAttr:'data-plum-icon'});
}
window.plumUpdate=rows=>{
 list=rows;
 if(!root){
 root=document.getElementById('plum');grid=document.getElementById('recipe-grid');
 let pending=false; const redraw=()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;render()})}}; new MutationObserver(redraw).observe(grid,{childList:true});
 new MutationObserver(ms=>{if(ms.some(m=>m.target.hasAttribute('data-recipe-card')))redraw()}).observe(grid,{subtree:true,attributes:true,attributeFilter:['style']});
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
