/* asokunrin — SPA prototype (vanilla JS) */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtNGN = n => "₦" + n.toLocaleString("en-NG");
const fmtUSD = n => "$" + n.toLocaleString("en-US");

let currency = localStorage.getItem("asu_currency") || "NGN";
let wishlist = new Set(JSON.parse(localStorage.getItem("asu_wishlist") || "[]"));
const state = { heroIdx:0, heroTimer:null, cardIdx:{}, enquiry:{}, pd:{}, cat:{type:"All", sort:"featured", price:"all", designer:"all", avail:"all", shown:12}, storeTab:"all", searchQ:"", wishOnly:false };

function priceText(p){
  if(currency==="USD") return p.type==="Bespoke" ? `${fmtUSD(p.priceUSD)} – ${fmtUSD(p.priceMaxUSD)} <small>indicative</small>` : fmtUSD(p.priceUSD);
  if(currency==="GBP") return p.type==="Bespoke" ? `£${Math.round(p.priceUSD*.79).toLocaleString()} – £${Math.round(p.priceMaxUSD*.79).toLocaleString()} <small>indicative</small>` : `£${Math.round(p.priceUSD*.79).toLocaleString()}`;
  if(currency==="EUR") return p.type==="Bespoke" ? `€${Math.round(p.priceUSD*.92).toLocaleString()} – €${Math.round(p.priceMaxUSD*.92).toLocaleString()} <small>indicative</small>` : `€${Math.round(p.priceUSD*.92).toLocaleString()}`;
  return p.type==="Bespoke" ? `${fmtNGN(p.priceNGN)} – ${fmtNGN(p.priceMaxNGN)} <small>indicative</small>` : fmtNGN(p.priceNGN);
}
const priceShort = (p) => currency==="USD" ? (p.type==="Bespoke"? fmtUSD(p.priceUSD)+"+" : fmtUSD(p.priceUSD)) : (p.type==="Bespoke"? fmtNGN(p.priceNGN)+"+" : fmtNGN(p.priceNGN));
function saveWish(){ localStorage.setItem("asu_wishlist", JSON.stringify([...wishlist])); updateWishBadge(); }
function updateWishBadge(){ const b=$("#wishCount"); b.hidden = wishlist.size===0; b.textContent = wishlist.size; }
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.classList.add("on"); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("on"),3400); }

function navigate(path){ history.pushState({}, "", path); render(); window.scrollTo({top:0}); }
function go(path, scrollTarget){
  if(location.pathname!==path.split("#")[0]){ navigate(path); }
  if(scrollTarget){ setTimeout(()=>{ const el=document.getElementById(scrollTarget); if(el) el.scrollIntoView({behavior:"smooth"}); },60); }
}

function productCard(p){
  const d = designerOf(p); const idx = state.cardIdx[p.id]||0;
  const inWish = wishlist.has(p.id);
  const avail = p.type==="Bespoke" ? "Made to order" : (p.stock<=0 ? "Sold out" : p.stock<=5 ? `Only ${p.stock} left` : "In stock");
  const imgs = p.imgs.map((f,i)=>`<img src="${IMG(f)}" alt="${esc(p.name)} — view ${i+1}" loading="lazy" class="${i===0?'':'img2'}" data-card-img="${p.id}" style="${i===idx?'opacity:1;transform:none':''}">`).join("");
  return `<article class="pcard" data-pid="${p.id}">
    <div class="pcard-media">
      <a href="/designers/${d.slug}/${p.id}" data-nav aria-label="${esc(p.name)} by ${esc(d.name)}">${imgs}</a>
      <span class="tag-chip ${p.type==="Bespoke"?'bespoke':''}">${p.type}</span>
      <button class="wish-btn ${inWish?'on':''}" data-action="wish" data-id="${p.id}" aria-label="${inWish?'Remove from':'Add to'} wishlist">
        <svg viewBox="0 0 24 24" fill="${inWish?'#B08D57':'none'}" stroke="currentColor" stroke-width="1.6"><path d="M12 20.5S4 15.5 2.6 10.6C1.7 7.5 3.6 4.8 6.6 4.8c1.9 0 3.2 1 4 2.2l1.4 2 1.4-2c.8-1.2 2.1-2.2 4-2.2 3 0 4.9 2.7 4 5.8C20 15.5 12 20.5 12 20.5Z"/></svg>
      </button>
      <button class="car-btn prev" data-action="card-prev" data-id="${p.id}" aria-label="Previous photo">‹</button>
      <button class="car-btn next" data-action="card-next" data-id="${p.id}" aria-label="Next photo">›</button>
      <div class="car-dots">${p.imgs.map((_,i)=>`<i class="${i===idx?'on':''}" data-dot="${p.id}-${i}"></i>`).join("")}</div>
      <span class="watermark">asokunrin.com</span>
    </div>
    <div class="pcard-info">
      <a class="dname" href="/designers/${d.slug}" data-nav>${esc(d.name)}${d.demo?' · Demo':''}</a>
      <h3><a href="/designers/${d.slug}/${p.id}" data-nav>${esc(p.name)}</a></h3>
      <p class="cat">${esc(categoryName(p.category))} · ${p.type}</p>
      <p class="price">${priceText(p)}</p>
      <p class="avail ${p.stock&&p.stock<=5?'low':''}">${avail}${p.type==="Bespoke"&&p.timeline?` · ${p.timeline}`:""}</p>
    </div></article>`;
}
function cycleCard(id, dir){
  const p = PRODUCTS.find(x=>x.id===id); if(!p) return;
  let i = ((state.cardIdx[id]||0) + dir + p.imgs.length) % p.imgs.length;
  state.cardIdx[id]=i;
  const card = $(`.pcard[data-pid="${id}"]`); if(!card) return;
  $$("[data-card-img]", card).forEach((img,k)=>{ img.classList.toggle("img2", k!==i); img.style.opacity = k===i? "1":""; img.style.transform = k===i? "none":""; });
  $$("[data-dot]", card).forEach((dot,k)=>dot.classList.toggle("on", k===i));
}
function designerCard(d){
  const first = PRODUCTS.find(p=>p.designer===d.slug);
  return `<article class="dcard">
    <a class="dcard-media" href="/designers/${d.slug}" data-nav>
      <img src="${IMG(d.img)}" alt="${esc(d.name)} — ${esc(d.country)}" loading="lazy">
      <span class="verified">✓ Verified House${d.demo?' · Demo':''}</span><span class="watermark">asokunrin.com</span>
    </a>
    <div class="dcard-body">
      <h3><a href="/designers/${d.slug}" data-nav>${esc(d.name)}</a></h3>
      <p class="loc">${esc(d.city)} · ${esc(d.country)}</p>
      <p>${esc(d.intro)}</p>
      ${first?`<p style="margin-top:8px;font-size:12px;color:var(--stone)">Featured: <a href="/designers/${d.slug}/${first.id}" data-nav style="color:var(--gold-d);font-weight:600">${esc(first.name)}</a></p>`:""}
      <a class="store-link" href="/designers/${d.slug}" data-nav>View Store →</a>
    </div></article>`;
}
function filterProducts(list, opts={}){
  let out=[...list];
  const {type="All", price="all", designer="all", avail="all", sort="featured", q=""} = opts;
  if(type!=="All") out=out.filter(p=>p.type===type);
  if(designer!=="all") out=out.filter(p=>p.designer===designer);
  if(avail==="in-stock") out=out.filter(p=>p.type==="Bespoke"||p.stock>0);
  if(avail==="low") out=out.filter(p=>p.type==="Ready-to-Wear"&&p.stock<=5);
  if(price!=="all"){ const [lo,hi]=price.split("-").map(Number); out=out.filter(p=>{const v=currency==="USD"?p.priceUSD:p.priceNGN; return v>=lo && (isNaN(hi)||v<=hi);}); }
  if(q){ const needle=q.toLowerCase(); out=out.filter(p=>{const d=designerOf(p); return (p.name+" "+categoryName(p.category)+" "+d.name+" "+p.type+" "+p.fabric).toLowerCase().includes(needle);}); }
  if(sort==="price-asc") out.sort((a,b)=>(currency==="USD"?a.priceUSD-a.priceNGN:a.priceNGN-b.priceNGN));
  if(sort==="price-desc") out.sort((a,b)=>(currency==="USD"?b.priceUSD-a.priceNGN:b.priceNGN-a.priceNGN));
  if(sort==="newest") out.sort((a,b)=>b.added.localeCompare(a.added));
  if(sort==="popular") out.sort((a,b)=>(b.trending-a.trending)||b.name.localeCompare(a.name));
  return out;
}
function toolbarHTML(prefix){
  const c=state.cat;
  return `<div class="toolbar">
    <div class="filter-group" role="group" aria-label="Type filter">
      ${["All","Ready-to-Wear","Bespoke"].map(t=>`<button class="chip ${c.type===t?'on':''}" data-action="f-type" data-v="${t}">${t}</button>`).join("")}
      <select class="select" data-action="f-designer" aria-label="Designer filter"><option value="all">All Designers</option>${DESIGNERS.map(d=>`<option value="${d.slug}" ${c.designer===d.slug?'selected':''}>${esc(d.name)}</option>`).join("")}</select>
      <select class="select" data-action="f-price" aria-label="Price filter">
        <option value="all" ${c.price==="all"?'selected':''}>Any Price</option>
        <option value="0-150000" ${c.price==="0-150000"?'selected':''}>Under ₦150k / $150</option>
        <option value="150000-300000" ${c.price==="150000-300000"?'selected':''}>₦150k – ₦300k</option>
        <option value="300000-99999999" ${c.price==="300000-99999999"?'selected':''}>₦300k+</option>
      </select>
      <select class="select" data-action="f-avail" aria-label="Availability filter">
        <option value="all" ${c.avail==="all"?'selected':''}>All Availability</option>
        <option value="in-stock" ${c.avail==="in-stock"?'selected':''}>Available</option>
        <option value="low" ${c.avail==="low"?'selected':''}>Low stock</option>
      </select>
    </div>
    <div class="filter-group">
      <span class="count-note" id="resultCount"></span>
      <select class="select" data-action="f-sort" aria-label="Sort products">
        <option value="featured" ${c.sort==="featured"?'selected':''}>Featured</option>
        <option value="newest" ${c.sort==="newest"?'selected':''}>Newest</option>
        <option value="popular" ${c.sort==="popular"?'selected':''}>Most Popular</option>
        <option value="price-asc" ${c.sort==="price-asc"?'selected':''}>Price: Low to High</option>
        <option value="price-desc" ${c.sort==="price-desc"?'selected':''}>Price: High to Low</option>
      </select>
    </div></div>`;
}

