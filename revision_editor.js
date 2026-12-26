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
  function reload() {
    local = get();
    $("editor").value = local.text;
    $("status").textContent = "Revision " + local.rev;
  }

  $("save").addEventListener("click", () => {
    try {
      local = update(get(), local.rev, $("editor").value);
      localStorage.setItem(key, JSON.stringify(local));
      $("status").textContent = "Saved revision " + local.rev;
    } catch (error) {
      $("status").textContent = error.message;
    }
  });

  $("reload").addEventListener("click", reload);
  $("editor").addEventListener("input", () => {
    $("status").textContent = $("editor").value === local.text ? "Revision " + local.rev : "Unsaved changes";
  });

  window.addEventListener("storage", event => {
    if (event.key !== key) return;
    if ($("editor").value === local.text) reload();
    else $("status").textContent = "Another tab saved a revision; reload before saving.";
  });
  reload();
}

if (typeof module !== "undefined") module.exports = { update };
if (typeof document !== "undefined") initialize();
