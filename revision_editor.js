"use strict";

function update(current, expected, text) {
  if (current.rev !== expected) throw new Error("Revision conflict; reload latest");
  return { rev: current.rev + 1, text };
}

function initialize() {
  const $ = id => document.getElementById(id);
  const key = "collab-demo-v1";

  function get() {
    try {
      const record = JSON.parse(localStorage.getItem(key) || '{"rev":0,"text":""}');
      if (!Number.isInteger(record.rev) || typeof record.text !== "string") throw new Error("Invalid record");
      return record;
    } catch { return { rev: 0, text: "" }; }
  }

  let local = get();
  let pendingConflict = null;
  function clearConflict() {
    pendingConflict = null;
    $("merge-conflicts").textContent = "";
    $("resolve-merge").disabled = true;
    $("load-merge-draft").disabled = true;
  }
  function reload() {
    local = get();
    $("editor").value = local.text;
    $("status").textContent = "Revision " + local.rev;
    clearConflict();
  }

  async function save() {
    try {
      const write = () => {
        const latest=get();
        if(latest.rev===local.rev&&latest.text!==local.text)throw Error("Revision content conflict");
        const next = update(latest, local.rev, $("editor").value);
        localStorage.setItem(key, JSON.stringify(next));
        local = next;
        clearConflict();
        $("status").textContent = "Saved revision " + local.rev;
      };
      if (typeof navigator!=="undefined" && navigator.locks && navigator.locks.request) {
        await navigator.locks.request(key+":write", write);
      } else write();
    } catch (error) {
      $("status").textContent = error.message + ". Use Merge latest to preserve your draft.";
    }
  }
  function mergeLatest() {
    try {
      const latest=get();
      const merged=globalThis.mergeText(local.text,$("editor").value,latest.text);
      clearConflict();
      if(merged.clean){
        local=latest; $("editor").value=merged.text;
        $("status").textContent="Merged against revision "+latest.rev+". Review and save.";
      }else{
        pendingConflict={latest,preview:merged.preview};
        $("merge-conflicts").textContent=merged.conflicts.map((c,i)=>
          `Conflict ${i+1} (base line ${c.startLine})\nBASE:\n${c.base.join("\n")}\nYOUR DRAFT:\n${c.draft.join("\n")}\nLATEST:\n${c.latest.join("\n")}`).join("\n\n");
        $("merge-conflicts").textContent+="\n\nMERGE DRAFT WITH ALL NON-CONFLICTING EDITS:\n"+merged.preview;
        $("merge-panel").open=true;
        $("load-merge-draft").disabled=false;
        $("status").textContent="Conflicting edits. Your draft is unchanged. Load merge draft, then resolve its conflict markers.";
      }
    }catch(error){$("status").textContent=error.message;}
  }
  $("save").addEventListener("click",save);
  $("merge-latest").addEventListener("click",mergeLatest);
  $("load-merge-draft").addEventListener("click",()=>{
    if(!pendingConflict)return;
    $("editor").value=pendingConflict.preview;
    $("resolve-merge").disabled=false;
    $("load-merge-draft").disabled=true;
    $("status").textContent="Remove the conflict markers after choosing or combining changes, then accept the resolution.";
  });
  $("resolve-merge").addEventListener("click",()=>{
    if(!pendingConflict)return;
    const latest=get();
    if(latest.rev!==pendingConflict.latest.rev||latest.text!==pendingConflict.latest.text){
      $("status").textContent="Latest revision changed again. Copy your resolution before reloading or merging against the newer revision.";return;
    }
    if(/^(<<<<<<< YOUR DRAFT|=======|>>>>>>> LATEST)$/m.test($("editor").value)){
      $("status").textContent="Resolve all conflict markers before accepting.";return;
    }
    local=latest;clearConflict();
    $("status").textContent="Resolution prepared against revision "+local.rev+". Review and save.";
  });

  $("reload").addEventListener("click", reload);
  $("editor").addEventListener("input", () => {
    $("status").textContent = $("editor").value === local.text ? "Revision " + local.rev : "Unsaved changes";
  });

  window.addEventListener("storage", event => {
    if (event.key !== key) return;
    if ($("editor").value === local.text) reload();
    else $("status").textContent = "Another tab saved a revision; merge latest before saving.";
  });
  reload();
}

if (typeof module !== "undefined") module.exports = { update };
if (typeof document !== "undefined") initialize();