/* ---------- Views ---------- */
function viewHome(){
  const trending = PRODUCTS.filter(p=>p.trending);
  return `<div class="fade-page">
  <section class="hero" id="hero" aria-label="Featured collections">
    ${HERO_SLIDES.map((s,i)=>`<div class="hero-slide ${i===state.heroIdx?'active':''}" data-hero="${i}">
      <img src="${IMG(s.img)}" alt="${esc(s.eyebrow)}">
      <div class="hero-shade"></div>
      <div class="hero-content">
        <p class="eyebrow">${esc(s.eyebrow)}</p>
        <h1>${s.title}</h1><p>${esc(s.copy)}</p>
        <div class="hero-ctas"><a class="btn gold" href="${s.cta[1]}" data-nav>${esc(s.cta[0])}</a><a class="btn light" href="${s.cta2[1]}" data-nav>${esc(s.cta2[0])}</a></div>
      </div><span class="watermark" style="bottom:88px">asokunrin.com</span></div>`).join("")}
    <div class="hero-count"><span id="heroNum">01</span> / 03<small>Editorial</small></div>
    <div class="hero-dots">${HERO_SLIDES.map((_,i)=>`<button data-action="hero-dot" data-i="${i}" class="${i===state.heroIdx?'active':''}" aria-label="Slide ${i+1}"></button>`).join("")}</div>
  </section>

  <div class="strip" aria-hidden="true"><div class="strip-track">${(Array(2).fill(`<span>Where African Menswear Meets the World <b>✦</b></span><span>Lagos <b>·</b> Accra <b>·</b> Dakar <b>·</b> Abidjan <b>·</b> Johannesburg</span><span>Bespoke <b>✦</b> Ready-to-Wear <b>✦</b> Ceremonial</span>`).join(""))}</div></div>

  <section class="section wrap" id="styles">
    <div class="sec-head reveal"><div><p class="eyebrow">Shop by Style</p><h2>Find your silhouette.</h2></div>
    <p>Twelve ways into the African wardrobe — from the grandeur of the agbada to the quiet precision of a safari suit. Every category is led by the designers who cut it best.</p></div>
    <div class="style-grid">
      ${CATEGORIES.map(c=>{const n=PRODUCTS.filter(p=>p.category===c.slug).length; return `<a class="style-tile ${c.span}" href="/styles/${c.slug}" data-nav>
        <img src="${IMG(c.img)}" alt="${esc(c.name)}" loading="lazy"><span class="watermark">asokunrin.com</span>
        <div class="tile-cap"><h3>${esc(c.name)}</h3><p>${esc(c.tag)}${n?` · ${n} pieces`:""}</p><span class="discover">Discover →</span></div></a>`;}).join("")}
    </div>
  </section>

  <section class="section wrap" style="padding-top:0">
    <div class="sec-head reveal"><div><p class="eyebrow">Featured Designers</p><h2>Houses to know.</h2></div>
    <a class="link-arrow" href="/designers" data-nav>All Designers →</a></div>
    <div class="dgrid">${DESIGNERS.filter(d=>d.featured).map(designerCard).join("")}</div>
    <p class="demo-note">Demonstration profiles: listings attributed to real-world designer names are illustrative examples for this prototype and do not imply endorsement or partnership.</p>
  </section>

  <section class="section wrap" style="background:var(--ivory2);max-width:none;padding-left:max(var(--pad),calc((100vw - var(--max))/2 + var(--pad)));padding-right:max(var(--pad),calc((100vw - var(--max))/2 + var(--pad)))">
    <div class="sec-head reveal"><div><p class="eyebrow">Trending Now</p><h2>Pieces the world is enquiring about.</h2></div>
    <a class="link-arrow" href="/styles/agbada" data-nav>New Arrivals →</a></div>
    <div class="pgrid">${trending.map(productCard).join("")}</div>
  </section>

  <section class="split reveal">
    <div class="split-media"><img src="${IMG('7gkCUdHRU7ul.jpg')}" alt="Master tailor cutting cloth by hand" loading="lazy"><span class="watermark">asokunrin.com</span></div>
    <div class="split-body">
      <p class="eyebrow" style="color:#E8CFA0">Bespoke Fashion</p>
      <h2>MADE FOR YOU.<br>INSPIRED BY AFRICA.</h2>
      <p>Some pieces are more than clothing. Discover designers who create exceptional garments around your measurements, preferences and personal style.</p>
      <div class="split-steps">
        <div><b>01</b><span>Find a piece or a designer whose work you love.</span></div>
        <div><b>02</b><span>Enquire directly — share your measurements, cloth and occasion.</span></div>
        <div><b>03</b><span>The designer confirms fabric, timeline and final quotation with you.</span></div>
      </div>
      <div><a class="btn gold" href="/styles/bespoke" data-nav>Explore Bespoke Fashion</a></div>
    </div>
  </section>

  <section class="section wrap" id="editorial">
    <div class="sec-head reveal"><div><p class="eyebrow">Editorial</p><h2>Style, craft &amp; conversation.</h2></div>
    <a class="link-arrow" href="/designers" data-nav>Meet the Makers →</a></div>
    <div class="ed-grid">${EDITORIAL.slice(0,3).map(e=>`<a class="ed-card" href="/designers" data-nav>
      <div class="ed-media"><img src="${IMG(e.img)}" alt="${esc(e.title)}" loading="lazy"><span class="watermark">asokunrin.com</span></div>
      <h3>${esc(e.title)}</h3><p>${esc(e.text)}</p><p class="ed-meta">${esc(e.meta)}</p></a>`).join("")}</div>
  </section>

  <section class="band">
    <img class="bg" src="${IMG('704F8vTXBxdY.jpg')}" alt="" loading="lazy">
    <div class="band-inner reveal">
      <p class="eyebrow" style="color:#E8CFA0">For Designers</p>
      <h2>YOUR CRAFT.<br>A GLOBAL AUDIENCE.</h2>
      <p>Showcase your collections to customers around the world. Build your digital storefront, attract new customers and grow your fashion business with asokunrin.</p>
      <a class="btn gold" href="/sell-on-asokunrin" data-nav>Become a Designer</a>
    </div>
  </section>
  </div>`;
}
function startHero(){
  clearInterval(state.heroTimer);
  state.heroTimer=setInterval(()=>{ setHero((state.heroIdx+1)%HERO_SLIDES.length); },6000);
}
function setHero(i){
  state.heroIdx=i;
  $$(".hero-slide").forEach((s,k)=>s.classList.toggle("active",k===i));
  $$("[data-action='hero-dot']").forEach((b,k)=>b.classList.toggle("active",k===i));
  const n=$("#heroNum"); if(n) n.textContent=String(i+1).padStart(2,"0");
}

