(function () {
'use strict';
const projects=[["wallet","2019–present","RecargaPay","Digital financial products","Produtos financeiros digitais","Product evolution across payments, financial services and digital experiences in a regulated ecosystem.","Evolução de produtos em pagamentos, serviços financeiros e experiências digitais em um ecossistema regulado.","Product · Fintech · Data","Product · Fintech · Dados",["front","kiprev","transport"]],["transport","2019–2022","RecargaPay","Transport & digital journeys","Transporte e jornadas digitais","Development of transport product journeys, connecting customer experience, integrations and multichannel solutions.","Desenvolvimento de jornadas de transporte, conectando experiência do cliente, integrações e soluções multicanal.","Mobility · UX · Integration","Mobilidade · UX · Integração",["mobility","wallet","design"]],["women","2024–present","Women Leaders in Fintech","Women in fintech","Mulheres em fintech","Product-community initiatives supporting female leadership, knowledge exchange and professional networks.","Iniciativas de comunidade de produto voltadas à liderança feminina, troca de conhecimento e redes profissionais.","Leadership · Community","Liderança · Comunidade",["academy","wallet","communication"]],["mobility","2016–2018","TecleTaxi","Corporate mobility platform","Plataforma de mobilidade corporativa","Building and launching a digital mobility business, connecting product, business strategy and operations.","Construção e lançamento de um negócio digital de mobilidade, conectando produto, estratégia e operações.","Mobility · 0→1 · Strategy","Mobilidade · 0→1 · Estratégia",["transport","front","design"]],["front","2012–2016","FrontPay","Digital payments platform","Plataforma de pagamentos digitais","Conception and development of a digital payments product, from business modeling to MVP.","Concepção e desenvolvimento de um produto de pagamentos digitais, da modelagem de negócio ao MVP.","Fintech · 0→1 · Product","Fintech · 0→1 · Produto",["wallet","mobility","kiprev"]],["kiprev","2009","Kiman Solutions","Kiprev Portal","Kiprev Portal","Product and interface development for a configurable portal serving insurance and financial-services clients.","Desenvolvimento de produto e interface de um portal configurável para clientes de seguros e serviços financeiros.","Insurance · UX · Technology","Seguros · UX · Tecnologia",["front","wallet","portals"]],["design","2006–2018","Blume Design","Digital transformation & design","Transformação digital e design","Digital design, branding and innovation initiatives for organizations across multiple industries.","Iniciativas de design digital, branding e inovação para organizações de diferentes setores.","Design · Strategy · Innovation","Design · Estratégia · Inovação",["portals","mobility","academy"]],["portals","2006–2012","BRQ · Emphasys · Programmers","Enterprise digital portals","Portais digitais corporativos","Digital product and interface projects in banking, retail and corporate environments.","Projetos de produto digital e interface em ambientes bancários, de varejo e corporativos.","UX · Enterprise · Technology","UX · Corporativo · Tecnologia",["kiprev","design","gvconsult"]],["gvconsult","2003–2005","FGV","GVConsult & digital consulting","GVConsult e consultoria digital","Creation of GVConsult and development of digital transformation and knowledge-oriented initiatives.","Criação do GVConsult e desenvolvimento de iniciativas de transformação digital e conhecimento.","Consulting · Knowledge · Technology","Consultoria · Conhecimento · Tecnologia",["academy","portals","design"]],["academy","Academic journey","Design Digital · ESPM · FGV-SP","Academia","Academia","Digital Design education, postgraduate Marketing studies and guest teaching at FGV-SP: knowledge connected to practice.","Formação em Design Digital, pós-graduação em Marketing e docência convidada na FGV-SP: conhecimento conectado à prática.","Education · Teaching · Research","Educação · Docência · Conhecimento",["gvconsult","design","women"]],["communication","1999–2000","Unicomm","Digital communication & events","Comunicação digital e eventos","Communication and public-relations initiatives, connecting business audiences, events and digital innovation.","Iniciativas de comunicação e relações públicas, conectando públicos de negócios, eventos e inovação digital.","Communication · People","Comunicação · Pessoas",["women","design","gvconsult"]]];
const map=Object.fromEntries(projects.map(p=>[p[0],p]));
const order=['women','wallet','transport','mobility','front','kiprev','design','portals','gvconsult','communication','academy'];
const lang=()=>document.documentElement.lang==='pt'?'pt':'en';
const tr=(en,pt)=>lang()==='pt'?pt:en;
const name=p=>p[lang()==='pt'?4:3], desc=p=>p[lang()==='pt'?6:5], tags=p=>p[lang()==='pt'?8:7];
const date=p=>lang()==='pt'?p[1].replace('present','atual').replace('Academic journey','Trajetória acadêmica'):p[1];
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(tag,cls,txt){const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;}
function link(id){return 'lab.html?lang='+lang()+'#'+id;}
function drawDetails(target,p,lab,select){
  target.replaceChildren();
  target.append(el('div','lexia-meta',date(p)+' · '+p[2]),el('h3','lexia-title',name(p)),el('p','lexia-description',desc(p)));
  const list=el('div','lexia-tags');tags(p).split(' · ').forEach(t=>list.append(el('span','',t)));target.append(list);
  if(lab){const rel=el('div','lexia-rel');rel.append(el('span','',tr('Connected projects','Projetos conectados')));p[9].forEach(id=>{const n=el('button','lexia-link',name(map[id]));n.type='button';n.addEventListener('click',()=>select(id,true));rel.append(n)});target.append(rel);}
  else {const a=el('a','lexia-link',tr('Explore project connections','Explorar conexões do projeto'));a.href=link(p[0]);target.append(a);}
}
async function timeline(){
  const mount=document.getElementById('timeline-carousel');if(!mount)return;
  const detail=document.getElementById('path-detail'),stage=mount.parentElement;
  const {TIMELINE_ITEMS}=await import('./timeline-data.js');
  // Keep the original job history as the source of truth; sort by start year.
  const career=TIMELINE_ITEMS.slice().sort((a,b)=>a.id==='2019–Presente'?-1:b.id==='2019–Presente'?1:parseInt(b.id,10)-parseInt(a.id,10));
  const careerMap=Object.fromEntries(career.map(p=>[p.id,p]));
  let active=career[0].id,buttons=[];
  const parts=p=>{const title=p.title[lang()],split=title.indexOf(' — ');const period=title.slice(0,split),rest=title.slice(split+3),divider=rest.indexOf(' · ');return {period,role:divider<0?rest:rest.slice(0,divider),company:divider<0?'':rest.slice(divider+3)};};
  function positionDetail(){if(window.matchMedia('(max-width:767px)').matches){const b=buttons.find(b=>b.dataset.id===active);if(b&&detail.parentElement!==b.parentElement)b.parentElement.append(detail);}else if(detail.previousElementSibling!==stage)stage.after(detail);}
  function choose(id){
    active=id;const p=careerMap[id],v=parts(p);
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));
    detail.replaceChildren(el('div','lexia-meta',v.period),el('div','path-company-heading',v.company),el('h3','lexia-title',v.role),el('p','lexia-description',p.body[lang()]));
    const tags=el('div','lexia-tags');p.tags[lang()].split(' · ').forEach(t=>tags.append(el('span','',t)));detail.append(tags);
    positionDetail();
  }
  window.addEventListener('resize',positionDetail);
  function render(){
    mount.replaceChildren();buttons=[];
    career.forEach(p=>{const v=parts(p),item=el('article','path-milestone');item.dataset.carouselSlide=p.id;
      const b=el('button','path-node');b.type='button';b.dataset.id=p.id;b.setAttribute('aria-pressed','false');
      b.append(el('i','path-dot'),el('span','path-date',v.period),el('span','path-context',v.company),el('span','path-name',v.role));
      b.addEventListener('click',()=>choose(p.id));buttons.push(b);item.append(el('h3','path-sr-title',p.title[lang()]),b);mount.append(item);
    });choose(active);
    document.getElementById('path-prev').setAttribute('aria-label',tr('Previous experiences','Experiências anteriores'));
    document.getElementById('path-next').setAttribute('aria-label',tr('Next experiences','Próximas experiências'));
    mount.setAttribute('aria-label',tr('Career timeline','Trajetória profissional'));
  }
  render();
  const prev=document.getElementById('path-prev'),next=document.getElementById('path-next');
  function move(d){const first=mount.querySelector('.path-milestone');if(first)mount.scrollBy({left:d*(first.offsetWidth+18)*2,behavior:reduced()?'auto':'smooth'});}
  prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
  const navLab=document.querySelectorAll('.lab-entry');
  function updateLinks(){navLab.forEach(a=>a.href='lab.html?lang='+lang());}
  updateLinks();
  new MutationObserver(()=>{render();updateLinks();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
function lab(){
  const graph=document.getElementById('lab-graph');if(!graph)return;
  const detail=document.getElementById('lab-detail'), nodes=graph.querySelector('.lab-nodes'), svg=graph.querySelector('svg');
  const param=new URLSearchParams(location.search);document.documentElement.lang=param.get('lang')==='pt'?'pt':'en';
  let active=map[location.hash.slice(1)]?location.hash.slice(1):'wallet',buttons={};
  const layout=['women','wallet','transport','design','hub','front','mobility','kiprev','portals','communication','academy','gvconsult'];
  // Living neural graph: keep the hit targets stable on hover/focus, but
  // let the other nodes and their connecting curves breathe together.
  graph.classList.add('lab-living');
  const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let motionOn=!motionPreference.matches, inView=true, frame=0, last=0, elapsed=0, previous=0;
  let centers={}, offsets={}, connections=[];
  const ns='http://www.w3.org/2000/svg';
  const motionButton=el('button','lab-motion');motionButton.type='button';
  const intro=document.getElementById('lab-intro');intro.insertAdjacentElement('afterend',motionButton);
  function motionLabel(){motionButton.textContent=motionOn?tr('Pause motion','Pausar movimento'):tr('Enable motion','Ativar movimento');motionButton.setAttribute('aria-pressed',String(motionOn));graph.classList.toggle('motion-paused',!motionOn||!inView||document.hidden);}
  function makeEdges(){
    svg.replaceChildren();connections=[];
    const seen=new Set();
    function edge(a,b){const key=[a,b].sort().join('|');if(seen.has(key))return;seen.add(key);
      const p=document.createElementNS(ns,'path'),pulse=document.createElementNS(ns,'path');
      p.setAttribute('class','lab-edge');pulse.setAttribute('class','lab-pulse');
      svg.append(p,pulse);connections.push({a,b,p,pulse,seed:connections.length*.73});
    }
    projects.forEach(p=>{edge('hub',p[0]);p[9].forEach(id=>edge(p[0],id));});
    markEdges();
  }
  function markEdges(){
    connections.forEach(e=>{const selected=e.a===active||e.b===active;
      e.p.classList.toggle('active',selected);e.pulse.classList.toggle('active',selected);
      e.pulse.style.animationDelay=(-e.seed)+'s';});
  }
  function geometry(){
    const r=graph.getBoundingClientRect();svg.setAttribute('viewBox','0 0 '+r.width+' '+r.height);
    Object.entries(buttons).forEach(([id,b])=>{
      const dot=b.querySelector('.lab-dot').getBoundingClientRect(),offset=offsets[id]||{x:0,y:0};
      centers[id]={x:dot.x+dot.width/2-r.x-offset.x,y:dot.y+dot.height/2-r.y-offset.y};
    });
    paint(elapsed);
  }
  function paint(t){
    const compact=graph.clientWidth<620;
    Object.entries(buttons).forEach(([id,b],i)=>{
      if(!centers[id])return;
      const stationary=b.matches(':hover,:focus-visible');
      const amp=id==='hub'?1.5:compact?3:10;
      const seed=i*1.17;
      const desired={x:Math.sin(t*.00048+seed)*amp + (compact?0:Math.sin(seed*2)*12),y:Math.cos(t*.00038+seed*1.3)*amp*.85+(compact?0:Math.cos(seed*1.9)*9)};
      let o=offsets[id]||{x:0,y:0};
      if(motionOn&&!stationary){o={x:o.x+(desired.x-o.x)*.10,y:o.y+(desired.y-o.y)*.10};}
      offsets[id]=o;b.style.transform='translate3d('+o.x.toFixed(2)+'px,'+o.y.toFixed(2)+'px,0)';
    });
    connections.forEach(e=>{
      if(!centers[e.a]||!centers[e.b])return;
      const a=centers[e.a],b=centers[e.b],u=offsets[e.a]||{x:0,y:0},v=offsets[e.b]||{x:0,y:0};
      const x=a.x+u.x,y=a.y+u.y,X=b.x+v.x,Y=b.y+v.y;
      const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)||1;
      const bend=(compact?12:30)*Math.sin(e.seed+t*.00033);
      const nx=-dy/len*bend,ny=dx/len*bend;
      const d='M'+x.toFixed(1)+' '+y.toFixed(1)+' C'+(x+dx*.31+nx).toFixed(1)+' '+(y+dy*.31+ny).toFixed(1)+' '+(x+dx*.69-nx*.55).toFixed(1)+' '+(y+dy*.69-ny*.55).toFixed(1)+' '+X.toFixed(1)+' '+Y.toFixed(1);
      e.p.setAttribute('d',d);e.pulse.setAttribute('d',d);
    });
  }
  function shouldRun(){return motionOn&&inView&&!document.hidden;}
  function tick(now){frame=0;if(!shouldRun()){previous=0;return;}
    if(!previous)previous=now;elapsed+=Math.min(80,now-previous);previous=now;
    if(now-last>32){paint(elapsed);last=now;}frame=requestAnimationFrame(tick);
  }
  function syncMotion(){motionLabel();if(shouldRun()&&!frame){previous=0;frame=requestAnimationFrame(tick);}else if(!shouldRun()&&frame){cancelAnimationFrame(frame);frame=0;previous=0;} }
  motionButton.addEventListener('click',()=>{motionOn=!motionOn;syncMotion();});
  const onPreference=()=>{motionOn=!motionPreference.matches;syncMotion();};
  if(motionPreference.addEventListener)motionPreference.addEventListener('change',onPreference);else motionPreference.addListener(onPreference);
  document.addEventListener('visibilitychange',syncMotion);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;syncMotion();},{threshold:0}).observe(graph);
  function choose(id,scroll){
    if(!map[id])return;active=id;Object.values(buttons).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));drawDetails(detail,map[id],true,choose);markEdges();paint(elapsed);
    if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
    if(scroll&&window.innerWidth<650)detail.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'nearest'});
    if(typeof window.gtag==='function')gtag('event','lab_lexia_view',{item_id:id,item_title:name(map[id]),page_language:lang()});
  }
  function render(){nodes.replaceChildren();buttons={};centers={};offsets={};layout.forEach(id=>{const b=el('button','lab-node'+(id==='hub'?' lab-hub':id==='academy'?' lab-academy':''));b.type='button';b.dataset.id=id;b.setAttribute('aria-pressed','false');b.append(el('i','lab-dot'),el('span','lab-name',id==='hub'?'My Digital Lab':name(map[id])));if(id!=='hub')b.append(el('small','lab-context',map[id][2]));b.addEventListener('click',()=>choose(id==='hub'?'wallet':id,true));nodes.append(b);buttons[id]=b});
    document.getElementById('lab-intro').textContent=tr('Explore projects through their connections.','Explore projetos por suas conexões.');
    document.getElementById('lab-back').textContent='MARÇAL';document.getElementById('lab-back').setAttribute('aria-label',tr('Marçal — home','Marçal — início'));document.getElementById('lab-lang').textContent=tr('PT','EN');makeEdges();geometry();choose(active,false);syncMotion();
  }
  document.getElementById('lab-lang').addEventListener('click',()=>{document.documentElement.lang=lang()==='pt'?'en':'pt';render()});
  render();if('ResizeObserver' in window)new ResizeObserver(geometry).observe(graph);else window.addEventListener('resize',geometry);window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(map[id]&&id!==active)choose(id,false)});
}
timeline().catch(error=>{console.error('Career timeline:',error);const m=document.getElementById('timeline-carousel');if(m)m.textContent=tr('Unable to load career history. Please refresh.','Não foi possível carregar a trajetória. Atualize a página.');});lab();
})();