/* Conservative line-based three-way merge. Conflicts never overwrite draft text. */
(function () {
  "use strict";
  function hunks(base, target) {
    if (base.length>5000||target.length>5000||(base.length+1)*(target.length+1)>1000000) throw Error("Document exceeds merge limit");
    const dp=Array.from({length:base.length+1},()=>new Uint32Array(target.length+1));
    for(let i=base.length-1;i>=0;i--) for(let j=target.length-1;j>=0;j--)
      dp[i][j]=base[i]===target[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
    let i=0,j=0,change=null;const result=[];
    const flush=()=>{if(change){result.push(change);change=null;}};
    while(i<base.length||j<target.length){
      if(i<base.length&&j<target.length&&base[i]===target[j]){flush();i++;j++;continue;}
      if(!change)change={start:i,end:i,lines:[]};
      if(j<target.length&&(i===base.length||dp[i][j+1]>=dp[i+1][j]))change.lines.push(target[j++]);
      else change.end=++i;
    }
    flush();return result;
  }
  function overlaps(a,b){
    // Insertions on a changed range boundary are conservatively overlapping.
    if(a.start===a.end)return b.start<=a.start&&a.start<=b.end;
    if(b.start===b.end)return a.start<=b.start&&b.start<=a.end;
    return a.start<b.end&&b.start<a.end;
  }
  function applyRegion(base,start,end,changes){
    const output=[];let at=start;
    for(const change of changes){output.push(...base.slice(at,change.start),...change.lines);at=change.end;}
    output.push(...base.slice(at,end));return output;
  }
  function mergeText(baseText,draftText,latestText){
    if(![baseText,draftText,latestText].every(x=>typeof x==="string"))throw Error("Text documents required");
    if(draftText===latestText||latestText===baseText)return {clean:true,text:draftText,conflicts:[]};
    if(draftText===baseText)return {clean:true,text:latestText,conflicts:[]};
    const base=baseText.split("\n"),local=hunks(base,draftText.split("\n")),remote=hunks(base,latestText.split("\n"));
    let i=0,j=0,at=0;const output=[],conflicts=[];
    while(i<local.length||j<remote.length){
      const a=local[i],b=remote[j];
      if(a&&b&&overlaps(a,b)){
        const left=[local[i++]],right=[remote[j++]];let extended=true;
        while(extended){
          extended=false;
          if(i<local.length&&right.some(h=>overlaps(h,local[i]))){left.push(local[i++]);extended=true;}
          if(j<remote.length&&left.some(h=>overlaps(h,remote[j]))){right.push(remote[j++]);extended=true;}
        }
        const group=left.concat(right),start=Math.min(...group.map(h=>h.start)),end=Math.max(...group.map(h=>h.end));
        output.push(...base.slice(at,start));
        const l=applyRegion(base,start,end,left),r=applyRegion(base,start,end,right);
        if(l.length===r.length&&l.every((line,i)=>line===r[i]))output.push(...l);
        else {
          conflicts.push({startLine:start+1,endLineExclusive:end+1,base:base.slice(start,end),draft:l,latest:r});
          output.push("<<<<<<< YOUR DRAFT",...l,"=======",...r,">>>>>>> LATEST");
        }
        at=end;
      }else{
        const useLocal=!b||(a&&a.start<b.start),change=useLocal?local[i++]:remote[j++];
        output.push(...base.slice(at,change.start),...change.lines);at=change.end;
      }
    }
    output.push(...base.slice(at));
    if(conflicts.length)return {clean:false,text:null,conflicts,preview:output.join("\n")};
    return {clean:true,text:output.join("\n"),conflicts:[]};
  }
  if(typeof module!=="undefined")module.exports={mergeText,hunks};else globalThis.mergeText=mergeText;
})();