function viewCategory(slug){
  const cat = bySlug(CATEGORIES, slug);
  const isRTW = slug==="ready-to-wear", isBespoke = slug==="bespoke";
  let base = isRTW? PRODUCTS.filter(p=>p.type==="Ready-to-Wear") : isBespoke? PRODUCTS.filter(p=>p.type==="Bespoke") : PRODUCTS.filter(p=>p.category===slug);
  if(isRTW||isBespoke) state.cat.type = isRTW? "Ready-to-Wear":"Bespoke";
  const list = filterProducts(base, state.cat);
  const shown = list.slice(0, state.cat.shown);
  const bannerImg = cat? cat.img : (isBespoke? "7gkCUdHRU7ul.jpg":"10sW58WQrDWN.jpg");
  const title = cat? cat.name : isRTW? "Ready-to-Wear" : "Bespoke Fashion";
  const intro = cat? `${cat.tag}. Explore ${base.length} pieces from our designer houses — enquire directly for sizing, fabric and delivery.` :
    isRTW? "Already-made pieces with confirmed stock and pricing. Enquire with the designer to reserve yours." :
    "Made to your measurements by Africa's finest tailors. Indicative ranges shown — your designer confirms the final quotation.";
  return `<div class="fade-page wrap">
    <div class="page-head"><p class="crumb"><a href="/" data-nav>Home</a> / <a href="/" data-nav data-scroll="styles">Shop by Style</a> / ${esc(title)}</p>
    <h1>${esc(title)}</h1><p>${esc(intro)}</p></div>
    <div class="banner"><img src="${IMG(bannerImg)}" alt="${esc(title)} editorial banner"><span class="watermark">asokunrin.com</span></div>
    ${toolbarHTML()}
    <div id="catResults">${resultsHTML(list, shown)}</div>
  </div>`;
}
function resultsHTML(list, shown){
  if(!list.length) return `<div class="empty"><h3>No pieces match — yet.</h3><p>Try widening your filters, or explore another style.</p><br><a class="btn" href="/" data-nav data-scroll="styles">Browse Styles</a></div>`;
  return `<p class="count-note" style="margin-bottom:18px">${list.length} piece${list.length===1?"":"s"}</p>
  <div class="pgrid">${shown.map(productCard).join("")}</div>
  ${list.length>shown.length?`<div class="load-more"><button class="btn ghost" data-action="load-more">Load More Pieces</button></div>`:""}`;
}

function viewDesigners(){
  const featured = DESIGNERS.filter(d=>d.featured);
  return `<div class="fade-page wrap">
    <div class="page-head"><p class="crumb"><a href="/" data-nav>Home</a> / Designers</p>
    <h1>Designers</h1><p>A curated directory of African fashion houses and tailors — discover by country, follow the houses you love, and enquire directly.</p></div>
    <div class="toolbar"><div class="filter-group" id="countryFilters">
      <button class="chip on" data-action="d-country" data-v="all">All Countries</button>
      ${[...new Set(DESIGNERS.map(d=>d.country))].map(c=>`<button class="chip" data-action="d-country" data-v="${c}">${c}</button>`).join("")}
      <button class="chip" data-action="d-country" data-v="featured">Featured</button>
      <button class="chip" data-action="d-country" data-v="new">Recently Joined</button>
    </div><span class="count-note">${DESIGNERS.length} houses</span></div>
    <div class="dgrid" id="designerGrid">${DESIGNERS.map(designerCard).join("")}</div>
    <p class="demo-note">Demonstration content: profiles using real designer names are illustrative for this prototype and imply no endorsement or partnership.</p>
    <section class="section" style="text-align:center">
      <p class="eyebrow">Are you a designer?</p>
      <h2 class="serif" style="font-size:clamp(30px,4vw,46px);font-weight:500;margin:12px 0 14px">Your storefront is waiting.</h2>
      <a class="btn" href="/sell-on-asokunrin" data-nav>Apply to Become a Designer</a>
    </section></div>`;
}

function viewStore(slug){
  const d = bySlug(DESIGNERS, slug); if(!d) return notFound();
  const mine = PRODUCTS.filter(p=>p.designer===slug);
  const tabs = state.storeTab;
  let list = tabs==="rtw"? mine.filter(p=>p.type==="Ready-to-Wear") : tabs==="bespoke"? mine.filter(p=>p.type==="Bespoke") : mine;
  const initials = d.name.split(" ").map(w=>w[0]).slice(0,2).join("");
  return `<div class="fade-page">
    <div class="store-cover"><img src="${IMG(d.cover)}" alt="${esc(d.name)} cover"><div class="store-cover-shade"></div><span class="watermark">asokunrin.com</span></div>
    <div class="wrap">
      <div class="store-id">
        <div class="store-avatar">${esc(initials)}</div>
        <div><p class="eyebrow">✓ Verified Designer${d.demo?" · Demonstration Profile":""}</p>
          <h1>${esc(d.name)}</h1>
          <div class="meta-row"><span>📍 <b>${esc(d.city)}, ${esc(d.country)}</b></span><span>Est. on asokunrin <b>${d.joined}</b></span><span><b>${mine.length}</b> pieces listed</span><span>${d.specialty.map(esc).join(" · ")}</span></div>
          <p style="margin-top:12px;max-width:640px;color:var(--char)">${esc(d.story)}</p></div>
        <div class="store-actions">
          <button class="btn" data-action="enquire-designer" data-id="${d.slug}">Enquire with Designer</button>
          <button class="btn ghost" data-action="follow-designer" data-id="${d.slug}">♡ Follow</button>
          <button class="btn ghost" data-action="share" data-title="${esc(d.name)} on asokunrin">Share Store</button>
        </div>
      </div>
      <div class="tabs" role="tablist">
        ${[["all","All Pieces"],["rtw","Ready-to-Wear"],["bespoke","Bespoke"],["story","The House"]].map(([v,l])=>`<button class="${tabs===v?'on':''}" data-action="store-tab" data-v="${v}">${l}</button>`).join("")}
      </div>
      <div id="storeBody">
      ${tabs==="story"? `<div style="max-width:760px;padding-bottom:70px"><h2 class="serif" style="font-size:34px;margin-bottom:14px">${esc(d.tagline)}</h2><p style="color:var(--char)">${esc(d.story)} ${esc(d.intro)}</p>
        <p style="margin-top:16px"><span class="eyebrow">Specialises in</span><br>${d.specialty.map(s=>`<span class="chip" style="display:inline-block;margin:8px 6px 0 0">${esc(s)}</span>`).join("")}</p>
        <div style="margin-top:28px;display:flex;gap:12px;flex-wrap:wrap"><button class="btn" data-action="enquire-designer" data-id="${d.slug}">Start a Conversation</button><a class="btn ghost" href="/designers" data-nav>Other Designers</a></div></div>`
      : list.length? `<div class="pgrid" style="padding-bottom:70px">${list.map(productCard).join("")}</div>`
      : `<div class="empty" style="margin-bottom:70px"><h3>Nothing here yet.</h3><p>This house is preparing new pieces — enquire to be first to know.</p><br><button class="btn" data-action="enquire-designer" data-id="${d.slug}">Enquire</button></div>`}
      </div>
    </div></div>`;
}

