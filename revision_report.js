function baseAnalyze({saved,draft}){
  const a=saved.text.split("\n"),b=draft.split("\n");
  const rows=[];let added=0,removed=0,changed=0;
  for(let i=0;i<Math.max(a.length,b.length);i++){
    if(i>=a.length){added++;rows.push({line:i+1,type:"added",after:b[i]});}
    else if(i>=b.length){removed++;rows.push({line:i+1,type:"removed",before:a[i]});}
    else if(a[i]!==b[i]){changed++;rows.push({line:i+1,type:"changed",before:a[i],after:b[i]});}
  }
  return {baseRevision:saved.rev,added,removed,changed,unsaved:added+removed+changed>0,changes:rows};
}
function analyze(data) {
  const inspect = typeof module !== "undefined" ? require("./sequence_diff.js").inspect : globalThis.projectInsight;
  return {...baseAnalyze(data), engineeringAnalysis: inspect(data)};
}
function readData(){return {saved:JSON.parse(localStorage.getItem("collab-demo-v1")||'{"rev":0,"text":""}'),draft:document.getElementById("editor").value};}

if(typeof module!=="undefined") module.exports={analyze};
if(typeof document!=="undefined"){
  const output=document.getElementById("advanced-report");
  const status=document.getElementById("advanced-status");
  const generate=document.getElementById("advanced-run");
  const download=document.getElementById("advanced-export");
  const history = typeof globalThis.ReportHistory === "function" ? new globalThis.ReportHistory() : null;
  let report=null;
  generate.addEventListener("click",()=>{
    try{
      report=analyze(readData());
      output.textContent=JSON.stringify(report,null,2);
      if (history) {
        history.record(report);
        document.getElementById("report-changes").textContent=history.entries.length<2?"Generate another report to compare.":JSON.stringify(history.latestChanges(),null,2);
      }
      status.textContent="Report generated locally.";
      download.disabled=false;
    }catch(error){
      status.textContent=error.message;
      output.textContent="";
      report=null;
      download.disabled=true;
    }
  });
  download.addEventListener("click",()=>{
    if(!report)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;
    link.download="analysis-report.json";
    link.click();
    URL.revokeObjectURL(url);
  });
}
