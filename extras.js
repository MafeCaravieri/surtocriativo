// recursos extras: lixeira, busca, backup, ritmo, foco, fichas, capas e climas
const COLORS=["lilás","rosa","menta","manteiga","céu"],MOODS={"":"clima padrão",romance:"romance",misterio:"mistério",fantasia:"fantasia"};
const day=(d=new Date())=>d.toLocaleDateString("sv");
const stat=()=>items.get("stat")||{kind:"stat",days:{},daily:300};
const alive=x=>x&&!x.del&&(x.kind!=="page"||(items.get(x.proj)&&!items.get(x.proj).del));
const btn=(t,fn,c="")=>el("button",{textContent:t,onclick:fn,className:c});
const pick=(label,opts,val,fn)=>{const s=el("select",{ariaLabel:label,onchange:()=>fn(s.value)},...Object.entries(opts).map(([v,t])=>el("option",{value:v,textContent:t})));s.value=val;return s};
const go=x=>{proj=x.kind==="proj"?x.id:x.proj;page=x.kind==="page"?x.id:null;draw()};
function modal(title,...kids){const d=el("dialog",{onclose:()=>d.remove()},el("b",{textContent:title}),...kids,btn("fechar",()=>d.close()));document.body.append(d);d.showModal();return d}
const baseHue=hue;
hue=n=>{const f=all("page").find(x=>x.type==="ficha"&&x.proj===proj&&x.title.trim().replace(/:/g,"").toLowerCase()===n.toLowerCase());return f&&f.color>=0&&f.color<5?+f.color:baseHue(n)};
const colorPick=(o,after)=>el("div",{className:"row"},...COLORS.map((n,i)=>el("button",{className:"dot c"+i+(+o.color===i?" on":""),ariaLabel:"cor "+n,onclick:()=>{o.color=i;persist(o.id);after()}})));
shelf=function(){const s=$("#shelf");s.replaceChildren();
 all("proj").forEach((p,i)=>s.append(el("button",{className:"book c"+(p.color??i%5)+(p.id===proj?" on":""),onclick:()=>go(p)},el("span",{textContent:p.emoji||"📖"}),el("b",{textContent:p.title||"sem nome"}))));
 s.append(el("button",{className:"book",textContent:"+ nova história",disabled:!ready,onclick:()=>{proj=add({kind:"proj",title:"nova história"});page=null;draw();$("#pname")?.select()}}))};
const baseSide=side;
side=function(){baseSide();const p=items.get(proj);document.body.dataset.mood=p?.mood||"";bar();if(!p)return;
 $("#side").append(el("b",{textContent:"Capa e clima"}),el("input",{value:p.emoji||"📖",maxLength:4,ariaLabel:"Emoji da capa",onchange:e=>{p.emoji=e.target.value;persist(p.id);shelf()}}),colorPick(p,()=>{shelf();side()}),pick("Clima",MOODS,p.mood||"",v=>{p.mood=v;persist(p.id);side()}))};
function bar(){const st=stat(),today=st.days[day()]||0;let n=0;const d=new Date();if(today<st.daily)d.setDate(d.getDate()-1);
 while((st.days[day(d)]||0)>=st.daily){n++;d.setDate(d.getDate()-1)}
 const t=`hoje: ${today}/${st.daily} palavras · ${n} ${n===1?"dia seguido":"dias seguidos"}`;
 if($("#pace"))return $("#pace").textContent=t;
 const q=el("input",{type:"search",placeholder:"buscar cena, nome…",ariaLabel:"Buscar",oninput:()=>{const v=q.value.trim().toLowerCase();out.replaceChildren(...(v?[...items.values()].filter(x=>alive(x)&&x.kind!=="stat"&&(x.title+" "+x.body).toLowerCase().includes(v)).slice(0,12).map(x=>btn(x.title||"sem título",()=>{q.value="";out.replaceChildren();go(x)})):[]))}}),out=el("div",{className:"row"});
 $("#bar").append(q,out,btn(t,()=>{if(!ready)return;const i=el("input",{type:"number",min:50,value:stat().daily,ariaLabel:"Meta diária",onchange:()=>{const s=stat();s.daily=Math.max(50,+i.value||300);items.set("stat",s);persist("stat");bar()}});modal("Meta diária de palavras",i)}),btn("lixeira",trash),btn("backup",backup),btn("+ ideia rápida",idea,"c3 fab"));$("#bar").children[2].id="pace"}