function viewProduct(dslug, pid){
  const d = bySlug(DESIGNERS, dslug); const p = PRODUCTS.find(x=>x.id===pid);
  if(!d||!p||p.designer!==dslug) return notFound();
  if(!state.pd[pid]) state.pd[pid]={img:0, colour:p.colours[0], size:p.sizes?.[0]||"", qty:1};
  const s = state.pd[pid]; const inWish=wishlist.has(p.id);
  const related = PRODUCTS.filter(x=>x.designer===dslug && x.id!==pid).slice(0,4);
  const specs = p.type==="Ready-to-Wear"
    ? [["Availability", p.stock>0? (p.stock<=5?`Low stock — ${p.stock} remaining`:`In stock (${p.stock})`):"Sold out"],["Fabric / Materials",p.fabric],["Category",categoryName(p.category)],["Fulfilment","Confirmed with designer on enquiry"]]
    : [["Indicative Range", priceText(p).replace(/<[^>]+>/g,"")],["Production Time",p.timeline],["Fabric / Materials",p.fabric],["Category",categoryName(p.category)]];
  return `<div class="fade-page wrap">
    <div class="page-head" style="padding-bottom:0"><p class="crumb"><a href="/" data-nav>Home</a> / <a href="/designers/${d.slug}" data-nav>${esc(d.name)}</a> / <a href="/styles/${p.category}" data-nav>${esc(categoryName(p.category))}</a> / ${esc(p.name)}</p></div>
    <div class="pd-grid">
      <div>
        <div class="pd-main" data-action="pd-open-lb" role="button" aria-label="View image fullscreen" tabindex="0">
          <img id="pdMainImg" src="${IMG(p.imgs[s.img])}" alt="${esc(p.name)} by ${esc(d.name)}">
          <span class="tag-chip ${p.type==="Bespoke"?'bespoke':''}">${p.type}</span>
          <span class="watermark">asokunrin.com</span>
          <button class="car-btn prev" style="opacity:1" data-action="pd-prev" aria-label="Previous image">‹</button>
          <button class="car-btn next" style="opacity:1" data-action="pd-next" aria-label="Next image">›</button>
        </div>
        <div class="pd-thumbs">${p.imgs.map((f,i)=>`<button class="${i===s.img?'on':''}" data-action="pd-thumb" data-i="${i}" aria-label="Image ${i+1}"><img src="${IMG(f)}" alt="" loading="lazy"></button>`).join("")}</div>
        <p class="demo-note">Photography watermarked with asokunrin.com. In production, watermarks are applied to uploaded files.</p>
      </div>
      <div class="pd-info">
        <a class="dlink" href="/designers/${d.slug}" data-nav>${esc(d.name)}${d.demo?" · Demo Profile":""} →</a>
        <h1>${esc(p.name)}</h1>
        <p style="color:var(--stone)">${esc(categoryName(p.category))} · ${p.type}${p.timeline?` · Est. ${p.timeline}`:""}</p>
        <p class="pd-price">${priceText(p)} ${currency!=="NGN"?`<small>· ${fmtNGN(p.type==="Bespoke"?p.priceNGN:p.priceNGN)} NGN</small>`:""}</p>
        ${p.type==="Bespoke"?`<p style="font-size:13px;color:var(--stone)">Indicative range only — your designer confirms a final quotation after your enquiry.</p>`:`<p style="font-size:13px;color:var(--stone)">Fixed unit price. ${p.stock>0?`${p.stock} available`:"Currently sold out"}.</p>`}
        <p class="pd-desc">${esc(p.desc)}</p>

        <span class="field-label">Colour — <span id="pdColourName">${esc(s.colour)}</span></span>
        <div class="swatches">${p.colours.map(c=>`<button class="swatch ${c===s.colour?'on':''}" data-action="pd-colour" data-v="${esc(c)}" style="background:${colourHex(c)}" aria-label="${esc(c)}"></button>`).join("")}</div>

        ${p.sizes?`<span class="field-label">${p.type==="Bespoke"?"Preferred size (or measurements in enquiry)":"Size"}</span>
        <div class="size-row">${p.sizes.map(z=>`<button class="size-btn ${z===s.size?'on':''}" data-action="pd-size" data-v="${esc(z)}">${esc(z)}</button>`).join("")}</div>`:""}

        ${p.type==="Ready-to-Wear"?`<span class="field-label">Quantity</span>
        <div class="qty-row"><button data-action="pd-qty" data-d="-1" aria-label="Decrease quantity">−</button><span id="pdQty">${s.qty}</span><button data-action="pd-qty" data-d="1" aria-label="Increase quantity">+</button></div>
        <div class="stock-bar"><i style="width:${Math.min(100,p.stock*10)}%"></i></div><p style="font-size:12px;color:var(--stone);margin-top:6px">${p.stock} in stock with the designer</p>`:""}

        <dl class="spec-grid">${specs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>

        <div class="pd-ctas">
          <button class="btn gold" data-action="enquire-product" data-id="${p.id}" ${p.type==="Ready-to-Wear"&&p.stock<=0?"disabled":""}>Enquire with Designer</button>
        </div>
        <div class="sec-actions">
          <button data-action="wish" data-id="${p.id}">${inWish?"♥ Saved to Wishlist":"♡ Add to Wishlist"}</button>
          <button data-action="share" data-title="${esc(p.name)} by ${esc(d.name)}">Share This Piece</button>
          <a href="/designers/${d.slug}" data-nav>Visit Storefront</a>
        </div>
        ${p.type==="Bespoke"?`<div class="note-box"><b>How bespoke works:</b> send your enquiry with measurements and preferences. The designer replies with fabric options, a confirmed quotation and production timeline. No payment is taken on asokunrin today.</div>`:`<div class="note-box"><b>Ready-to-wear:</b> enquire to reserve your size and colour. The designer confirms availability, delivery options and next steps directly with you.</div>`}
      </div>
    </div>
    ${related.length?`<section class="related"><div class="sec-head"><div><p class="eyebrow">More from ${esc(d.name)}</p><h2>You may also enquire about</h2></div><a class="link-arrow" href="/designers/${d.slug}" data-nav>View Store →</a></div><div class="pgrid">${related.map(productCard).join("")}</div></section>`:""}
    <div style="height:70px"></div></div>`;
}
function colourHex(c){
  const map={"navy":"#1F2A44","royal purple":"#5B3A8E","ivory":"#EFE6D2","midnight blue":"#16233F","charcoal":"#33302C","white":"#F7F4EE","sand":"#D8C3A0","emerald":"#175E4C","burgundy":"#6E2233","stone":"#B7AB93","olive":"#6B6B45","champagne":"#E3CFA5","soft gold":"#C9A86A","multi":"linear-gradient(135deg,#C65D3A,#E0A458,#5B7A5E)","indigo":"#3B4A7A","terracotta":"#B05C3B","sky":"#A9C6DE","slate":"#5A6570","amber":"#C07A2E","brown":"#6B4632","cream":"#F1E8D4","black & gold":"linear-gradient(135deg,#1B1B1B 60%,#C9A86A)","forest":"#24473A","gold":"#C9A86A","purple":"#6E4A9E","red":"#8E2F38"};
  return map[c.toLowerCase()]||"#CBBFA5";
}

function viewSearch(q){
  state.searchQ=q;
  const list = filterProducts(PRODUCTS, {q, sort:state.cat.sort});
  const dmatch = DESIGNERS.filter(d=>d.name.toLowerCase().includes(q.toLowerCase()));
  return `<div class="fade-page wrap">
    <div class="page-head"><p class="crumb"><a href="/" data-nav>Home</a> / Search</p>
    <h1>Results for “${esc(q||"—")}”</h1><p>${list.length} piece${list.length===1?"":"s"}${dmatch.length?` and ${dmatch.length} designer${dmatch.length===1?"":"s"}`:""} matched your search across the marketplace.</p></div>
    ${dmatch.length?`<div class="dgrid" style="margin-bottom:40px">${dmatch.map(designerCard).join("")}</div>`:""}
    ${toolbarHTML()}
    <div id="catResults">${resultsHTML(list, list.slice(0,state.cat.shown))}</div>
    <div style="height:60px"></div></div>`;
}

