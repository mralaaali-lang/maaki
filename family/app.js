/* ملف العيلة — تطبيق محلي بالكامل */
(function(){
"use strict";

/* ---------- IndexedDB ---------- */
var DB="family-health", STORE="state";
function openDB(){
  return new Promise(function(res,rej){
    var r=indexedDB.open(DB,1);
    r.onupgradeneeded=function(){ var d=r.result; if(!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE); };
    r.onsuccess=function(){ res(r.result); };
    r.onerror=function(){ rej(r.error); };
  });
}
function idbGet(key){
  return openDB().then(function(db){ return new Promise(function(res,rej){
    var t=db.transaction(STORE,"readonly").objectStore(STORE).get(key);
    t.onsuccess=function(){ res(t.result); }; t.onerror=function(){ rej(t.error); };
  });});
}
function idbSet(key,val){
  return openDB().then(function(db){ return new Promise(function(res,rej){
    var tx=db.transaction(STORE,"readwrite"); tx.objectStore(STORE).put(val,key);
    tx.oncomplete=function(){ res(true); }; tx.onerror=function(){ rej(tx.error); };
  });});
}

/* ---------- state ---------- */
var DATA=null, app=document.getElementById("app");

var TYPES={test:"تحليل",med:"دواء",symptom:"عرض",measure:"قياس",vaccine:"تطعيم",
  appt:"موعد",note:"ملاحظة",open:"مفتوح",food:"أكل",pregnancy:"حمل",fact:"بيانات",ask:"سؤال"};
var STATUS={active:"حالي",past:"سابق",asneeded:"عند الحاجة",open:"مفتوح",done:"مسجّل",scheduled:"محجوز"};

function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
function person(id){ return (DATA.people||[]).filter(function(p){return p.id===id;})[0]; }
function entriesOf(id){ return (DATA.entries||[]).filter(function(e){return e.person===id;}); }
function byDateDesc(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); }
function fmtDate(d){
  if(!d) return "بدون تاريخ";
  var sd=String(d);
  if(/^\d{4}-\d{2}$/.test(sd)){
    try{ return new Intl.DateTimeFormat("ar-EG-u-nu-latn",{month:"long",year:"numeric"}).format(new Date(+sd.slice(0,4),(+sd.slice(5,7))-1,1)); }
    catch(e){ return sd; }
  }
  var parts=String(d).split("-");
  var y=+parts[0], m=+parts[1]||1, day=+parts[2]||1;
  var dt=new Date(y,m-1,day);
  try{ return new Intl.DateTimeFormat("ar-EG-u-nu-latn",{day:"numeric",month:"long",year:"numeric"}).format(dt); }
  catch(e){ return d; }
}
function fmtShort(d){
  if(!d) return "";
  var sd=String(d);
  if(/^\d{4}-\d{2}$/.test(sd)){
    try{ return new Intl.DateTimeFormat("ar-EG-u-nu-latn",{month:"long",year:"numeric"}).format(new Date(+sd.slice(0,4),(+sd.slice(5,7))-1,1)); }
    catch(e){ return sd; }
  }
  var p=String(sd).split("-"); var y=+p[0], m=+p[1]||1, day=+p[2]||1;
  try{ return new Intl.DateTimeFormat("ar-EG-u-nu-latn",{day:"numeric",month:"long"}).format(new Date(y,m-1,day)); }
  catch(e){ return d; }
}
function todayISO(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function daysUntil(d){
  if(!d) return null;
  var p=String(d).split("-"); var t=new Date(+p[0],(+p[1]||1)-1,+p[2]||1);
  var n=new Date(); n.setHours(0,0,0,0); t.setHours(0,0,0,0);
  return Math.round((t-n)/86400000);
}
function untilChip(d){
  var n=daysUntil(d);
  if(n===null) return "";
  if(n<0) return '<span class="chip">فات</span>';
  if(n===0) return '<span class="chip open">النهارده</span>';
  if(n===1) return '<span class="chip open">بكرة</span>';
  if(n<=14) return '<span class="chip soon">بعد '+n+' يوم</span>';
  return '<span class="chip">بعد '+n+' يوم</span>';
}


var ICON={
 printer:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3.5h12V9"/><rect x="3.5" y="9" width="17" height="7.5" rx="2.2"/><path d="M7 16.5h10V21H7z"/></svg>',
 home:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.2 12 4l8 7.2V19a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 19z"/></svg>',
 clock:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3 1.9"/></svg>',
 down:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10"/><path d="m8 10.5 4 4 4-4"/><path d="M5 19.5h14"/></svg>',
 back:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
 next:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>'
};
function ic(n){ return ICON[n]||""; }

/* ---------- pieces ---------- */
function itemsHTML(items){
  if(!items||!items.length) return "";
  var h="";
  items.forEach(function(it){
    var flag="";
    if(it.flag){ var hi=/مرتفع|منخفض|عالي|مرتفعة|خطير|نقص|غير/.test(it.flag); flag='<span class="flag '+(hi?"hi":"ok")+'">'+esc(it.flag)+'</span>'; }
    h+='<div class="kv"><div class="k">'+esc(it.k)+'</div><div class="v">'+esc(it.v)+
       (it.unit?' <span class="unit">'+esc(it.unit)+'</span>':"")+flag+
       (it.range?'<span class="range">'+esc(it.range)+'</span>':"")+'</div></div>';
  });
  return h;
}
function entryHTML(e){
  var h='<div class="ev"><div class="head"><b>'+esc(e.title)+'</b>'+
    '<span class="type '+e.type+'">'+(TYPES[e.type]||e.type)+'</span>'+
    (e.status&&STATUS[e.status]?'<span class="chip">'+STATUS[e.status]+'</span>':"")+
    (e.confirmed===false?'<span class="chip un">غير مؤكد</span>':"")+
    (e.date?'<span class="when">'+fmtDate(e.date)+'</span>':"")+'</div>';
  if(e.items&&e.items.length) h+='<div>'+itemsHTML(e.items)+'</div>';
  if(e.note) h+='<div class="note">'+esc(e.note)+'</div>';
  if(e.ask) h+='<div class="ask">سؤال للزيارة: '+esc(e.ask)+'</div>';
  return h+'</div>';
}
function section(title,list,open){
  if(!list.length) return "";
  return '<section class="card"><h2><span class="dot"></span>'+title+'</h2>'+
    list.map(entryHTML).join("")+'</section>';
}
function navHTML(active){
  var it=[["#/","الرئيسية","home"],["#/next","اللي جاي","clock"],["#/data","النسخة","down"]];
  return '<nav class="nav">'+it.map(function(x){
    return '<a href="'+x[0]+'" class="'+(active===x[0]?"on":"")+'"><span class="i">'+ic(x[2])+'</span>'+x[1]+'</a>';
  }).join("")+'</nav>';
}

/* ---------- views ---------- */
function viewHome(){
  var up=(DATA.upcoming||[]).slice().sort(function(a,b){return String(a.date).localeCompare(String(b.date));})
    .filter(function(u){ return (daysUntil(u.date)||0) >= -1; }).slice(0,2);
  var h='<div class="top"><div class="grow"><h1>ملف العيلة</h1>'+
    '<div class="sub">سجل صحي ومتابعة · '+fmtDate(todayISO())+'</div></div>'+
    '<a class="iconbtn no-print" href="#/data" title="النسخة الاحتياطية">'+ic("down")+'</a></div>';

  h+='<div class="hero"><h2>أربع ملفات في مكان واحد</h2>'+
     '<p>البيانات كلها على التليفون نفسه، مفيش سيرفر ومفيش حساب.</p>'+
     '<div class="row"><div class="pill"><b>'+(DATA.entries||[]).length+'</b><span>بند مسجّل</span></div>'+
     '<div class="pill"><b>'+countOpen()+'</b><span>مفتوح</span></div>'+
     '<div class="pill"><b>'+((DATA.upcoming||[]).length)+'</b><span>موعد</span></div></div></div>';

  (DATA.people||[]).forEach(function(p){
    var list=entriesOf(p.id);
    var open=list.filter(function(e){return e.status==="open";}).length;
    var last=list.filter(function(e){return e.date;}).sort(byDateDesc)[0];
    h+='<a class="card person" href="#/p/'+p.id+'"><div class="avatar a-'+p.id+'">'+esc(p.short.charAt(0))+'</div>'+
       '<div class="grow"><div style="font-weight:800;font-size:16px">'+esc(p.name)+'</div>'+
       '<div class="small muted">'+esc(p.meta||p.role)+'</div>'+
       '<div class="tiny muted" style="margin-top:4px">'+list.length+' بند'+(open?' · '+open+' مفتوح':'')+
       (last&&last.date?' · آخر تحديث '+fmtShort(last.date):'')+'</div></div>'+
       '<div class="muted">'+ic("next")+'</div></a>';
  });

  if(up.length){
    h+='<section class="card"><h2><span class="dot"></span>اللي جاي</h2>';
    up.forEach(function(u){
      var p=person(u.person)||{short:""};
      h+='<div class="up"><div class="d"><b>'+String(u.date).slice(8,10)+'</b><span>'+fmtShort(u.date).split(" ")[1]+'</span></div>'+
         '<div class="t"><b>'+esc(u.title)+'</b><div class="tiny muted">'+esc(p.short)+' · '+fmtDate(u.date)+(u.time?" · "+u.time:"")+'</div></div>'+
         untilChip(u.date)+'</div>';
    });
    h+='<div style="margin-top:12px"><a class="btn ghost small" href="#/next" style="width:100%">كل المواعيد</a></div></section>';
  }

  h+='<p class="privacy">الملف بيسجّل اللي مكتوب في أرشيف العيلة بس — مش تشخيص ولا توصية طبية، والدكتور هو اللي يقرر.</p>';
  return h+navHTML("#/");
}

function countOpen(){
  var n=0;
  (DATA.entries||[]).forEach(function(e){ if(e.status==="open") n++; });
  return n;
}

function viewPerson(id){
  var p=person(id); if(!p) return viewHome();
  var list=entriesOf(id);
  var facts=list.filter(function(e){return e.type==="fact";});
  var open=list.filter(function(e){return e.status==="open";});
  var meds=list.filter(function(e){return e.type==="med"&&e.status!=="open";});
  var tests=list.filter(function(e){return e.type==="test";}).sort(byDateDesc);
  var vac=list.filter(function(e){return e.type==="vaccine"||e.type==="appt";}).sort(byDateDesc);
  var sym=list.filter(function(e){return e.type==="symptom";}).sort(byDateDesc);
  var meas=list.filter(function(e){return e.type==="measure";}).sort(byDateDesc);
  var preg=list.filter(function(e){return e.type==="pregnancy";});
  var food=list.filter(function(e){return e.type==="food";});
  var notes=list.filter(function(e){return e.type==="note";}).sort(byDateDesc);

  var h='<div class="top"><a class="iconbtn no-print" href="#/" aria-label="رجوع">'+ic("back")+'</a>'+
    '<div class="grow"><h1>'+esc(p.name)+'</h1><div class="sub">'+esc(p.meta||p.role)+'</div></div>'+
    '<a class="iconbtn no-print" href="#/p/'+id+'/sheet" aria-label="ورقة الدكتور">'+ic("printer")+'</a></div>';

  h+='<div class="stack no-print" style="margin-bottom:12px">'+
     '<a class="btn" href="#/p/'+id+'/sheet">'+ic("printer")+'<span>ورقة الدكتور — صفحة واحدة</span></a></div>';

  if(open.length||(DATA.openQuestions&&DATA.openQuestions[id]&&DATA.openQuestions[id].length)){
    h+='<section class="card"><h2><span class="dot" style="background:var(--terra)"></span>اللي مفتوح</h2>';
    open.forEach(function(e){ h+=entryHTML(e); });
    ((DATA.openQuestions&&DATA.openQuestions[id])||[]).forEach(function(q){
      h+='<div class="ask">سؤال للزيارة: '+esc(q)+'</div>';
    });
    h+='</section>';
  }
  h+=section("البيانات الأساسية",facts);
  h+=section("الحمل",preg);
  h+=section("الأدوية",meds);
  h+=section("التحاليل",tests);
  h+=section("التطعيمات والمواعيد",vac);
  h+=section("الأعراض والأمراض",sym);
  h+=section("القياسات",meas);
  h+=section("ملاحظات",notes);
  h+=section("الأكل",food);

  h+='<p class="privacy">المصدر: '+esc(DATA.source||"")+'</p>';
  return h+navHTML("");
}

function viewSheet(id){
  var p=person(id); if(!p) return viewHome();
  var list=entriesOf(id);
  var meds=list.filter(function(e){return e.type==="med"&&(e.status==="active"||e.status==="asneeded");});
  var tests=list.filter(function(e){return e.type==="test";}).sort(byDateDesc).slice(0,2);
  var open=list.filter(function(e){return e.status==="open";});
  var qs=(DATA.openQuestions&&DATA.openQuestions[id])||[];

  var h='<div class="top no-print"><a class="iconbtn" href="#/p/'+id+'" aria-label="رجوع">'+ic("back")+'</a>'+
    '<div class="grow"><h1>ورقة الدكتور</h1><div class="sub">'+esc(p.short)+'</div></div></div>';
  h+='<div class="stack no-print" style="margin-bottom:12px">'+
     '<button class="btn" id="printBtn">طباعة أو حفظ PDF</button>'+
     '<button class="btn ghost" id="shareBtn">مشاركة نص الورقة</button></div>';

  h+='<div class="card"><div class="sheet-title" style="display:none"></div>'+
     '<h2 style="font-size:19px;margin-bottom:2px">'+esc(p.name)+'</h2>'+
     '<div class="small muted">'+esc(p.meta||"")+'</div>'+
     '<div class="tiny muted" style="margin-top:6px">الورقة دي تجميع لكلام مكتوب في أرشيف العيلة بتاريخ '+esc(DATA.generated||"")+' — مش تشخيص ولا توصية.</div></div>';

  h+='<section class="card"><h2><span class="dot"></span>الأدوية الحالية</h2>';
  if(meds.length){
    h+='<table class="vals">';
    meds.forEach(function(m){
      var dose=(m.items||[]).map(function(i){return i.k+": "+i.v;}).join(" · ");
      h+='<tr><td>'+esc(m.title)+'</td><td><b>'+esc(dose)+'</b>'+(m.status==="asneeded"?' <span class="chip">عند الحاجة</span>':"")+
         (m.confirmed===false?' <span class="chip un">غير مؤكد</span>':"")+'</td></tr>';
    });
    h+='</table>';
  } else h+='<p class="small muted" style="margin:0">مفيش أدوية حالية مسجلة.</p>';
  h+='</section>';

  h+='<section class="card"><h2><span class="dot"></span>آخر التحاليل بالأرقام</h2>';
  if(tests.length){
    tests.forEach(function(t){
      h+='<div class="ev"><div class="head"><b>'+esc(t.title)+'</b>'+(t.date?'<span class="when">'+fmtDate(t.date)+'</span>':"")+
         (t.confirmed===false?'<span class="chip un">غير مؤكد</span>':"")+'</div>';
      h+='<table class="vals">';
      (t.items||[]).forEach(function(it){
        h+='<tr><td>'+esc(it.k)+'</td><td><b>'+esc(it.v)+(it.unit?" "+esc(it.unit):"")+'</b>'+
           (it.flag?' <span class="chip">'+esc(it.flag)+'</span>':"")+
           (it.range?'<div class="tiny muted">'+esc(it.range)+'</div>':"")+'</td></tr>';
      });
      h+='</table>';
      if(t.note) h+='<div class="note">'+esc(t.note)+'</div>';
      h+='</div>';
    });
  } else h+='<p class="small muted" style="margin:0">مفيش تحاليل مسجلة.</p>';
  h+='</section>';

  h+='<section class="card"><h2><span class="dot" style="background:var(--terra)"></span>اللي مفتوح</h2>';
  if(open.length){ open.forEach(function(e){ h+='<div class="ev"><div class="head"><b>'+esc(e.title)+'</b>'+
      (e.date?'<span class="when">'+fmtDate(e.date)+'</span>':"")+'</div>'+
      itemsHTML(e.items)+(e.note?'<div class="note">'+esc(e.note)+'</div>':"")+'</div>'; }); }
  else h+='<p class="small muted" style="margin:0">مفيش بنود مفتوحة.</p>';
  h+='</section>';

  h+='<section class="card"><h2><span class="dot"></span>أسئلة للزيارة</h2>';
  if(qs.length){ h+='<ol style="margin:0;padding-inline-start:20px">'+qs.map(function(q){return '<li style="margin-bottom:6px">'+esc(q)+'</li>';}).join("")+'</ol>'; }
  else h+='<p class="small muted" style="margin:0">مفيش أسئلة مسجلة.</p>';
  h+='</section>';

  h+='<p class="privacy">المصدر: '+esc(DATA.source||"")+'</p>';
  return h+navHTML("");
}

function viewNext(){
  var ups=(DATA.upcoming||[]).slice().sort(function(a,b){return String(a.date).localeCompare(String(b.date));});
  var h='<div class="top"><div class="grow"><h1>اللي جاي</h1><div class="sub">مواعيد وتنبيهات</div></div></div>';
  h+='<section class="card">';
  if(ups.length){
    ups.forEach(function(u){
      var p=person(u.person)||{short:""};
      h+='<div class="up"><div class="d"><b>'+String(u.date).slice(8,10)+'</b><span>'+fmtShort(u.date).split(" ")[1]+'</span></div>'+
         '<div class="t"><b>'+esc(u.title)+'</b><div class="tiny muted">'+esc(p.short)+' · '+fmtDate(u.date)+(u.time?" · "+u.time:"")+'</div>'+
         (u.note?'<div class="tiny muted" style="margin-top:2px">'+esc(u.note)+'</div>':"")+'</div>'+untilChip(u.date)+'</div>';
    });
  } else h+='<p class="small muted">مفيش مواعيد مسجلة.</p>';
  h+='</section>';
  h+='<section class="card"><h2><span class="dot"></span>متابعات من غير تاريخ</h2>'+
     '<p class="small muted" style="margin:0 0 8px">البنود دي مفتوحة في الملفات ومحتاجة تتحدد مع الدكتور.</p>';
  (DATA.people||[]).forEach(function(p){
    var o=entriesOf(p.id).filter(function(e){return e.status==="open";});
    if(o.length) h+='<div class="kv"><div class="k">'+esc(p.short)+'</div><div class="v">'+o.map(function(e){return esc(e.title);}).join(" · ")+'</div></div>';
  });
  h+='</section>';
  return h+navHTML("#/next");
}

function viewData(){
  var h='<div class="top"><div class="grow"><h1>النسخة الاحتياطية</h1><div class="sub">تصدير واستيراد الملف</div></div></div>';
  h+='<section class="card"><h2><span class="dot"></span>تصدير</h2>'+
     '<p class="small muted" style="margin:0 0 10px">بيطلع ملف JSON فيه كل البنود. احفظه في مكان أمين — ده فيه بيانات صحة العيلة.</p>'+
     '<button class="btn" id="expBtn">تنزيل نسخة</button></section>';
  h+='<section class="card"><h2><span class="dot"></span>استيراد</h2>'+
     '<p class="small muted" style="margin:0 0 10px">اختار ملف النسخة أو الصق محتواه هنا. الاستيراد بيستبدل اللي على التليفون.</p>'+
     '<input type="file" id="impFile" accept=".json,application/json" style="margin-bottom:10px;width:100%">'+
     '<textarea id="impText" placeholder="أو الصق محتوى ملف النسخة هنا"></textarea>'+
     '<div style="margin-top:10px"><button class="btn ghost" id="impBtn">استيراد من النص</button></div></section>';
  h+='<section class="card"><h2><span class="dot" style="background:var(--terra)"></span>مسح</h2>'+
     '<p class="small muted" style="margin:0 0 10px">بيمسح كل البيانات من التليفون.</p>'+
     '<button class="btn ghost" id="clearBtn" style="color:var(--terra)">مسح كل البيانات</button></section>';
  h+='<p class="privacy">مفيش سيرفر: البيانات في IndexedDB على الجهاز ده بس.</p>';
  return h+navHTML("#/data");
}

function viewImport(){
  return '<div class="top"><div class="grow"><h1>ملف العيلة</h1><div class="sub">ابدأ باستيراد ملف البيانات</div></div></div>'+
    '<section class="card"><h2><span class="dot"></span>مفيش بيانات على الجهاز</h2>'+
    '<p class="small" style="margin:0 0 10px">التطبيق بيشتغل محلي بالكامل. استورد ملف النسخة اللي جالك، وهتلاقي كل حاجة جوه.</p>'+
    '<input type="file" id="impFile" accept=".json,application/json" style="margin-bottom:10px;width:100%">'+
    '<textarea id="impText" placeholder="أو الصق محتوى ملف النسخة هنا"></textarea>'+
    '<div style="margin-top:10px"><button class="btn" id="impBtn">استيراد</button></div>'+
    '<p class="tiny muted" style="margin-top:10px">الملف ده فيه بيانات صحة العيلة — متبعتوش لحد.</p></section>';
}

/* ---------- actions ---------- */
function bindCommon(){
  var exp=document.getElementById("expBtn");
  if(exp) exp.addEventListener("click",function(){ exportJSON(); });
  var impBtn=document.getElementById("impBtn");
  if(impBtn) impBtn.addEventListener("click",function(){
    var t=document.getElementById("impText");
    if(t&&t.value.trim()){ applyImport(t.value); return; }
    var f=document.getElementById("impFile");
    if(f&&f.files&&f.files[0]){ readFile(f.files[0]); return; }
    toast("اختار ملف أو الصق المحتوى الأول");
  });
  var impFile=document.getElementById("impFile");
  if(impFile) impFile.addEventListener("change",function(){ if(this.files&&this.files[0]) readFile(this.files[0]); });
  var clr=document.getElementById("clearBtn");
  if(clr) clr.addEventListener("click",function(){
    if(clr.getAttribute("data-armed")==="1"){ DATA=null; idbSet("data",null).then(function(){ location.hash="#/import"; render(); }); }
    else{ clr.setAttribute("data-armed","1"); clr.textContent="متأكد؟ اضغط تاني للمسح"; }
  });
  var pb=document.getElementById("printBtn");
  if(pb) pb.addEventListener("click",function(){ window.print(); });
  var sb=document.getElementById("shareBtn");
  if(sb) sb.addEventListener("click",function(){ shareSheet(); });
}
function readFile(f){
  var r=new FileReader();
  r.onload=function(){ applyImport(String(r.result)); };
  r.onerror=function(){ toast("مش قادر أقرا الملف"); };
  r.readAsText(f);
}
function applyImport(txt){
  try{
    var d=JSON.parse(txt);
    if(!d||!d.people||!d.entries) throw new Error("شكل الملف مش متوقع");
    DATA=d;
    idbSet("data",d).then(function(){ location.hash="#/"; render(); toast("تم الاستيراد"); });
  }catch(e){ toast("الملف مش صالح: "+e.message); }
}
function exportJSON(){
  var blob=new Blob([JSON.stringify(DATA,null,1)],{type:"application/json"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="family-health-"+todayISO()+".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); },4000);
}
function shareSheet(){
  var id=(location.hash.split("/")[2]||"");
  var p=person(id)||{};
  var list=entriesOf(id);
  var meds=list.filter(function(e){return e.type==="med"&&(e.status==="active"||e.status==="asneeded");});
  var tests=list.filter(function(e){return e.type==="test";}).sort(byDateDesc).slice(0,2);
  var lines=["ورقة "+p.short+" — "+fmtDate(todayISO()),"","الأدوية الحالية:"];
  meds.forEach(function(m){ lines.push("- "+m.title+": "+(m.items||[]).map(function(i){return i.k+" "+i.v;}).join(" · ")); });
  lines.push("","آخر التحاليل:");
  tests.forEach(function(t){ lines.push("- "+t.title+" ("+fmtDate(t.date)+"): "+(t.items||[]).map(function(i){return i.k+" "+i.v+(i.unit?" "+i.unit:"");}).join(" · ")); });
  var qs=(DATA.openQuestions&&DATA.openQuestions[id])||[];
  if(qs.length){ lines.push("","أسئلة للزيارة:"); qs.forEach(function(q,i){ lines.push((i+1)+". "+q); }); }
  lines.push("","المصدر: "+DATA.source);
  var text=lines.join("\n");
  if(navigator.share){ navigator.share({title:"ورقة "+p.short,text:text}).catch(function(){}); }
  else if(navigator.clipboard){ navigator.clipboard.writeText(text).then(function(){ toast("اتنسخ النص"); },function(){ toast("مش قادر أنسخ"); }); }
  else toast("النسخ مش متاح هنا");
}
function toast(msg){
  var d=document.createElement("div");
  d.textContent=msg;
  d.style.cssText="position:fixed;inset-inline:0;bottom:96px;margin:auto;width:max-content;max-width:88%;background:#22201D;color:#fff;padding:10px 16px;border-radius:12px;font-size:13.5px;z-index:50";
  document.body.appendChild(d);
  setTimeout(function(){ d.remove(); },2600);
}

/* ---------- router ---------- */
function render(){
  var hash=location.hash||"#/";
  var h="";
  if(!DATA){ h=viewImport(); }
  else if(hash==="#/"||hash===""){ h=viewHome(); }
  else if(hash==="#/next"){ h=viewNext(); }
  else if(hash==="#/data"){ h=viewData(); }
  else if(hash.indexOf("#/p/")===0){
    var rest=hash.slice(4).split("/");
    var id=rest[0];
    h=(rest[1]==="sheet")?viewSheet(id):viewPerson(id);
  }
  else h=viewHome();
  app.innerHTML=h;
  app.className = "hasnav";
  bindCommon();
  window.scrollTo(0,0);
}

window.addEventListener("hashchange",render);
window.addEventListener("load",function(){
  idbGet("data").then(function(d){
    if(d&&d.people){ DATA=d; }
    render();
  }).catch(function(){ render(); });
  if("serviceWorker" in navigator){
    navigator.serviceWorker.register("./sw.js").catch(function(){});
  }
});
render();
})();
