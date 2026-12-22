const by=id=>document.getElementById(id),uid=()=>crypto.randomUUID(),key='ensuite.labels.v1',esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=x=>x===''?'':Number(x).toLocaleString('en-CA',{style:'currency',currency:'CAD'});
const initial={sections:[{id:'bath',name:'Bathroom faucets'},{id:'kitchen',name:'Kitchen sinks'},{id:'shower',name:'Shower systems'}],items:[{id:'01',section:'bath',brand:'Demo',name:'Single-hole bathroom faucet',model:'DEMO-01',spec:'',guide:'',video:'',variants:['Brushed Brass','Matte Black','Chrome','Brushed Nickel'].map((finish,i)=>({finish,sku:'DEMO-01-'+['BB','MB','CH','BN'][i],price:['495','455','365','475'][i],eta:['2–3 weeks','1–2 weeks','3–5 business days','4–6 weeks'][i],image:'f'+i+'.webp'}))}],url:'',size:'90',price:false};
let db=JSON.parse(localStorage.getItem(key)||'null')||structuredClone(initial),filter='',selected=db.items[0]?.id,checked=new Set(),shown=[];
const modal=by('modal'),item=id=>db.items.find(p=>p.id===id),sec=id=>db.sections.find(s=>s.id===id);
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{alert('Storage unavailable. Export a backup before leaving.')}render()}
function popup(title,body,cb){
 modal.innerHTML='<form><div class="row"><h2>'+esc(title)+'</h2><button type="button" aria-label="Close" onclick="modal.close()">✕</button></div>'+body+'</form>';
 modal.querySelector('form').onsubmit=e=>{e.preventDefault();if(cb&&cb(new FormData(e.target))!==false)modal.close()};modal.showModal()
}
function field(n,l,v='',req=false,len=80,t='text'){return '<label>'+l+'<input name="'+n+'" value="'+esc(v)+'" maxlength="'+len+'" type="'+t+'" '+(req?'required pattern=".*\\S.*" ':'')+(t==='url'?'pattern="https://.+" placeholder="https://"':'')+'></label>'}
function sectionForm(id){
 const s=sec(id);popup(s?'Edit section':'New section',field('title','Section name',s?.name,true,48)+'<div class="controls">'+(s?'<button type="button" class="danger" onclick="removeSection()">Delete section</button>':'')+'<button class="dark end">Save section</button></div>',f=>{
 const name=f.get('title').trim();if(db.sections.some(v=>v.id!==id&&v.name.toLowerCase()===name.toLowerCase())){alert('That section already exists.');return false}
 if(s)s.name=name;else{filter=uid();db.sections.push({name,id:filter});by('search').value=''}save()});
 window.removeSection=()=>{if(db.items.some(p=>p.section===id))return alert('Move or delete the labels in this section first.');if(confirm('Delete this empty section?')){db.sections=db.sections.filter(v=>v.id!==id);filter='';modal.close();save()}}
}
function variant(v={}){
 return '<div class="variant"><div class="row"><b>Finish</b><button type="button" class="plain danger" onclick="if(document.querySelectorAll(\'.variant\').length>1)this.closest(\'.variant\').remove();else alert(\'Keep at least one finish.\')">Remove</button></div><div class="grid">'+field('finish','Finish name',v.finish,true,32)+field('sku','Finish SKU',v.sku,false,42)+'<label>Price (CAD)<input type="number" name="price" min="0" max="9999999" step=".01" value="'+esc(v.price)+'"></label>'+field('eta','Availability / ETA',v.eta)+'</div>'+field('image','Photo URL',v.image?.startsWith('https:')?v.image:'',false,2000,'url')+'<input type="hidden" name="sample" value="'+(/^f[0-3]\.webp$/.test(v.image)?v.image:'')+'"></div>'
}
function edit(id,section){
 if(!db.sections.length)return sectionForm();
 const p=item(id)||{},s=p.section||section||filter;
 popup(id?'Edit label':'New label','<label>Section<select name="section">'+db.sections.map(v=>'<option value="'+v.id+'" '+(v.id===s?'selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select></label><div class="grid">'+field('brand','Brand',p.brand,true,30)+field('model','Display model',p.model,true,35)+'</div>'+field('name','Product name',p.name,true,60)+'<div id="variants">'+(p.variants||[{}]).map(variant).join('')+'</div><button type="button" onclick="by(\'variants\').insertAdjacentHTML(\'beforeend\',variant())">＋ Add finish</button><details><summary>Documents & video</summary>'+['spec','guide','video'].map((k,i)=>field(k,['Specification sheet','Installation guide','Video'][i]+' URL',p[k],false,2000,'url')).join('')+'</details><div class="controls">'+(id?'<button type="button" class="danger" onclick="removeLabel()">Delete label</button>':'')+'<button class="dark end">Save label</button></div>',f=>{
 const obj=(keys,i=0)=>Object.fromEntries(keys.split(' ').map(k=>[k,f.getAll(k)[i].trim()]));
 const next={id:id||uid(),...obj('section brand model name spec guide video'),variants:f.getAll('finish').map((_,i)=>{const v=obj('finish sku price eta image',i);v.image||=f.getAll('sample')[i];return v})};
 if(db.items.some(v=>v.section===next.section&&v.id!==id&&v.model.toLowerCase()===next.model.toLowerCase()&&v.brand.toLowerCase()===next.brand.toLowerCase())){alert('This brand and model already exist in the section.');return false}
 if(id)Object.assign(p,next);else db.items.push(next);selected=next.id;if(filter)filter=next.section;by('search').value='';save()
 });
 window.removeLabel=()=>{if(confirm('Delete this label and all its finishes?')){db.items=db.items.filter(v=>v.id!==id);checked.delete(id);modal.close();save()}}
}
function choose(id){filter=id;by('search').value='';checked.clear();render()}
function render(){
 by('nav').innerHTML=[{name:'All labels',id:''},...db.sections].map(s=>`<button class="${filter===s.id?'active':''}" onclick="choose('${s.id}')">${esc(s.name)} <b>${db.items.filter(p=>!s.id||p.section===s.id).length}</b></button>`).join('');
 const q=by('search').value.toLowerCase().trim();
 shown=db.items.filter(p=>(!filter||p.section===filter)&&[p.name,p.model,p.brand,...p.variants.flatMap(v=>[v.sku,v.finish])].join(' ').toLowerCase().includes(q));
 if(!shown.some(p=>p.id===selected))selected=shown[0]?.id;
 by('list').innerHTML=db.sections.filter(s=>!filter||s.id===filter).map(s=>{
 let rows=shown.filter(p=>p.section===s.id);
 if(!rows.length&&q)return '';
 return `<div class="group"><div class="row"><b>${esc(s.name)} · ${rows.length}</b><div style="display:flex"><button class="plain" onclick="sectionForm('${s.id}')">Edit</button><button class="plain" onclick="edit(null,'${s.id}')">＋ Label</button></div></div>`+
 (rows.map(p=>`<div class="item ${selected===p.id?'on':''}"><input type="checkbox" aria-label="Select ${esc(p.model)} for printing" ${checked.has(p.id)?'checked':''} onchange="this.checked?checked.add('${p.id}'):checked.delete('${p.id}');printCount()"><button class="pick" onclick="selected='${p.id}';render()">${p.variants[0].image?'<img alt="" src="'+esc(p.variants[0].image)+'">':'<span class="tile">'+esc(p.brand[0])+'</span>'}<span><small>${esc(p.brand.toUpperCase())}</small><b>${esc(p.name)}</b><span class="dim">${esc(p.model)} · ${p.variants.length} finish${p.variants.length>1?'es':''}</span></span></button><button class="plain" onclick="edit('${p.id}')">Edit</button></div>`).join('')||'<div class="empty dim">No labels yet</div>')+'</div>'
 }).join('')||'<p>No labels found.</p>';
 const p=item(selected);
 by('preview').innerHTML=p?card(p)+'<div class="controls"><button class="dark" onclick="customer()">Customer view ↗</button><button onclick="printSet(true)">Print one</button></div>':'<p>Select or create a label to preview it.</p>';
 by('size').value=db.size;by('url').value=db.url;by('price').checked=db.price;
 by('hint').textContent=db.url?'QR destination: '+db.url+' · Re-export after edits.':'Test QR only. Local changes are visible in this browser only. Set a catalogue URL before printing for customers.';
 printCount()
}
function printCount(){const n=checked.size||shown.length;by('print').disabled=!n;by('print').textContent='Print '+(checked.size?'selected':'labels')+' ('+n+')'}
function qr(id){
 const link=(db.url||location.href.split(/[?#]/)[0])+'#product='+id;
 const q=new QR(0,0);q.addData(link);q.make();let n=q.getModuleCount(),path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))path+='M'+x+' '+y+'h1v1h-1z';
 return '<svg viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><path d="'+path+'"/></svg>'
}
function card(p){
 const v=p.variants[0];return `<div class="wrap"><div class="card" style="aspect-ratio:${db.size==='90'?1.8:2}"><div class="${p.brand.length+p.name.length+p.model.length+(db.price?v.finish.length+15:0)>107?"extra":p.name.length>35||p.model.length>20||db.price?"long":""}"><strong>The Ensuite</strong>${esc(p.brand)}<b>${esc(p.name)}</b>${esc(p.model)}${db.price&&v.price!==''?'<b>'+esc(v.finish)+' · '+money(v.price)+'</b>':''}<em>${db.url?'Scan for product details':'TEST · Local preview'}</em></div>${qr(p.id)}</div></div>`
}
function printSet(one=false){
 const rows=one?[item(selected)]:(checked.size?db.items.filter(p=>checked.has(p.id)):shown);
 if(!rows.length)return;
 if(!db.url&&!confirm('Test only. This QR is not connected to a public catalogue. Print anyway?'))return;
 by('paper').innerHTML=rows.map(card).join('');
 for(const w of by('paper').children){w.style.width=db.size+'mm';w.style.height=(db.size==='90'?50:50.8)+'mm'}
 window.print()
}
by('size').onchange=e=>{db.size=e.target.value;save()};by('price').onchange=e=>{db.price=e.target.checked;save()};by('search').oninput=()=>{checked.clear();render()};
function setURL(){let u=by('url').value.trim();if(u&&!validURL(u))return alert('Use an HTTPS URL without a fragment (max. 160 characters).');db.url=u;save()}
function validURL(u){try{return /^https:\/\/[^#\s]{1,152}$/.test(u)&&new URL(u).href===u}catch{return false}}
function download(name,data,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function backup(){download('Ensuite-labels.json',JSON.stringify(db,null,2),'application/json')}
function validDB(b){
 const ok=x=>typeof x==='string',url=x=>ok(x)&&(!x||/^https:\/\//.test(x)),ids=a=>Array.isArray(a)&&a.every(x=>ok(x.id)&&/^[a-z0-9-]+$/i.test(x.id))&&new Set(a.map(x=>x.id)).size===a.length;
 return ids(b.sections)&&ids(b.items)&&['90','101.6'].includes(b.size)&&typeof b.price==='boolean'&&(b.url===''||validURL(b.url))&&b.sections.every(s=>ok(s.name))&&b.items.every(p=>b.sections.some(s=>s.id===p.section)&&[p.name,p.brand,p.model].every(ok)&&[p.spec,p.guide,p.video].every(url)&&Array.isArray(p.variants)&&p.variants.length&&p.variants.every(v=>[v.finish,v.sku,v.price,v.eta].every(ok)&&(url(v.image)||/^f[0-3]\.webp$/.test(v.image))))
}
by('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 try{const b=JSON.parse(await f.text());if(!validDB(b))throw Error();if(confirm('Replace all current labels and sections with this backup?')){db=b;choose('');save()}}catch{alert('Invalid backup. Choose a Label Manager JSON file.')}
};
function viewer(products,first){
 function show(){
 const p=products.find(x=>x.id===(first||location.hash.slice(9)));
 document.body.replaceChildren();
 function add(tag,txt,parent=document.body){const el=document.createElement(tag);el.textContent=txt;parent.append(el);return el}
 add('header','The Ensuite  ·  Victoria');
 if(!p){add('p','Scan a current showroom label to view the product.');return}
 const image=add('img','');image.onerror=()=>image.hidden=true;
 add('small',p.brand.toUpperCase());add('h1',p.name);
 const sku=add('p',''),price=add('h2',''),finish=add('strong',''),buttons=add('div',''),eta=add('p','');
 function pick(i){const v=p.variants[i];image.hidden=!v.image;if(v.image)image.src=v.image;image.alt=v.finish;sku.textContent='Model '+(v.sku||p.model);price.textContent=v.price===''?'Ask for pricing':'$'+Number(v.price).toFixed(2)+' CAD plus tax';finish.textContent='Finish · '+v.finish;eta.textContent=v.eta?'Availability · '+v.eta:'';Array.from(buttons.children).forEach((b,j)=>b.classList.toggle('active',j===i))}
 p.variants.forEach((v,i)=>{add('button',v.finish,buttons).onclick=()=>pick(i)});pick(0);
 for(const [k,title] of [['spec','Specification sheet'],['guide','Installation guide'],['video','Product video']])if(p[k]){const a=add('a',title+' ↗');a.href=p[k];a.target='_blank';a.rel='noopener noreferrer'}
 if(p.id==='01')add('p','Sample product · Illustrative data')
 }
 show();window.onhashchange=show
}
function page(products,id=''){
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Ensuite | Victoria</title><style>body{max-width:560px;margin:auto;padding:18px;color:#151515;font:15px Arial;background:#fcfbf8}header{font:24px Georgia;border-bottom:1px solid #ddd;padding-bottom:16px;margin-bottom:20px}img{width:100%;max-height:45vh;object-fit:contain;margin-bottom:18px}small{color:#866125;letter-spacing:2px}h1,h2{font:32px Georgia;margin:10px 0}h2{font-size:23px;margin-bottom:20px}p{color:#595959}div{margin:10px 0}button,a{color:inherit;cursor:pointer;padding:11px;background:white;border:1px solid #ddd;border-radius:6px;margin:3px}a{display:block}.active{color:white;background:#151515}</style><body><script>('+viewer.toString()+')('+JSON.stringify(products).replace(/</g,'\\u003c')+','+JSON.stringify(id)+')</script></body></html>'
}
function customer(){popup('Customer view','<iframe title="Customer preview"></iframe>');modal.querySelector('iframe').srcdoc=page([item(selected)],selected)}
async function publishFile(){
 if(!db.items.length)return alert('Create a label first.');
 const products=db.items.map(({id,brand,name,model,spec,guide,video,variants})=>({id,brand,name,model,spec,guide,video,variants:variants.map(({finish,sku,price,eta,image})=>({finish,sku,price,eta,image}))}));
 try{for(const p of products)for(const v of p.variants)if(/^f[0-3]\.webp$/.test(v.image)){
 const r=await fetch(v.image);if(!r.ok)throw Error();const blob=await r.blob();v.image=await new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)})
 }
 download('catalogue.html',page(products),'text/html')
 }catch{alert('Open the hosted editor to export sample photos, or replace the demo label first.')}
}
function start(){
 if(location.hash.startsWith('#product=')||new URLSearchParams(location.search).get('product')==='01'){
 const id=location.hash.slice(9)||'01';document.open();document.write(page(db.items,id.replace(/[^a-z0-9-]/gi,'')));document.close();return
 }
 render()
}
start()