function viewWishlist(){
  const list = PRODUCTS.filter(p=>wishlist.has(p.id));
  return `<div class="fade-page wrap">
    <div class="page-head"><p class="crumb"><a href="/" data-nav>Home</a> / Wishlist</p>
    <h1>Your Wishlist</h1><p>Pieces you are keeping an eye on. Saved in this browser — enquire when you are ready to talk to the designer.</p></div>
    ${list.length?`<div class="pgrid">${list.map(productCard).join("")}</div>`:`<div class="empty"><h3>Nothing saved yet.</h3><p>Tap the ♡ on any piece to keep it here.</p><br><a class="btn" href="/" data-nav data-scroll="styles">Discover Pieces</a></div>`}
    <div style="height:70px"></div></div>`;
}

function viewSell(){
  const tiers=[
    {name:"STARTER", for:"For emerging designers", feats:["Basic designer storefront","Limited active product listings","Direct customer enquiries","Standard marketplace discovery"], cta:"Start with Starter"},
    {name:"GROWTH", for:"For established designers", featured:true, feats:["Expanded product listings","Enhanced storefront presentation","Featured discovery opportunities","Basic performance insights"], cta:"Choose Growth"},
    {name:"PREMIUM", for:"For leading fashion houses", feats:["Higher or unlimited listings","Premium storefront presentation","Priority marketplace visibility","Advanced analytics","Featured designer opportunities"], cta:"Go Premium"},
  ];
  const benefits=[
    ["Your own storefront","A dedicated, branded page that feels like your own luxury website — your story, your collections, your craft."],
    ["A global audience","Customers in London, New York, Dubai and beyond discover you through styles, search and editorial."],
    ["Direct enquiries","Buyers come to you. Conversations about sizing, fabric and bespoke commissions start on asokunrin."],
    ["Collections & listings","Present ready-to-wear with stock and bespoke pieces with timelines and indicative ranges."],
    ["Brand visibility","Designer profiles, verification and editorial features build trust before the first conversation."],
    ["Grow with insight","Performance insights arrive as the platform grows — see what the world is discovering."],
  ];
  const rows=[["Dedicated branded storefront","✓","✓","✓"],["Active product listings","Limited","Expanded","Higher / unlimited"],["Direct customer enquiries","✓","✓","✓"],["Marketplace discovery","Standard","Enhanced","Priority visibility"],["Featured placements","—","Opportunities","Priority opportunities"],["Performance insights","—","Basic","Advanced analytics"],["Storefront presentation","Essential","Enhanced","Premium"]];
  return `<div class="fade-page">
    <section class="band"><img class="bg" src="${IMG('704F8vTXBxdY.jpg')}" alt="">
      <div class="band-inner"><p class="eyebrow" style="color:#E8CFA0">Sell on asokunrin</p>
      <h2>TAKE YOUR CRAFT<br>TO THE WORLD.</h2>
      <p>Your own fashion storefront. A global audience. A new opportunity to grow.</p>
      <a class="btn gold" href="/become-a-designer" data-nav>Apply to Become a Designer</a></div></section>
    <section class="section wrap"><div class="sec-head"><div><p class="eyebrow">Why asokunrin</p><h2>Built for designers,<br>not algorithms.</h2></div><p>asokunrin earns its revenue from designer subscriptions — so our job is to make you discoverable, credible and easy to enquire with.</p></div>
      <div class="benefits">${benefits.map((b,i)=>`<div class="benefit"><p class="num">0${i+1}</p><h3>${b[0]}</h3><p>${b[1]}</p></div>`).join("")}</div></section>
    <section class="section wrap" id="plans" style="background:var(--ivory2);max-width:none;padding-left:max(var(--pad),calc((100vw - var(--max))/2 + var(--pad)));padding-right:max(var(--pad),calc((100vw - var(--max))/2 + var(--pad)))">
      <div class="sec-head"><div><p class="eyebrow">Subscription Plans</p><h2>Choose how you grow.</h2></div><p>Simple monthly tiers for designers. Final pricing is being finalised with our founding houses.</p></div>
      <div class="tier-grid">${tiers.map(t=>`<div class="tier ${t.featured?'featured':''}">
        <h3>${t.name}</h3><p style="opacity:.75;font-size:13px;margin-top:4px">${t.for}</p>
        <p class="tprice">Pricing coming soon</p><p style="font-size:13px;opacity:.75">Monthly subscription · cancel anytime</p>
        <ul>${t.feats.map(f=>`<li>${f}</li>`).join("")}</ul>
        <a class="btn ${t.featured?'gold':'ghost'}" href="/become-a-designer" data-nav>${t.cta}</a></div>`).join("")}</div>
      <div class="table-scroll" style="margin-top:36px"><table class="compare"><thead><tr><th>What's included</th><th>Starter</th><th>Growth</th><th>Premium</th></tr></thead>
      <tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody></table></div>
    </section>
    <section class="section wrap" style="text-align:center">
      <p class="eyebrow">Founding Designers</p>
      <h2 class="serif" style="font-size:clamp(32px,5vw,54px);font-weight:500;margin:12px 0 16px">Applications are open.</h2>
      <p style="max-width:560px;margin:0 auto 26px;color:var(--char)">Tell us about your house. We onboard a small number of designers each month to keep quality — and craftsmanship — at the centre.</p>
      <a class="btn" href="/become-a-designer" data-nav>Apply to Become a Designer</a>
    </section></div>`;
}

const ONBOARD_STEPS=["Your House","Contact","Specialisations","Portfolio"];
function viewOnboard(){
  return `<div class="fade-page wrap" style="max-width:920px">
    <div class="page-head"><p class="crumb"><a href="/sell-on-asokunrin" data-nav>Sell on asokunrin</a> / Apply</p>
    <h1>Become a Designer</h1><p>Four short steps. We review every application personally and reply within a few working days.</p></div>
    <div class="steps" id="obSteps">${ONBOARD_STEPS.map((s,i)=>`<span data-step="${i}" class="${i===0?'on':''}">${i+1}. ${s}</span>`).join("")}</div>
    <form id="obForm" novalidate><div id="obBody"></div>
      <div style="display:flex;gap:12px;margin-top:30px;flex-wrap:wrap">
        <button type="button" class="btn ghost" data-action="ob-back" id="obBack" style="display:none">Back</button>
        <button type="button" class="btn" data-action="ob-next" id="obNext">Continue</button>
      </div></form>
    <div style="height:70px"></div></div>`;
}
const obData={};
function obStepHTML(i){
  const d=obData;
  if(i===0) return `<div class="form-grid">
    <div class="field"><label>Designer / Brand Name <span class="req">*</span></label><input name="brand" value="${esc(d.brand||"")}" required placeholder="e.g. Atelier Kano"></div>
    <div class="field"><label>Country <span class="req">*</span></label><select name="country"><option>Nigeria</option><option>Ghana</option><option>Senegal</option><option>Côte d’Ivoire</option><option>South Africa</option><option>United Kingdom</option><option>United States</option><option>Other</option></select></div>
    <div class="field full"><label>Short Brand Introduction <span class="req">*</span></label><textarea name="intro" placeholder="What does your house make, and what makes it yours?">${esc(d.intro||"")}</textarea></div></div>`;
  if(i===1) return `<div class="form-grid">
    <div class="field"><label>Contact Person <span class="req">*</span></label><input name="contact" value="${esc(d.contact||"")}" required placeholder="Full name"></div>
    <div class="field"><label>Email <span class="req">*</span></label><input name="email" type="email" value="${esc(d.email||"")}" required placeholder="you@yourhouse.com"></div>
    <div class="field"><label>Phone / WhatsApp</label><input name="phone" value="${esc(d.phone||"")}" placeholder="+234 …"></div>
    <div class="field"><label>Website / Social Media</label><input name="web" value="${esc(d.web||"")}" placeholder="Instagram, website…"></div></div>`;
  if(i===2) return `<div class="field"><label>Fashion Specialisations <span class="req">*</span></label>
    <div class="spec-checks">${CATEGORIES.slice(0,10).map(c=>`<button type="button" class="chip ${(d.specs||[]).includes(c.slug)?'on':''}" data-action="ob-spec" data-v="${c.slug}">${esc(c.name)}</button>`).join("")}</div>
    <p style="font-size:13px;color:var(--stone);margin-top:12px">Select all that apply — these shape your storefront collections.</p></div>
    <div class="form-grid" style="margin-top:18px"><div class="field"><label>Ready-to-Wear, Bespoke, or Both?</label>
    <select name="mode"><option>Both</option><option>Ready-to-Wear</option><option>Bespoke only</option></select></div>
    <div class="field"><label>Preferred Plan</label><select name="plan"><option>Starter</option><option>Growth</option><option>Premium</option><option>Not sure yet</option></select></div></div>`;
  return `<div class="form-grid">
    <div class="field full"><label>Portfolio / Sample Work <span class="req">*</span></label><textarea name="portfolio" placeholder="Share links to your strongest pieces, lookbook or Instagram highlights.">${esc(d.portfolio||"")}</textarea></div>
    <div class="field full"><label>Anything else we should know?</label><textarea name="notes" placeholder="Production capacity, lead times, countries you ship to…">${esc(d.notes||"")}</textarea></div></div>`;
}

