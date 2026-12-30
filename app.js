// Para editar: TYPES = tipos de página, HINT = textos de exemplo, TWISTS = plot twists
const $=s=>document.querySelector(s);
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const TYPES={cap:["capítulo","c0"],chat:["chat AU","c1"],post:["thread AU","c4"],ficha:["personagem","c2"],ideia:["ideia","c3"]};
const HINT={cap:"Era uma vez um surto…",chat:"Uma fala por linha. Use \"eu:\" para o balão da direita.\n\nBia: amiga, você viu??\neu: vi e não tô bem",post:"Um post por linha.\n\n@bia: não acredito que ela fez isso\n@lu: eu acredito",ficha:"Nome:\nIdade:\nSigno:\nAesthetic:\nMedo secreto:\nMúsica tema:",ideia:"joga a ideia aqui antes que fuja"};
const TWISTS=["A carta chega, mas com um ano de atraso.","As duas precisam fingir namoro por uma semana.","Alguém manda o print para a pessoa errada.","A rival é a única que sabe a verdade.","Um apagão prende as protagonistas juntas.","A melhor amiga guardava o mesmo segredo.","O narrador mentiu sobre aquela noite.","Elas já se conheciam na infância e só uma lembra."];
const items=new Map();let store=null,ready=false,proj=null,page=null,timers={},pend={},chain=Promise.resolve(),downloads=null;
const say=t=>$("#status").textContent=t;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const all=k=>[...items.values()].filter(x=>x.kind===k&&!x.del).sort((a,b)=>(a.ord??a.at)-(b.ord??b.at));
const words=t=>(t||"").trim().split(/\s+/).filter(Boolean).length;
function persist(id){clearTimeout(timers[id]);say("salvando…");timers[id]=setTimeout(()=>flush(id),700)}
function flush(id){clearTimeout(timers[id]);delete timers[id];const d=items.get(id);pend[id]=(pend[id]||0)+1;chain=chain.then(()=>d?store.set(id,{...d}):store.del(id)).then(()=>say(store.label),()=>say("não salvou! copie seu texto e tente de novo")).finally(()=>pend[id]--)}
addEventListener("visibilitychange",()=>Object.keys(timers).forEach(flush));
function add(o){const id=uid();items.set(id,{at:Date.now(),title:"",body:"",...o});persist(id);return id}
function shelf(){const s=$("#shelf");s.replaceChildren();
 all("proj").forEach((p,i)=>s.append(el("button",{className:"c"+i%5+(p.id===proj?" on":""),textContent:p.title||"sem nome",onclick:()=>{proj=p.id;page=null;draw()}})));
 s.append(el("button",{textContent:"+ nova história",disabled:!ready,onclick:()=>{proj=add({kind:"proj",title:"nova história"});page=null;draw();$("#pname")?.select()}}))}
function side(){const s=$("#side");s.replaceChildren();const p=items.get(proj);
 if(!p){s.append(el("b",{textContent:ready?"Sua estante está vazia":"Carregando…"}),el("div",{className:"muted",textContent:"Toque em “+ nova história” para começar um livro ou uma AU."}));return}
 const name=el("input",{id:"pname",value:p.title,ariaLabel:"Nome da história",oninput:e=>{p.title=e.target.value;persist(p.id);shelf()}});
 const mine=all("page").filter(x=>x.proj===proj);const total=mine.filter(x=>x.type!=="ficha"&&x.type!=="ideia").reduce((n,x)=>n+words(x.body),0);
 const goal=p.goal||5000;
 const fill=el("i");fill.style.width=Math.min(100,total/goal*100)+"%";
 const g=el("input",{type:"number",min:100,step:500,value:goal,ariaLabel:"Meta de palavras",onchange:e=>{p.goal=Math.max(100,+e.target.value||5000);persist(p.id);side()}});g.style.width="100px";
 s.append(name,el("div",{className:"bar"},fill),el("div",{className:"row muted"},total+" palavras de",g));
 const news=el("div",{className:"row"});
 for(const[k,[label,c]]of Object.entries(TYPES))news.append(el("button",{className:c,textContent:"+ "+label,onclick:()=>{page=add({kind:"page",type:k,proj});draw();$("#title")?.focus()}}));
 s.append(news);
 mine.forEach(x=>s.append(el("button",{className:"item"+(x.id===page?" on":""),onclick:()=>{page=x.id;draw()}},el("span",{className:"tag "+TYPES[x.type][1],textContent:TYPES[x.type][0]}),el("b",{textContent:x.title||"sem título"}))));
 const tw=el("div",{className:"muted"});
 s.append(el("button",{textContent:"sortear plot twist",onclick:()=>tw.textContent=TWISTS[Math.random()*TWISTS.length|0]}),tw,
  el("button",{textContent:downloads?"baixar história (.txt)":"copiar história inteira",onclick:()=>exportAll(p,mine)}),
  ...(downloads?[el("button",{textContent:"baixar formatada (.html)",onclick:()=>exportHtml(p,mine)})]:[]),danger("apagar história",()=>{p.del=Date.now();persist(p.id);proj=page=null;draw()}))}
