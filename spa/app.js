
/* =====================================================================
   FAMEVEST — data from Reachworth-dataset-2026-11-25-v3.xlsx (#rwdata).
   All figures USD. Rules (dataset Readme):
   Exact = stated by source · Floor (at least) = "$10M+" · Range = ranked at low end
   Undisclosed = shown as "—", excluded from financial rankings (never $0)
   Portfolio value = combined value of a creator's ACTIVE companies at ranking
   value; a brand inside a parent with a disclosed valuation counts once (in the
   parent). Not net worth, not equity.
   Optional per-row fields: logo (company), photo (creator), cur/orig (original currency).
   ===================================================================== */
const DATA=window.FV_DATA||JSON.parse(document.getElementById("rwdata").textContent);

const BRAND="Famevest", NEWSLETTER="Famevest Weekly", BASE_URL="https://famevest.com"; // domain: confirm before launch
const BIZ=DATA.businesses, CREATORS=DATA.creators, LINKS=DATA.links, ACT=DATA.activity, SRC=DATA.sources;
const B=Object.fromEntries(BIZ.map(b=>[b.id,b])), C=Object.fromEntries(CREATORS.map(c=>[c.id,c]));
const COUNTRY={AE:"United Arab Emirates",AR:"Argentina",AU:"Australia",BD:"Bangladesh",BR:"Brazil",CA:"Canada",CN:"China",DE:"Germany",ES:"Spain",FI:"Finland",FR:"France",GB:"United Kingdom",HK:"Hong Kong",ID:"Indonesia",IE:"Ireland",IL:"Israel",IN:"India",IT:"Italy",JP:"Japan",KR:"South Korea",KW:"Kuwait",LB:"Lebanon",MX:"Mexico",MY:"Malaysia",NL:"Netherlands",PE:"Peru",PH:"Philippines",PK:"Pakistan",PL:"Poland",SA:"Saudi Arabia",SE:"Sweden",SG:"Singapore",TW:"Taiwan",US:"United States"};
const cn=c=>COUNTRY[c]||c||"—";
/* Creators imported without a category are labelled by their main business sector instead of "Other". */
const oth=c=>c.niche==="Other"&&c.sector,nicheL=c=>oth(c)?c.sector:c.niche,catA=(c,cls="")=>oth(c)?`<a${cls?` class="${cls}"`:""} href="#index?sector=${encodeURIComponent(c.sector)}">${esc(c.sector)}</a>`:null;
const PLAT={youtube:"YouTube",instagram:"Instagram",tiktok:"TikTok",twitch:"Twitch",podcast:"Podcast",newsletter:"Newsletter",x:"X"};

BIZ.forEach(b=>{b.links=[];b.children=[];b.acts=[]});
CREATORS.forEach(c=>{c.links=[];c.acts=[]});
LINKS.forEach(l=>{B[l.b].links.push(l);C[l.c].links.push(l)});
BIZ.forEach(b=>{if(b.parent)B[b.parent].children.push(b)});
ACT.forEach(a=>{(a.about==="Business"?B[a.ref]:C[a.ref]).acts.push(a)});
ACT.sort((a,b)=>b.date.localeCompare(a.date));
// company financial rank: active companies with a disclosed ranking value (competition ranking; ties share a rank)
BIZ.forEach(b=>{b.rv=b.active&&b.rank>0?b.rank:null});
BIZ.forEach(b=>{b.raisedV=b.rstatus==="Amount"?b.raised:null; b.est=b.vtype==="Range"||(b.vtype==="Exact"&&b.cls==="Estimated")});
CREATORS.forEach(c=>{
  const act=c.links.map(l=>B[l.b]).filter(b=>b.active);
  const sec={};act.forEach(b=>sec[b.sector]=(sec[b.sector]||0)+1);
  c.sector=Object.entries(sec).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]||B[c.links[0].b].sector;
  c.biz=c.links.map(l=>B[l.b]).sort((a,b)=>(b.active-a.active)||((b.vlow||0)-(a.vlow||0))||a.name.localeCompare(b.name));
  c.n=c.biz.length;
  c.pvV=c.pv>0?c.pv:null;
  c.hasFloor=act.some(b=>b.rank>0&&b.vtype==="Floor (at least)");
  c.est=act.some(b=>b.rank>0&&b.est);
  c.valN=c.biz.filter(b=>b.vtype!=="Undisclosed").length; c.raisedCovN=c.biz.filter(b=>b.rstatus==="Amount").length;
  // capital raised: combined disclosed amounts of active companies (each company counted once)
  const ids=new Set(act.map(b=>b.id));const amt=act.filter(b=>b.rstatus==="Amount"&&!(b.parent&&b.rank===0&&ids.has(b.parent))); // subsidiaries counted inside a parent in the same portfolio roll up into it
  c.raisedV=amt.length?amt.reduce((s,b)=>s+b.raised,0):null; c.raisedN=amt.length; c.raisedCovN=amt.length; c.raisedParts=amt.sort((a,b)=>b.raised-a.raised);
  c.raisedSkip=act.filter(b=>b.rstatus==="Amount"&&!amt.includes(b)); c.raisedUnd=act.filter(b=>b.rstatus==="Undisclosed").length;
});
// Rankings are sequential (1, 2, 3...): equal values are ordered by capital raised, then name.
BIZ.filter(b=>b.rv).sort((a,b)=>(b.rv-a.rv)||((b.raisedV||0)-(a.raisedV||0))||a.name.localeCompare(b.name)).forEach((b,i)=>b.pos=i+1);
CREATORS.filter(c=>c.pvV).sort((a,b)=>(b.pvV-a.pvV)||((b.raisedV||0)-(a.raisedV||0))||a.name.localeCompare(b.name)).forEach((c,i)=>c.pos=i+1);

/* =====================================================================
   HELPERS
   ===================================================================== */