function notFound(){
  return `<div class="fade-page wrap"><div class="empty" style="margin:80px 0"><p class="eyebrow">404</p><h3>This page has stepped out.</h3><p>The piece or designer you are looking for may have moved. Let us take you back to the collection.</p><br><a class="btn" href="/" data-nav>Return Home</a> <a class="btn ghost" href="/designers" data-nav>Browse Designers</a></div></div>`;
}

/* ---------- Enquiry ---------- */
function openEnquiry(productId=null, designerSlug=null){
  let p = productId? PRODUCTS.find(x=>x.id===productId) : null;
  let d = p? designerOf(p) : bySlug(DESIGNERS, designerSlug);
  state.enquiry={productId, designerSlug:(d&&d.slug)||"", qty: state.pd[productId]?.qty||1, size: state.pd[productId]?.size||"", colour: state.pd[productId]?.colour||p?.colours[0]||""};
  const drawer=$("#enquiryDrawer");
  drawer.innerHTML=`
    <div class="drawer-head"><div><p class="eyebrow">Direct Enquiry</p><h2>Enquire with Designer</h2></div>
    <button class="icon-btn" data-action="close-drawers" aria-label="Close enquiry">✕</button></div>
    <p style="color:var(--char);font-size:14px">A personal conversation, not a checkout. ${d?`Tell <b>${esc(d.name)}</b> what you have in mind — they reply directly.`:"Tell us who you would like to speak with."}</p>
    ${p?`<div class="enq-piece"><img src="${IMG(p.imgs[0])}" alt=""><div><b>${esc(p.name)}</b><span>${esc(d.name)} · ${esc(categoryName(p.category))}</span><span>${p.type==="Bespoke"? priceText(p)+" · "+p.timeline : priceText(p)}</span></div></div>`:""}
    <form id="enqForm" class="form-grid">
      <div class="field"><label>Your Name <span class="req">*</span></label><input name="name" required placeholder="Full name"></div>
      <div class="field"><label>Email <span class="req">*</span></label><input name="email" type="email" required placeholder="you@example.com"></div>
      <div class="field"><label>Country</label><input name="country" placeholder="Where will the piece be worn?"></div>
      <div class="field"><label>Designer</label><input value="${d?esc(d.name):""}" readonly placeholder="Select from a product or storefront"></div>
      <div class="field"><label>Selected Piece</label><input value="${p?esc(p.name):""}" readonly placeholder="—"></div>
      <div class="field"><label>Product Type</label><select name="ptype"><option>${p?esc(p.type):"General Enquiry"}</option><option>Ready-to-Wear</option><option>Bespoke</option><option>General Enquiry</option></select></div>
      ${p&&p.type==="Ready-to-Wear"?`<div class="field"><label>Quantity</label><input name="qty" type="number" min="1" value="${state.enquiry.qty}"></div>
      <div class="field"><label>Preferred Size</label><select name="size">${p.sizes.map(z=>`<option ${z===state.enquiry.size?'selected':''}>${esc(z)}</option>`).join("")}</select></div>`:""}
      ${p&&p.type==="Bespoke"?`<div class="field"><label>Preferred Size</label><input name="size" placeholder="e.g. EU 50 / M"></div>
      <div class="field"><label>Measurements</label><input name="measurements" placeholder="Chest, waist, shoulder… (or “happy to measure with guidance”)"></div>`:""}
      <div class="field"><label>Preferred Colour</label><input name="colour" value="${esc(state.enquiry.colour)}" placeholder="${p?esc(p.colours.join(", ")):"Your preference"}"></div>
      <div class="field"><label>Occasion / Timeline</label><input name="occasion" placeholder="e.g. Wedding in Dubai, March"></div>
      <div class="field full"><label>Message to Designer</label><textarea name="message" placeholder="Hello — I found your piece on asokunrin and would love to discuss…"></textarea></div>
      <div class="field full"><button class="btn gold" type="submit" style="justify-content:center">Send Enquiry</button>
      <p style="font-size:12px;color:var(--stone);text-align:center">Prototype: your enquiry stays in this browser demo. In production it is delivered directly to the designer.</p></div>
    </form>`;
  openDrawer("#enquiryDrawer");
  $("#enqForm").addEventListener("submit", e=>{
    e.preventDefault();
    const fd=new FormData(e.target);
    if(!fd.get("name")||!fd.get("email")){ toast("Please add your name and email so the designer can reply."); return; }
    drawer.innerHTML=`<div class="success-state"><div class="ring">✓</div>
      <p class="eyebrow">Enquiry Sent</p><h3>Thank you, ${esc(fd.get("name"))}.</h3>
      <p style="color:var(--char)">Your message${p?` about <b>${esc(p.name)}</b>`:""} is on its way to <b>${d?esc(d.name):"the designer"}</b>. Expect a personal reply — with fabric, sizing and next steps — within a few days.</p>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:26px;flex-wrap:wrap">
      <button class="btn" data-action="close-drawers">Continue Browsing</button>
      ${p?`<a class="btn ghost" href="/designers/${d.slug}/${p.id}" data-nav>Back to Piece</a>`:`<a class="btn ghost" href="/designers" data-nav>Meet Designers</a>`}</div></div>`;
    toast("Enquiry sent — the designer will reply directly.");
  });
}
function openDrawer(sel){ $(sel).classList.add("open"); $(sel).setAttribute("aria-hidden","false"); $("#drawerScrim").classList.add("on"); document.body.style.overflow="hidden"; }
function closeDrawers(){ $$(".drawer").forEach(d=>{d.classList.remove("open");d.setAttribute("aria-hidden","true");}); $("#drawerScrim").classList.remove("on"); document.body.style.overflow=""; }
function openBag(){
  const drawer=$("#bagDrawer");
  drawer.innerHTML=`<div class="drawer-head"><div><p class="eyebrow">Shopping Bag</p><h2>Your Bag</h2></div>
    <button class="icon-btn" data-action="close-drawers" aria-label="Close bag">✕</button></div>
    <div class="note-box">The asokunrin bag arrives with checkout in a future release. Today, every purchase begins with a conversation.</div>
    <div style="margin-top:24px;display:grid;gap:12px">
      ${[...wishlist].slice(0,3).map(id=>{const p=PRODUCTS.find(x=>x.id===id); if(!p) return ""; const d=designerOf(p);
        return `<div class="enq-piece" style="margin:0"><img src="${IMG(p.imgs[0])}" alt=""><div style="flex:1"><b>${esc(p.name)}</b><span>${esc(d.name)} · ${priceShort(p)}</span></div><button class="btn ghost" style="padding:10px 14px" data-action="enquire-product" data-id="${p.id}">Enquire</button></div>`;}).join("") || `<p style="color:var(--stone)">Your wishlist is empty — tap ♡ on any piece and it will wait for you here.</p>`}
    </div>
    <div style="display:flex;gap:10px;margin-top:26px;flex-wrap:wrap">
      <a class="btn" href="/wishlist" data-nav>My Wishlist</a>
      <a class="btn ghost" href="/" data-nav data-scroll="styles">Discover Pieces</a></div>`;
  openDrawer("#bagDrawer");
}

