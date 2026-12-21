const variants=[
['Brushed Brass','BB',495,'2–3 weeks','#996124,#f4d897,#b78543'],
['Matte Black','MB',455,'1–2 weeks','#161616,#454545,#171717'],
['Chrome','CH',365,'3–5 business days','#8e9599,#fff,#9ca3a7,#eee'],
['Brushed Nickel','BN',475,'4–6 weeks','#92897a,#e3ded5,#aca595']
];
const el=id=>document.getElementById(id), modal=el('modal');
let current=0,saved=null;
try{saved=localStorage.getItem('demo-01')}catch{}
function pick(i){
 current=i;
 const [name,code,price,eta]=variants[i];
 el('photo').src='f'+i+'.webp';el('photo').alt=name+' bathroom faucet';
 el('finish').textContent=name;el('price').textContent='$'+price+'.00';
 el('sku').textContent='Model DEMO-01-'+code;
 el('eta').textContent='Estimated lead time · '+eta;
 [...el('swatches').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 el('saveText').textContent=saved===code?'Remove saved selection':saved?'Update saved selection':'Save selection';
 el('note').textContent=saved?'Saved on this device · '+variants.find(v=>v[1]===saved)?.[0]:'Saved selections stay on this device.';
}
variants.forEach(([name,code,p,t,color],i)=>{
 const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);
 b.style.background='linear-gradient(115deg,'+color+')';b.onclick=()=>pick(i);el('swatches').append(b)
});
pick(Math.max(0,variants.findIndex(v=>v[1]===saved)));
el('save').onclick=()=>{
 const code=variants[current][1];
 try{if(saved===code){localStorage.removeItem('demo-01');saved=null}else{localStorage.setItem('demo-01',code);saved=code}pick(current)}
 catch{el('note').textContent='Allow browser storage to save your selection.'}
};
function show(title,html){
 modal.setAttribute('aria-label',title);
 modal.innerHTML='<button class="close" aria-label="Close">×</button>'+html;
 modal.querySelector('button').onclick=()=>modal.close();modal.showModal()
}
el('zoom').onclick=()=>show('Product image','<img class="big" src="f'+current+'.webp" alt="'+variants[current][0]+' faucet">');
el('compare').onclick=()=>{
 show('Compare finishes','<h2>Compare finishes</h2><p>Sample prices in CAD, plus tax</p>'+variants.map(([name,code,p,t],i)=>'<button class="line"><img src="f'+i+'.webp" alt=""><span>'+name+'<br><span class="muted">'+t+'</span></span><b>$'+p+'.00</b></button>').join(''));
 modal.querySelectorAll('.line').forEach((b,i)=>b.onclick=()=>{pick(i);modal.close()})
};
el('qr').onclick=()=>{
 show('QR label','<h2>QR label</h2><p>Private test only. Scan with a phone signed in to the owner’s account.</p><div class="label"><div><small>The Ensuite</small><b>Single-hole bathroom faucet</b>DEMO-01<br><span class="muted">Scan for finishes & pricing</span></div><img src="label.svg" alt="Private demo QR code"></div><button class="cta" id="print">Print test label</button>');
 el('print').onclick=()=>window.print()
};
