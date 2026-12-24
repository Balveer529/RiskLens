/* ===================== RiskLens v8: skins and rail sidebar ===================== */
(() => {
"use strict";
const SKINS = {hud:["Midnight HUD", true, "#22d3ee", "#a78bfa"], savannah:["Savannah", true, "#f59e0b", "#e2553a"], daylight:["Daylight", false, "#0d9488", "#6366f1"]};
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
function apply(k, rerender) {
  if (!SKINS[k]) k = "hud"; const r = document.documentElement; r.dataset.skin = k; r.classList.toggle("dark", SKINS[k][1]);
  set("risklens.skin", k); set("risklens.theme", SKINS[k][1] ? "dark" : "light"); chartColours();
  $$(".skinpick button").forEach(b => b.classList.toggle("on", b.dataset.skin === k));
  if (rerender && dek) route();
}
apply(get("risklens.skin") || (get("risklens.theme") === "light" ? "daylight" : "hud"), false);
function shell() {
  const foot = $(".side .foot"); if (foot && !$(".skinpick")) {
    foot.insertAdjacentHTML("afterbegin", `<div class="skinpick" role="group" aria-label="Theme">${Object.entries(SKINS).map(([k, [n, , a, b]]) => `<button data-skin="${k}" title="${n}" aria-label="${n} theme" style="--a:${a};--b:${b}" class="${document.documentElement.dataset.skin === k ? "on" : ""}"></button>`).join("")}<span>Theme</span></div>`);
    $$(".skinpick button").forEach(b => b.onclick = () => apply(b.dataset.skin, true));
  }
  const brand = $(".side .brand"); if (brand && !$("#railbtn")) { brand.insertAdjacentHTML("beforeend", '<button id="railbtn" aria-label="Collapse menu" title="Collapse menu">‹</button>'); $("#railbtn").onclick = () => rail(!document.body.classList.contains("navrail")); }
  $$(".side nav a").forEach(a => { if (!a.title) a.title = a.querySelector("span")?.textContent || a.textContent.trim(); });
}
function rail(on) { document.body.classList.toggle("navrail", on); set("risklens.rail", on ? "1" : ""); const b = $("#railbtn"); if (b) { b.textContent = on ? "›" : "‹"; b.title = b.ariaLabel = on ? "Expand menu" : "Collapse menu"; } }
const pg = page; page = function (...x) { pg(...x); shell(); };
shell(); if (get("risklens.rail")) rail(true);
})();