/* Lightbox */
let lbImgs=[], lbIdx=0, lbPid=null;
function openLightbox(imgs, idx, pid){ lbImgs=imgs; lbIdx=idx; lbPid=pid; updateLB(); $("#lightbox").classList.add("on"); $("#lightbox").setAttribute("aria-hidden","false"); document.body.style.overflow="hidden"; }
function updateLB(){ $("#lightboxImg").src=IMG(lbImgs[lbIdx]); $("#lightboxCounter").textContent=`${lbIdx+1} / ${lbImgs.length}`; }
function closeLightbox(){ $("#lightbox").classList.remove("on"); document.body.style.overflow=""; }

/* Modal */
function showModal(html){ $("#modalCard").innerHTML=`<button class="icon-btn modal-close" data-action="modal-close" aria-label="Close">✕</button>`+html; $("#modalWrap").classList.add("on"); }
function closeModal(){ $("#modalWrap").classList.remove("on"); }

/* ---------- Router ---------- */
function render(){
  const path = location.pathname;
  const params = new URLSearchParams(location.search);
  closeDrawers(); closeLightbox(); closeModal();
  $("#mobileMenu").classList.remove("open");
  clearInterval(state.heroTimer);
  let html="", title="asokunrin — Where African Menswear Meets the World";
  const seg = path.split("/").filter(Boolean);
  if(path==="/"){ html=viewHome(); }
  else if(seg[0]==="styles" && seg[1]){ state.cat={type: seg[1]==="ready-to-wear"?"Ready-to-Wear":seg[1]==="bespoke"?"Bespoke":"All", sort:state.cat.sort, price:"all", designer:"all", avail:"all", shown:12}; html=viewCategory(seg[1]); title=`${seg[1]==="ready-to-wear"?"Ready-to-Wear":seg[1]==="bespoke"?"Bespoke Fashion":categoryName(seg[1])} — asokunrin`; }
  else if(path==="/designers"){ html=viewDesigners(); title="Designers — asokunrin"; }
  else if(seg[0]==="designers" && seg[1] && seg[2]){ html=viewProduct(seg[1], seg[2]); const p=PRODUCTS.find(x=>x.id===seg[2]); if(p) title=`${p.name} — asokunrin`; }
  else if(seg[0]==="designers" && seg[1]){ state.storeTab="all"; html=viewStore(seg[1]); const d=bySlug(DESIGNERS,seg[1]); if(d) title=`${d.name} — asokunrin`; }
  else if(path==="/search"){ html=viewSearch(params.get("q")||""); title=`Search: ${params.get("q")||""} — asokunrin`; }
  else if(path==="/wishlist"){ html=viewWishlist(); title="Wishlist — asokunrin"; }
  else if(path==="/sell-on-asokunrin"){ html=viewSell(); title="Sell on asokunrin — Take Your Craft to the World"; }
  else if(path==="/become-a-designer"){ html=viewOnboard(); title="Become a Designer — asokunrin"; }
  else html=notFound();
  document.title=title;
  $("#app").innerHTML=html;
  if(path==="/") startHero();
  if(path==="/become-a-designer") renderObStep(0);
  initReveal();
  const rc=$("#resultCount"); if(rc) rc.textContent = `${$(".pgrid")? $$(".pcard").length:0} shown`;
}
function initReveal(){
  const els=$$(".reveal"); if(!("IntersectionObserver" in window)){ els.forEach(e=>e.classList.add("in")); return; }
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target);} }),{threshold:.08});
  els.forEach(e=>io.observe(e));
}
function refreshCategoryResults(){
  const path=location.pathname; const seg=path.split("/").filter(Boolean);
  let base;
  if(path==="/search") base=PRODUCTS;
  else if(seg[1]==="ready-to-wear") base=PRODUCTS.filter(p=>p.type==="Ready-to-Wear");
  else if(seg[1]==="bespoke") base=PRODUCTS.filter(p=>p.type==="Bespoke");
  else base=PRODUCTS.filter(p=>p.category===seg[1]);
  const opts={...state.cat, q: path==="/search"? state.searchQ:""};
  const list=filterProducts(base, opts);
  const host=$("#catResults"); if(host) host.innerHTML=resultsHTML(list, list.slice(0,state.cat.shown));
  const rc=$("#resultCount"); if(rc) rc.textContent=`${list.length} piece${list.length===1?"":"s"}`;
}
function renderObStep(i){
  state.obStep=i;
  const body=$("#obBody"); if(!body) return;
  body.innerHTML=obStepHTML(i);
  $$("#obSteps span").forEach((s,k)=>{ s.className = k<i? "done" : k===i? "on":""; });
  $("#obBack").style.display = i===0? "none":"inline-flex";
  $("#obNext").textContent = i===3? "Submit Application" : "Continue";
}
function collectOb(){
  const f=$("#obForm"); if(!f) return;
  new FormData(f).forEach((v,k)=>{ if(k!=="specs") obData[k]=v; });
  obData.specs=$$(".spec-checks .chip.on").map(c=>c.dataset.v);
}