function danger(label,fn){let armed=false;const b=el("button",{textContent:label,onclick:()=>{if(armed)return fn();armed=true;b.textContent="toque de novo pra apagar";setTimeout(()=>{armed=false;b.textContent=label},3000)}});return b}
async function exportAll(p,mine){const text=p.title+"\n\n"+mine.map(x=>"## "+(x.title||"sem título")+" ("+TYPES[x.type][0]+")\n\n"+x.body).join("\n\n\n");
 try{if(downloads)await downloads.save({filename:(p.title||"historia").replace(/[^\p{L}\p{N} _-]/gu,"")+".txt",data:text});else{await navigator.clipboard.writeText(text);say("história copiada")}}catch{say("não consegui exportar aqui")}}
let hue=n=>[...n.toLowerCase()].reduce((a,c)=>a+c.charCodeAt(0),0)%5;
function parse(l){let time="";const t=l.match(/^\s*\[(\d{1,2}:\d{2})\]\s*/);if(t){time=t[1];l=l.slice(t[0].length)}
 const m=l.match(/^\s*(@?[^:]{1,30}):\s*(.*)$/);return{time,who:m?m[1].trim():"",msg:m?m[2]:l}}
const size=l=>{const m=l.match(/^(#|##|-#) (.*)$/);return m?[{"#":"h1","##":"h2","-#":"sm"}[m[1]],m[2]]:["tx",l]};
const stamp=t=>t?[el("span",{className:"time",textContent:t})]:[];
function preview(x){const v=$("#preview");if(!v)return;v.replaceChildren();
 if(x.type!=="chat"&&x.type!=="post"){if(/^(#|##|-#) /m.test(x.body))v.append(el("div",{className:"muted",textContent:"como vai ficar:"}),el("div",{},...x.body.split("\n").map(l=>{const[c,t]=size(l);return el("div",{className:c==="tx"?"tx":c+" tx-line",textContent:t})})));return}
 x.body.split("\n").filter(l=>l.trim()).forEach(l=>{const{time,who,msg}=parse(l);
  if(x.type==="chat"){const me=who.toLowerCase()==="eu";v.append(el("div",{className:"bubble"+(me?" me":who?" c"+hue(who):"")},...(who&&!me?[el("small",{textContent:who})]:[]),msg,...stamp(time)))}
  else{const n=who.replace("@","")||"anon";v.append(el("div",{className:"post"},el("div",{className:"av c"+hue(n),textContent:n[0].toUpperCase()}),el("div",{},el("b",{textContent:"@"+n}),el("div",{textContent:msg}),...stamp(time))))}})}
function insert(text,lineStart){const b=$("#body"),v=b.value;let a=b.selectionStart,z=b.selectionEnd;
 if(lineStart){a=z=v.lastIndexOf("\n",a-1)+1;const old=v.slice(a).match(/^(#|##|-#) /);if(old)z=a+old[0].length}
 else if(a&&v[a-1]!=="\n"&&!/\[\d\d:\d\d\] $/.test(v.slice(0,a)))text="\n"+text;
 b.focus();b.setRangeText(text,a,z,"end");b.dispatchEvent(new Event("input"))}
function tools(x){const r=el("div",{className:"row tools"}),add1=(t,fn,c="")=>r.append(el("button",{textContent:t,className:c,onclick:fn}));
 if(x.type==="chat"||x.type==="post"){const at=x.type==="post"?"@":"";
  if(!at)add1("eu",()=>insert("eu: "),"c0");
  all("page").filter(p=>p.proj===x.proj&&p.type==="ficha"&&p.title.trim()).forEach(p=>{const n=p.title.trim().replace(/:/g,"");add1(at+n,()=>insert(at+n+": "),"c"+hue(n))});
  add1("+ horário",()=>{const b=$("#body"),v=b.value,a=v.lastIndexOf("\n",b.selectionStart-1)+1;const t="["+new Date().toTimeString().slice(0,5)+"] ";const c=b.selectionStart;b.focus();b.setRangeText(t,a,a);b.setSelectionRange(c+t.length,c+t.length);b.dispatchEvent(new Event("input"))});
 }else{add1("título",()=>insert("# ",true));add1("subtítulo",()=>insert("## ",true));add1("pequeno",()=>insert("-# ",true));add1("normal",()=>insert("",true))}
 const zoom=d=>{fs=Math.min(28,Math.max(13,fs+d));try{localStorage.setItem("surto-fs",fs)}catch{}$("#body").style.fontSize=fs+"px"};
 add1("A−",()=>zoom(-2));add1("A+",()=>zoom(2));return r}
let fs=17;try{fs=+localStorage.getItem("surto-fs")||17}catch{}
async function save(filename,data){try{await downloads.save({filename,data})}catch(e){if(e?.code!=="declined")say("não consegui baixar aqui. tente abrir no navegador")}}
const safe=t=>(t||"historia").replace(/[^\p{L}\p{N} _-]/gu,"")||"historia";
const esc=t=>t.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function exportHtml(p,mine){const col=["#d9c8ff","#ffc9e0","#c4f0dc","#fff0b0","#c8e4ff"];
 const page=x=>"<h2>"+esc(x.title||"sem título")+"</h2>"+x.body.split("\n").map(l=>{if(x.type==="chat"||x.type==="post"){if(!l.trim())return"";const{time,who,msg}=parse(l),me=who.toLowerCase()==="eu";
   return'<div class="b'+(me?" me":"")+'" style="background:'+(me?col[0]:col[hue(who)])+'">'+(who&&!me?"<b>"+esc(who)+"</b><br>":"")+esc(msg)+(time?"<small> "+time+"</small>":"")+"</div>"}
  const[c,t]=size(l);return'<p class="'+c+'">'+(esc(t)||"&nbsp;")+"</p>"}).join("");
 save(safe(p.title)+".html",'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(p.title)+'</title><style>body{max-width:640px;margin:auto;padding:24px;font:17px/1.7 Georgia,serif;color:#2e2447;background:#fff}p{margin:0;white-space:pre-wrap}.h1{font-size:30px;font-weight:bold}.h2{font-size:22px;font-weight:bold}.sm{font-size:12px}h2{margin-top:40px}.b{width:fit-content;max-width:80%;padding:8px 14px;border-radius:18px;margin:8px 0;font-family:sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.me{margin-left:auto}small{opacity:.6;font-size:11px}</style><h1>'+esc(p.title)+"</h1>"+mine.map(page).join(""))}
function exportPng(x){const col=["#d9c8ff","#ffc9e0","#c4f0dc","#fff0b0","#c8e4ff"],c=document.createElement("canvas"),g=c.getContext("2d"),W=1080,post=x.type==="post";
 const F=(n,b)=>(b?"bold ":"")+n+"px Nunito, sans-serif";
 const wrap=(t,max)=>{const out=[];let line="";g.font=F(36);for(const w of t.split(" ")){const tryL=line?line+" "+w:w;if(g.measureText(tryL).width<=max){line=tryL;continue}if(line)out.push(line);line="";for(const ch of w){if(g.measureText(line+ch).width>max){out.push(line);line=""}line+=ch}}out.push(line);return out};
 const rows=x.body.split("\n").filter(l=>l.trim()).map(l=>{const r=parse(l);r.me=!post&&r.who.toLowerCase()==="eu";r.lines=wrap(r.msg,post?840:700);r.name=post?"@"+(r.who.replace("@","")||"anon"):r.me?"":r.who;r.h=r.lines.length*48+(r.name?42:0)+(r.time?32:0)+44;return r});
 const H=rows.reduce((n,r)=>n+r.h+22,190);if(!rows.length)return say("escreva algo antes de baixar");if(H>12000)return say("conversa muito longa: divida em duas páginas");
 c.width=W;c.height=H;g.fillStyle="#fbf8ff";g.fillRect(0,0,W,H);g.textBaseline="top";let y=150;g.fillStyle=col[0];g.fillRect(0,0,W,110);g.fillStyle="#2e2447";g.font=F(40,true);g.fillText(x.title||"conversa",40,34,1000);
 for(const r of rows){g.font=F(36);let w=Math.max(...r.lines.map(t=>g.measureText(t).width));g.font=F(28,true);w=Math.max(w,g.measureText(r.name).width,r.time?110:0)+60;
  let left=post?160:r.me?W-40-w:40;
  g.fillStyle=post?"#ffffff":col[r.me?0:hue(r.who)];g.beginPath();g.roundRect(post?40:left,y,post?1000:w,r.h,34);g.fill();
  if(post){g.fillStyle=col[hue(r.who.replace("@",""))];g.beginPath();g.arc(105,y+60,36,0,7);g.fill()}else left+=30;
  let ty=y+22;g.fillStyle="#2e2447";if(r.name){g.font=F(28,true);g.fillText(r.name,left,ty);ty+=42}
  g.font=F(36);for(const t of r.lines){g.fillText(t,left,ty);ty+=48}
  if(r.time){g.fillStyle="#736891";g.font=F(24);g.fillText(r.time,left,ty+4)}
  y+=r.h+22}
 c.toBlob(b=>save(safe(x.title||"au")+".png",b),"image/png")}
function main(){const m=$("#main");m.replaceChildren();const y=items.get(page),x=y&&!y.del?y:null;$("#cols").classList.toggle("editing",!!x);
 if(!x){m.append(el("b",{textContent:"Nenhuma página aberta"}),el("div",{className:"muted",textContent:"Escolha ou crie uma página na história: capítulo, chat, thread, personagem ou ideia."}));return}
 const count=el("span",{className:"muted",textContent:words(x.body)+" palavras"});
 const title=el("input",{id:"title",value:x.title,placeholder:"título",ariaLabel:"Título",oninput:e=>{x.title=e.target.value;persist(x.id)},onchange:side});
 const body=el("textarea",{id:"body",value:x.body,placeholder:HINT[x.type],ariaLabel:"Texto",oninput:e=>{x.body=e.target.value;count.textContent=words(x.body)+" palavras";persist(x.id);preview(x)}});body.style.fontSize=fs+"px";
 m.append(el("div",{className:"row"},el("button",{className:"back",textContent:"← voltar",onclick:()=>{page=null;draw()}}),el("span",{className:"tag "+TYPES[x.type][1],textContent:TYPES[x.type][0]}),count),title,tools(x),body,el("div",{id:"preview"}),
 ...(downloads&&(x.type==="chat"||x.type==="post")?[el("button",{className:"c1",textContent:"baixar como imagem (.png)",onclick:()=>exportPng(x)})]:[]),
 el("div",{className:"row"},danger("apagar página",()=>{x.del=Date.now();persist(x.id);page=null;draw()})));preview(x)}
function draw(){if(!items.has(proj)||items.get(proj).del)proj=all("proj")[0]?.id||null;shelf();side();main()}
function local(){const K="surto-criativo";let note="salvo só neste aparelho";try{JSON.parse(localStorage.getItem(K)||"[]").forEach(x=>items.set(x.id,x))}catch{}
 const save=async()=>localStorage.setItem(K,JSON.stringify([...items].map(([id,d])=>({...d,id}))));
 store={label:note,set:save,del:save};ready=true;say(note);draw()}
async function start(){draw();
 const use=n=>window.claude?.use?window.claude.use(n):Promise.resolve(null);
 use("downloads").then(d=>{downloads=d||(window.claude?null:{save:async({filename,data})=>{const a=document.createElement("a");a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}});if(ready&&!document.activeElement?.matches("input,textarea")){side();main()}});
 const[db,user]=await Promise.all([use("db"),use("user")]);const me=db&&user?await user.id():null;
 if(!me)return local();
 const path="data/users/"+me;
 store={label:"salvo na nuvem",set:(id,d)=>{const{id:_,...rest}=d;return db.doc(path+"/"+id).set(rest)},del:id=>db.doc(path+"/"+id).delete()};
 const slow=setTimeout(()=>say("demorando pra carregar… confira a conexão"),10000);
 db.collection(path).onSnapshot(s=>{clearTimeout(slow);if(!ready&&!s.docs.length&&s.metadata?.fromCache)return;
  const before=JSON.stringify(items.get(page)||null),seen=new Set();
  s.docs.forEach(d=>{seen.add(d.id);if(timers[d.id]||pend[d.id])return;const n=d.data(),o=items.get(d.id);if(!o)return items.set(d.id,{...n});Object.keys(o).forEach(k=>{if(k!=="id"&&!(k in n))delete o[k]});Object.assign(o,n)});
  [...items.keys()].forEach(id=>{if(!seen.has(id)&&!timers[id]&&!pend[id])items.delete(id)});
  const first=!ready;ready=true;if(first){say(store.label);return draw()}
  if(!document.activeElement?.matches("input,textarea")){shelf();side();if(JSON.stringify(items.get(page)||null)!==before)main()}
 },()=>{clearTimeout(slow);say("não consegui abrir a nuvem. recarregue a página")})}
// ids ficam nos objetos criados localmente
const set0=items.set.bind(items);items.set=(k,v)=>{v.id=k;return set0(k,v)};
start();
