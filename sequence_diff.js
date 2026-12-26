// Longest-common-subsequence edit script with verified reconstruction.
(function () {
"use strict";
function inspect({saved,draft}) {
  const base=String(saved.text).split("\n"), target=String(draft).split("\n");
  if (base.length*target.length>1000000) throw Error("Document exceeds analysis limit");
  const dp=Array.from({length:base.length+1},()=>Array(target.length+1).fill(0));
  for(let i=base.length-1;i>=0;i--) for(let j=target.length-1;j>=0;j--)
    dp[i][j]=base[i]===target[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
  let i=0,j=0; const edits=[];
  while(i<base.length||j<target.length) {
    if(i<base.length&&j<target.length&&base[i]===target[j]) {edits.push({op:"keep",text:base[i++]});j++;}
    else if(j<target.length&&(i===base.length||dp[i][j+1]>=dp[i+1][j])) edits.push({op:"insert",text:target[j++]});
    else edits.push({op:"delete",text:base[i++]});
  }
  return {revision:saved.rev,edits,lcs:dp[0][0],verified:edits.filter(e=>e.op!=="delete").map(e=>e.text).join("\n")===draft};
}
if (typeof module !== "undefined") module.exports = { inspect };
else globalThis.projectInsight = inspect;
})();
