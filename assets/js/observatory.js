(function(){
"use strict";
var search=document.getElementById("audit-search"), outcome=document.getElementById("audit-outcome"), rows=document.getElementById("audit-rows"), quickRows=document.getElementById("quick-rows");
if(!rows)return;
var audits=[];
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function renderAudits(){
 var q=(search&&search.value||"").toLowerCase().trim(),f=outcome&&outcome.value||"all";
 var list=audits.filter(function(a){return(!q||(a.agency+" "+a.url).toLowerCase().indexOf(q)>-1)&&(f==="all"||(f==="fail"&&a.verdict.fail>0)||(f==="warn"&&a.verdict.warn>0&&a.verdict.fail===0)||(f==="pass"&&a.verdict.fail===0&&a.verdict.warn===0))});
 rows.innerHTML=list.length?list.map(function(a){var host;try{host=new URL(a.url).hostname}catch(e){host=a.url}return '<tr><td><strong>'+esc(a.agency)+'</strong><br><span class="small">'+esc(host)+'</span></td><td>'+esc(new Date(a.date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}))+'</td><td><span class="rag rag--fail">'+a.verdict.fail+' fail</span> <span class="rag rag--warn">'+a.verdict.warn+' warning</span></td><td><a href="'+esc(a.report)+'">View report →</a></td></tr>'}).join(""):'<tr><td colspan="4">No published full audits match this search.</td></tr>';
}
function renderQuickChecks(entries){
 if(!quickRows)return;
 quickRows.innerHTML=entries.length?entries.map(function(e){var host;try{host=new URL(e.url).hostname}catch(x){host=e.slug}var date=e.checkedAt?new Date(e.checkedAt).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}):"—";var label=e.overall==="pass"?"NDS signals detected":e.overall==="partial"?"Partly detected":e.overall==="error"?"Error":"Not detected";var cls=e.overall==="pass"?"rag--pass":e.overall==="partial"?"rag--warn":"rag--fail";return '<tr><td>'+esc(host)+'</td><td>'+esc(date)+'</td><td>Markup-only</td><td><span class="rag '+cls+'">'+esc(label)+'</span></td></tr>'}).join(""):'<tr><td colspan="4">No quick checks published yet.</td></tr>';
}
Promise.all([
 fetch("data/audits/index.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw Error("Audit registry unavailable");return r.json()}),
 fetch("data/checks/index.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():[]}).catch(function(){return []})
]).then(function(result){
 var registry=result[0];audits=Array.isArray(registry.full_audits)?registry.full_audits:[];
 renderAudits();renderQuickChecks(Array.isArray(result[1])?result[1]:[]);
 var metrics=document.getElementById("obs-metrics")||document.getElementById("overview-metrics");
 if(metrics){var repeats=audits.length-new Set(audits.map(function(a){return a.agency+"|"+a.url})).size;metrics.innerHTML='<div class="obs-metric"><strong>'+audits.length+'</strong><span>Full audits published</span></div><div class="obs-metric"><strong>'+result[1].length+'</strong><span>Quick checks published</span></div><div class="obs-metric"><strong>'+repeats+'</strong><span>Repeat full audits</span></div><div class="obs-metric"><strong>0</strong><span>Comparable trend periods</span></div>'}
}).catch(function(){renderAudits()});
if(search)search.addEventListener("input",renderAudits);if(outcome)outcome.addEventListener("change",renderAudits);
})();