const $=(s,el=document)=>el.querySelector(s);
const $$=(s,el=document)=>[...el.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TODAY=(()=>{const d=new Date();d.setHours(0,0,0,0);return d})();
const D=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const fmt=(d,o={month:"short",day:"numeric",year:"numeric"})=>(typeof d==="string"?D(d):d).toLocaleDateString("en-US",o);
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const uniq=a=>[...new Set(a)];
function usd(n){if(n==null)return null;const t=(v,s)=>"$"+String(+v.toFixed(2))+s;return n>=1e9?t(n/1e9,"B"):n>=1e6?t(n/1e6,"M"):n>=1e3?t(n/1e3,"K"):"$"+n}
function rel(s){if(!s)return"—";const d=Math.floor((TODAY-D(s))/864e5);if(d<0)return fmt(s);if(d===0)return"Today";if(d<7)return d+"d ago";if(d<30)return Math.floor(d/7)+"w ago";if(d<365)return Math.max(1,Math.floor(d/30.44))+"mo ago";return Math.floor(d/365)+"y+ ago"}
const relCell=s=>s?`<span data-tip="${esc(fmt(s,{weekday:"short",month:"long",day:"numeric",year:"numeric"}))}" tabindex="0">${rel(s)}</span>`:`<span class="na">—</span>`;
const NA=(why="Undisclosed: no figure has been reported. Not zero.")=>`<span class="na" data-tip="${esc(why)}" tabindex="0">—</span>`;
function valText(b){if(b.vtype==="Undisclosed")return null;if(b.vtype==="Floor (at least)")return usd(b.vlow)+"+";if(b.vtype==="Range")return usd(b.vlow)+"–"+usd(b.vhigh);return usd(b.vlow)}
function valTip(b){const as=b.vasof?` As of ${fmt(b.vasof)}.`:"";
  if(b.vtype==="Floor (at least)")return `Lower bound: at least ${usd(b.vlow)}, supported by reported funding or revenue.${as}`;
  if(b.vtype==="Range")return `Estimate: reported range ${usd(b.vlow)}–${usd(b.vhigh)}, ranked at the low end.${as}`;
  if(b.est)return `Estimated valuation: ${usd(b.vlow)}.${as}`; return `Reported valuation.${as}`}
function valCell(b,showParent=true){const v=valText(b);if(!v)return NA();
  const inParent=b.parent&&b.rank===0;
  return `<span class="${b.est?"est":""}" data-tip="${esc(valTip(b)+(inParent?` Counted inside ${B[b.parent].name}'s valuation, so excluded from rankings.`:""))}" tabindex="0">${b.est?"~":""}${v}</span>${showParent&&inParent?`<small class="faint" style="display:block;font-size:11px">in ${esc(B[b.parent].name)}</small>`:""}`}
function raisedCell(b){if(b.rstatus==="Amount")return `<span data-tip="${esc(b.raisedNote||"Total disclosed external capital raised (USD).")}" tabindex="0">${usd(b.raised)}</span>`;if(b.rstatus==="Bootstrapped")return NA("Bootstrapped: no outside capital reported. Details on the profile.");return NA("Undisclosed: no capital raised figure reported.")}
const pvText=c=>c.pvV?usd(c.pvV)+(c.hasFloor?"+":""):null;
function pvCell(c){const v=pvText(c);if(!v)return NA(c.links.every(l=>!B[l.b].active)?"No active companies.":"Undisclosed: none of this creator's active companies has a disclosed value.");
  return `<span class="${c.est?"est":""}" data-tip="${esc("Combined disclosed valuations of "+c.name+"'s active companies. Not personal net worth or equity value."+(c.est?" ~ includes estimates.":"")+(c.hasFloor?" + includes lower bounds (at least).":"")+` Disclosed valuations for ${c.valN} of ${c.n} companies.`)}" tabindex="0">${c.est?"~":""}${v}</span>`}
function craisedCell(c){if(c.raisedV==null)return NA("No disclosed capital raised across this creator's active companies.");
  return `<span data-tip="${esc(`Disclosed capital raised: ${c.raisedParts.map(b=>b.name+" "+usd(b.raised)).join(" + ")}.${c.raisedSkip.length?` ${c.raisedSkip.map(b=>b.name).join(", ")} is counted inside its parent, not added again.`:""}${c.raisedUnd?` ${c.raisedUnd} undisclosed.`:""}`)}" tabindex="0">${usd(c.raisedV)}</span>`}
const statusPill=s=>`<span class="pill ds-${s}" data-tip="${s==="Verified"?"Reviewed and verified by Famevest.":s==="Disputed"?"Some facts on this profile are disputed.":"Sourced, not yet independently verified by Famevest."}" tabindex="0">${s}</span>`;
const activePill=b=>`<span class="pill ${b.active?"st-Active":"st-Inactive"}">${b.active?"Active":"Inactive"}</span>`;
function track(name,props={}){try{(window.dataLayer=window.dataLayer||[]).push({event:name,...props,utm:UTM})}catch(e){}}
const UTM=(()=>{try{const p=new URLSearchParams(location.search);return Object.fromEntries([...p].filter(([k])=>k.startsWith("utm_")||k==="ref"))}catch(e){return{}}})();
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const sstore={get(k,d){try{return JSON.parse(sessionStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let follows=new Set(store.get("fv-follows",[]));
/* Emails and form answers go to Supabase (see fvSend below and supabase/schema.sql). Permissions are kept separate: newsletter, alerts (per profile), report, gaply. */
const ME={get email(){return store.get("fv-email","")},set email(v){store.set("fv-email",v)}};
const PAGE=()=>(location.pathname+location.hash).slice(0,300);
const lc=v=>(v||"").trim().toLowerCase(), okEmail=v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const HP=`<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">`;
/* Supabase: insert-only REST calls. window.FV_SB={url,key} is set at build time (config/supabase.json).
   Returns "ok" (saved, or already saved), "err" (failed) or "off" (not configured yet: form data stays in this browser only). */
function fvSend(table,row){const c=window.FV_SB||{};if(!c.url||!c.key)return Promise.resolve("off");
  const h={"Content-Type":"application/json","apikey":c.key,"Prefer":"return=minimal"};if(/^eyJ/.test(c.key))h.Authorization="Bearer "+c.key;
  return fetch(c.url.replace(/\/+$/,"")+"/rest/v1/"+table,{method:"POST",headers:h,body:JSON.stringify(row)}).then(r=>r.ok||r.status===409?"ok":"err").catch(()=>"err")}
const META=()=>({page:PAGE(),utm:Object.keys(UTM).length?UTM:null});
function capture(p){const em=lc(p.email||ME.email);if(!em)return Promise.resolve("off");ME.email=em;
  try{const q=store.get("fv-captures",[]);q.push({...p,email:em,ts:new Date().toISOString(),page:PAGE()});store.set("fv-captures",q.slice(-50))}catch(e){}
  track("email_capture",{source:p.source,newsletter:!!p.newsletter,alert:p.alert||null,report:!!p.report,gaply:!!p.gaply});
  const m=META(),jobs=[];
  if(p.newsletter)jobs.push(fvSend("subscribers",{email:em,source:(p.source||"site").slice(0,80),...m}));
  if(p.alert)jobs.push(fvSend("follows",{email:em,entity:p.alert,entity_name:p.name||null,page:m.page}));
  if(p.report)jobs.push(fvSend("submissions",{form:"tool_report",email:em,payload:{...p.report,newsletter:!!p.newsletter,gaply_contact:!!p.gaply},...m}));
  return Promise.all(jobs).then(r=>r.includes("err")?"err":r.includes("ok")?"ok":"off")}
function busy(f,on){const b=f.querySelector("button:not([type=button])");if(!b)return;if(on){b.dataset.t=b.textContent;b.disabled=true;b.textContent="Sending…"}else{b.disabled=false;if(b.dataset.t)b.textContent=b.dataset.t}}
function fd(f){const o={};new FormData(f).forEach((v,k)=>{if(k==="website")return;v=typeof v==="string"?v.trim():v.name;o[k]=o[k]===undefined?v:[].concat(o[k],v)});return o}
const FAIL="Something went wrong and your message wasn't sent. Please try again in a moment.";
const ROLES=["Creator","Founder or operator","Talent manager or agency","Investor","Brand or platform","Journalist or researcher","Other"];
function profileStep(src){return `<form class="pstep" data-kind="profile" data-src="${src}"><div class="pstep-h">Help us tailor your emails <span class="faint">(optional)</span></div>
  <label class="flabel">I am a</label><select class="sel" name="role" style="width:100%"><option value="">Prefer not to say</option>${ROLES.map(r=>`<option>${r}</option>`).join("")}</select>
  <label class="flabel">Interested in</label><div class="ichips">${["Creator businesses","Launches","Investments","Acquisitions","Founder interviews","Industry events"].map(t=>`<label><input type="checkbox" name="int" value="${t}"><span>${t}</span></label>`).join("")}</div>
  <div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-dark">Save</button><button type="button" class="btn btn-text" data-close-step>Skip</button></div></form>`}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("show"),2300)}
function hl(t,q){t=String(t);if(!q)return esc(t);const i=t.toLowerCase().indexOf(q);if(i<0)return esc(t);return esc(t.slice(0,i))+"<mark>"+esc(t.slice(i,i+q.length))+"</mark>"+esc(t.slice(i+q.length))}
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
const PAL=["#F9F1E6","#FBF3E8","#F9F1E6","#F6EDDE","#FFF9EF","#F6EDDE","#F9F1E6"];
function initials(name){const w=name.replace(/\(.*?\)/g,"").replace(/[^\p{L}\p{N}\s]/gu,"").trim().split(/\s+/).filter(Boolean);return ((w[0]?.[0]||"")+(w[1]?.[0]||"")).toUpperCase()||name[0]}
function initialsSVG(name,size,round){const bg=PAL[hash(name)%PAL.length];return `<svg class="${round?"ph":"sq"}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" style="${round?"":"border:0"}"><rect width="100" height="100" rx="${round?50:22}" fill="${bg}"/><text x="50" y="62" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="${initials(name).length>1?34:40}" fill="#111">${esc(initials(name))}</text></svg>`}
// creator photo (falls back to initials if missing or blocked)
function photo(c,size=28){return `<span class="av av-r" style="width:${size}px;height:${size}px">${initialsSVG(c.name,size,true)}${c.photo?`<img src="${esc(c.photo)}" width="${size}" height="${size}" alt=""${c.photoCredit?` title="Photo: ${esc(c.photoCredit)}"`:""} loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:""}</span>`}
// company logo (falls back to initials tile)
function logo(b,size=28){const fav=b.logo&&b.logo.includes("icons.duckduckgo.com");return `<span class="av av-s${fav?" fav":""}" style="width:${size}px;height:${size}px">${initialsSVG(b.name,size,false)}${b.logo?`<img src="${esc(b.logo)}" width="${size}" height="${size}" alt=""${b.logoCredit?` title="Logo: ${esc(b.logoCredit)}"`:""} loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:""}</span>`}
// portfolio chip: logo + name (Index shows one, then +X)
function pchip(b){return `<a class="pfc" href="#company-${b.id}" data-tip="${esc(b.name+(b.active?"":" (inactive)")+(valText(b)?" · "+(b.est?"~":"")+valText(b):""))}">${logo(b,20)}<span>${esc(b.name)}</span></a>`}
function cchip(c){return `<a class="pfc" href="#creator-${c.id}" data-tip="${esc(c.name)}">${photo(c,20)}<span>${esc(c.name)}</span></a>`}
function chip(b,dx){return `<a class="lg ${b.logo?"":"txt"} ${dx?"dx":""}" href="#company-${b.id}" data-tip="${esc(b.name+(b.active?"":" (inactive)"))}" data-tapfirst>${b.logo?`<img src="${esc(b.logo)}" alt="${esc(b.name)}" loading="lazy" onerror="this.parentNode.classList.add('txt');this.parentNode.textContent=${esc(JSON.stringify(b.name))}">`:esc(b.name)}</a>`}
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return u}};
{const M=window.FV_MEDIA||{};Object.entries(M.creators||{}).forEach(([id,m])=>{if(C[id])Object.assign(C[id],{photo:m.url,photoCredit:m.credit})});Object.entries(M.companies||{}).forEach(([id,m])=>{if(B[id]&&!(m.site&&B[id].logo))Object.assign(B[id],{logo:m.url,logoCredit:m.credit})})}
{const X=window.FV_EXTRA||{};Object.entries(X.creators||{}).forEach(([id,x])=>{if(C[id])C[id].x=x});Object.entries(X.companies||{}).forEach(([id,x])=>{if(B[id])B[id].x=x})}
const SOCL={website:"Website",instagram:"Instagram",youtube:"YouTube",tiktok:"TikTok",x:"X",linkedin:"LinkedIn"};
const SOCI={"website": "<path d=\"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8ZM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4ZM4.3 14a8 8 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4Zm.8 2h2.9c.3 1.3.8 2.5 1.4 3.6A8 8 0 0 1 5.1 16ZM8 8H5.1a8 8 0 0 1 4.3-3.6C8.8 5.5 8.3 6.7 8 8Zm4 12c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4Zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4Zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6Zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8 8 0 0 1 0 4Z\"/>", "instagram": "<path d=\"M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM12 3.6c2.7 0 3 0 4.1.1 2.7.1 4 1.4 4.1 4.1.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c-.1 2.7-1.4 4-4.1 4.1-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-2.7-.1-4-1.4-4.1-4.1C3.7 15 3.6 14.7 3.6 12s0-3 .1-4.1C3.8 5.2 5.1 3.9 7.9 3.8 9 3.6 9.3 3.6 12 3.6ZM12 2C9.3 2 8.9 2 7.9 2.1 4.2 2.2 2.2 4.2 2.1 7.9 2 8.9 2 9.3 2 12s0 3.1.1 4.1c.1 3.7 2.1 5.7 5.8 5.8 1 .1 1.4.1 4.1.1s3.1 0 4.1-.1c3.7-.1 5.7-2.1 5.8-5.8.1-1 .1-1.4.1-4.1s0-3.1-.1-4.1c-.1-3.7-2.1-5.7-5.8-5.8C15.1 2 14.7 2 12 2Z\"/>", "youtube": "<path d=\"M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15V9l5.8 3z\"/>", "tiktok": "<path d=\"M16.6 2h-3.4v13.6a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.3a6.3 6.3 0 1 0 5.4 6.3V8.8a8 8 0 0 0 4.6 1.5V6.9a4.6 4.6 0 0 1-4.6-4.9Z\"/>", "x": "<path d=\"M17.8 3h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.8 3h6.4l4.4 5.9zm-1.1 16.2h1.7L7.4 4.7H5.6z\"/>", "linkedin": "<path d=\"M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3zM10 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.3c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8V21h-4z\"/>"};
function linkRow(x,name){if(!x)return "";const ks=Object.keys(SOCL).filter(k=>x[k]);if(!ks.length)return "";
  return `<div class="plinks">${ks.map(k=>`<a href="${esc(x[k])}" target="_blank" rel="noopener" data-tip="${esc(name)} on ${SOCL[k]}" aria-label="${esc(name)} on ${SOCL[k]}"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">${SOCI[k]}</svg>${k==="website"?`<span>${esc(host(x[k]))}</span>`:""}</a>`).join("")}</div>`}
const srcA=(u,label="Source")=>u?`<a class="msrc" href="${esc(u)}" target="_blank" rel="noreferrer" data-tip="${esc((SRC[u]?.[1]||host(u)))}">${label} ↗</a>`:"";
const fmtN=n=>n>=1e9?(n/1e9).toFixed(n>=1e10?0:1).replace(/\.0$/,"")+"B":n>=1e6?(n/1e6).toFixed(n>=1e8?0:1).replace(/\.0$/,"")+"M":n>=1e3?Math.round(n/1e3)+"K":String(n);
function xBlock(x,kind){if(!x)return "";const soc=Object.keys(SOCL).filter(k=>x[k]);
  return `${x.bio?`<p class="xbio">${esc(x.bio)}</p>`:""}${x.audience_total?`<div class="xsoc">${x.audience_total?`<span>${fmtN(x.audience_total)} followers across platforms${x.audience_as_of?` · ${esc(x.audience_as_of)}`:""}</span>`:""}${srcA(x.src)}</div>`:""}`}
function relScore(a,b){let s=0;if(a.niche&&a.niche===b.niche)s+=3;const sa=new Set(a.biz.map(z=>z.sector));s+=2*b.biz.filter(z=>sa.has(z.sector)).length;if(a.country===b.country)s+=1;
  if(a.pvV&&b.pvV)s+=Math.max(0,2-Math.abs(Math.log10(a.pvV)-Math.log10(b.pvV)));return s}
BIZ.forEach(b=>{if(!b.logo&&b.web){const h=host(b.web);if(h&&h.includes("."))b.logo="https://icons.duckduckgo.com/ip3/"+h+".ico"}});
function srcItem(u){const s=SRC[u];return `<a class="li" href="${esc(u)}" target="_blank" rel="noreferrer"><div class="t"><b>${esc(s?s[0]:host(u))}</b><span>${esc(s?.[1]||host(u))}${s?.[2]?" · "+fmt(s[2]):""}</span></div><span class="faint">↗</span></a>`}
const ICON={search:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
 plus:`<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
 check:`<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="m5 12 5 5 9-10"/></svg>`,
 bell:`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>`,
 share:`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5"/></svg>`,
 edit:`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`};
const folKey=(k,id)=>k+":"+id;
const folBtn=(k,id,name)=>{const on=follows.has(folKey(k,id));return `<button class="fol ${on?"on":""}" data-follow="${k}:${id}" data-name="${esc(name)}" data-tip="${on?"Following":"Follow"} ${esc(name)}: get an email when anything changes" aria-label="${on?"Following":"Follow"} ${esc(name)}">${on?ICON.check:ICON.plus}</button>`};

/* tooltip + popover (hover on desktop, tap on touch) */
const PHONE=matchMedia("(max-width:820px)");PHONE.addEventListener?.("change",()=>{if($("#ixt"))renderTable()});
const TIP=$("#tip"),POP=$("#pop"),TOUCH=matchMedia("(hover:none)").matches;
let tipEl=null;
function showTip(el){const t=el.getAttribute("data-tip");if(!t)return;TIP.textContent=t;TIP.classList.add("show");tipEl=el;
  const r=el.getBoundingClientRect(),w=TIP.offsetWidth,h=TIP.offsetHeight;let x=Math.min(Math.max(8,r.left+r.width/2-w/2),innerWidth-w-8),y=r.top-h-8;if(y<8)y=r.bottom+8;TIP.style.left=x+"px";TIP.style.top=y+"px"}
function hideTip(){TIP.classList.remove("show");tipEl=null}
document.addEventListener("mouseover",e=>{if(TOUCH)return;const el=e.target.closest("[data-tip]");if(el&&el!==tipEl)showTip(el);else if(!el&&tipEl)hideTip()});
document.addEventListener("focusin",e=>{const el=e.target.closest?.("[data-tip]");if(el)showTip(el)});
document.addEventListener("focusout",hideTip);
addEventListener("scroll",()=>{hideTip();closePop()},{passive:true,capture:true});
function openPop(anchor,html){POP.innerHTML=html;POP.classList.add("open");const r=anchor.getBoundingClientRect();const w=POP.offsetWidth,h=POP.offsetHeight;
  let x=Math.min(Math.max(8,r.left),innerWidth-w-8),y=r.bottom+6;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-6);POP.style.left=x+"px";POP.style.top=y+"px"}
function closePop(){POP.classList.remove("open")}

/* =====================================================================
   SEARCH (hero + sticky header) — autocomplete grouped by Creators / Companies
   ===================================================================== */
function searchGroups(q,lim=5){q=q.trim().toLowerCase();if(!q)return[];
  const score=(n)=>{n=n.toLowerCase();return n.startsWith(q)?0:n.split(/\s+/).some(w=>w.startsWith(q))?1:n.includes(q)?2:9};
  const cr=CREATORS.map(c=>[score(c.name),c]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||(a[1].pos||1e9)-(b[1].pos||1e9)).map(x=>x[1]);
  const co=BIZ.map(b=>[score(b.name),b]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||(a[1].pos||1e9)-(b[1].pos||1e9)).map(x=>x[1]);
  return [["Creators",cr.length,cr.slice(0,lim).map(c=>({h:"#creator-"+c.id,t:c.name,d:`${nicheL(c)} · ${c.n} ${c.n===1?"company":"companies"}`,ic:photo(c,36),r:pvText(c)?(c.est?"~":"")+pvText(c):""}))],
          ["Companies",co.length,co.slice(0,lim).map(b=>({h:"#company-"+b.id,t:b.name,d:`${b.sector} · ${b.links.map(l=>C[l.c].name).slice(0,2).join(", ")}`,ic:logo(b,30),r:valText(b)?(b.est?"~":"")+valText(b):""}))]].filter(g=>g[2].length)}
function attachSearch(input,drop,{onSubmit}){
  let sel=-1;
  const render=()=>{const q=input.value.trim();if(!q){drop.classList.remove("open");return}
    const g=searchGroups(q);let i=0;
    drop.innerHTML=(g.length?g.map(([n,tot,items])=>`<div class="pg"><span>${n}</span><span>${tot>items.length?`${items.length} of ${tot}`:""}</span></div>${items.map(it=>`<a class="pi" href="${it.h}" data-i="${i++}">${it.ic}<div style="min-width:0"><b>${hl(it.t,q.toLowerCase())}</b><span>${esc(it.d)}</span></div><span class="r">${esc(it.r)}</span></a>`).join("")}`).join(""):`<div style="padding:18px 12px" class="muted">No creators or companies match “${esc(q)}”.</div>`)+
      `<div class="dfoot">Press Enter to filter the Index for “${esc(q)}” · <button class="clear" data-modal="intake" data-cat="Submit a company" style="font-weight:500">Submit a company</button></div>`;
    drop.classList.add("open");sel=-1};
  input.addEventListener("input",render);
  input.addEventListener("focus",()=>{if(input.value.trim())render()});
  input.addEventListener("keydown",e=>{const items=$$(".pi",drop);
    if(e.key==="ArrowDown"){e.preventDefault();sel=Math.min(items.length-1,sel+1)}
    else if(e.key==="ArrowUp"){e.preventDefault();sel=Math.max(-1,sel-1)}
    else if(e.key==="Enter"){e.preventDefault();if(sel>=0&&items[sel]){items[sel].click()}else{onSubmit(input.value.trim())}drop.classList.remove("open");input.blur();return}
    else if(e.key==="Escape"){drop.classList.remove("open");input.blur();return}else return;
    items.forEach((x,i)=>x.classList.toggle("sel",i===sel));items[sel]?.scrollIntoView({block:"nearest"})});
  drop.addEventListener("click",e=>{if(e.target.closest(".pi")){drop.classList.remove("open");input.value=""}});
}
document.addEventListener("click",e=>{$$(".drop.open").forEach(d=>{if(!d.parentNode.contains(e.target))d.classList.remove("open")})});
function searchSubmit(q){if(!q)return;IX.q=q;IX.page=1;if(location.hash!=="#index"&&location.hash!=="#companies")location.hash="index";else{renderIxBar();renderTable();$("#ixt")?.scrollIntoView({behavior:"smooth",block:"start"})}}
attachSearch($("#hq"),$("#hdrop"),{onSubmit:searchSubmit});
(function mobileSearch(){
  const sb=$("#msearch");if(sb)sb.addEventListener("click",()=>{const on=document.body.classList.toggle("msearch");if(on)setTimeout(()=>$("#hq").focus(),30)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")document.body.classList.remove("msearch")});
  window.addEventListener("hashchange",()=>document.body.classList.remove("msearch"));})();

/* =====================================================================
   INDEX
   ===================================================================== */
const DEF={creators:{sort:"rank",dir:1},companies:{sort:"rank",dir:1}};
const IX=Object.assign({view:"creators",q:"",page:1,per:25,scroll:0,
  creators:{niche:"",sector:"",country:"",sort:"rank",dir:1},
  companies:{sector:"",country:"",active:"",sort:"rank",dir:1}},sstore.get("fv-ix",{}));if(![25,50,100].includes(IX.per))IX.per=25;
const saveIX=()=>sstore.set("fv-ix",IX);
const TIPS={
  rank:"Default ranking. Click to restore it. Undisclosed values are not ranked.",
  creator:"Creator name and industry. Click the industry to filter.",
  portfolio:"Companies the creator has founded, owned or invested in.",
  pv:"Combined disclosed company valuations, not the creator's personal net worth or equity value.",
  craised:"Total disclosed external capital raised by associated companies.",
  sector:"Primary business sector.",
  follow:"Follow and receive business updates.",
  company:"Company name and headquarters country.",
  creators:"Creators associated with the company.",
  val:"Latest disclosed valuation of the company, not its founders' personal net worth.",
  raised:"Total disclosed external capital raised by the company.",
  csector:"Primary business sector."
};
const COLS={
  creators:[["rank","#","c-rk sl sl0",1,"rank"],["name","Creator","sl sl1",1,"creator"],["n","Portfolio","",1,"portfolio"],["pv","Value","r",1,"pv"],["raised","Raised","r",1,"craised"],["sector","Sector","",1,"sector"],["fo","","c-fo",0,"follow"]],
  companies:[["rank","#","c-rk sl sl0",1,"rank"],["name","Company","sl sl1",1,"company"],["cr","Creators","",1,"creators"],["val","Value","r",1,"val"],["raised","Raised","r",1,"raised"],["sector","Sector","",1,"csector"],["fo","","c-fo",0,"follow"]]};
const SORTLBL={rank:"default ranking",name:"name",n:"number of companies",cr:"number of creators",pv:"value",val:"value",raised:"capital raised",sector:"sector"};
const TEXTSORT=["name","sector"];
function sortVal(r,k,v){
  if(v==="creators")return {rank:r.pos,name:r.name,n:r.n,pv:r.pvV,raised:r.raisedV,sector:r.sector,updated:r.changed}[k];
  return {rank:r.pos,name:r.name,cr:r.links.length,val:r.rv,raised:r.raisedV,sector:r.sector,updated:r.updated}[k];
}
function ixRows(){
  const v=IX.view,f=IX[v],q=IX.q.trim().toLowerCase();
  const rows=v==="creators"?CREATORS.filter(c=>(!f.disc||c.pvV)&&(!f.niche||c.niche===f.niche)&&(!f.sector||c.biz.some(b=>b.sector===f.sector))&&(!f.country||c.country===f.country)&&(!q||(c.name+" "+c.niche+" "+c.biz.map(b=>b.name).join(" ")).toLowerCase().includes(q)))
    :BIZ.filter(b=>(!f.disc||b.vtype!=="Undisclosed")&&(!f.sector||b.sector===f.sector)&&(!f.country||b.country===f.country)&&(!f.active||(f.active==="Active")===b.active)&&(!q||(b.name+" "+b.sector+" "+b.links.map(l=>C[l.c].name).join(" ")).toLowerCase().includes(q)));
  const k=f.sort,dir=f.dir;
  rows.sort((a,b)=>{const x=sortVal(a,k,v),y=sortVal(b,k,v);
    if(x==null&&y==null){ // tie-break: default ranking order, then name
      if(k!=="rank"){const pa=a.pos,pb=b.pos;if(pa!=null||pb!=null){if(pa==null)return 1;if(pb==null)return -1;if(pa!==pb)return pa-pb}}
      return a.name.localeCompare(b.name)}
    if(x==null)return 1;if(y==null)return -1; // undisclosed always last, both directions
    const c=typeof x==="string"?x.localeCompare(y):x-y;if(c)return c*dir;
    return (a.pos??1e9)-(b.pos??1e9)||a.name.localeCompare(b.name)});
  return rows;
}
function pageIndex(view){
  IX.view=view;
  const sectors=uniq(BIZ.map(b=>b.sector)).length;
  return `<div class="wrap">
    <section class="hero" id="hero">
      <h1>The business behind fame.</h1>
      <p>Explore the companies creators build, own and invest in.</p>
      <div class="usearch" id="usearch"><label class="box">${ICON.search}<input id="uq" placeholder="Search creators or companies" autocomplete="off" aria-label="Search creators or companies"></label><div class="drop" id="udrop"></div></div>
      <p class="hstats"><span><b>${CREATORS.length}</b> creators tracked</span><span><b>${BIZ.length}</b> companies tracked</span><span><b>${sectors}</b> sectors covered</span></p>
    </section>
    <div class="ixbar" id="ixbar"></div>
    <div id="ixt"></div>
    ${storiesStrip()}
    ${nlStrip("index")}
  </div>`;
}
function storiesStrip(){if(!STORIES.length)return "";
  return `<section class="hstories" aria-labelledby="hst-h"><div class="hst-head"><h2 id="hst-h">Latest Stories</h2><p>Business breakdowns and research on the companies in the Index.</p></div>
    <div class="hst-grid">${STORIES.slice(0,3).map(s=>`<a class="hst" href="${esc(s.url)}"><span class="hst-art" aria-hidden="true">${s.art}</span><span class="hst-k">${esc(s.cat)}</span><b>${esc(s.title)}</b><span class="hst-p">${esc(s.dek)}</span></a>`).join("")}</div><div class="secmore"><a class="btn btn-line" href="${STORIES_URL}">View all stories →</a></div></section>`}

/* ---------- phone filter sheet ---------- */
function openFilterSheet(){
  const v=IX.view,st={...IX[v]};
  const byName=a=>a.sort((x,y)=>cn(x).localeCompare(cn(y)));
  const groups=v==="creators"?[["niche","Industry",uniq(CREATORS.map(c=>c.niche)).sort(),x=>x],["sector","Sector",uniq(BIZ.map(b=>b.sector)).sort(),x=>x],["country","Country",byName(uniq(CREATORS.map(c=>c.country))),cn]]
    :[["sector","Sector",uniq(BIZ.map(b=>b.sector)).sort(),x=>x],["country","Country",byName(uniq(BIZ.map(b=>b.country))),cn],["active","Status",["Active","Inactive"],x=>x]];
  const count=()=>{const keep=IX[v];IX[v]=st;const n=ixRows().length;IX[v]=keep;return n};
  const el=document.createElement("div");el.className="fsheet-wrap";
  const draw=()=>{const n=count();el.innerHTML=`<div class="fsheet-bg" data-x></div><div class="fsheet" role="dialog" aria-modal="true" aria-label="Filter">
    <div class="fs-head"><h2>Filter</h2><button class="fs-x" data-x aria-label="Close">${'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'}</button></div>
    <div class="fs-body">${groups.map(([k,l,list,lab])=>`<div class="fs-g"><h3>${l}</h3><div class="fs-chips"><button class="${!st[k]?"on":""}" data-k="${k}" data-v="">All</button>${list.map(o=>`<button class="${st[k]===o?"on":""}" data-k="${k}" data-v="${esc(o)}">${esc(lab(o))}</button>`).join("")}</div></div>`).join("")}
      <div class="fs-g"><h3>Value</h3><div class="fs-radio"><button class="${!st.disc?"on":""}" data-k="disc" data-v="">Any</button><button class="${st.disc?"on":""}" data-k="disc" data-v="1">Disclosed value only</button></div></div></div>
    <div class="fs-foot"><button class="fs-clear" data-clear>Clear</button><button class="fs-go" data-go ${n?"":"disabled"}>${n?`Show ${n} ${n===1?"result":"results"}`:"No results"}</button></div></div>`};
  const close=()=>{el.classList.remove("open");document.body.style.overflow="";setTimeout(()=>el.remove(),250)};
  el.addEventListener("click",e=>{const t=e.target;
    if(t.closest("[data-x]"))return close();
    const c=t.closest("[data-k]");if(c){const k=c.dataset.k;st[k]=c.dataset.v;const sc=el.querySelector(".fs-body").scrollTop;draw();el.querySelector(".fsheet").classList.add("in");el.querySelector(".fs-body").scrollTop=sc;return}
    if(t.closest("[data-clear]")){groups.forEach(([k])=>st[k]="");st.disc="";draw();el.querySelector(".fsheet").classList.add("in");return}
    if(t.closest("[data-go]")){IX[v]=st;IX.page=1;renderIxBar();renderTable();track("index_filter",{view:v,sheet:1});close()}});
  draw();document.body.appendChild(el);document.body.style.overflow="hidden";
  requestAnimationFrame(()=>{el.classList.add("open");el.querySelector(".fsheet").classList.add("in")});
}
function renderIxBar(){
  const v=IX.view,f=IX[v];
  const opt=(k,label,list,lab=x=>x)=>`<select class="sel ${f[k]?"set":""}" data-f="${k}" aria-label="${label}"><option value="">${label}</option>${list.map(o=>`<option value="${esc(o)}" ${f[k]===o?"selected":""}>${esc(lab(o))}</option>`).join("")}</select>`;
  const byName=a=>a.sort((x,y)=>cn(x).localeCompare(cn(y)));
  $("#ixbar").innerHTML=`<div class="tabs" role="tablist"><a href="#index" class="${v==="creators"?"on":""}" role="tab">Creators<span>${CREATORS.length}</span></a><a href="#companies" class="${v==="companies"?"on":""}" role="tab">Companies<span>${BIZ.length}</span></a></div>
    <div class="fscroll"><button class="mfilter" id="mfilter" type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filter${(()=>{const n=Object.entries(f).filter(([k,x])=>!["sort","dir"].includes(k)&&x).length;return n?`<span>${n}</span>`:""})()}</button><div class="filters">${v==="creators"?opt("niche","All industries",uniq(CREATORS.map(c=>c.niche)).sort())+opt("sector","All sectors",uniq(BIZ.map(b=>b.sector)).sort())+opt("country","All countries",byName(uniq(CREATORS.map(c=>c.country))),cn)
      :opt("sector","All sectors",uniq(BIZ.map(b=>b.sector)).sort())+opt("country","All countries",byName(uniq(BIZ.map(b=>b.country))),cn)+opt("active","All statuses",["Active","Inactive"])}</div>
    ${IX.q?`<button class="qchip" id="qclear">“${esc(IX.q)}” <i>×</i></button>`:""}
    <label class="msort"><span>Sort</span><select class="sel" id="msort" aria-label="Sort by">${(v==="creators"?[["rank","Rank"],["pv","Highest value"],["raised","Most raised"],["n","Largest portfolio"],["name","Name A to Z"]]:[["rank","Rank"],["val","Highest value"],["raised","Most raised"],["cr","Most creators"],["name","Name A to Z"]]).map(([k,l])=>`<option value="${k}" ${f.sort===k?"selected":""}>${l}</option>`).join("")}</select></label></div>
    <div class="ixlinks"><a href="#methodology">Methodology</a><button type="button" data-modal="intake" data-cat="Submit a company">Submit a company</button></div>`;
  $("#mfilter")?.addEventListener("click",openFilterSheet);
  $$("#ixbar select").forEach(s=>s.addEventListener("change",()=>{f[s.dataset.f]=s.value;s.classList.toggle("set",!!s.value);IX.page=1;renderTable();track("index_filter",{view:v,[s.dataset.f]:s.value})}));
  $("#qclear")?.addEventListener("click",()=>{IX.q="";IX.page=1;renderIxBar();renderTable()});
  $("#msort")?.addEventListener("change",e=>{const k=e.target.value;f.sort=k;f.dir=(k==="rank"||TEXTSORT.includes(k))?1:-1;IX.page=1;renderTable();track("index_sort",{view:v,k})});
}
function pagerHTML(page,pages){const nums=[];for(let i=1;i<=pages;i++){if(i===1||i===pages||Math.abs(i-page)<=1)nums.push(i);else if(nums[nums.length-1]!=="…")nums.push("…")}
  return `<nav class="pager" aria-label="Pages"><button class="pnav" data-pg="${page-1}" ${page<=1?"disabled":""}aria-label="Previous page">←</button>${nums.map(n=>n==="…"?`<span style="padding:0 3px">…</span>`:`<button class="${n===page?"on":""}" data-pg="${n}" ${n===page?'aria-current="page"':""}>${n}</button>`).join("")}<button class="pnav" data-pg="${page+1}" ${page>=pages?"disabled":""}aria-label="Next page">→</button></nav>`}
function renderTable(){
  const v=IX.view,f=IX[v],rows=ixRows(),pages=Math.max(1,Math.ceil(rows.length/IX.per));
  IX.page=Math.min(Math.max(1,IX.page),pages);const PH=PHONE.matches,start=PH?0:(IX.page-1)*IX.per,slice=rows.slice(start,PH?IX.page*IX.per:start+IX.per),q=IX.q.trim().toLowerCase();
  if(f.sort==="updated"){f.sort="rank";f.dir=1}
  const isDef=f.sort==="rank";
  const th=COLS[v].map(([k,l,cls,s,tip])=>`<th class="${cls} ${s?"s":""} ${f.sort===k?"on":""} ${["pv","val","raised"].includes(k)?"r":""}" ${s?`data-sort="${k}" aria-sort="${f.sort===k?(f.dir>0?"ascending":"descending"):"none"}"`:""}>${k==="fo"?`<span class="sr">Follow</span>`:l}${tip&&k!=="fo"?`<span class="i" data-tip="${esc(TIPS[tip])}" tabindex="0">i</span>`:""}${s&&k!=="rank"?`<span class="a">${f.sort===k?(f.dir>0?"▲":"▼"):"↕"}</span>`:""}</th>`).join("");
  const body=slice.map(r=>{
    if(v==="creators"){const more=r.biz.length-1;
      return `<tr data-href="#creator-${r.id}"><td class="c-rk sl sl0">${r.pos??NA("Not ranked: no disclosed portfolio value.")}</td>
      <td class="sl sl1"><div class="ent">${photo(r,36)}<div style="min-width:0"><a class="nm" href="#creator-${r.id}">${hl(r.name,q)}</a>${oth(r)?`<a class="tag" href="#index?sector=${encodeURIComponent(r.sector)}" data-tip="Filter by ${esc(r.sector)}">${esc(r.sector)}</a>`:`<button class="tag" data-niche="${esc(r.niche)}" data-tip="Filter by ${esc(r.niche)}">${esc(r.niche)}</button>`}<span class="msub2">${r.biz[0]?esc(r.biz[0].name):""}${more>0?` <b>+${more}</b>`:""}</span></div></div></td>
      <td><div class="pf">${pchip(r.biz[0])}${more>0?`<button class="more" data-more="c:${r.id}" aria-label="Show ${more} more ${more===1?"company":"companies"}">+${more}</button>`:""}</div></td>
      <td class="r num">${pvCell(r)}${r.raisedV!=null?`<small class="mraised">Raised ${usd(r.raisedV)}</small>`:""}</td><td class="r num">${craisedCell(r)}</td><td>${esc(r.sector)}</td><td class="c-fo">${folBtn("creator",r.id,r.name)}</td></tr>`}
    const crs=r.links.map(l=>C[l.c]).sort((x,y)=>(x.pos||1e9)-(y.pos||1e9)),more=crs.length-1;
    return `<tr data-href="#company-${r.id}"><td class="c-rk sl sl0">${r.pos??NA(r.active?"Not ranked: valuation undisclosed or counted in its parent company.":"Not ranked: inactive company.")}</td>
      <td class="sl sl1"><div class="ent">${logo(r,36)}<div style="min-width:0"><a class="nm" href="#company-${r.id}">${hl(r.name,q)}</a><span class="tag" style="cursor:default">${esc(cn(r.country))}${r.active?"":` · <span style="color:var(--red)">Inactive</span>`}</span><span class="msub2">${crs[0]?esc(crs[0].name):""}${more>0?` <b>+${more}</b>`:""}</span></div></div></td>
      <td><div class="pf">${cchip(crs[0])}${more>0?`<button class="more" data-more="b:${r.id}" aria-label="Show ${more} more ${more===1?"creator":"creators"}">+${more}</button>`:""}</div></td>
      <td class="r num">${valCell(r)}${r.rstatus==="Amount"?`<small class="mraised">Raised ${usd(r.raised)}</small>`:""}</td><td class="r num">${raisedCell(r)}</td><td>${esc(r.sector)}</td><td class="c-fo">${folBtn("company",r.id,r.name)}</td></tr>`}).join("");
  const filtered=Object.entries(f).some(([k,x])=>!["sort","dir"].includes(k)&&x)||IX.q;
  $("#ixt").innerHTML=`<div class="tablecard">
    ${rows.length?`<div class="tscroll"><table class="ix s-${f.sort} v-${v}"><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`:`<div style="padding:56px 20px;text-align:center"><h3 style="font-size:22px;margin:0 0 6px">No matches</h3><p class="muted">Know one we're missing? <button class="clear" data-modal="intake" data-cat="Submit a company">Submit a company</button></p></div>`}
    </div>
    <div class="ix-foot ix-foot-c">${PH?(slice.length<rows.length?`<button class="btn btn-line mshowmore" id="ixmore">Show ${Math.min(IX.per,rows.length-slice.length)} more</button>`:""):pagerHTML(IX.page,pages)}<div class="ix-count"><span>${PH?`Showing ${slice.length} of ${rows.length} ${v}`:`${rows.length?start+1:0}–${start+slice.length} of ${rows.length} ${v}`} · ${isDef?"Default ranking":`Sorted by ${SORTLBL[f.sort]} (${f.dir>0?"ascending":"descending"}) · <button class="clear" data-sort="rank">Reset</button>`}${filtered?` · <button class="clear" id="ixclear">Clear filters</button>`:""}</span><label class="perpage">Rows per page <select class="sel" id="perpage">${[25,50,100].map(n=>`<option ${IX.per===n?"selected":""}>${n}</option>`).join("")}</select></label></div></div>
    <p class="ixdisc">Figures in USD from public sources.<span class="dlong"> Portfolio value is the combined disclosed value of a creator's active companies, not personal net worth, and no company is counted twice.</span> <span class="nowrap"><b>~</b> estimate</span> · <span class="nowrap"><b>+</b> at least</span> · <span class="nowrap"><b>—</b> undisclosed<span class="dlong">, never $0</span></span>.<span class="dlong"> Not investment advice.</span> <a href="#methodology">How we calculate</a></p>`;
  $("#ixmore")?.addEventListener("click",()=>{IX.page++;renderTable()});
  $("#perpage")?.addEventListener("change",e=>{IX.per=+e.target.value;IX.page=1;renderTable();$("#ixt").scrollIntoView({block:"start"})});
  saveIX();
}
function bindIndex(){
  renderIxBar();renderTable();
  {const us=$("#usearch"),hs=$("#hsearch");if(us&&"IntersectionObserver"in window){const io=new IntersectionObserver(([en])=>{document.body.classList.toggle("usvis",en.isIntersecting);hs.classList.toggle("show",!en.isIntersecting&&innerWidth>820)},{rootMargin:"-56px 0px 0px 0px"});io.observe(us);CLEANUP.push(()=>{io.disconnect();document.body.classList.remove("usvis")})}}
  attachSearch($("#uq"),$("#udrop"),{onSubmit:searchSubmit});
  $("#ixt").addEventListener("click",e=>{
    const th=e.target.closest("[data-sort]");if(th&&!e.target.closest(".i")){const f=IX[IX.view],k=th.dataset.sort;
      if(k==="rank"){f.sort="rank";f.dir=1}else{f.dir=f.sort===k?-f.dir:(TEXTSORT.includes(k)?1:-1);f.sort=k}
      IX.page=1;renderTable();return}
    const pg=e.target.closest("[data-pg]");if(pg&&!pg.disabled){IX.page=+pg.dataset.pg;renderTable();$("#ixbar").scrollIntoView({behavior:"smooth",block:"start"});return}
    if(e.target.closest("#ixclear")){Object.assign(IX[IX.view],IX.view==="creators"?{niche:"",sector:"",country:"",disc:""}:{sector:"",country:"",active:"",disc:""});IX.q="";renderIxBar();renderTable();return}
    const ni=e.target.closest("[data-niche]");if(ni){IX.creators.niche=ni.dataset.niche;IX.page=1;renderIxBar();renderTable();toast(`Filtered by ${ni.dataset.niche}`);return}
    if(e.target.closest("a,button,[data-tip][tabindex]"))return;
    const tr=e.target.closest("tr[data-href]");if(tr){track("profile_open",{from:"index",href:tr.dataset.href});location.hash=tr.dataset.href}
  });
  // sticky header search appears once the hero search scrolls out of view
  const hs=$("#hsearch"),target=$("#usearch");
  if("IntersectionObserver" in window){const io=new IntersectionObserver(([en])=>{const show=!en.isIntersecting;hs.classList.toggle("show",show);document.body.classList.toggle("hs",show)},{rootMargin:`-${parseInt(getComputedStyle(document.documentElement).getPropertyValue("--hh"))||64}px 0px 0px 0px`});io.observe(target);CLEANUP.push(()=>io.disconnect())}
}
// "+X" and creators popovers
document.addEventListener("click",e=>{const m=e.target.closest("[data-more]");if(m){e.preventDefault();e.stopPropagation();const [k,id]=m.dataset.more.split(":");
  if(POP.classList.contains("open")&&POP.dataset.for===m.dataset.more){closePop();return}
  POP.dataset.for=m.dataset.more;
  if(k==="c"){const c=C[id];openPop(m,`<div class="ph-t">${esc(c.name)}'s portfolio (${c.n})</div>${c.biz.map(b=>`<a href="#company-${b.id}">${logo(b,22)}<span>${esc(b.name)}</span><small>${b.active?(valText(b)?(b.est?"~":"")+valText(b):"—"):"Inactive"}</small></a>`).join("")}<a class="pop-all" href="#creator-${c.id}">View full portfolio →</a>`)}
  else{const b=B[id];openPop(m,`<div class="ph-t">Creators of ${esc(b.name)}</div>${b.links.map(l=>{const c=C[l.c];return `<a href="#creator-${c.id}">${photo(c,22)}<span>${esc(c.name)}</span><small>${esc(l.rel)}</small></a>`}).join("")}`)}
  return}
  if(!e.target.closest("#pop"))closePop()},true);
// touch: first tap on a logo chip shows its name, second tap opens the company
document.addEventListener("click",e=>{const el=e.target.closest("[data-tip]");if(!TOUCH)return;
  if(el&&el.hasAttribute("data-tapfirst")&&tipEl!==el){e.preventDefault();e.stopPropagation();showTip(el);return}
  if(el&&!el.matches("a,button,[data-sort]")){showTip(el);return}
  if(!el)hideTip()},true);

/* =====================================================================
   PROFILES
   ===================================================================== */
const relRank={"Founder":0,"Co-founder":1,"Holding owner":2,"Shareholder":3,"Investor":4};
function profileActions(kind,id,name){const on=follows.has(folKey(kind,id));return `<div class="pactions">
  <button class="btn ${on?"btn-dark":"btn-line"}" data-follow="${kind}:${id}" data-name="${esc(name)}">${on?ICON.check:ICON.plus} ${on?"Following":"Follow"}</button>
  <button class="btn btn-line" data-share="${kind}:${id}">${ICON.share} Share</button>
  <button class="btn btn-line" data-modal="edit" data-target="${esc(name)}">${ICON.edit} Suggest an edit</button></div>`}
const ACTK={"Acquisition":"acq","Funding":"fund","Launch":"launch","Revenue disclosure":"rev","Ownership confirmation":"own","New valuation":"val","Shutdown":"shut"};
function actList(list,showName){return `<div class="tl">${list.map(a=>`<article class="tl-item k-${ACTK[a.type]||"own"}">
  <div class="tl-meta"><span class="tl-type">${esc(a.type)}</span><time datetime="${a.date}">${fmt(a.date,{day:"numeric",month:"short",year:"numeric"})}</time></div>
  ${showName?`<a class="tl-name" href="${a.about==="Business"?"#company-":"#creator-"}${a.ref}">${esc(a.name)}</a>`:""}
  <p class="tl-sum">${esc(a.sum)}</p>
  ${a.src.length?`<div class="tl-src">${a.src.map(u=>`<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(SRC[u]?.[1]||host(u))}</a>`).join("")}</div>`:""}
</article>`).join("")}</div>`}
const TLN={"Acquisition":"Acquisitions","Funding":"Funding","Launch":"Launches","Revenue disclosure":"Revenue","Ownership confirmation":"Ownership","New valuation":"Valuations","Shutdown":"Shutdowns"};
function tlList(list,showName,n0=5){if(!list.length)return "";
  const types=uniq(list.map(a=>a.type)).sort((x,y)=>list.filter(a=>a.type===y).length-list.filter(a=>a.type===x).length);
  const yrs={};list.forEach(a=>(yrs[a.date.slice(0,4)]=yrs[a.date.slice(0,4)]||[]).push(a));let k=0;
  const item=a=>{const vis=k++<n0,ent=a.about==="Business"?B[a.ref]:C[a.ref],kk=ACTK[a.type]||"own";
    return `<article class="tl2-i k-${kk}" data-k="${kk}"${vis?"":" hidden"}><time datetime="${a.date}">${fmt(a.date,{month:"short",day:"numeric"})}</time><span class="tl2-dot" aria-hidden="true"></span>
      <div class="tl2-c"><div class="tl2-h"><span class="tl2-t">${esc(a.type)}</span>${showName&&ent?`<a class="tl2-n" href="#${a.about==="Business"?"company":"creator"}-${a.ref}">${a.about==="Business"?logo(ent,22):photo(ent,22)}<b>${esc(a.name)}</b></a>`:""}</div>
      <p>${esc(a.sum)}</p>${a.src.length?`<div class="tl2-s">${a.src.map(u=>`<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(SRC[u]?.[1]||host(u))}</a>`).join("")}</div>`:""}</div></article>`};
  const years=Object.keys(yrs).sort().reverse().map(y=>{const start=k,html=yrs[y].map(item).join("");return `<section class="tl2-y"${start<n0?"":" hidden"}><h4>${y}</h4>${html}</section>`}).join("");
  return `<div class="tl2" data-tl data-f="all" data-n="${n0}">${types.length>1?`<div class="tl2-f" role="group" aria-label="Filter updates"><button class="on" data-tlf="all">All <span>${list.length}</span></button>${types.map(t=>`<button data-tlf="${ACTK[t]||"own"}">${esc(TLN[t]||t)} <span>${list.filter(a=>a.type===t).length}</span></button>`).join("")}</div>`:""}
    <div class="tl2-b">${years}</div>${list.length>n0?`<button class="tl2-more" data-tlmore>Show all ${list.length} updates</button>`:""}</div>`}
function tlApply(r){const f=r.dataset.f,all=r.classList.contains("all"),n0=+r.dataset.n||5;let shown=0,match=0;
  r.querySelectorAll(".tl2-i").forEach(el=>{const ok=f==="all"||el.dataset.k===f;if(ok)match++;const vis=ok&&(all||shown<n0);el.hidden=!vis;if(vis)shown++});
  r.querySelectorAll(".tl2-y").forEach(y=>y.hidden=!y.querySelector(".tl2-i:not([hidden])"));
  const m=r.querySelector("[data-tlmore]");if(m){m.hidden=all||match<=n0;m.textContent=`Show all ${match} updates`}
  r.querySelectorAll("[data-tlf]").forEach(b=>b.classList.toggle("on",b.dataset.tlf===f))}
document.addEventListener("click",e=>{const fb=e.target.closest("[data-tlf]");if(fb){const r=fb.closest("[data-tl]");r.dataset.f=fb.dataset.tlf;tlApply(r);return}
  const mb=e.target.closest("[data-tlmore]");if(mb){const r=mb.closest("[data-tl]");r.classList.add("all");tlApply(r);return}
  const g=e.target.closest("[data-goto]");if(g){e.preventDefault();const t=$$(`[data-sec="${g.dataset.goto}"]`).find(x=>x.offsetParent);if(t)scrollTo({top:t.getBoundingClientRect().top+scrollY-(PHONE.matches?118:132),behavior:"smooth"})}});
function pnav(items,cls=""){items=items.filter(Boolean);if(items.length<2)return "";return `<nav class="pnav ${cls}" aria-label="On this page"><div class="pnav-in">${items.map(([k,l,n])=>`<button data-goto="${k}">${l}${n!=null?` <span>${n}</span>`:""}</button>`).join("")}</div></nav>`}
addEventListener("scroll",()=>{const nav=$$(".pnav").find(n=>n.offsetParent);if(!nav)return;const bs=$$("[data-goto]",nav);let cur=bs[0];
  bs.forEach(b=>{const t=$$(`[data-sec="${b.dataset.goto}"]`).find(x=>x.offsetParent);if(t&&t.getBoundingClientRect().top<(PHONE.matches?150:170))cur=b});
  bs.forEach(b=>b.classList.toggle("on",b===cur));nav.classList.toggle("stuck",nav.getBoundingClientRect().top<=(PHONE.matches?58:66))},{passive:true});
function latestMove(acts){const a=acts[0];return a?{a,type:a.type,cap:`${fmt(a.date,{month:"short",day:"numeric",year:"numeric"})} · ${a.name}`}:null}
function nlBox(ctx){return `<div class="nlbox"><h4>${NEWSLETTER}</h4><p>${ctx||"Business launches, investments and acquisitions from the Index, every Monday."}</p><form class="nlf" data-src="profile">${HP}<input class="sel" type="email" required placeholder="you@example.com" aria-label="Email"><button class="btn btn-dark">Subscribe free</button></form><div class="ok"></div></div>`}
function nlStrip(src){return `<section class="nlstrip"><div><h3>Get the business behind fame in your inbox.</h3><p>Subscribe to ${NEWSLETTER} for the week's creator launches, investments and acquisitions in one five-minute read. Free, every Monday.</p></div><form class="nlf" data-src="${src}">${HP}<input class="sel" type="email" required placeholder="you@example.com" aria-label="Email"><button class="btn" style="background:#fff;color:var(--brand)">Subscribe free</button></form><div class="ok"></div></section>`}
function storiesFor(key){return STORIES.filter(s=>(s.ents||[]).includes(key))}
function storyList(key,name){const st=storiesFor(key);if(!st.length)return "";
  return `<div class="sec sec-stories" data-sec="stories"><h3>Stories about ${esc(name)}</h3><div class="list">${st.map(s=>`<a class="li" href="${esc(s.url)}"><div class="t"><b>${esc(s.title)}</b><span>${esc(s.cat)}</span></div><span class="faint">→</span></a>`).join("")}</div></div>`}
const typeLabel=b=>({"Exact":b.cls==="Estimated"?"Estimated valuation":"Reported valuation","Floor (at least)":"Estimated lower bound","Range":"Reported range","Undisclosed":"Not disclosed"}[b.vtype]);
function srcGroup(title,urls){if(!urls.length)return "";const K=4,more=urls.length-K;return `<div class="meta" style="margin:12px 2px 6px">${title} <span class="faint">(${urls.length})</span></div><div class="list">${urls.slice(0,K).map(srcItem).join("")}</div>${more>0?`<details class="srcmore"><summary><span class="o">Show ${more} more</span><span class="c">Show fewer</span></summary><div class="list">${urls.slice(K).map(srcItem).join("")}</div></details>`:""}`}

/* ---------- phone-only profile headers (no avatars; desktop header unchanged) ---------- */
const VLBL=b=>({"Exact":b.est?"Estimated":"Reported","Floor (at least)":"At least","Range":"Range","Undisclosed":"Undisclosed"}[b.vtype]);
function mActions(kind,id,name){const on=follows.has(folKey(kind,id));return `<div class="mact"><button class="mfol ${on?"on":""}" data-follow="${kind}:${id}" data-name="${esc(name)}">${on?"Following":"Follow"}</button><button class="mshare" data-share="${kind}:${id}" aria-label="Share ${esc(name)}">${ICON.share}</button></div>`}
const relLabel=l=>{const b=B[l.b];return l.rel==="Holding owner"&&b.parent&&B[b.parent]?"Owned via "+B[b.parent].name:l.rel};
const MIXC=["#14110F","#6F675E","#A39A8E","#CFC6B8","#E8DFD0"];
function mixBlock(c){const act=c.biz.filter(b=>b.active);if(!act.length)return "";
  const byVal={},byN={};act.forEach(b=>{byN[b.sector]=(byN[b.sector]||0)+1;if(b.rv)byVal[b.sector]=(byVal[b.sector]||0)+b.rv});
  const useV=Object.keys(byVal).length>0;let ent=Object.entries(useV?byVal:byN).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  if(ent.length>5)ent=[...ent.slice(0,4),["Other",ent.slice(4).reduce((a,x)=>a+x[1],0)]];
  const T=ent.reduce((a,x)=>a+x[1],0);
  return `<div class="mix"><div class="mix-h"><b>${useV?"Where the value sits":"What they build"}</b><span>${useV?"Disclosed value of active companies, by sector":"Active companies, by sector"}</span></div>
    <div class="mix-bar" role="img" aria-label="${esc(ent.map(([k,v])=>k+" "+Math.round(v/T*100)+"%").join(", "))}">${ent.map(([k,v],i)=>`<i style="flex:${v};background:${MIXC[i]}"></i>`).join("")}</div>
    <ul class="mix-l">${ent.map(([k,v],i)=>`<li><i style="background:${MIXC[i]}"></i><span>${esc(k)}</span><b>${useV?usd(v):v+(v===1?" company":" companies")}</b><em>${Math.round(v/T*100)}%</em></li>`).join("")}</ul></div>`}
function mBizRow(l){const b=B[l.b],v=valText(b),inP=b.parent&&b.rank===0&&v;
  const st=b.acq?`<span class="mst">Acquired</span>`:!b.active?`<span class="mst off">Inactive</span>`:"";
  return `<a class="mrow${b.active?"":" past"}" href="#company-${b.id}">${logo(b,40)}<div class="mt"><b>${esc(b.name)}</b><span>${st}${esc(relLabel(l))} · ${esc(b.sector)}</span></div>${v?`<div class="mv"><b>${(b.est?"~":"")+esc(v)}</b>${inP?`<small>in ${esc(B[b.parent].name)}</small>`:""}</div>`:""}<i class="mchev" aria-hidden="true"></i></a>`}
function mList(lk){const val=[],nov=[],past=[];lk.forEach(l=>{const b=B[l.b];(!b.active?past:valText(b)?val:nov).push(l)});
  const grp=(t,a,n)=>a.length?`${t?`<div class="mgl">${t}${n!=null?` <span>${n}</span>`:""}</div>`:""}<div class="mlist">${a.map(mBizRow).join("")}</div>`:"";
  return grp(val.length&&(nov.length||past.length)?"Valued":"",val,val.length)+grp(nov.length?"Value not disclosed":"",nov,nov.length)+grp("Past and inactive",past,past.length)}
function mCreatorHead(c,lk,cur,lm,nav){
  const pv=pvText(c),act=c.biz.filter(b=>b.active&&b.rank>0&&b.vlow);
  const top=act.sort((x,y)=>y.vlow-x.vlow)[0];
  const note=top&&c.pvV?`${top.vlow/c.pvV>.5?"Mostly":"Largest holding:"} ${esc(top.name)}, valued at ${b2v(top)}${top.vasof?" in "+fmt(top.vasof,{month:"short",year:"numeric"}):""}. <a href="#methodology">How we calculate</a>`:`No disclosed company valuations yet. <a href="#methodology">How we calculate</a>`;
  return `<section class="mhead">
    <nav class="mcrumbs"><a href="#index">Index</a> / Creators</nav>
    ${c.photo?`<div class="mhero">${photo(c,92)}<div class="mhero-t"><h1>${esc(c.name)}</h1><p class="msub">${c.pos?"#"+c.pos+" · ":""}${catA(c)||`<a href="#index?industry=${encodeURIComponent(c.niche)}">${esc(c.niche)}</a>`} · ${c.country?`<a href="#index?country=${encodeURIComponent(c.country)}">${esc(cn(c.country))}</a>`:""}</p></div></div>`:`<h1>${esc(c.name)}</h1><p class="msub">${c.pos?"#"+c.pos+" · ":""}${catA(c)||`<a href="#index?industry=${encodeURIComponent(c.niche)}">${esc(c.niche)}</a>`}${c.country?` · <a href="#index?country=${encodeURIComponent(c.country)}">${esc(cn(c.country))}</a>`:""}</p>`}
    ${linkRow(c.x,c.name)}${c.x?`<div class="mx-extra">${xBlock(c.x)}</div>`:""}
    ${mActions("creator",c.id,c.name)}
    <div class="mstats"><div><b>${pv?(c.est?"~":"")+esc(pv):"—"}</b><span>Portfolio${c.est?" · est.":""}</span></div><div><b>${c.all}</b><span>${c.all===1?"Company":"Companies"}</span></div><div><b>${cur.length}</b><span>Active</span></div></div>
    <p class="mnote">${note}</p>
    ${lm?`<button class="mlatest" data-goto="timeline"><small>Latest · ${fmt(lm.a.date,{month:"short",day:"numeric",year:"numeric"})}</small><b>${esc(lm.type)} · ${esc(lm.a.name)}</b><span>${esc(lm.a.sum)}</span></button>`:""}
  </section>${nav.replace('class="pnav ','class="pnav ph-only ')}<section class="mport ph-only" data-sec="portfolio"><div class="mlabel">Portfolio <span>${c.all}</span></div>${mixBlock(c)}${mList(lk)}</section>`}
const b2v=b=>(b.est?"~":"")+valText(b);
function mCompanyHead(b){
  const links=[...b.links].sort((x,y)=>relRank[x.rel]-relRank[y.rel]),first=links[0]&&C[links[0].c];
  const parent=b.parent?B[b.parent]:null,acq=b.acq,buyer=acq?B[acq.buyer]:null,v=valText(b);
  const kv=[["Valuation",v?`<b>${(b.est?"~":"")+esc(v)}</b> ${srcA(b.vsrc[0],"")}`:`<span class="na">Undisclosed</span>`]];
  if(b.revenue)kv.push([`Revenue (${esc(b.revenue.period)})`,`<b>${usd(b.revenue.amount)}</b>`]);
  kv.push(["Raised",b.rstatus==="Amount"?`<b>${usd(b.raised)}</b>`:b.rstatus==="Bootstrapped"?`<b>Bootstrapped</b>`:`<span class="na">Undisclosed</span>`]);
  if(acq&&buyer)kv.push(["Acquired by",`<a href="#company-${buyer.id}">${esc(buyer.name)}</a>`]);
  if(parent&&!(acq&&buyer&&buyer.id===parent.id))kv.push(["Parent",`<a href="#company-${parent.id}">${esc(parent.name)}</a>`]);
  links.slice(0,3).forEach(l=>kv.push([esc(l.rel),`<a href="#creator-${l.c}">${esc(C[l.c].name)}</a>`]));
  if(b.x?.founded)kv.push(["Founded",`<b>${esc(b.x.founded)}</b>`]);if(b.x?.headquarters)kv.push(["Headquarters",esc(b.x.headquarters)]);if(b.x?.business_model)kv.push(["Business model",esc(b.x.business_model)]);
  const a=[...b.acts].sort((x,y)=>y.date.localeCompare(x.date))[0];
  return `<section class="mhead">
    <nav class="mcrumbs"><a href="#companies">Index</a> / ${first?`<a href="#creator-${first.id}">${esc(first.name)}</a> / `:""}${esc(b.name)}</nav>
    <h1>${esc(b.name)}</h1><p class="msub"><span class="mtag ${b.acq?"":b.active?"ok":"off"}">${b.acq?"Acquired":b.active?"Active":"Inactive"}</span><a href="#companies?sector=${encodeURIComponent(b.sector)}">${esc(b.sector)}</a>${b.country?` · <a href="#companies?country=${encodeURIComponent(b.country)}">${esc(cn(b.country))}</a>`:""}</p>
    <p class="mdesc">${esc(b.desc)}</p>${linkRow(b.x||(b.web?{website:b.web}:null),b.name)}
    ${mActions("company",b.id,b.name)}
    <dl class="mkv">${kv.map(([k,x])=>`<div><dt>${k}</dt><dd>${x}</dd></div>`).join("")}</dl>
    ${a?`<div class="mlabel">Latest</div><div class="mlatest"><small>${fmt(a.date,{day:"numeric",month:"short",year:"numeric"})} · ${esc(a.type)}</small><p>${esc(a.sum)}</p>${a.src[0]?`<a href="${esc(a.src[0])}" target="_blank" rel="noreferrer">Source: ${esc(SRC[a.src[0]]?.[1]||host(a.src[0]))}</a>`:""}</div>`:""}
  </section>`}

/* ---------- desktop profile hero: identity, actions and key numbers in one card ---------- */
function pHero(o){const on=follows.has(folKey(o.kind,o.id));
  return `<section class="phero dk">
  <div class="ph-top">${o.pic}<div class="ph-id"><h1>${esc(o.name)}</h1><div class="ph-meta">${o.meta}</div>${o.desc?`<p class="ph-desc">${esc(o.desc)}</p>`:""}${o.links||""}</div>
    <div class="ph-act"><button class="btn ${on?"btn-line":"btn-dark"} ph-fol" data-follow="${o.kind}:${o.id}" data-name="${esc(o.name)}">${on?ICON.check+" Following":ICON.plus+" Follow"}</button>
      <button class="ph-ic" data-share="${o.kind}:${o.id}" data-tip="Share" aria-label="Share ${esc(o.name)}">${ICON.share}</button>
      <button class="ph-ic" data-modal="edit" data-target="${esc(o.name)}" data-tip="Suggest an edit" aria-label="Suggest an edit">${ICON.edit}</button></div></div>
  <div class="ph-stats">${o.stats.map(([k,v,cap,tip])=>`<div><small>${k}${tip?` <i class="ph-i" tabindex="0" data-tip="${esc(tip)}">i</i>`:""}</small><b>${v}</b><span>${cap}</span></div>`).join("")}</div>
  ${o.note?`<div class="ph-note">${o.note}</div>`:""}</section>`}
function pageCompany(id){
  const b=B[id];if(!b)return notFound();
  const vt=valText(b),parent=b.parent?B[b.parent]:null;
  const fam=new Set([b.id,b.parent,...b.children.map(x=>x.id)].filter(Boolean)),sc=z=>z.vlow?Math.abs(Math.log10(z.vlow)-Math.log10(b.vlow||z.vlow)):9;
  const sim=BIZ.filter(x=>x.sector===b.sector&&!fam.has(x.id)&&x.parent!==b.id&&x.active).sort((x,y)=>(b.vlow?sc(x)-sc(y):0)||(y.rv||0)-(x.rv||0)||x.name.localeCompare(y.name)).slice(0,5);
  const links=[...b.links].sort((x,y)=>relRank[x.rel]-relRank[y.rel]);
  const funding=b.acts.filter(a=>a.type==="Funding"||a.type==="New valuation");
  const own=uniq(links.flatMap(l=>l.src));
  const fin=uniq([...b.vsrc,...funding.flatMap(a=>a.src),...(b.rounds||[]).flatMap(r=>r.src),...(b.revenue?.src||[])]);
  const acq=b.acq,buyer=acq?B[acq.buyer]:null;
  return `<div class="wrap">${mCompanyHead(b)}
    <div class="crumbs dk"><a href="#companies">Index</a> / <a href="#companies">Companies</a> / ${esc(b.name)}</div>
    ${pHero({kind:"company",id:b.id,name:b.name,pic:logo(b,76),
      meta:`${activePill(b)}<a href="#companies" data-setsector="${esc(b.sector)}">${esc(b.sector)}</a>${b.country?`<a href="#companies" data-setccountry="${esc(b.country)}">${esc(cn(b.country))}</a>`:""}`,
      desc:b.desc,links:linkRow(b.x||(b.web?{website:b.web}:null),b.name),
      stats:[["Valuation",vt?`<span class="${b.est?"est":""}">${b.est?"~":""}${esc(vt)}</span>`:"—",vt?`${typeLabel(b)}${b.vasof?" · "+fmt(b.vasof,{month:"short",year:"numeric"}):""} · ${srcA(b.vsrc[0])}`:"Not disclosed",vt?valTip(b):""],
        ["Capital raised",b.rstatus==="Amount"?usd(b.raised):b.rstatus==="Bootstrapped"?"Bootstrapped":"—",b.rstatus==="Amount"?`${b.rounds?.length?`${b.rounds.length} disclosed ${b.rounds.length===1?"round":"rounds"}`:"Disclosed total"} · ${srcA((b.rounds||[]).flatMap(r=>r.src)[0]||b.acts.filter(a=>a.type==="Funding").flatMap(a=>a.src)[0]||b.vsrc[0])}`:b.rstatus==="Bootstrapped"?"No outside capital":"Not disclosed",""],
        b.revenue?["Revenue",usd(b.revenue.amount),`${esc(b.revenue.kind)}, ${esc(b.revenue.period)}${b.revenue.src?.[0]?" · "+srcA(b.revenue.src[0]):""}`,""]:["Index rank",b.pos?"#"+b.pos:"—",b.pos?"By valuation":b.active?"Counted in parent or undisclosed":"Inactive",""]],
      note:parent||acq?`${acq&&buyer?`Acquired by <a href="#company-${buyer.id}" class="ul"><b>${esc(buyer.name)}</b></a> (${esc(acq.state.toLowerCase())} ${fmt(acq.date)}; price ${acq.price?usd(acq.price):"not disclosed"}).`:`Part of <a href="#company-${parent.id}" class="ul"><b>${esc(parent.name)}</b></a>.`}${parent&&b.rank===0&&parent.vtype!=="Undisclosed"?` Its value is counted once, inside ${esc(parent.name)}'s valuation, so it is excluded from rankings and portfolio values.`:""}`:""})}
    ${pnav([links.length?["people","People",links.length]:null,b.rounds?.length?["funding","Funding",b.rounds.length]:null,b.children.length?["brands","Brands",b.children.length]:null,b.acts.length?["timeline","Timeline",b.acts.length]:null,storiesFor("company:"+b.id).length?["stories","Stories"]:null,sim.length?["similar","Similar"]:null,["sources","Sources"]])}
    <div class="pgrid"><div>
      <div class="sec sec-people" data-sec="people"><h3>Key people</h3><div class="list">${links.map(l=>{const c=C[l.c];return `<a class="li" href="#creator-${c.id}">${photo(c,44)}<div class="t"><b>${esc(c.name)}</b><span>${esc(l.rel)} · ${esc(nicheL(c))}${l.conf?" · relationship confirmed "+fmt(l.conf):""}</span></div><span class="faint">→</span></a>`}).join("")}</div></div>
      ${b.rounds?.length?`<div class="sec" data-sec="funding"><h3>Funding rounds</h3><div class="rtable"><table><thead><tr><th>Date</th><th class="r">Amount</th><th class="r">Valuation</th><th>Lead investor</th><th>Status</th></tr></thead><tbody>${[...b.rounds].sort((x,y)=>y.date.localeCompare(x.date)).map(r=>`<tr><td data-l="Date">${fmt(r.date,{month:"short",year:"numeric"})}</td><td class="r" data-l="Amount">${usd(r.amount)}</td><td class="r" data-l="Valuation">${r.val?usd(r.val):"—"}</td><td data-l="Lead investor">${esc(r.lead||"—")}</td><td data-l="Status">${esc(r.state)}</td></tr>`).join("")}</tbody></table></div></div>`:""}
      ${b.children.length?`<div class="sec" data-sec="brands"><h3>Brands and subsidiaries</h3><div class="list">${b.children.map(x=>`<a class="li" href="#company-${x.id}">${logo(x,34)}<div class="t"><b>${esc(x.name)}</b><span>${esc(x.sector)} · ${x.acq?"Acquired "+fmt(x.acq.date,{month:"short",year:"numeric"}):x.active?"Active":"Inactive"}</span></div><div class="rt">${valCell(x,false)}</div></a>`).join("")}</div>${b.vtype!=="Undisclosed"&&b.children.some(x=>x.rank===0)?`<p class="faint" style="font-size:12.5px;margin:8px 2px 0">Brands without a separate ranking value are counted inside ${esc(b.name)}'s valuation.</p>`:""}</div>`:""}
      ${b.acts.length?`<div class="sec sec-tl" data-sec="timeline"><h3>Timeline</h3>${tlList([...b.acts].sort((x,y)=>y.date.localeCompare(x.date)),false)}</div>`:""}
      ${storyList("company:"+b.id,b.name)}
      ${sim.length?`<div class="sec sec-sim" data-sec="similar"><h3>Similar companies <a href="#companies" data-setsector="${esc(b.sector)}">See all</a></h3><div class="list">${sim.map(x=>`<a class="li" href="#company-${x.id}">${logo(x,34)}<div class="t"><b>${esc(x.name)}</b><span>${esc(x.links.map(l=>C[l.c].name).slice(0,2).join(", "))} · ${esc(cn(x.country))}</span></div><div class="rt">${valCell(x)}</div></a>`).join("")}</div></div>`:""}
      ${fin.length||own.length?`<details class="sec sec-src" data-sec="sources"><summary><h3>Sources <span class="faint">(${fin.length+own.filter(u=>!fin.includes(u)).length})</span></h3></summary>${srcGroup("Financial data",fin)}${srcGroup("Ownership and relationships",own.filter(u=>!fin.includes(u)))}<p class="faint" style="font-size:12.5px;margin:10px 2px 0">Financial figures and ownership links are verified separately. <a href="#methodology" class="ul">Methodology</a></p></details>`:""}
    </div>
    <aside class="side">
      <div class="box box-facts"><h4>At a glance</h4><dl class="kv"><dt>Status</dt><dd>${b.acq?"Acquired":b.active?"Active":"Inactive"}</dd>${b.rounds?.length?`<dt>Rounds</dt><dd>${b.rounds.length} disclosed</dd>`:""}${b.x?.founded?`<dt>Founded</dt><dd>${esc(b.x.founded)}</dd>`:""}${b.x?.headquarters?`<dt>Headquarters</dt><dd>${esc(b.x.headquarters)}</dd>`:""}${b.x?.business_model?`<dt>Business model</dt><dd>${esc(b.x.business_model)}</dd>`:""}${parent?`<dt>Parent</dt><dd><a href="#company-${parent.id}" class="ul">${esc(parent.name)}</a></dd>`:""}${b.web?`<dt>Website</dt><dd><a href="${esc(b.web)}" target="_blank" rel="noreferrer" class="ul">${esc(host(b.web))}</a></dd>`:""}${b.vasof&&vt?`<dt>Valued</dt><dd>${fmt(b.vasof,{month:"short",year:"numeric"})}</dd>`:""}${b.updated?`<dt>Updated</dt><dd>${fmt(b.updated)}</dd>`:""}</dl><button class="clear facts-edit" data-modal="edit" data-target="${esc(b.name)}">Suggest an edit</button></div>
      ${nlBox(`Get ${esc(b.sector.toLowerCase())} launches, investments and acquisitions like ${esc(b.name)}'s every Monday.`)}
    </aside></div></div>`;
}
function pageCreator(id){
  const c=C[id];if(!c)return notFound();
  const lk=[...c.links].sort((x,y)=>(B[y.b].active-B[x.b].active)||((B[y.b].vlow||0)-(B[x.b].vlow||0))||relRank[x.rel]-relRank[y.rel]);
  const cur=lk.filter(l=>B[l.b].active),past=lk.filter(l=>!B[l.b].active);
  const acts=uniq([...c.acts,...c.biz.flatMap(b=>b.acts)]).sort((x,y)=>y.date.localeCompare(x.date));
  const own=uniq(c.links.flatMap(l=>l.src));
  const fin=uniq(c.biz.filter(b=>b.active).flatMap(b=>[...b.vsrc,...(b.rounds||[]).flatMap(r=>r.src),...(b.revenue?.src||[])])).filter(u=>!own.includes(u));
  const sim=CREATORS.filter(x=>x.id!==c.id&&!x.links.some(l=>c.links.some(m=>m.b===l.b))).map(x=>[relScore(c,x),x]).filter(([s])=>s>=3).sort((a,b)=>b[0]-a[0]||(a[1].pos||1e9)-(b[1].pos||1e9)).slice(0,5).map(([,x])=>x);
  const pv=pvText(c),lm=latestMove(acts),st=storiesFor("creator:"+c.id);
  const actC=cur.filter(l=>!/Investor|Shareholder|Licensing/i.test(l.rel)).length,invC=cur.length-actC,secs=uniq(cur.map(l=>B[l.b].sector)).length;
  const topB=c.biz.filter(b=>b.active&&b.rank>0&&b.vlow).sort((x,y)=>y.vlow-x.vlow)[0];
  const summary=[actC?`Founder, co-founder or owner of ${actC} active ${actC===1?"company":"companies"}${secs>1?` across ${secs} sectors`:""}`:"",invC?`${actC?"investor in":"Investor in"} ${invC} more`:""].filter(Boolean).join(", ")+(cur.length?".":"")+(topB?` Largest: ${topB.name}, valued at ${b2v(topB)}.`:"");
  const nav=pnav([["portfolio","Portfolio",c.all],acts.length?["timeline","Timeline",acts.length]:null,st.length?["stories","Stories",st.length]:null,["similar","Similar"],["sources","Sources"]].map(x=>x&&x[0]==="similar"&&!sim.length?null:x));
  const row=l=>{const b=B[l.b];return `<a class="li prow" href="#company-${b.id}">${logo(b,38)}<div class="t"><b>${esc(b.name)}</b><span>${esc(relLabel(l))} · ${esc(b.sector)}${l.conf?` · <span class="since">since ${fmt(l.conf,{month:"short",year:"numeric"})}</span>`:""}</span></div><div class="pc pc-v">${valCell(b)}</div><div class="pc pc-r">${b.rstatus==="Amount"?usd(b.raised):b.rstatus==="Bootstrapped"?`<span class="faint">Bootstrapped</span>`:NA()}</div><div class="pc pc-s">${b.acq?`<span class="pill">Acquired</span>`:activePill(b)}</div></a>`};
  const phead=`<div class="prow-h" aria-hidden="true"><span>Company</span><span>Value</span><span>Raised</span><span>Status</span></div>`;
  return `<div class="wrap">${mCreatorHead(c,lk,cur,lm,nav)}
    <div class="crumbs dk"><a href="#index">Index</a> / <a href="#index">Creators</a> / ${esc(c.name)}</div>
    ${pHero({kind:"creator",id:c.id,name:c.name,pic:photo(c,76),desc:summary,
      meta:`${c.pos?`<span class="prank">#${c.pos}</span>`:""}${catA(c)||`<a href="#index" data-setniche="${esc(c.niche)}">${esc(c.niche)}</a>`}${c.country?`<a href="#index" data-setcountry="${esc(c.country)}">${esc(cn(c.country))}</a>`:""}`,
      links:linkRow(c.x,c.name),
      stats:[["Portfolio value",pv?`<span class="${c.est?"est":""}">${c.est?"~":""}${esc(pv)}</span>`:"—",`${c.valN} of ${c.n} companies valued`,"Combined disclosed valuations of active companies. Not net worth or equity value."],
        ["Capital raised",c.raisedV!=null?usd(c.raisedV):"—",c.raisedParts.length?`From ${c.raisedParts.slice(0,2).map(b=>esc(b.name)).join(" and ")}${c.raisedParts.length>2?` +${c.raisedParts.length-2}`:""}`:"Not disclosed",
          c.raisedParts.length?`${c.raisedParts.map(b=>b.name+" "+usd(b.raised)).join(" + ")}.${c.raisedSkip.length?` ${c.raisedSkip.map(b=>b.name+" ("+usd(b.raised)+")").join(", ")} sits inside ${B[c.raisedSkip[0].parent].name}, so it isn't added again.`:""}`:""],
        ["Companies",String(c.all),past.length?`${cur.length} current · ${past.length} past`:"All current",""],
        ["Latest move",lm?`<button class="ph-lm" data-goto="timeline">${esc(lm.type)}</button>`:"—",lm?esc(lm.cap):"No updates yet",""]]})}
    ${nav.replace('class="pnav ','class="pnav dk-only ')}
    ${c.x?`<div class="dk">${xBlock(c.x)}</div>`:""}
    ${c.status==="Disputed"?`<div class="note" style="margin-top:16px">⚠︎ <span><b>Disputed.</b> Some facts on this profile are disputed. See sources below.</span></div>`:""}
    <div class="pgrid"><div>
      <div class="sec dk" data-sec="portfolio"><h3>Portfolio</h3>${cur.length?`<div class="list plist">${phead}${cur.map(row).join("")}</div>`:""}${past.length?`<div class="meta" style="margin:18px 2px 8px">Past and inactive</div><div class="list plist">${past.map(row).join("")}</div>`:""}</div>
      ${acts.length?`<div class="sec sec-tl" data-sec="timeline"><h3>Timeline</h3>${tlList(acts,true)}</div>`:""}
      ${storyList("creator:"+c.id,c.name)}
      ${sim.length?`<div class="sec sec-sim ph-only" data-sec="similar"><h3>Similar creators <a href="#index" data-setniche="${esc(c.niche)}">See all</a></h3><div class="list">${sim.map(x=>`<a class="li" href="#creator-${x.id}">${photo(x,44)}<div class="t"><b>${esc(x.name)}</b><span>${x.pos?"#"+x.pos+" · ":""}${x.n} ${x.n===1?"company":"companies"} · ${esc(cn(x.country))}</span></div><div class="rt">${pvCell(x)}</div></a>`).join("")}</div></div>`:""}
      ${own.length||fin.length?`<details class="sec sec-src" id="csrc" data-sec="sources"><summary><h3>Sources <span class="faint">(${own.length+fin.length})</span></h3></summary>${srcGroup("Ownership and relationships",own)}${srcGroup("Financial data",fin)}<p class="faint" style="font-size:12.5px;margin:10px 2px 0">Ownership and financial figures are verified separately. <a href="#methodology" class="ul">Methodology</a></p></details>`:""}
    </div>
    <aside class="side">
      <div class="box box-mix">${mixBlock(c)}<dl class="kv kv-s">${c.platforms?.length?`<dt>Platforms</dt><dd>${c.platforms.map(x=>esc(PLAT[x]||x[0].toUpperCase()+x.slice(1))).join(", ")}</dd>`:""}<dt>Profile</dt><dd>${statusPill(c.status||"Unverified")}</dd>${c.changed?`<dt>Updated</dt><dd>${fmt(c.changed)}</dd>`:""}</dl><button class="clear facts-edit" data-modal="edit" data-target="${esc(c.name)}">Suggest an edit</button></div>
      ${sim.length?`<div class="box box-sim" data-sec="similar"><h4>Similar creators <a href="#index" data-setniche="${esc(c.niche)}">See all</a></h4>${sim.map(x=>`<a class="ssim" href="#creator-${x.id}">${photo(x,34)}<span class="t"><b>${esc(x.name)}</b><small>${x.pos?"#"+x.pos+" · ":""}${x.n} ${x.n===1?"company":"companies"}</small></span><span class="v">${pvCell(x)}</span></a>`).join("")}</div>`:""}
      ${nlBox(`Get the business moves of creators like ${esc(c.name)} in your inbox every Monday.`)}
    </aside></div></div>`;
}

/* =====================================================================
   STORIES — categories from the Famevest blog publishing brief.
   News = sourced entries from the dataset's Activity sheet.
   ===================================================================== */
const CATS=[
 ["Case Studies","Creator-owned companies, their economics and growth."],
 ["Business Opportunities","Business models, validation, apps and ownership."],
 ["Monetization","Revenue beyond sponsorships and recurring income."],
 ["News","Launches, funding, acquisitions and closures."],
 ["Insights & Reports","Source-backed rankings and original Index research."],
 ["Interviews","Founder and operator insights."],
 ["Events","Commercially relevant event guides and coverage."]];
const STORIES=[]; const STORIES_URL="#stories"; // filled by tools/patch_spa.py with live stories
const SS={cat:"News",type:"All",page:1,per:30};
function pageStories(){
  return `<div class="wrap">
    <section class="page-hero"><div class="eyebrow" style="color:var(--clay)">Stories</div><h1>The business of creators, reported.</h1><p>Case studies, news, interviews and research on creator-owned companies. Every story links to the creators and companies in the Index.</p></section>
    <div class="toolbar" id="scats">${CATS.map(([c])=>{const n=c==="News"?ACT.length:STORIES.filter(s=>s.cat===c).length;return `<button class="chip ${SS.cat===c?"on":""}" data-cat2="${esc(c)}">${esc(c)}<span>${n}</span></button>`}).join("")}
      <button class="clear" style="margin-left:auto" data-modal="intake" data-cat="Submit a story">Submit a story</button></div>
    <div id="sres"></div>
    ${nlStrip("stories")}</div>`;
}
function updateStories(){
  const cat=SS.cat,desc=CATS.find(c=>c[0]===cat)[1];
  if(cat!=="News"){const list=STORIES.filter(s=>s.cat===cat);
    $("#sres").innerHTML=list.length?"":`<div class="empty"><h3>${esc(cat)}</h3><p style="max-width:460px;margin:0 auto">${esc(desc)} The first ${esc(cat.toLowerCase())} stories are in production. Meanwhile, browse sourced <button class="clear" data-cat2="News">News</button> or explore the <a class="ul" href="#index">Index</a>.</p></div>`;return}
  const types=["All",...uniq(ACT.map(a=>a.type)).sort((a,b)=>ACT.filter(x=>x.type===b).length-ACT.filter(x=>x.type===a).length)];
  const list=ACT.filter(a=>SS.type==="All"||a.type===SS.type);
  const pages=Math.max(1,Math.ceil(list.length/SS.per));SS.page=Math.min(SS.page,pages);const sl=list.slice((SS.page-1)*SS.per,SS.page*SS.per);
  $("#sres").innerHTML=`<div style="display:flex;gap:6px;flex-wrap:wrap;margin:-8px 0 18px">${types.map(t=>`<button class="chip ${SS.type===t?"on":""}" data-stype="${esc(t)}" style="padding:5px 11px;font-size:12.5px">${esc(t)}<span>${t==="All"?ACT.length:ACT.filter(a=>a.type===t).length}</span></button>`).join("")}</div>
    ${Object.entries(sl.reduce((g,a)=>{const k=fmt(a.date,{month:"long",year:"numeric"});(g[k]=g[k]||[]).push(a);return g},{})).map(([mon,items])=>`<h2 class="umonth">${esc(mon)}</h2><div class="ugrid">${items.map(a=>{const ent=a.about==="Business"?B[a.ref]:C[a.ref];const crs=a.about==="Business"?ent.links.map(l=>C[l.c]):[];
    return `<article class="ucard"><div class="uh"><span class="pill ${a.type==="Funding"||a.type==="New valuation"?"peach":a.type==="Shutdown"?"st-Inactive":a.type==="Acquisition"?"st-Acquired":""}">${esc(a.type)}</span><span class="meta" data-tip="${esc(fmt(a.date,{month:"long",day:"numeric",year:"numeric"}))}">${fmt(a.date)}</span></div>
      <a class="ut" href="${a.about==="Business"?"#company-":"#creator-"}${a.ref}">${a.about==="Business"?logo(ent,28):photo(ent,28)}<b>${esc(a.name)}</b></a>
      <p>${esc(a.sum)}</p>
      <div class="uf">${crs.length?`<span class="muted">${crs.slice(0,2).map(c=>`<a href="#creator-${c.id}" class="ul">${esc(c.name)}</a>`).join(", ")}${crs.length>2?" +"+(crs.length-2):""}</span>`:"<span></span>"}<span>${a.src.map(u=>`<a href="${esc(u)}" target="_blank" rel="noreferrer" data-tip="${esc(SRC[u]?.[0]||u)}">${esc(SRC[u]?.[1]||host(u))} ↗</a>`).join(" · ")}</span></div></article>`}).join("")}</div>`).join("")}
    <div class="ix-foot" style="border:0;padding:18px 0 0"><span>${(SS.page-1)*SS.per+1}–${(SS.page-1)*SS.per+sl.length} of ${list.length} updates</span>${pagerHTML(SS.page,pages)}</div>`;
}
function bindStories(){
  $("#app").addEventListener("click",e=>{
    const c=e.target.closest("[data-cat2]");if(c){SS.cat=c.dataset.cat2;SS.page=1;$$("#scats .chip").forEach(x=>x.classList.toggle("on",x.dataset.cat2===SS.cat));updateStories();return}
    const t=e.target.closest("[data-stype]");if(t){SS.type=t.dataset.stype;SS.page=1;updateStories();return}
    const pg=e.target.closest("#sres [data-pg]");if(pg&&!pg.disabled){SS.page=+pg.dataset.pg;updateStories();scrollTo({top:$("#sres").offsetTop-90,behavior:"smooth"})}
  });
  updateStories();
}

/* =====================================================================
   TOOLS — How much is your reach worth?
   BENCH: published sponsorship rate ranges per 1,000 (views, downloads or subscribers), each with its source.
   Platforms without a published benchmark are not offered. No industry multiplier is applied (none is sourced).
   ===================================================================== */
const BENCH={
 YouTube:{r:[15,35],unit:"views",fmt:"integration in a video",src:"Modash, influencer CPM benchmarks",url:"https://www.modash.io/blog/influencer-marketing-cpm"},
 Instagram:{r:[15,45],unit:"views",fmt:"Reel",src:"Modash, influencer CPM benchmarks",url:"https://www.modash.io/blog/influencer-marketing-cpm"},
 TikTok:{r:[7,25],unit:"views",fmt:"video",src:"Modash, influencer CPM benchmarks",url:"https://www.modash.io/blog/influencer-marketing-cpm"},
 Podcast:{r:[18,26],unit:"downloads",fmt:"host-read ad (30 to 60 seconds)",src:"Libsyn Ads, podcast advertising guide",url:"https://advertising.libsyn.com/podcast-advertising-ultimate-guide"},
 Newsletter:{r:[6.53,23.01],unit:"subscribers",fmt:"sponsorship (broad to targeted audience)",src:"Paved, newsletter sponsorship guide",url:"https://www.paved.com/blog/the-ultimate-newsletter-sponsorship-guide/"}};
const RATES=Object.fromEntries(Object.entries(BENCH).map(([k,v])=>[k,v.r]));
const NICHE_MULT=Object.fromEntries(uniq(CREATORS.map(c=>c.niche)).map(n=>[n,1]));
const T={handle:"",platform:"YouTube",followers:"",views:"",niche:"Business"};
const usdShort=n=>n>=1e6?"$"+(n/1e6).toFixed(1)+"M":n>=1e3?"$"+(Math.round(n/100)/10)+"K":"$"+Math.round(n);
function pageTools(){return `<div class="wrap toolpage">
  <section class="page-hero"><div class="eyebrow" style="color:var(--clay)">Tools</div><h1>How much is your reach worth?</h1><p>An instant sponsorship-value preview from published rate benchmarks.</p></section>
  <div class="tool"><form class="in" id="toolForm"><div class="steps"><span class="on">1 · Your reach</span><span id="st2">2 · Preview</span><span id="st3">3 · Full report</span></div>
    <label class="flabel" for="t-handle">Your handle</label><input class="sel" id="t-handle" placeholder="@yourhandle" value="${esc(T.handle)}" required>
    <div class="row2"><div><label class="flabel" for="t-platform">Main platform</label><select class="sel" id="t-platform" style="width:100%">${Object.keys(RATES).map(p=>`<option ${T.platform===p?"selected":""}>${p}</option>`).join("")}</select></div>
    <div><label class="flabel" for="t-niche">Industry <span class="faint" style="font-weight:400">(for comparisons)</span></label><select class="sel" id="t-niche" style="width:100%">${Object.keys(NICHE_MULT).sort().map(p=>`<option ${T.niche===p?"selected":""}>${p}</option>`).join("")}</select></div></div>
    <div class="row2"><div><label class="flabel" for="t-followers">Followers / subscribers</label><input class="sel" id="t-followers" type="number" min="100" step="1" required placeholder="e.g. 250000" value="${T.followers}"></div><div><label class="flabel" for="t-views">Average views per post</label><input class="sel" id="t-views" type="number" min="10" step="1" required placeholder="e.g. 60000" value="${T.views}"></div></div>
    <button class="btn btn-dark" style="width:100%;margin-top:18px;height:46px" type="submit">See my preview</button><p class="faint" style="font-size:12px;margin:10px 0 0">No sign-up needed for the preview. Enter your own figures; you can correct them at any time.</p></form>
  <div class="out" id="toolOut"><div class="eyebrow" style="color:rgba(255,255,255,.88)">Instant preview</div>
    <div class="tp-ghost" aria-hidden="true"><small>Estimated value per sponsored post</small><b>$ ··· – $ ···</b><div class="tp-bar"><i></i></div><div class="tp-rows"><span></span><span></span><span></span></div></div>
    <p class="tp-hint">Fill in your reach to see an estimated value per sponsored post, based on published rate ranges.</p>
    <ul class="tp-bench">${Object.entries(BENCH).map(([k,v])=>`<li><span>${esc(k)}</span><b>$${v.r[0]}–$${v.r[1]}</b><small>per 1,000 ${esc(v.unit)}</small></li>`).join("")}</ul>
    <p class="tp-src">Rates from Modash, Libsyn Ads and Paved.</p></div></div>
  <div id="toolMore"></div>
  <section class="how how-c" aria-labelledby="how-h"><h2 id="how-h">How it works</h2><ol>
    <li><b>Enter your reach</b><span>Platform, followers and average views per post.</span></li>
    <li><b>See your preview</b><span>Views (or downloads or subscribers) × published rates per 1,000, with the source shown.</span></li>
    <li><b>Compare and get the report</b><span>Creators in your industry who built companies, and the full report by email. No account needed.</span></li></ol>
    <p class="faint">An indicative range, not a quote or an income prediction.</p></section>
</div>`}
function bindTools(){$("#toolForm").addEventListener("submit",e=>{e.preventDefault();
  T.handle=$("#t-handle").value.trim().replace(/^@?/,"@");T.platform=$("#t-platform").value;T.niche=$("#t-niche").value;T.followers=Math.max(0,+$("#t-followers").value);T.views=Math.max(0,+$("#t-views").value);
  if(!BENCH[T.platform])T.platform="YouTube";const BM=BENCH[T.platform],base=BM.unit==="subscribers"?T.followers:T.views;
  const [lo,hi]=BM.r,low=base/1000*lo,high=base/1000*hi,er=T.followers?T.views/T.followers:0,scale=Math.min(100,Math.log10(Math.max(10,high))/5*100);
  track("tool_preview",{platform:T.platform,niche:T.niche});$("#st2").classList.add("on");
  $("#toolOut").innerHTML=`<div class="eyebrow" style="color:rgba(255,255,255,.88)">Preview for ${esc(T.handle)}</div><div style="margin-top:16px;color:rgba(255,255,255,.88);font-size:14px">Estimated value per sponsored post</div><div class="big">${usdShort(low)} – ${usdShort(high)}</div>
    <div class="bar"><i style="left:${Math.max(0,scale-22)}%;right:${100-scale}%"></i></div><div class="note2">${T.platform} ${esc(BM.fmt)}: $${lo}–$${hi} per 1,000 ${BM.unit}. Source: <a href="${BM.url}" target="_blank" rel="noreferrer" style="color:#fff;text-decoration:underline">${esc(BM.src)}</a></div>
    <div class="mini"><div><small>View rate</small><b>${(er*100).toFixed(1)}%</b></div><div><small>2–4 deals / month</small><b>${usdShort(low*2)} – ${usdShort(high*4)}</b></div></div>
    <form id="reportForm" style="margin-top:20px;border-top:1px solid #1F1B17;padding-top:16px">${HP}<div style="font-weight:600;margin-bottom:8px">Email me the full report</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><input class="sel" type="email" required placeholder="you@example.com" style="flex:1;min-width:180px;background:#fff;border-color:#fff;color:var(--ink)" aria-label="Email for report"><button class="btn" style="background:#FFF9EF;color:var(--brand)">Send report</button></div>
    <label class="consent" style="color:rgba(255,255,255,.88)"><input type="checkbox" id="r-nl"> Also subscribe me to ${NEWSLETTER}</label><label class="consent" style="color:rgba(255,255,255,.88)"><input type="checkbox" id="r-gaply"> Gaply may contact me about building a company (separate from Famevest)</label><div class="ok" style="background:#1F1B17;color:#cfe9d8"></div></form>`;
  const comps=CREATORS.filter(c=>c.niche===T.niche&&c.pos).sort((a,b)=>a.pos-b.pos).slice(0,5);
  const cos=uniq(comps.flatMap(c=>c.biz.filter(b=>b.active&&b.pos))).sort((a,b)=>a.pos-b.pos).slice(0,5);
  $("#toolMore").innerHTML=`<div class="sec" style="margin-top:32px"><h3>${esc(T.niche)} creators who built companies <a href="#index" data-setniche="${esc(T.niche)}">See all in the Index</a></h3><div class="list">${comps.map(c=>`<a class="li" href="#creator-${c.id}">${photo(c,38)}<div class="t"><b>${esc(c.name)}</b><span>#${c.pos} · ${esc(c.biz.filter(b=>b.active).map(b=>b.name).slice(0,3).join(", "))}</span></div><div class="rt">${pvCell(c)}</div></a>`).join("")||`<p class="muted" style="padding:14px;margin:0">No creators with a disclosed portfolio value in this industry yet.</p>`}</div></div>
    ${cos.length?`<div class="sec"><h3>Companies they built <a href="#companies">See all companies</a></h3><div class="list">${cos.map(b=>`<a class="li" href="#company-${b.id}">${logo(b,34)}<div class="t"><b>${esc(b.name)}</b><span>${esc(b.sector)} · ${esc(b.links.map(l=>C[l.c].name).slice(0,2).join(", "))}</span></div><div class="rt">${valCell(b)}</div></a>`).join("")}</div></div>`:""}
    <div class="box" style="display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;background:var(--ink);color:#fff;border:0;padding:22px"><div><h4 style="font-size:17px;margin:0 0 4px">Thinking about building a company?</h4><p style="margin:0;color:rgba(255,255,255,.88)">Gaply's venture studio partners with creators. Separate from Famevest editorial.</p></div><button class="btn" style="background:#fff;color:#111" data-modal="gaply">Build with Gaply →</button></div>`;
  $("#reportForm").addEventListener("submit",ev=>{ev.preventDefault();ev.stopPropagation();const em=$("input[type=email]",ev.target).value;const f=ev.target,ok=$(".ok",f);if(f.website&&f.website.value)return;if(!okEmail(lc(em))){ok.textContent="Please enter a valid email address.";ok.style.display="block";return}busy(f,1);capture({email:em,source:"tool_report",report:{handle:T.handle,platform:T.platform,niche:T.niche,followers:T.followers,views:T.views},newsletter:$("#r-nl").checked,gaply:$("#r-gaply").checked}).then(r=>{busy(f,0);if(r==="err"){ok.textContent=FAIL;ok.style.display="block";return}track("tool_complete",{platform:T.platform,niche:T.niche});$("#st3").classList.add("on");ok.textContent=`Your report is on its way to ${em}.`;ok.style.display="block"})});
  if(innerWidth<1100)$("#toolOut").scrollIntoView({behavior:"smooth"});})}

/* =====================================================================
   EVENTS — SAMPLE listings (not in the dataset). Replace via CMS.
   ===================================================================== */
const EVENTS=[]; // Events live in the pre-rendered /events directory
const ES={region:"",type:"",when:"upcoming"};
const evEnd=e=>D(e.end||e.start);
function dateBox(e){const s=D(e.start),en=evEnd(e);return `<div class="datebox"><small>${fmt(s,{month:"short"})}</small><b>${s.getDate()}</b><span>${e.end?"to "+en.getDate():fmt(s,{weekday:"short"})}</span></div>`}
function pageEvents(){return `<div class="wrap"><section class="page-hero"><div class="eyebrow" style="color:var(--clay)">Events</div><h1>Where the creator industry meets.</h1><p>Conferences, meetups and workshops relevant to creator-owned companies.</p></section>
  <div class="toolbar"><select class="sel ${ES.region?"set":""}" id="eregion"><option value="">Anywhere</option>${uniq(EVENTS.map(e=>e.region)).sort().map(r=>`<option ${ES.region===r?"selected":""}>${r}</option>`).join("")}</select>
    <select class="sel ${ES.type?"set":""}" id="etype"><option value="">All types</option>${uniq(EVENTS.map(e=>e.type)).sort().map(r=>`<option ${ES.type===r?"selected":""}>${r}</option>`).join("")}</select>
    <select class="sel ${ES.when!=="upcoming"?"set":""}" id="ewhen">${[["upcoming","Upcoming"],["30","Next 30 days"],["90","Next 3 months"],["past","Past events"],["all","All dates"]].map(([k,l])=>`<option value="${k}" ${ES.when===k?"selected":""}>${l}</option>`).join("")}</select>
    <button class="btn btn-line btn-sm" style="margin-left:auto" data-modal="intake" data-cat="Submit an event">+ Submit an event</button></div><div id="eres"></div>${nlStrip("events")}</div>`}
function updateEvents(){const list=EVENTS.filter(e=>{const s=D(e.start),en=evEnd(e);if(ES.region&&e.region!==ES.region)return false;if(ES.type&&e.type!==ES.type)return false;
  if(ES.when==="upcoming")return en>=TODAY;if(ES.when==="past")return en<TODAY;if(ES.when==="all")return true;return en>=TODAY&&s<=addDays(TODAY,+ES.when)}).sort((a,b)=>ES.when==="past"?D(b.start)-D(a.start):D(a.start)-D(b.start));
  const g={};list.forEach(e=>{const k=fmt(D(e.start),{month:"long",year:"numeric"});(g[k]||=[]).push(e)});
  $("#eres").innerHTML=list.length?Object.entries(g).map(([k,evs])=>`<div class="month">${k}</div>${evs.map(e=>`<div class="erow">${dateBox(e)}<a href="#event-${e.id}"><span class="pill ${e.region==="Online"?"":"peach"}">${e.type}</span><h3>${esc(e.title)}</h3><div class="where"><span>${e.region==="Online"?"Online":e.city+", "+e.country}</span><span>${e.price}</span></div></a><div class="acts"><a class="btn btn-line btn-sm" href="#event-${e.id}">View event →</a></div></div>`).join("")}`).join(""):`<div class="empty"><h3>No events match</h3><p>Know one? <button class="clear" data-modal="intake" data-cat="Submit an event">Submit an event</button></p></div>`}
function bindEvents(){[["eregion","region"],["etype","type"],["ewhen","when"]].forEach(([id,k])=>$("#"+id).addEventListener("change",e=>{ES[k]=e.target.value;e.target.classList.toggle("set",k==="when"?ES.when!=="upcoming":!!ES[k]);updateEvents()}));updateEvents()}
function gcal(e){const ymd=x=>`${x.getFullYear()}${String(x.getMonth()+1).padStart(2,"0")}${String(x.getDate()).padStart(2,"0")}`;return "https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(e.title)+"&dates="+ymd(D(e.start))+"/"+ymd(addDays(evEnd(e),1))+"&details="+encodeURIComponent(e.desc)+"&location="+encodeURIComponent(e.region==="Online"?"Online":e.venue+", "+e.city)}
function pageEvent(id){const e=EVENTS.find(x=>x.id===id);if(!e)return notFound();const s=D(e.start),en=evEnd(e),past=en<TODAY;
  return `<div class="wrap"><div class="crumbs"><a href="#events">Events</a> / ${esc(e.title)}</div>
  <div style="max-width:760px;padding:24px 0"><span class="pill peach">${e.type}</span><h1 style="font-size:clamp(32px,4vw,50px);letter-spacing:-1.6px;line-height:1.04;margin:12px 0 16px">${esc(e.title)}</h1>
  <div class="list" style="margin-bottom:16px"><div class="li"><div class="t"><b>${fmt(s,{weekday:"long",month:"long",day:"numeric",year:"numeric"})}${e.end?" – "+fmt(en,{month:"long",day:"numeric"}):""}</b><span>Date</span></div></div><div class="li"><div class="t"><b>${e.region==="Online"?"Online":e.city+", "+e.country}</b><span>${esc(e.venue)}</span></div></div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px">${past?"":`<button class="btn btn-dark" data-toast="Add the official registration link in the CMS">Register · ${e.price}</button><a class="btn btn-line" target="_blank" rel="noreferrer" href="${gcal(e)}">Add to calendar ↗</a>`}<button class="btn btn-line" data-share="event:${e.id}">${ICON.share} Share</button></div>
  <p style="font-size:16px;line-height:1.6">${esc(e.desc)}</p></div></div>`}

/* =====================================================================
   NEWSLETTER & STATIC PAGES
   ===================================================================== */
/* ---------- Famevest Weekly: subscribe page + issue reading format ---------- */
const AUTHORS=[["Rayka Moradi",""],["Mosin Shaikh",""],["Konstantinos Papadakis","https://www.linkedin.com/in/fuztastiq/"]];
const ISSUE_SECTIONS=[["The big number","One figure from the week, and what it actually means.","30 sec"],["The deal sheet","Launches, raises, acquisitions and ownership changes, each with a source.","2 min"],["One story, explained","The week's best breakdown, in three takeaways.","2 min"],["The leaderboard","Who leads the Index right now.","30 sec"],["On the calendar","The industry events worth knowing about.","30 sec"]];
function bigNum(){for(const a of ACT.slice(0,12)){const m=(a.sum||"").match(/\$\s?\d[\d.,]*\s?(?:bn\b|[KMB]\b|billion\b|million\b)?/i);if(m)return{a,n:m[0].replace(/\s/g,"")}}return null}
function nlForm(id,src,label){return `<form class="nlbig" ${id?`id="${id}"`:""} data-src="${src}" novalidate>${HP}<label class="sr" for="${id||src}-e">Email address</label><div class="nlbig-row"><input class="sel" id="${id||src}-e" type="email" required placeholder="you@example.com" autocomplete="email"><button class="btn">${label||"Get Monday's issue"}</button></div><p class="nlbig-fine">Free · One email a week · Unsubscribe in one click</p><div class="ok"></div></form>`}
function nlDone(email){return `<div class="nl-done2"><span class="nd-badge">${ICON.check||"✓"}</span><h3>You're in. One last step.</h3>
  <ol class="nd-steps"><li><b>Confirm your email.</b> We sent a link to ${esc(email||"your inbox")}. Your first issue arrives the Monday after you confirm.</li>
  <li><b>Keep us out of spam.</b> Add Famevest Weekly to your contacts, or move it to your Primary tab in Gmail.</li>
  <li><b>While you wait,</b> <a class="ul" href="#weekly-1">read Issue 1</a>.</li></ol>${store.get("fv-profiled",false)?"":profileStep("newsletter_page")}</div>`}
function pageNewsletter(){const bn=bigNum(),st=(STORIES||[]).slice(0,3),sub=!!ME.email&&store.get("fv-nl",false);
  return `<div class="nlp">
  <section class="nlp-hero"><div class="wrap nlp-hgrid">
   <div class="nlp-copy"><span class="nlp-eye">${NEWSLETTER} · Every Monday</span>
    <h1>The business behind fame, in five minutes.</h1>
    <p class="nlp-sub">The deals, launches and ownership changes behind the world's biggest creators. Every figure sourced, nothing hyped.</p>
    ${sub?nlDone(ME.email):nlForm("nlForm","newsletter_page")}
    <ul class="nlp-proof"><li><b>${CREATORS.length.toLocaleString()}</b><span>creators tracked</span></li><li><b>${BIZ.length.toLocaleString()}</b><span>companies</span></li><li><b>100%</b><span>sourced figures</span></li></ul>
   </div>
   <div class="nlp-mock" aria-hidden="true">
    <div class="mk-inbox"><div class="mk-row on"><span class="mk-av">F</span><div><b>${NEWSLETTER}</b><span class="mk-subj">${bn?esc(bn.n)+": "+esc(bn.a.name):"This week behind the fame"}</span><span class="mk-pre">The deal sheet, one story explained and who leads the Index…</span></div><time>Mon</time></div></div>
    <div class="mk-issue"><span class="mk-k">01 · The big number</span><b class="mk-n">${bn?esc(bn.n):"$5B"}</b><p>${bn?esc(bn.a.sum):"SKIMS' financing valuation, November 2025."}</p>
     <span class="mk-k">02 · The deal sheet</span>${ACT.slice(0,3).map(a=>`<div class="mk-d"><i class="k-${ACTK[a.type]||"own"}"></i><span><b>${esc(a.name)}</b> ${esc(a.type.toLowerCase())}</span></div>`).join("")}</div>
   </div></div></section>

  <section class="wrap nlp-sec"><div class="nlp-h"><span class="nlp-k">The format</span><h2>Same five sections. Every Monday.</h2><p>You'll know exactly where to look, and you'll be done before your coffee is.</p></div>
   <ol class="nlp-anat">${ISSUE_SECTIONS.map(([t,d,m],i)=>`<li><span class="an-n">0${i+1}</span><div><b>${t}</b><p>${d}</p></div><span class="an-t">${m}</span></li>`).join("")}
    <li class="an-q"><span class="an-n">+</span><div><b>One question for you</b><p>A one-tap poll at the end. Your answers decide what we cover next.</p></div><span class="an-t">5 sec</span></li></ol>
   <div class="nlp-cta-row"><a class="btn btn-dark" href="#weekly-1">Read Issue 1</a><span class="muted small">No sign-up needed to read it.</span></div></section>

  ${st.length?`<section class="wrap nlp-sec"><div class="nlp-h"><span class="nlp-k">The kind of thing you'll read</span><h2>Recent breakdowns</h2></div>
   <div class="nlp-stories">${st.map(s=>`<a class="nlp-st" href="${esc(s.url)}"><div class="nlp-art">${s.art}</div><span class="nlp-cat">${esc(s.cat)}</span><b>${esc(s.title)}</b>${s.by?`<span class="nlp-by">By ${esc(s.by.join(" and "))}</span>`:""}</a>`).join("")}</div></section>`:""}

  <section class="wrap nlp-sec"><div class="nlp-promise"><div class="nlp-h"><span class="nlp-k">Our promises</span><h2>Built to be worth opening.</h2></div>
   <ul>${[["Five minutes, not fifty","Short enough to finish. If an issue runs long, we cut it, not you."],["Sourced, not speculated","Every number links to where it came from. We never guess at anyone's net worth or stake."],["Your inbox, not a list for sale","We never sell or share your email. Gaply only hears from you if you ask it to."],["Leave in one click","Every issue has an unsubscribe link and a link to change what you get."]].map(([t,d])=>`<li><b>${t}</b><p>${d}</p></li>`).join("")}</ul></div></section>

  <section class="wrap nlp-sec nlp-two"><div><div class="nlp-h"><span class="nlp-k">Who writes it</span><h2>The Famevest team</h2></div>
   <ul class="nlp-auth">${AUTHORS.map(([n,u])=>`<li><span class="au-av">${n.split(" ").map(x=>x[0]).join("")}</span>${u?`<a href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a>`:`<b>${esc(n)}</b>`}</li>`).join("")}</ul>
   <p class="muted">Reporting draws on the <a class="ul" href="#index">Famevest Index</a>: ${CREATORS.length.toLocaleString()} creators, ${BIZ.length.toLocaleString()} companies and ${LINKS.length.toLocaleString()} sourced ownership links.</p></div>
   <div class="nlp-faq"><div class="nlp-h"><span class="nlp-k">Questions</span><h2>Good to know</h2></div>
    ${[["When does it arrive?","Every Monday. Your first issue comes the Monday after you confirm your email."],["Is it really free?","Yes. Sponsored placements, when there are any, are always labelled."],["Can I choose what I get?","Yes. After you subscribe, pick your role and interests, and you can change them from any issue."],["How is it different from the Index?","The Index stores the facts. The newsletter picks what mattered this week and explains it."],["How do I unsubscribe?","One click, from the link at the bottom of every email."]].map(([q,a],i)=>`<details ${i?"":"open"}><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section>

  ${sub?"":`<section class="wrap nlp-sec"><div class="nlp-final"><h2>Your Monday, five minutes smarter.</h2><p>Join for free. Unsubscribe any time.</p>${nlForm("","newsletter_page_bottom","Subscribe free")}</div></section>`}
  </div>`}

function pageIssue(n){if(n!=="1")return notFound();
  const items=ACT.slice(0,6),top=CREATORS.filter(c=>c.pos).sort((a,b)=>a.pos-b.pos).slice(0,5),ev=(window.FV_EVENTS||[]).slice(0,3),bn=bigNum(),s=(STORIES||[])[0],last=ACT[0]?.date,polled=store.get("fv-poll-1","");
  const SEC=(i,t)=>`<div class="iss-k"><span>0${i}</span>${t}</div>`;
  const toc=[bn&&"The big number",items.length&&"The deal sheet",s&&"One story, explained",top.length&&"The leaderboard",ev.length&&"On the calendar"].filter(Boolean);
  let i=0;
  return `<div class="iss-prog" aria-hidden="true"><i></i></div><article class="iss">
  <header class="iss-mast"><a class="iss-back" href="#newsletter">${NEWSLETTER}</a><span class="iss-no">Issue 1${last?` · Index updates to ${fmt(last,{day:"numeric",month:"short",year:"numeric"})}`:""} · 5 min read</span>
   <h1>${bn?`${esc(bn.n)}, and what it really means`:"The business behind fame, this week"}</h1>
   <p class="iss-dek">This week: ${esc(items.slice(0,3).map(a=>a.name).join(", "))}${s?`, and ${esc(s.cat==="Case Studies"?"a case study":"a breakdown")} on ${esc(s.title.split(":")[0].replace(/[?.]$/,"").toLowerCase())}`:""}.</p>
   <nav class="iss-toc" aria-label="In this issue"><b>In this issue</b><ol>${toc.map(t=>`<li>${t}</li>`).join("")}</ol></nav></header>

  ${bn?`<section class="iss-s">${SEC(++i,"The big number")}<div class="iss-big"><b>${esc(bn.n)}</b><p>${esc(bn.a.sum)}</p><a href="#${bn.a.about==="Business"?"company":"creator"}-${bn.a.ref}">${esc(bn.a.name)} in the Index →</a></div></section>`:""}

  ${items.length?`<section class="iss-s">${SEC(++i,"The deal sheet")}<ul class="iss-deals">${items.map(a=>`<li><span class="ds-t k-${ACTK[a.type]||"own"}">${esc(a.type)}</span><p><a class="ds-n" href="#${a.about==="Business"?"company":"creator"}-${a.ref}">${esc(a.name)}.</a> ${esc(a.sum)}${a.src[0]?` <a class="ds-src" href="${esc(a.src[0])}" target="_blank" rel="noreferrer">${esc(SRC[a.src[0]]?.[1]||host(a.src[0]))} ↗</a>`:""}</p></li>`).join("")}</ul><a class="iss-more" href="#updates">Every Index update →</a></section>`:""}

  ${s?`<section class="iss-s">${SEC(++i,"One story, explained")}<a class="iss-story" href="${esc(s.url)}"><div class="nlp-art">${s.art}</div><span class="nlp-cat">${esc(s.cat)}${s.by?` · ${esc(s.by.join(" and "))}`:""}</span><h2>${esc(s.title)}</h2></a>
   ${s.tk&&s.tk.length?`<ol class="iss-tk">${s.tk.map(t=>`<li>${esc(t)}</li>`).join("")}</ol>`:`<p>${esc(s.dek)}</p>`}<a class="iss-more" href="${esc(s.url)}">Read the full story${s.mins?` (${s.mins} min)`:""} →</a></section>`:""}

  ${top.length?`<section class="iss-s">${SEC(++i,"The leaderboard")}<p class="iss-note">The five creators with the largest disclosed business portfolios in the Index.</p><ol class="iss-lb">${top.map(c=>`<li><a href="#creator-${c.id}"><span class="lb-p">${c.pos}</span>${photo(c,36)}<span class="lb-t"><b>${esc(c.name)}</b><small>${esc(c.biz.filter(b=>b.active).map(b=>b.name).slice(0,3).join(", "))}</small></span><span class="lb-v">${pvCell(c)}</span></a></li>`).join("")}</ol><a class="iss-more" href="#index">See the full Index →</a></section>`:""}

  ${ev.length?`<section class="iss-s">${SEC(++i,"On the calendar")}<ul class="iss-ev">${ev.map(e=>`<li><a href="${esc(e.url)}"><b>${esc(e.name)}</b><span>${esc(e.when)} · ${esc(e.where)}</span></a></li>`).join("")}</ul></section>`:""}

  <section class="iss-s iss-poll" data-poll-id="1"><div class="iss-k"><span>+</span>One question for you</div><h3>What should we dig into more next week?</h3>
   <div class="poll">${["Deal breakdowns","Founder and operator interviews","Rankings and data","Events and people to meet"].map(o=>`<button type="button" data-poll="${esc(o)}" class="${polled===o?"on":""}">${esc(o)}</button>`).join("")}</div><p class="poll-ok" ${polled?"":"hidden"}>Thanks. Noted for next week.</p></section>

  <footer class="iss-end"><p class="iss-sign">That's the week. See you Monday.<br><span>The Famevest team</span></p>
   <div class="iss-share"><span>Know someone who'd like this?</span><button class="btn btn-line btn-sm" data-copy="${BASE_URL}/#weekly-1">Copy link</button><a class="btn btn-line btn-sm" target="_blank" rel="noreferrer" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(BASE_URL+"/#weekly-1")}">LinkedIn</a><a class="btn btn-line btn-sm" target="_blank" rel="noreferrer" href="https://x.com/intent/post?text=${encodeURIComponent(NEWSLETTER+", Issue 1")}&url=${encodeURIComponent(BASE_URL+"/#weekly-1")}">X</a></div>
   ${store.get("fv-nl",false)?"":`<div class="iss-sub"><h3>Get the next issue on Monday</h3><p>Five minutes. Every figure sourced. Free.</p>${nlForm("","issue_1","Subscribe free")}</div>`}</footer></article>
  ${store.get("fv-nl",false)||store.get("fv-nlbar-x",false)?"":`<div class="iss-bar" hidden><span><b>${NEWSLETTER}</b> · 5 min every Monday</span><a class="btn btn-sm" href="#newsletter">Subscribe</a><button type="button" class="iss-x" aria-label="Dismiss" data-nlbar-x>×</button></div>`}`}
document.addEventListener("click",e=>{const p=e.target.closest("[data-poll]");if(p){const w=p.closest(".iss-poll");$$("[data-poll]",w).forEach(b=>b.classList.toggle("on",b===p));store.set("fv-poll-"+w.dataset.pollId,p.dataset.poll);track("issue_poll",{issue:w.dataset.pollId,answer:p.dataset.poll});fvSend("submissions",{form:"poll",email:ME.email||null,payload:{issue:w.dataset.pollId,answer:p.dataset.poll},page:PAGE()});$(".poll-ok",w).hidden=false;return}
  if(e.target.closest("[data-nlbar-x]")){store.set("fv-nlbar-x",true);const b=$(".iss-bar");if(b)b.remove()}});
addEventListener("scroll",()=>{const is=$(".iss");if(!is)return;const r=is.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)));const bar=$(".iss-prog i");if(bar)bar.style.transform=`scaleX(${p})`;const sb=$(".iss-bar");if(sb)sb.hidden=p<.25||p>.92},{passive:true});
function pageAbout(){return `<div class="narrow doc"><section class="page-hero" style="padding-left:0"><div class="eyebrow" style="color:var(--clay)">About</div><h1>The business behind fame.</h1><p>Famevest covers the companies creators build, own and invest in, and the people behind them.</p></section>
  <h2>What we do</h2><p>The Famevest Index stores the facts: ${CREATORS.length} creators, ${BIZ.length} companies and ${LINKS.length} sourced ownership links. Stories explain them, Tools make them personal, and Events connect the industry. ${NEWSLETTER} brings it together every Monday.</p>
  <h2>Who we cover</h2><p>Commercially established creators, celebrities and personal brands who found, co-found, own, hold or invest in companies, plus the talent managers, operators and investors around them. Agencies and platforms not founded or owned by creators are not included.</p>
  <h2>Independence &amp; Gaply</h2><div class="callout">Famevest is a media business owned by <b>Gaply</b>, which also runs a separate venture studio for creators. Famevest covers the industry fairly, including Gaply's competitors. We disclose Gaply's actual role wherever it is relevant, label sponsorships, and never pass subscriber information to Gaply without explicit, separate consent.</div>
  <h2>Editorial standards</h2><p>Every story has a named author, real published and last-updated dates, clickable sources next to material claims and a corrections route. Figures are labelled as reported, estimated or undisclosed; we never invent ownership percentages or speculate about personal net worth. AI may assist drafting; a human approves facts, sources, rights and copy before publication.</p>
  <p><a class="btn btn-line" href="#methodology">Methodology</a> <a class="btn btn-line" href="#contact">Contact &amp; partnerships</a></p></div>`}
function pageMethodology(){const n=t=>BIZ.filter(b=>b.vtype===t).length;return `<div class="narrow doc"><section class="page-hero" style="padding-left:0"><div class="eyebrow" style="color:var(--clay)">Methodology</div><h1>How the Index works.</h1><p>Rankings, value types, verification and corrections.</p></section>
  <h2>Rankings</h2><p><b>Creators</b> are ranked by portfolio value; <b>companies</b> by valuation (ranking value), active companies only. Ties share a rank. Undisclosed values are <b>excluded</b> from financial rankings: they show “—” in the # column and sort after disclosed values in every direction. Click # in the table header to restore the default ranking.</p>
  <h2>Portfolio value</h2><p>The combined disclosed value of a creator's <b>active</b> companies across all relationship types (founder, co-founder, shareholder, holding owner, investor). It is <b>not personal net worth or equity</b>, and it does not imply any ownership percentage. To avoid double-counting, a brand inside a parent with a disclosed valuation counts once, in the parent (e.g. Feastables inside Beast Industries).</p>
  <h2>Capital raised</h2><p>For companies, the disclosed total of outside capital raised. For creators, the combined disclosed capital raised by their active companies, with each company counted once. Bootstrapped means no outside capital was reported; undisclosed is shown as “—”, never $0.</p>
  <h2>Value types</h2><div style="overflow-x:auto"><table style="min-width:520px"><tr><th>Type</th><th>Shown as</th><th>Meaning</th><th>Companies</th></tr>
   <tr><td>Reported valuation</td><td>$460M</td><td>A valuation stated by the company or a credible source.</td><td>${n("Exact")}</td></tr>
   <tr><td>Estimated lower bound</td><td>$10M+</td><td>At least this much, supported by reported funding or revenue: the largest tier at or below the figure ($1M, $5M, $10M, $25M, $50M, $100M, $250M, $500M, $1B).</td><td>${n("Floor (at least)")}</td></tr>
   <tr><td>Reported range</td><td>~$56M–$100M</td><td>An estimated range; ranked at its low end.</td><td>${n("Range")}</td></tr>
   <tr><td>Undisclosed</td><td>—</td><td>No figure reported. Excluded from rankings; never shown as $0.</td><td>${n("Undisclosed")}</td></tr></table></div>
  <p>“~” marks estimates and “+” marks supported lower bounds (at least); hover or tap a figure for its definition and date. Revenue, funding, acquisition prices and valuations are never treated as interchangeable: a company's sales are shown as revenue, not valuation.</p>
  <h2>Parents, subsidiaries and acquisitions</h2><p>A subsidiary or brand counted inside its parent's valuation is excluded from rankings so it is not counted twice. Acquisitions are labelled announced or completed, and prices are shown only when disclosed.</p>
  <h2>Currency</h2><p>All figures are shown in US dollars so they can be compared and sorted. Where a source reports another currency, the profile records the original currency and conversion.</p>
  <h2>Verification</h2><p>Each creator profile shows a data status: <b>Verified</b> (${CREATORS.filter(c=>c.status==="Verified").length}), <b>Unverified</b> (${CREATORS.filter(c=>c.status==="Unverified").length}: sourced, not yet independently verified) or <b>Disputed</b> (${CREATORS.filter(c=>c.status==="Disputed").length}). Every ownership link cites at least one source. Ownership links and financial figures are verified separately, and each source shows its publisher and date.</p>
  <h2>Corrections</h2><p>Anyone can suggest an edit with a source. Editors review every change; nothing publishes automatically.</p>
  <p class="faint">Index data last exported ${fmt(DATA.meta.exported)}.</p><p><button class="btn btn-dark" data-modal="edit">Suggest an edit</button></p></div>`}
function pageContact(){return `<div class="narrow doc"><section class="page-hero" style="padding-left:0"><div class="eyebrow" style="color:var(--clay)">Contact &amp; Partnerships</div><h1>Get in touch.</h1><p>One inbox for sponsorships, partnerships, stories, guest suggestions, corrections and support.</p></section>
  ${intakeForm("")}<div class="callout" style="margin-top:22px"><b>Want to build a company?</b> Venture enquiries go to Gaply's studio, separate from Famevest editorial. <button class="clear" data-modal="gaply">Apply to build with Gaply →</button></div></div>`}
function pagePrivacy(){return `<div class="narrow doc"><section class="page-hero" style="padding-left:0"><div class="eyebrow" style="color:var(--clay)">Privacy &amp; Terms</div><h1>Your data, plainly.</h1></section>
  <h2>What we collect</h2><table><tr><th>When</th><th>What we ask</th><th>Why</th></tr><tr><td>Newsletter</td><td>Email (role optional, after subscribing)</td><td>Send ${NEWSLETTER}</td></tr><tr><td>Follow</td><td>Email</td><td>Send the updates you chose</td></tr><tr><td>Tool report</td><td>Handle; email for the report</td><td>Deliver your report</td></tr><tr><td>Submissions</td><td>Company, role, sources, contact</td><td>Verify information</td></tr></table>
  <h2>Separate permissions</h2><p>Report delivery, newsletter, follows and Gaply follow-up are separate permissions. An email address is never treated as blanket consent.</p><h2>Your choices</h2><p>Every email includes unsubscribe and preference links. Optional details such as your role are asked only after you subscribe, and you can skip them.</p></div>`}
function notFound(){return `<div class="wrap" style="padding:100px 0;text-align:center"><h1 style="font-size:38px">Page not found</h1><p><a class="btn btn-dark" href="#index">Back to the Index</a></p></div>`}

/* =====================================================================
   MODALS
   ===================================================================== */
const INTAKE_CATS=["Sponsorship","Research enquiry","Media or event partnership","Guest suggestion","Submit a story","Submit a company","Submit an event","Edit or removal request","Support"];
function intakeForm(cat){return `<form class="intake" data-kind="intake">${HP}<label class="flabel">What's this about?</label><select class="sel" name="cat" style="width:100%">${INTAKE_CATS.map(c=>`<option ${c===cat?"selected":""}>${c}</option>`).join("")}</select>
  <div class="row2"><div><label class="flabel">Name</label><input class="sel" name="name" required maxlength="200"></div><div><label class="flabel">Email</label><input class="sel" name="email" type="email" required></div></div>
  <label class="flabel">Organization <span class="faint" style="font-weight:400">(optional)</span></label><input class="sel" name="organization" maxlength="200"><label class="flabel">Details &amp; links</label><textarea class="sel" name="details" maxlength="6000" required placeholder="For companies, events and stories, include a source or official link."></textarea>
  <button class="btn btn-dark" style="margin-top:14px;width:100%;height:44px">Send</button><div class="ok"></div></form>`}
function openModal(kind,ds={}){
  closeAll();const m=$("#modal");let h="";const head=(t,p)=>`<div class="mh"><div><h2>${t}</h2>${p?`<p>${p}</p>`:""}</div><button class="x" data-close aria-label="Close">×</button></div>`;
  if(kind==="follow"){const on=follows.has(ds.follow),[k]=ds.follow.split(":"),em=ME.email;
    const ctx=k==="creator"?`Launches, acquisitions, investments, funding and significant financial updates across ${esc(ds.name)}'s companies.`:`Launches, acquisitions, investments, funding and significant financial updates for ${esc(ds.name)}.`;
    h=head(`Get updates on ${esc(ds.name)}.`,ctx)+`<div class="mb"><form data-kind="follow" data-key="${esc(ds.follow)}" data-name="${esc(ds.name)}">${HP}
      ${em?`<p class="known">Updates go to <b>${esc(em)}</b>. <button type="button" class="clear" data-notme>Use another email</button></p><input class="sel" type="email" name="email" value="${esc(em)}" hidden>`:`<label class="flabel" for="fo-email">Email</label><input class="sel" id="fo-email" type="email" name="email" required placeholder="you@example.com" autocomplete="email">`}
      <label class="consent"><input type="checkbox" name="nl"> Also send me ${NEWSLETTER} (free, every Monday)</label>
      <button class="btn btn-dark" style="width:100%;margin-top:8px;height:44px">${on?"Keep following":"Get updates"}</button>${on?`<button type="button" class="btn btn-text" style="width:100%" data-unfollow="${esc(ds.follow)}">Unfollow ${esc(ds.name)}</button>`:""}
      <p class="fine">Separate from the newsletter. Every email includes unsubscribe and preference links. <a href="#privacy" class="ul">Privacy</a></p><div class="ok"></div></form></div>`}
  if(kind==="share"){const [k,id]=ds.share.split(":");let title,sub,url,metric="";
    if(k==="company"){const b=B[id];title=b.name;sub=`${b.sector} · ${cn(b.country)}`;url=`/companies/${id}`;metric=valText(b)?`Valuation ${b.est?"~":""}${valText(b)}`:`Creators: ${b.links.map(l=>C[l.c].name).slice(0,3).join(", ")}`}
    if(k==="creator"){const c=C[id];title=c.name;sub=`${c.pos?"#"+c.pos+" · ":""}${c.act} active ${c.act===1?"company":"companies"}`;url=`/creators/${id}`;metric=pvText(c)?`Portfolio value ${c.est?"~":""}${pvText(c)}`:c.biz.map(b=>b.name).slice(0,3).join(" · ")}
    if(k==="event"){const e=EVENTS.find(x=>x.id===id);title=e.title;sub=fmt(D(e.start))+" · "+e.city;url=`/events/${id}`}
    const full=BASE_URL+url;track("share_open",{kind:k,id});const T2=title.length>40?title.slice(0,38)+"…":title;
    h=head("Share","A share card that links to this page.")+`<div class="mb"><div class="sharecard"><svg viewBox="0 0 600 315" xmlns="http://www.w3.org/2000/svg"><rect width="600" height="315" fill="#111"/><circle cx="560" cy="20" r="160" fill="#F9F1E6" opacity=".12"/><text x="40" y="56" fill="rgba(255,255,255,.88)" font-family="Inter,sans-serif" font-size="15" font-weight="700" letter-spacing="2">FAMEVEST INDEX</text><text x="40" y="155" fill="#fff" font-family="Urbanist,Inter,sans-serif" font-size="${T2.length>24?34:46}" font-weight="600">${esc(T2)}</text><text x="40" y="198" fill="rgba(255,255,255,.88)" font-family="Inter,sans-serif" font-size="18">${esc(sub)}</text><text x="40" y="230" fill="#fff" font-family="Inter,sans-serif" font-size="18" font-weight="600">${esc(metric.length>55?metric.slice(0,53)+"…":metric)}</text><text x="40" y="285" fill="rgba(255,255,255,.88)" font-family="Inter,sans-serif" font-size="14">${esc(full.replace("https://",""))}</text></svg></div>
      <div style="display:flex;gap:8px"><input class="sel" value="${esc(full)}" readonly style="flex:1" aria-label="Link"><button class="btn btn-dark" data-copy="${esc(full)}">Copy</button></div>
      <div style="display:flex;gap:8px;margin-top:10px"><a class="btn btn-line" style="flex:1" target="_blank" rel="noreferrer" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(full)}">LinkedIn ↗</a><a class="btn btn-line" style="flex:1" target="_blank" rel="noreferrer" href="https://x.com/intent/post?text=${encodeURIComponent(title+" on Famevest")}&url=${encodeURIComponent(full)}">X ↗</a></div></div>`}
  if(kind==="edit")h=head("Suggest an edit","Corrections are reviewed by an editor before anything is published.")+`<div class="mb"><form data-kind="edit">${HP}<label class="flabel">Profile or page</label><input class="sel" name="target" value="${esc(ds.target||"")}" required placeholder="Creator or company name">
      <label class="flabel">What needs changing?</label><select class="sel" name="change" style="width:100%"><option>Valuation</option><option>Capital raised</option><option>Ownership or relationship</option><option>Status (active / inactive)</option><option>Logo or photo</option><option>Description or sector</option><option>Something else</option><option>Removal request</option></select>
      <label class="flabel">Correct information</label><textarea class="sel" name="correction" required maxlength="4000"></textarea><label class="flabel">Source URL</label><input class="sel" name="source_url" type="url" placeholder="https://" required>
      <div class="row2"><div><label class="flabel">Your relationship</label><select class="sel" name="relationship" style="width:100%"><option>I am this creator</option><option>I work at this company</option><option>Talent manager / agency</option><option>Reader</option></select></div><div><label class="flabel">Email for verification</label><input class="sel" name="email" type="email" required></div></div>
      <button class="btn btn-dark" style="width:100%;margin-top:14px;height:44px">Submit for review</button><div class="ok"></div></form></div>`;
  if(kind==="intake")h=head(esc(ds.cat||"Contact us"),"We read everything and route it to the right person.")+`<div class="mb">${intakeForm(ds.cat||"")}</div>`;
  if(kind==="gaply")h=head("Build a company with Gaply","Gaply is a venture studio, separate from Famevest editorial. Applying doesn't affect coverage.")+`<div class="mb"><form data-kind="gaply">${HP}<div class="row2"><div><label class="flabel">Name</label><input class="sel" name="name" required maxlength="200"></div><div><label class="flabel">Email</label><input class="sel" name="email" type="email" required></div></div>
      <label class="flabel">Main channel link</label><input class="sel" name="channel" type="url" required placeholder="https://">
      <div class="row2"><div><label class="flabel">Audience size</label><select class="sel" name="audience" style="width:100%"><option>Under 100K</option><option>100K–500K</option><option>500K–1M</option><option>1M–5M</option><option>5M+</option></select></div><div><label class="flabel">Monthly revenue</label><select class="sel" name="revenue" style="width:100%"><option>Prefer not to say</option><option>Under $10K</option><option>$10K–$50K</option><option>$50K–$250K</option><option>$250K+</option></select></div></div>
      <div class="row2"><div><label class="flabel">Able to fund validation?</label><select class="sel" name="funding" style="width:100%"><option>Yes</option><option>Possibly</option><option>Not yet</option></select></div><div><label class="flabel">Timing</label><select class="sel" name="timing" style="width:100%"><option>Next 3 months</option><option>3–12 months</option><option>Exploring</option></select></div></div>
      <label class="consent"><input type="checkbox" name="consent" value="yes" required> I'm the decision-maker (or applying with them) and agree to Gaply contacting me about this application.</label><button class="btn btn-dark" style="width:100%;margin-top:6px;height:44px">Apply to Gaply</button><div class="ok"></div></form></div>`;
  m.innerHTML=h;m.classList.add("open");$("#overlay").classList.add("open");document.body.style.overflow="hidden";setTimeout(()=>$("input:not([readonly]),select,textarea",m)?.focus(),60);track("modal_open",{kind});
}
function closeAll(){["#modal","#overlay"].forEach(s=>$(s).classList.remove("open"));document.body.style.overflow="";closePop();hideTip()}

/* =====================================================================
   ROUTER (state is kept so Back restores sort, filters, page and scroll)
   ===================================================================== */
let CLEANUP=[],lastRoute=null;
try{history.scrollRestoration="manual"}catch(e){}
/* Two-stage load (tools/split_assets.py): the Index renders from a slim core file; descriptions, sources,
   funding rounds and activity arrive in a second, long-cached file and are merged here. */
let DETAIL_READY=!window.FV_DETAIL&&!window.FV_DETAIL_DATA;
function mergeDetail(d){const U=d.sources.map(x=>x[0]);d.sources.forEach(x=>SRC[x[0]]=x.slice(1));
  const dec=o=>{if(Array.isArray(o))return o.map(dec);if(o&&typeof o==="object"){for(const k in o)o[k]=(k==="src"||k==="vsrc")&&Array.isArray(o[k])?o[k].map(i=>typeof i==="number"?U[i]:i):dec(o[k]);return o}return o};
  Object.entries(d.b).forEach(([id,f])=>{if(B[id])Object.assign(B[id],dec(f))});
  d.l.forEach((src,i)=>{if(LINKS[i])LINKS[i].src=dec({src}).src});
  dec(d.activity).forEach(a=>{const e=a.about==="Business"?B[a.ref]:C[a.ref];if(e){ACT.push(a);e.acts.push(a)}});
  ACT.sort((a,b)=>b.date.localeCompare(a.date));BIZ.forEach(b=>b.acts.sort((x,y)=>y.date.localeCompare(x.date)));CREATORS.forEach(c=>c.acts.sort((x,y)=>y.date.localeCompare(x.date)));
  DETAIL_READY=true}
const needsDetail=h=>!/^(index|companies|search)?(\?.*)?$/.test(h);
if(window.FV_DETAIL_DATA)mergeDetail(window.FV_DETAIL_DATA);
else if(window.FV_DETAIL)window.FV_DETAIL.then(d=>{mergeDetail(d);if(needsDetail(location.hash.slice(1)))render()}).catch(()=>{});
function render(){
  if(!DETAIL_READY&&needsDetail(location.hash.slice(1))){$("#app").innerHTML=`<div class="wrap sk" aria-busy="true"><i class="sk-h"></i><i class="sk-p"></i><i class="sk-b"></i></div>`;return}
  let h=location.hash.slice(1)||"index";const qi=h.indexOf("?");
  if(qi>=0){const qp=new URLSearchParams(h.slice(qi+1));h=h.slice(0,qi);const v=h==="companies"?"companies":"creators",f=IX[v];
    const keys=v==="creators"?["niche","sector","country"]:["sector","country","active"];keys.forEach(k=>f[k]=qp.get(k==="niche"?"industry":k==="active"?"status":k)||"");
    if(qp.get("sort")){f.sort=qp.get("sort");f.dir=qp.get("dir")==="asc"?1:-1}IX.q=qp.get("q")||"";IX.page=1;IX.scroll=0;lastRoute=null;history.replaceState(null,"","#"+h)}
  if(lastRoute==="index"||lastRoute==="companies"){IX.scroll=scrollY;saveIX()}
  CLEANUP.forEach(f=>f());CLEANUP=[];closeAll();$("#navlinks").classList.remove("open");
  const app=$("#app");let nav="",title="";const i=h.indexOf("-"),kind=i>0?h.slice(0,i):h,slug=i>0?h.slice(i+1):"";
  const hs=$("#hsearch");hs.classList.add("show");document.body.classList.add("hs");
  if(h==="search"){history.replaceState(null,"","#index");h="index";setTimeout(()=>{const u=$("#uq");if(u){u.scrollIntoView({block:"center"});u.focus()}},80)}
  if(h==="index"||h==="companies"){const v=h==="index"?"creators":"companies";const back=lastRoute&&lastRoute!=="index"&&lastRoute!=="companies";
    if(IX.view!==v)IX.page=1;app.innerHTML=pageIndex(v);hs.classList.remove("show");document.body.classList.remove("hs");bindIndex();nav="index";title=h==="index"?"":"Companies";
    lastRoute=h;const y=back?IX.scroll:0;scrollTo({top:y,behavior:"instant"});requestAnimationFrame(()=>scrollTo({top:y,behavior:"instant"}));finish(nav,title,h);return}
  if(kind==="company"){app.innerHTML=pageCompany(slug);nav="index";title=B[slug]?.name}
  else if(kind==="creator"){app.innerHTML=pageCreator(slug);nav="index";title=C[slug]?.name}
  else if(h==="stories"){app.innerHTML=pageStories();bindStories();nav="stories";title="Stories"}
  else if(h==="tools"){app.innerHTML=pageTools();bindTools();nav="tools";title="How much is your reach worth?"}
  else if(h==="events"){app.innerHTML=pageEvents();bindEvents();nav="events";title="Events"}
  else if(kind==="event"){app.innerHTML=pageEvent(slug);nav="events";title=EVENTS.find(e=>e.id===slug)?.title}
  else if(h==="newsletter"){app.innerHTML=pageNewsletter();title=NEWSLETTER}
  else if(kind==="weekly"){app.innerHTML=pageIssue(slug);title=NEWSLETTER+", Issue "+slug}
  else if(h==="gaply"){app.innerHTML=pageContact();title="Build with Gaply";setTimeout(()=>openModal("gaply"),50)}
  else if(h==="about"){app.innerHTML=pageAbout();title="About"}
  else if(h==="methodology"){app.innerHTML=pageMethodology();title="Methodology"}
  else if(h==="contact"){app.innerHTML=pageContact();title="Contact & Partnerships"}
  else if(h==="privacy"){app.innerHTML=pagePrivacy();title="Privacy & Terms"}
  else app.innerHTML=notFound();
  lastRoute=h;scrollTo({top:0,behavior:"instant"});finish(nav,title,h);
}
function finish(nav,title,h){$$("[data-nav]").forEach(a=>a.classList.toggle("active",a.dataset.nav===nav));document.title=title?`${title} | ${BRAND}`:`${BRAND}: The business behind fame`;track("page_view",{page:h})}

document.addEventListener("click",e=>{const t=e.target;
  const ss=t.closest("[data-setsector]");if(ss){IX.companies.sector=ss.dataset.setsector;IX.q="";IX.page=1;IX.scroll=0;lastRoute=null}
  const sn=t.closest("[data-setniche]");if(sn){IX.creators.niche=sn.dataset.setniche;IX.q="";IX.page=1;IX.scroll=0;lastRoute=null}
  const sc=t.closest("[data-setcountry]");if(sc){Object.assign(IX.creators,{niche:"",sector:"",country:sc.dataset.setcountry});IX.q="";IX.page=1;IX.scroll=0;lastRoute=null}
  const scc=t.closest("[data-setccountry]");if(scc){Object.assign(IX.companies,{sector:"",active:"",country:scc.dataset.setccountry});IX.q="";IX.page=1;IX.scroll=0;lastRoute=null}
  const md=t.closest("[data-modal]");if(md){e.preventDefault();openModal(md.dataset.modal,{cat:md.dataset.cat,target:md.dataset.target});return}
  const mm=t.closest("[data-mmore]");if(mm){mm.closest(".sec").classList.add("all");mm.remove();return}
  const fo=t.closest("[data-follow]");if(fo){e.stopPropagation();openModal("follow",{follow:fo.dataset.follow,name:fo.dataset.name});return}
  if(t.closest("[data-notme]")){const f=t.closest("form");const inp=$("input[type=email]",f);inp.hidden=false;inp.value="";inp.required=true;t.closest(".known").remove();inp.focus();return}
  if(t.closest("[data-close-step]")){store.set("fv-profiled",true);const st=t.closest(".pstep");if(t.closest("#modal"))closeAll();else st.remove();return}
  const uf=t.closest("[data-unfollow]");if(uf){follows.delete(uf.dataset.unfollow);store.set("fv-follows",[...follows]);closeAll();toast("Unfollowed");refreshFollow();return}
  const sh=t.closest("[data-share]");if(sh){openModal("share",{share:sh.dataset.share});return}
  const cp=t.closest("[data-copy]");if(cp){navigator.clipboard?.writeText(cp.dataset.copy).then(()=>toast("Link copied"),()=>toast("Select the link to copy it"));return}
  const ts=t.closest("[data-toast]");if(ts){toast(ts.dataset.toast);return}
  if(t.closest("[data-close]")||t.id==="overlay"){closeAll();return}
});
function refreshFollow(){$$("[data-follow]").forEach(b=>{if(b.closest("#modal"))return;const on=follows.has(b.dataset.follow);
  if(b.classList.contains("mfol")){b.classList.toggle("on",on);b.textContent=on?"Following":"Follow";return}
  if(b.classList.contains("fol")){b.classList.toggle("on",on);b.innerHTML=on?ICON.check:ICON.plus;b.setAttribute("aria-label",(on?"Following ":"Follow ")+b.dataset.name);b.dataset.tip=`${on?"Following":"Follow"} ${b.dataset.name}: get an email when anything changes`;return}
  if(b.classList.contains("ph-fol")){b.classList.toggle("btn-dark",!on);b.classList.toggle("btn-line",on);b.innerHTML=on?ICON.check+" Following":ICON.plus+" Follow";return}
  if(b.closest(".pactions")){b.classList.toggle("btn-dark",on);b.classList.toggle("btn-line",!on);b.innerHTML=`${on?ICON.check:ICON.plus} ${on?"Following":"Follow"}`}})}
document.addEventListener("submit",async e=>{const f=e.target;if(f.id==="toolForm"||f.id==="reportForm")return;e.preventDefault();
  const ok=f.querySelector(".ok")||f.nextElementSibling;const show=(m,bad)=>{if(ok&&ok.classList.contains("ok")){ok.textContent=m;ok.style.display="block";ok.classList.toggle("err",!!bad)}};
  const email=()=>lc($("input[type=email]",f)?.value);
  if(f.website&&f.website.value){show("Thanks.");f.reset();return} // bot trap
  const done=async(job,okMsg)=>{busy(f,1);const r=await job;busy(f,0);if(r==="err"){show(FAIL,true);return false}if(okMsg)show(okMsg);return true};
  if(f.classList.contains("nlf")||f.classList.contains("nlbig")){const em=email();if(!okEmail(em)){show("Please enter a valid email address.",true);$("input[type=email]",f).focus();return}
    if(!await done(capture({email:em,source:"newsletter_"+(f.dataset.src||"form"),newsletter:true})))return;
    store.set("fv-nl",true);track("newsletter_signup",{src:f.dataset.src});
    if(f.classList.contains("nlbig"))f.outerHTML=nlDone(em);else{show(`Thanks. Check your inbox to confirm your ${NEWSLETTER} subscription.`);f.reset()}return}
  const k=f.dataset.kind,d=fd(f),m=META();
  if(k==="profile"){const ints=$$("input[name=int]:checked",f).map(x=>x.value);
    if(!await done(ME.email?fvSend("submissions",{form:"profile",email:ME.email,payload:{role:f.role.value||null,interests:ints,from:f.dataset.src},...m}):Promise.resolve("off")))return;
    store.set("fv-profiled",true);track("profile_saved",{src:f.dataset.src});f.outerHTML=`<p class="ok" style="display:block">Saved. Thanks.</p>`;return}
  if(k==="follow"){const em=email(),wantNl=f.nl.checked;if(!okEmail(em)){show("Please enter a valid email address.",true);return}
    if(!await done(capture({email:em,source:"follow",alert:f.dataset.key,name:f.dataset.name,newsletter:wantNl})))return;
    follows.add(f.dataset.key);store.set("fv-follows",[...follows]);track("follow",{key:f.dataset.key});refreshFollow();
    const mb=f.parentNode;mb.innerHTML=`<p class="ok" style="display:block;margin:0 0 14px">You'll get updates on ${esc(f.dataset.name)}. Confirm your email from the message we just sent.</p>${store.get("fv-profiled",false)?`<button class="btn btn-line" style="width:100%" data-close>Done</button>`:profileStep("follow")}`;return}
  if(k==="edit"){if(!await done(fvSend("submissions",{form:"edit",email:lc(d.email),topic:d.change,payload:{target:d.target,change:d.change,correction:d.correction,source_url:d.source_url,relationship:d.relationship},...m}),"Thanks. An editor will review your suggestion and source."))return;
    ME.email=lc(d.email);track("edit_suggested");f.reset();return}
  if(k==="intake"){if(!await done(fvSend("submissions",{form:"contact",email:lc(d.email),name:d.name,topic:d.cat,payload:{organization:d.organization||null,details:d.details},...m}),`Thanks. We've received your “${f.cat.value}” message.`))return;
    ME.email=lc(d.email);track("intake",{cat:d.cat});if(/partnership/i.test(d.cat))track("partnership_inquiry",{cat:d.cat});f.reset();return}
  if(k==="gaply"){if(!await done(fvSend("submissions",{form:"gaply",email:lc(d.email),name:d.name,topic:"Gaply application",payload:{channel:d.channel,audience:d.audience,revenue:d.revenue,funding:d.funding,timing:d.timing,consent:d.consent==="yes"},...m}),"Thanks. Gaply's studio team will review your application."))return;
    ME.email=lc(d.email);track("gaply_inquiry",{from:location.hash});f.reset();return}
});
document.addEventListener("keydown",e=>{
  if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k")||(e.key==="/"&&!/input|textarea|select/i.test(document.activeElement.tagName))){e.preventDefault();const u=$("#uq");const hs=$("#hsearch");
    if(u&&!hs.classList.contains("show")){u.focus()}else{$("#hq").focus()}return}
  if(e.key==="Escape"){closeAll();$$(".drop.open").forEach(d=>d.classList.remove("open"))}
});
$("#navlinks").addEventListener("click",e=>{if(e.target.closest("a,button"))$("#navlinks").classList.remove("open"),$("#menuBtn").setAttribute("aria-expanded","false")});
$("#menuBtn").addEventListener("click",()=>{const n=$("#navlinks");n.classList.toggle("open");$("#menuBtn").setAttribute("aria-expanded",n.classList.contains("open"))});
addEventListener("hashchange",render);
render();