/* ---------- Global events ---------- */
document.addEventListener("click", e=>{
  const navA = e.target.closest("[data-nav]");
  if(navA){
    e.preventDefault();
    const href=navA.getAttribute("href"); const scroll=navA.dataset.scroll;
    if(scroll && location.pathname==="/" && href==="/"){ const el=document.getElementById(scroll); if(el) el.scrollIntoView({behavior:"smooth"}); }
    else if(scroll && href==="/"){ navigate("/"); setTimeout(()=>{const el=document.getElementById(scroll); if(el) el.scrollIntoView({behavior:"smooth"});},80); }
    else navigate(href);
    return;
  }
  const el = e.target.closest("[data-action]");
  if(!el) return;
  const a=el.dataset.action;
  if(a==="menu") $("#mobileMenu").classList.add("open");
  if(a==="menu-close") $("#mobileMenu").classList.remove("open");
  if(a==="search"){ $("#searchOverlay").classList.add("on"); setTimeout(()=>$("#searchInput").focus(),80); }
  if(a==="search-close") $("#searchOverlay").classList.remove("on");
  if(a==="search-tag"){ $("#searchOverlay").classList.remove("on"); navigate("/search?q="+encodeURIComponent(el.dataset.q)); }
  if(a==="account") showModal(`<p class="eyebrow">Account</p><h3>Welcome to asokunrin</h3><p style="color:var(--char)">Accounts arrive with checkout. For now, your wishlist lives in this browser and every order begins with an enquiry.</p><div style="display:flex;gap:10px;margin-top:22px;flex-wrap:wrap"><a class="btn" href="/wishlist" data-nav onclick="document.getElementById('modalWrap').classList.remove('on')">View Wishlist</a><a class="btn ghost" href="/become-a-designer" data-nav onclick="document.getElementById('modalWrap').classList.remove('on')">Become a Designer</a></div>`);
  if(a==="bag") openBag();
  if(a==="close-drawers") closeDrawers();
  if(a==="wish"){
    e.preventDefault(); e.stopPropagation();
    const id=el.dataset.id; const p=PRODUCTS.find(x=>x.id===id);
    if(wishlist.has(id)){ wishlist.delete(id); toast(`Removed “${p.name}” from your wishlist.`); }
    else{ wishlist.add(id); toast(`Saved “${p.name}” to your wishlist ♡`); }
    saveWish(); render();
  }
  if(a==="card-prev"){ e.preventDefault(); e.stopPropagation(); cycleCard(el.dataset.id,-1); }
  if(a==="card-next"){ e.preventDefault(); e.stopPropagation(); cycleCard(el.dataset.id,1); }
  if(a==="hero-dot") setHero(Number(el.dataset.i));
  if(a==="enquire-product"){ openEnquiry(el.dataset.id); }
  if(a==="enquire-designer"){ openEnquiry(null, el.dataset.id); }
  if(a==="follow-designer"){ const d=bySlug(DESIGNERS,el.dataset.id); toast(`Following ${d.name} — new pieces will appear in your feed.`); el.textContent="✓ Following"; }
  if(a==="share"){
    const url=location.origin+location.pathname;
    if(navigator.share){ navigator.share({title:el.dataset.title||"asokunrin", url}).catch(()=>{}); }
    else if(navigator.clipboard){ navigator.clipboard.writeText(url).then(()=>toast("Link copied — share this piece with the world.")); }
    else toast(url);
  }
  if(a==="social"){ e.preventDefault(); toast("Follow @asokunrin — social links open with launch."); }
  if(a==="footer-info"){ e.preventDefault(); const [t,b]=el.dataset.info.split("|"); showModal(`<p class="eyebrow">asokunrin</p><h3>${esc(t)}</h3><p style="color:var(--char)">${esc(b)}</p>`); }
  if(a==="modal-close") closeModal();
  if(a==="lightbox-close") closeLightbox();
  if(a==="lightbox-prev"){ lbIdx=(lbIdx-1+lbImgs.length)%lbImgs.length; updateLB(); }
  if(a==="lightbox-next"){ lbIdx=(lbIdx+1)%lbImgs.length; updateLB(); }
  if(a==="pd-open-lb" && !e.target.closest(".car-btn")){ const p=PRODUCTS.find(x=>x.id===location.pathname.split("/").pop()); if(p) openLightbox(p.imgs, state.pd[p.id].img, p.id); }
  if(a==="pd-prev"||a==="pd-next"){
    e.preventDefault(); e.stopPropagation();
    const p=PRODUCTS.find(x=>x.id===location.pathname.split("/").pop()); if(!p) return;
    const s=state.pd[p.id]; s.img=(s.img+(a==="pd-next"?1:-1)+p.imgs.length)%p.imgs.length;
    $("#pdMainImg").src=IMG(p.imgs[s.img]);
    $$(".pd-thumbs button").forEach((b,k)=>b.classList.toggle("on",k===s.img));
  }
  if(a==="pd-thumb"){
    const p=PRODUCTS.find(x=>x.id===location.pathname.split("/").pop()); if(!p) return;
    state.pd[p.id].img=Number(el.dataset.i);
    $("#pdMainImg").src=IMG(p.imgs[state.pd[p.id].img]);
    $$(".pd-thumbs button").forEach((b,k)=>b.classList.toggle("on",k===state.pd[p.id].img));
  }
  if(a==="pd-colour"){
    const p=PRODUCTS.find(x=>x.id===location.pathname.split("/").pop()); if(!p) return;
    state.pd[p.id].colour=el.dataset.v; $("#pdColourName").textContent=el.dataset.v;
    $$(".swatch").forEach(s=>s.classList.toggle("on",s===el));
  }
  if(a==="pd-size"){
    const p=PRODUCTS.find(x=>x.id===location.pathname.split("/").pop()); if(!p) return;
    state.pd[p.id].size=el.dataset.v;
    $$(".size-btn").forEach(s=>s.classList.toggle("on",s===el));
  }
  if(a==="pd-qty"){
    const p=PRODUCTS.find(x=>x.id===location.pathname.split("/").pop()); if(!p) return;
    const s=state.pd[p.id]; s.qty=Math.max(1, Math.min(p.stock||9, s.qty+Number(el.dataset.d)));
    $("#pdQty").textContent=s.qty;
  }
  if(a==="f-type"){ state.cat.type=el.dataset.v; state.cat.shown=12; $$("[data-action='f-type']").forEach(c=>c.classList.toggle("on",c===el)); refreshCategoryResults(); }
  if(a==="load-more"){ state.cat.shown+=12; refreshCategoryResults(); }
  if(a==="d-country"){
    const v=el.dataset.v; $$("[data-action='d-country']").forEach(c=>c.classList.toggle("on",c===el));
    let list=DESIGNERS;
    if(v==="featured") list=DESIGNERS.filter(d=>d.featured);
    else if(v==="new") list=[...DESIGNERS].sort((x,y)=>y.joined.localeCompare(x.joined));
    else if(v!=="all") list=DESIGNERS.filter(d=>d.country===v);
    $("#designerGrid").innerHTML=list.map(designerCard).join("") || `<div class="empty"><h3>No houses here yet.</h3></div>`;
  }
  if(a==="store-tab"){ state.storeTab=el.dataset.v; render(); }
  if(a==="ob-spec"){ el.classList.toggle("on"); }
  if(a==="ob-back"){ collectOb(); renderObStep(Math.max(0,(state.obStep||0)-1)); }
  if(a==="ob-next"){
    collectOb(); const i=state.obStep||0;
    if(i===0 && !obData.brand){ toast("Please add your designer or brand name."); return; }
    if(i===1 && (!obData.contact||!obData.email)){ toast("Please add a contact person and email."); return; }
    if(i===3){
      $("#app").innerHTML=`<div class="fade-page wrap" style="max-width:760px;padding-top:70px"><div class="success-state">
        <div class="ring">✓</div><p class="eyebrow">Application Received</p>
        <h3>Welcome to the house of asokunrin${obData.brand?`, ${esc(obData.brand)}`:""}.</h3>
        <p style="color:var(--char)">Thank you — our team will review your application and reply to <b>${esc(obData.email||"your email")}</b> within a few working days with next steps for your storefront.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:26px;flex-wrap:wrap"><a class="btn" href="/sell-on-asokunrin" data-nav>View Designer Plans</a><a class="btn ghost" href="/" data-nav>Explore the Marketplace</a></div></div></div>`;
      window.scrollTo({top:0}); return;
    }
    renderObStep(i+1);
  }
});
document.addEventListener("change", e=>{
  const el=e.target.closest("[data-action]"); if(!el) return;
  const a=el.dataset.action;
  if(a==="f-sort"){ state.cat.sort=el.value; state.cat.shown=12; refreshCategoryResults(); }
  if(a==="f-price"){ state.cat.price=el.value; state.cat.shown=12; refreshCategoryResults(); }
  if(a==="f-designer"){ state.cat.designer=el.value; state.cat.shown=12; refreshCategoryResults(); }
  if(a==="f-avail"){ state.cat.avail=el.value; state.cat.shown=12; refreshCategoryResults(); }
});
$("#searchForm").addEventListener("submit", e=>{ e.preventDefault(); const q=$("#searchInput").value.trim(); $("#searchOverlay").classList.remove("on"); if(q) navigate("/search?q="+encodeURIComponent(q)); });
$("#newsForm").addEventListener("submit", e=>{ e.preventDefault(); toast("Welcome to The asokunrin Letter — first word on new designers & collections."); e.target.reset(); });
$("#currencySelect").addEventListener("change", e=>{ currency=e.target.value; localStorage.setItem("asu_currency",currency); toast(`Prices now shown in ${currency}.`); render(); });
$("#modalWrap").addEventListener("click", e=>{ if(e.target.id==="modalWrap") closeModal(); });
document.addEventListener("keydown", e=>{
  if(e.key==="Escape"){ closeDrawers(); closeLightbox(); closeModal(); $("#searchOverlay").classList.remove("on"); $("#mobileMenu").classList.remove("open"); }
  if($("#lightbox").classList.contains("on")){
    if(e.key==="ArrowRight"){ lbIdx=(lbIdx+1)%lbImgs.length; updateLB(); }
    if(e.key==="ArrowLeft"){ lbIdx=(lbIdx-1+lbImgs.length)%lbImgs.length; updateLB(); }
  }
});
window.addEventListener("popstate", ()=>render());

/* Announcement rotation */
const NOTES=["The Ceremonial Collection has arrived — new agbada pieces from our featured designers","Bespoke commissions now open — made to your measurements by master tailors","Designers: applications for our founding cohort are open"];
let noteI=0; setInterval(()=>{ noteI=(noteI+1)%NOTES.length; const t=$("#announceText"); if(t) t.textContent=NOTES[noteI]; },6000);

$("#currencySelect").value=currency;
updateWishBadge();
render();