function trash(){if(!ready)return;const list=[...items.values()].filter(x=>x.del);
 const d=modal("Lixeira",...(list.length?list.map(x=>el("div",{className:"row"},el("span",{textContent:x.title||"sem título"}),btn("restaurar",()=>{delete x.del;persist(x.id);d.close();draw()}),danger("apagar de vez",()=>{[x,...[...items.values()].filter(y=>y.proj===x.id)].forEach(y=>{items.delete(y.id);flush(y.id)});d.close();trash()}))):[el("div",{textContent:"Nada por aqui."})]))}
function backup(){if(!ready)return;const f=el("input",{type:"file",accept:".json",ariaLabel:"Importar backup",onchange:async()=>{try{let n=0;for(const x of JSON.parse(await f.files[0].text())){if(!x?.id||!/^[\w-]+$/.test(x.id)||items.has(x.id))continue;if(!(x.kind==="proj"||x.kind==="stat"||(x.kind==="page"&&TYPES[x.type])))continue;items.set(x.id,{title:"",body:"",...x});persist(x.id);n++}draw();say(n+" itens importados")}catch{say("esse arquivo não é um backup válido")}}});
 modal("Backup",btn("baixar tudo",()=>downloads?save("surto-backup.json",JSON.stringify([...items.values()])):say("download indisponível aqui")),el("div",{textContent:"Importar (só adiciona o que falta):"}),f)}
function idea(){if(!ready)return;const t=el("textarea",{placeholder:HINT.ideia,ariaLabel:"Ideia"});
 const d=modal("Ideia rápida",t,btn("guardar",()=>{if(!t.value.trim())return;const p=items.get(proj)&&!items.get(proj).del?proj:add({kind:"proj",title:"ideias soltas"});add({kind:"page",type:"ideia",proj:p,title:t.value.trim().slice(0,40),body:t.value});proj=p;d.close();draw()},"c3"))}
function party(){say("meta alcançada!");if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;for(let i=0;i<60;i++){const c=el("i",{className:"confetti c"+i%5});c.style.left=Math.random()*100+"vw";c.style.animationDelay=Math.random()+"s";document.body.append(c);setTimeout(()=>c.remove(),3500)}}
const total=()=>all("page").filter(x=>x.proj===proj&&x.type!=="ficha"&&x.type!=="ideia").reduce((n,x)=>n+words(x.body),0);
const basePreview=preview;
preview=function(x){basePreview(x);if(x.type==="chat")$("#preview")?.prepend(el("div",{className:"chathead c0",textContent:x.title||"conversa"}))};
const baseMain=main;
main=function(){baseMain();const x=items.get(page),b=$("#body");if(!b){document.body.classList.remove("focus");return}
 let prev=words(x.body);
 b.addEventListener("input",()=>{const now=words(b.value),diff=now-prev;prev=now;if(!diff)return;const s=stat(),k=day(),was=s.days[k]||0;s.days[k]=Math.max(0,was+diff);items.set("stat",s);persist("stat");bar();
  const goal=items.get(x.proj)?.goal||5000,t=total(),story=x.type!=="ficha"&&x.type!=="ideia";if((was<s.daily&&s.days[k]>=s.daily)||(story&&t>=goal&&t-diff<goal))party()});
 const move=d=>{const l=all("page").filter(p=>p.proj===x.proj),i=l.indexOf(x),o=l[i+d];if(!o)return;[l[i],l[i+d]]=[o,x];l.forEach((p,j)=>{if(p.ord!==j){p.ord=j;persist(p.id)}});side()};
 const sheet=el("div",{className:"sheet",hidden:true}),chips=el("div",{className:"row"},...all("page").filter(p=>p.proj===x.proj&&p.type==="ficha"&&p!==x).map(p=>btn(p.title||"sem nome",()=>{sheet.hidden=!sheet.hidden&&sheet.dataset.id===p.id;sheet.dataset.id=p.id;sheet.textContent=p.body||"ficha vazia"},"c"+hue(p.title.trim()))));
 b.before(el("div",{className:"row"},btn("↑ subir",()=>move(-1)),btn("↓ descer",()=>move(1)),btn("modo foco",()=>document.body.classList.add("focus")),
  ...(x.type==="cap"?[pick("Status",{rascunho:"rascunho",revisando:"revisando",pronto:"pronto"},x.status||"rascunho",v=>{x.status=v;persist(x.id);side()})]:[])),chips,sheet,...(x.type==="ficha"?[colorPick(x,main)]:[]));
 b.after(btn("sair do foco",()=>document.body.classList.remove("focus"),"exit"))};
