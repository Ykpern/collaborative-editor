const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const {mergeText}=require("./three_way_merge.js");
assert.deepEqual(mergeText("a\nb\nc","A\nb\nc","a\nb\nC"),{clean:true,text:"A\nb\nC",conflicts:[]});
assert.deepEqual(mergeText("a\nb","a\nB","a\nB"),{clean:true,text:"a\nB",conflicts:[]});
const conflict=mergeText("a\nb\nc","a\nB\nc","a\nX\nc");
assert.equal(conflict.clean,false);assert.equal(conflict.text,null);
assert.deepEqual(conflict.conflicts[0].draft,["B"]);assert.deepEqual(conflict.conflicts[0].latest,["X"]);
assert.equal(mergeText("a\nb","a\nx\nb","a\ny\nb").clean,false);
assert.equal(mergeText("a\nb\nc","a\nc","a\nb\nC").text,"a\nC");
assert.equal(mergeText("abc","abc","new").text,"new");
assert.throws(()=>mergeText(Array(1010).fill('a').join('\n'),Array(1010).fill('b').join('\n'),Array(1010).fill('c').join('\n')),/merge limit/);

async function browserFlow(){
  const key="collab-demo-v1",storage={[key]:JSON.stringify({rev:1,text:"a\nb\nc"})};
  const elements=new Map();let locks=0;
  function element(id){
    if(!elements.has(id))elements.set(id,{value:"",textContent:"",disabled:false,events:{},addEventListener(name,fn){this.events[name]=fn;}});
    return elements.get(id);
  }
  const context=vm.createContext({document:{getElementById:element},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},window:{addEventListener(){}},navigator:{locks:{async request(_,fn){locks++;return fn();}}}});
  vm.runInContext(fs.readFileSync("three_way_merge.js","utf8"),context);
  vm.runInContext(fs.readFileSync("revision_editor.js","utf8"),context);
  element("editor").value="A\nb\nc";
  storage[key]=JSON.stringify({rev:2,text:"a\nb\nC"});
  await element("save").events.click();
  assert.equal(JSON.parse(storage[key]).rev,2);
  element("merge-latest").events.click();
  assert.equal(element("editor").value,"A\nb\nC");
  await element("save").events.click();
  assert.deepEqual(JSON.parse(storage[key]),{rev:3,text:"A\nb\nC"});
  element("editor").value="A\nlocal\nC";
  storage[key]=JSON.stringify({rev:4,text:"A\nremote\nC"});
  element("merge-latest").events.click();
  assert.equal(element("editor").value,"A\nlocal\nC");
  assert.match(element("merge-conflicts").textContent,/remote/);
  assert.equal(element("load-merge-draft").disabled,false);
  element("load-merge-draft").events.click();
  assert.match(element("editor").value,/<<<<<<< YOUR DRAFT/);
  element("resolve-merge").events.click();
  assert.match(element("status").textContent,/Resolve all conflict markers/);
  element("editor").value="A\nresolved\nC";
  element("resolve-merge").events.click();
  assert.equal(JSON.parse(storage[key]).rev,4);
  await element("save").events.click();
  assert.deepEqual(JSON.parse(storage[key]),{rev:5,text:"A\nresolved\nC"});
  assert.equal(locks,3);
  assert.match(fs.readFileSync('index.html','utf8'),/id="merge-latest"/);
}
browserFlow().then(()=>console.log("Three-way merge and editor event tests passed")).catch(e=>{console.error(e);process.exitCode=1;});
