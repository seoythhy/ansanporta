const API = window.API_URL.replace(/\/$/, "") + "/api/";
const HOME = location.origin + location.pathname.replace(/index\.html$/, "");
const app = document.getElementById("app"), toast = document.getElementById("toast");

// 디스코드 로그인 결과 받기 (state 가 일치할 때만)
const back = new URLSearchParams(location.hash.slice(1));
if (back.has("access_token")) {
  if (back.get("state") === sessionStorage.getItem("state")) sessionStorage.setItem("token", back.get("access_token"));
  history.replaceState(null, "", HOME);
}
let token = sessionStorage.getItem("token");

// 사용자 입력은 항상 글자로만 넣습니다 (XSS 방지)
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const btn = (text, onclick, className = "") => el("button", { textContent: text, className, onclick });
const table = rows => el("div", { className: "box" }, rows.length
  ? el("table", {}, el("tr", {}, ...Object.keys(rows[0]).map(k => el("th", {}, k))),
      ...rows.map(r => el("tr", {}, ...Object.values(r).map(v => el("td", {}, String(v))))))
  : el("p", { className: "empty" }, "아직 기록이 없어요."));

let timer;
function say(text) { toast.textContent = text; clearTimeout(timer); timer = setTimeout(() => toast.textContent = "", 3500); }
const run = fn => fn().catch(e => say(e instanceof TypeError ? "봇에 연결할 수 없어요." : e.message));
function logout() { sessionStorage.clear(); location.replace(HOME); }

async function api(path, body) {
  const headers = {};
  if (token && path !== "public") headers.Authorization = "Bearer " + token;
  if (body) headers["Content-Type"] = "application/json";
  const r = await fetch(API + path, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
  if (r.status === 401) logout();
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

async function login() {
  const box = el("main", { className: "login" }, el("p", {}, "불러오는 중이에요."));
  app.replaceChildren(box);
  try {
    const bot = await api("public");
    document.title = bot.name;
    box.replaceChildren(
      el("img", { src: bot.avatar, alt: "" }),
      el("h1", {}, bot.name),
      el("p", {}, `멤버 ${bot.members.toLocaleString()}명의 서버를 관리해요.`),
      btn("디스코드로 로그인", () => {
        const state = crypto.randomUUID();
        sessionStorage.setItem("state", state);
        location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams(
          { client_id: bot.id, response_type: "token", scope: "identify", redirect_uri: HOME, state });
      }, "primary"),
      el("p", {}, "관리 역할이 있는 사람만 들어올 수 있어요."));
  } catch {
    box.replaceChildren(el("h1", {}, "봇이 꺼져 있어요"), el("p", {}, "봇과 터널을 켜고 config.js 의 주소를 확인한 뒤 새로고침하세요."));
  }
}

async function dashboard() {
  const [guild] = await api("bot/guilds");
  const view = el("div"), wrap = el("main", { className: "wrap" });
  app.replaceChildren(wrap);
  if (!guild) return wrap.append(el("h1", {}, "접속 권한이 없어요"), el("p", {}, "서버 관리자에게 관리 역할을 요청하세요."), btn("로그아웃", logout));
  const base = "bot/g/" + guild.id;
  const tabs = [["현황", home], ["유저", members], ["상담", consults], ["설정", settings]].map(([name, page]) => {
    const tab = btn(name, () => { tabs.forEach(t => t.ariaCurrent = String(t === tab)); run(() => page(base, view)); });
    return tab;
  });
  wrap.append(el("header", {}, el("b", {}, guild.name), btn("로그아웃", logout)), el("nav", {}, ...tabs), view);
  tabs[0].click();
}

async function home(base, view) {
  const d = await api(base);
  view.replaceChildren(
    el("div", { className: "box stats" }, ...Object.entries(d.stats).map(([k, v]) => el("div", {}, el("b", {}, String(v)), k))),
    el("h2", {}, "최근 처벌"), table(d.cases), el("h2", {}, "역할"), table(d.roles));
}

async function members(base, view, q = "") {
  const list = await api(`${base}/members?q=${encodeURIComponent(q)}`);
  const input = el("input", { value: q, placeholder: "이름 또는 ID" });
  const search = () => run(() => members(base, view, input.value));
  input.onkeydown = e => e.key === "Enter" && search();
  view.replaceChildren(el("div", { className: "row" }, input, btn("검색", search)),
    el("div", { className: "box list" }, ...list.map(m => el("button", { onclick: () => run(() => member(base, view, m.id)) }, m.name, el("span", {}, m.id)))));
}

async function member(base, view, id) {
  const path = `${base}/members/${id}`, d = await api(path);
  const act = el("select", {}, ...["경고", "타임아웃10분", "닉네임", "역할추가", "역할제거", "추방", "차단"].map(a => el("option", {}, a)));
  const text = el("input", { placeholder: "사유 또는 새 닉네임" });
  const role = el("select", { hidden: true }, ...d.roles.map(r => el("option", { value: r.id }, r.name)));
  act.onchange = () => role.hidden = !act.value.startsWith("역할");
  const go = () => confirm(`${d.name} 님에게 '${act.value}' 작업을 할까요?`) && run(async () => {
    await api(path, { act: act.value, text: text.value, role: role.value });
    say("처리했어요.");
    await (["추방", "차단"].includes(act.value) ? members(base, view) : member(base, view, id));
  });
  view.replaceChildren(el("h2", {}, d.name), el("p", {}, d.info), el("p", {}, "역할: " + (d.has.join(", ") || "없음")),
    el("div", { className: "row" }, act, role, text, btn("실행", go, "primary")), table(d.cases));
}

async function consults(base, view) {
  view.replaceChildren(el("h2", {}, "상담 내역"), table(await api(base + "/consults")));
}

async function settings(base, view) {
  const d = await api(base + "/settings");
  const boxes = Object.entries(d.toggles).map(([k, v]) => [k, el("input", { type: "checkbox", checked: v, disabled: !d.canEdit })]);
  const words = el("textarea", { value: d.words, disabled: !d.canEdit, placeholder: "쉼표로 구분해서 입력" });
  view.replaceChildren(el("h2", {}, "보안"), el("div", { className: "box" }, ...boxes.map(([k, b]) => el("label", { className: "switch" }, k, b))),
    el("h2", {}, "금칙어"), words,
    d.canEdit ? btn("저장", () => run(async () => {
      await api(base + "/settings", { toggles: Object.fromEntries(boxes.map(([k, b]) => [k, b.checked])), words: words.value });
      say("저장했어요.");
    }), "primary") : el("p", {}, "설정 변경은 관리자만 할 수 있어요."));
}

token ? run(dashboard) : login();
