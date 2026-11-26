(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page;
const fallback = t => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><rect width="400" height="260" fill="#dbeafe"/><path d="M50 170l35-50h150l55 50h45v30H50z" fill="#2f8cff"/><circle cx="120" cy="200" r="24" fill="#0a1a2f"/><circle cx="300" cy="200" r="24" fill="#0a1a2f"/><text x="200" y="60" text-anchor="middle" font-size="18" font-family="sans-serif">${t}</text></svg>`);
// Якщо фото авто немає в img/, показуємо заглушку
document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG" && !i.dataset.f) { i.dataset.f = 1; i.src = fallback(i.alt); } }, true);

function toast(t) { const e = document.createElement("div"); e.className = "toast"; e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 3000); }
function validate(f) {
  let ok = true;
  $$("input", f).forEach(i => { const m = i.validity.valid ? "" : i.dataset.err || i.validationMessage; i.nextElementSibling.textContent = m; if (m) ok = false; });
  return ok;
}
function dialog(id, title, fields, submitText, onSubmit) {
  const d = document.createElement("dialog"); d.id = id;
  d.innerHTML = `<button class="x" aria-label="Закрити">&times;</button><h2>${title}</h2><form novalidate>${fields}<button class="btn">${submitText}</button></form>`;
  document.body.append(d);
  d.addEventListener("click", e => { if (e.target === d || e.target.classList.contains("x")) d.close(); });
  $("form", d).addEventListener("submit", e => { e.preventDefault(); if (validate(e.target) && onSubmit(e.target) !== false) { d.close(); e.target.reset(); } });
  return d;
}
const F = (id, label, type, extra = "") => `<label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" required ${extra}><span class="err"></span>`;

function layout() {
  const u = localStorage.getItem("czUser"), cur = location.pathname.split("/").pop() || "index.html";
  const links = [["index.html", "Головна"], ["cars.html", "Автопарк"], ["about.html", "Про нас"]].map(([h, t]) => `<a href="${h}"${h === cur ? ' class="active"' : ""}>${t}</a>`).join("");
  $(".header").innerHTML = `<a class="logo" href="index.html">Car <span>Zone</span></a><button class="burger" aria-label="Меню" aria-expanded="false"><span></span></button><nav class="nav" aria-label="Головне меню">${links}<button class="btn btn-sm" id="auth">${u ? "Вийти (" + u + ")" : "Увійти"}</button></nav>`;
  $(".footer").innerHTML = `<p class="logo">Car <span>Zone</span></p><nav aria-label="Футер">${links}</nav><p>&copy; 2026 Car Zone · Курсовий проєкт, ПІ-23-02</p>`;
  const nav = $(".nav"), b = $(".burger");
  b.onclick = () => b.setAttribute("aria-expanded", nav.classList.toggle("open"));
  $("#auth").onclick = () => {
    if (localStorage.getItem("czUser")) { localStorage.removeItem("czUser"); layout(); toast("Ви вийшли"); } else $("#loginDlg").showModal();
  };
}
// Демо-вхід: приймається будь-який коректний email та пароль, дані на сервер не надсилаються
dialog("loginDlg", "Вхід", F("email", "Email", "email", 'data-err="Введіть коректний email"') + F("pass", "Пароль", "password", 'minlength="3" data-err="Мінімум 3 символи"'), "Увійти", f => {
  localStorage.setItem("czUser", f.email.value.split("@")[0]); layout(); toast("Вас успішно авторизовано");
});

const media = c => `<div class="media" style="--bg:url(img/${c.id}.jpg)"><img src="img/${c.id}.jpg" alt="${c.brand} ${c.model}" loading="lazy" width="400" height="267"></div>`;
// n задано — картка каталогу з анімацією «pop», інакше виїзд при скролі
const card = (c, n) => `<a class="card car-card ${n === undefined ? "reveal " + (c.i % 2 ? "r" : "") : "pop"}" ${n === undefined ? "" : `style="--n:${n}"`} href="car.html?id=${c.id}">${media(c)}<h3>${c.brand} ${c.model}</h3><p>${c.year} · ${c.hp} к.с. · ${c.engine}</p><p class="price">від $${c.price}/доба</p></a>`;
async function load() { const r = await fetch("data/cars.json"); if (!r.ok) throw Error(r.status); return (await r.json()).map((c, i) => ({ ...c, i })); }
const fail = el => { el.innerHTML = '<p class="err">Не вдалося завантажити дані. Запустіть сайт через локальний сервер (Live Server) або GitHub Pages.</p>'; };
// Спостерігаємо за обгорткою, бо елемент із transform може опинитися за межами екрана й ніколи не «зайти» у видимість
function observe() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.firstElementChild.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1 });
  $$(".reveal:not(.w)").forEach(e => { const w = document.createElement("div"); w.className = "rv"; e.classList.add("w"); e.replaceWith(w); w.append(e); io.observe(w); });
}