const listSide=side;
side=function(){listSide();const l=all("page").filter(x=>x.proj===proj);document.querySelectorAll("#side .item").forEach((e,i)=>{if(l[i]?.type==="cap")e.append(el("small",{textContent:l[i].status||"rascunho"}))})};
// -- vira travessão enquanto se digita
document.addEventListener("input",e=>{const t=e.target;if(e.data!=="-"||!t.matches("textarea,#title,#pname"))return;const c=t.selectionStart;if(t.value.slice(c-2,c)==="--")t.setRangeText("—",c-2,c,"end")},true);
addEventListener("keydown",e=>{if(e.key==="Escape")document.body.classList.remove("focus")});
draw();
// exportar como folha de caderno (.jpg)
async function notebook(title,list){
 if(!downloads)return say("download indisponível aqui");
 await Promise.all(['36px Lora','bold 36px Lora','800 60px "Bricolage Grotesque"'].map(f=>document.fonts.load(f))).catch(()=>{});
 const W=1080,H=1350,LH=56,X=150,MAX=W-X-70,g=document.createElement("canvas").getContext("2d");
 const font=b=>(b?"bold ":"")+"36px Lora, Georgia, serif",head='800 60px "Bricolage Grotesque", sans-serif';
 const wrap=(t,f,max)=>{g.font=f;const out=[];let line="";for(const w of t.split(" ")){const next=line?line+" "+w:w;if(g.measureText(next).width<=max){line=next;continue}if(line)out.push(line);line="";for(const ch of w){if(g.measureText(line+ch).width>max){out.push(line);line=""}line+=ch}}out.push(line);return out};
 const rows=[];list.forEach((x,i)=>{if(i)rows.push({t:""});
  if(x.title&&x.title!==title)wrap(x.title,font(true),MAX).forEach(t=>rows.push({t,b:true}));
  x.body.split("\n").forEach(l=>{let b=false,t=l;
   if(x.type==="chat"||x.type==="post"){if(!l.trim())return;const r=parse(l);t=(r.who?r.who+": ":"")+r.msg+(r.time?"  ("+r.time+")":"")}
   else{const[c,v]=size(l);t=v;b=c==="h1"||c==="h2"}
   wrap(t,font(b),MAX).forEach(t=>rows.push({t,b}))})});
 if(!rows.some(r=>r.t.trim()))return say("escreva algo antes de baixar");
 const titles=wrap(title||"sem título",head,MAX),top=90+titles.length*72+50,pages=[];
 for(let i=0;i<rows.length;){const first=!pages.length,n=Math.floor((H-(first?top:110)-60)/LH);pages.push(rows.slice(i,i+n));i+=n}
 const make=i=>{const c=Object.assign(document.createElement("canvas"),{width:W,height:H}),k=c.getContext("2d"),start=i?110:top;
  k.fillStyle="#fffdf7";k.fillRect(0,0,W,H);k.fillStyle="#c8d8f0";for(let y=start+LH;y<H-30;y+=LH)k.fillRect(0,y,W,2);
  k.fillStyle="#f2a0b8";k.fillRect(115,0,3,H);k.fillStyle="#e4d9f7";for(const y of[200,675,1150]){k.beginPath();k.arc(55,y,22,0,7);k.fill()}
  k.fillStyle="#2e2447";if(!i){k.font=head;titles.forEach((t,j)=>k.fillText(t,X,130+j*72))}
  pages[i].forEach((r,j)=>{k.font=font(r.b);k.fillText(r.t,X,start+LH*(j+1)-12)});
  k.font="24px sans-serif";k.fillStyle="#736891";k.fillText((i+1)+"/"+pages.length,W-90,H-20);
  c.toBlob(b=>save(safe(title)+(pages.length>1?"-"+(i+1):"")+".jpg",b),"image/jpeg",.92)};
 if(pages.length===1)return make(0);
 modal("Baixe cada folha",...pages.map((_,i)=>btn("folha "+(i+1),()=>make(i))))}
const jpgSide=side;
side=function(){jpgSide();const p=items.get(proj);if(p&&downloads)$("#side").append(btn("baixar história como caderno (.jpg)",()=>notebook(p.title,all("page").filter(x=>x.proj===p.id&&x.type!=="ficha"&&x.type!=="ideia")),"c4"))};
const jpgMain=main;
main=function(){jpgMain();const x=items.get(page);if($("#body")&&downloads)$("#main").append(btn("baixar esta página como caderno (.jpg)",()=>notebook(x.title,[x]),"c4"))};
draw();