async function init() {
  layout();
  const h = $(".header");
  addEventListener("scroll", () => { h.classList.toggle("scrolled", scrollY > 40); document.documentElement.style.setProperty("--py", scrollY * .15 + "px"); }, { passive: true });
  if (page === "index") {
    const el = $("#featured"); try { el.innerHTML = (await load()).slice(0, 3).map(card).join(""); } catch { fail(el); }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const n = +e.target.dataset.count; let v = 0;
      const t = setInterval(() => { v = Math.min(n, v + Math.ceil(n / 60)); e.target.textContent = v; if (v >= n) clearInterval(t); }, 25);
    }));
    $$("[data-count]").forEach(e => io.observe(e));
  }
  if (page === "cars") {
    const el = $("#cars"), q = $("#q"), bx = $("#brands"); let all = [], br = "Усі";
    try { all = await load(); } catch { fail(el); }
    bx.innerHTML = ["Усі", ...new Set(all.map(c => c.brand))].map(b => `<button class="chip${b === "Усі" ? " on" : ""}" type="button">${b}</button>`).join("");
    const draw = () => {
      const s = q.value.trim().toLowerCase(), l = all.filter(c => (br === "Усі" || c.brand === br) && (c.brand + " " + c.model).toLowerCase().includes(s));
      el.classList.add("out"); clearTimeout(draw.t);
      draw.t = setTimeout(() => { el.innerHTML = l.length ? l.map((c, n) => card(c, n)).join("") : "<p>Нічого не знайдено.</p>"; el.classList.remove("out"); }, el.children.length ? 180 : 0);
    };
    bx.onclick = e => { if (!e.target.classList.contains("chip")) return; br = e.target.textContent; $$(".chip").forEach(c => c.classList.toggle("on", c === e.target)); draw(); };
    q.oninput = draw; if (all.length) draw();
  }
  if (page === "car") {
    const el = $("#car"); let c;
    try { c = (await load()).find(x => x.id === new URLSearchParams(location.search).get("id")); } catch { return fail(el); }
    if (!c) return location.replace("404.html");
    document.title = `${c.brand} ${c.model} — Car Zone`;
    el.innerHTML = `<div class="detail">${media(c)}<div><h1>${c.brand} ${c.model}</h1><table class="specs"><tr><th>Рік випуску</th><td>${c.year}</td></tr><tr><th>Двигун</th><td>${c.engine}</td></tr><tr><th>Потужність</th><td>${c.hp} к.с.</td></tr><tr><th>Комплектація</th><td>${c.trim}</td></tr><tr><th>Кузов / КПП</th><td>${c.body}</td></tr><tr><th>Ціна</th><td class="price">$${c.price}/доба</td></tr></table><p><button class="btn" id="rent">Орендувати</button></p></div></div>`;
    const today = new Date().toISOString().slice(0, 10);
    const d = dialog("rentDlg", "Оренда: " + c.model,
      F("name", "Ім’я", "text", 'minlength="2" data-err="Введіть ім’я"') + F("phone", "Телефон", "tel", 'pattern="\\+?[0-9 ()\\-]{10,15}" data-err="Формат: +380501234567"') +
      F("from", "Дата початку", "date", `min="${today}" data-err="Оберіть дату"`) + F("to", "Дата завершення", "date", `min="${today}" data-err="Оберіть дату"`), "Надіслати заявку", f => {
        const days = Math.round((new Date(f.to.value) - new Date(f.from.value)) / 864e5);
        if (days < 1) { $("#to + .err", f).textContent = "Має бути пізніше за початок"; return false; }
        toast(`Заявку прийнято: ${days} діб, $${days * c.price}`);
      });
    $("#rent").onclick = () => d.showModal();
  }
  observe();
}
addEventListener("load", () => $("#pre").classList.add("done"));
init();
})();
