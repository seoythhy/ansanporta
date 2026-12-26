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

const ICON = { 대시보드: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", 유저: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6",
  상담: "M4 5h16v11H9l-5 4z", "명령 실행": "M5 6l6 6-6 6M13 18h6", 보안: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" };
const icon = name => { const s = el("span"); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICON[name]}"/></svg>`; return s.firstChild; };
const card = (...kids) => el("div", { className: "card" }, ...kids);
const line = (label, control) => el("div", { className: "line" }, el("span", {}, label), control);
const select = list => el("select", {}, ...list.map(([value, name]) => el("option", { value }, name)));
const brand = sub => el("div", { className: "brand" }, el("span", { className: "mark" }), el("span", {}, "서버 운영", el("small", {}, sub)));
const today = () => new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });

// 상단 분할 탭
function tabs(view, items) {
  const body = el("div");
  const buttons = items.map(([name, draw]) => {
    const b = btn(name, () => { buttons.forEach(x => x.ariaCurrent = String(x === b)); body.replaceChildren(...[draw()].flat()); });
    return b;
  });
  view.append(el("div", { className: "seg" }, ...buttons), body);
  buttons[0].click();
}

async function login() {
  const enter = el("div", { className: "enter" }), status = el("p", { className: "status" }, "봇 상태를 확인하는 중이에요.");
  const title = el("h1", {}, "서버 관리봇");
  const features = [["보안", "보안", "초대·피싱 링크 차단\n레이드와 테러 방지\n금칙어 자동 삭제"], ["명령 실행", "운영", "공지와 청소\n채널 잠금\n환영 메시지"],
    ["유저", "멤버 관리", "경고와 처벌\n역할과 닉네임\n조치 내역"], ["상담", "DM 상담", "사진과 영상 전달\n담당자 배정\n상담 기록"], ["대시보드", "현황", "멤버와 채널\n역할별 인원\n최근 처벌"]];
  app.replaceChildren(
    el("section", { className: "hero" },
      el("div", { className: "bar" }, brand("관리자 콘솔"), el("time", {}, today())),
      el("div", { className: "lead" }, title, el("p", {}, "보안부터 상담까지, 서버 운영을 한곳에서 관리해요."), enter, status),
      el("div", { className: "cols" }, ...features.map(([ic, name, desc]) => el("article", {}, icon(ic), el("h3", {}, name), el("p", {}, desc))))),
    el("section", { className: "how" }, el("h2", {}, "이용 방법"),
      el("div", { className: "steps" }, ...[["디스코드로 로그인", "비밀번호를 따로 만들지 않아요."], ["권한 확인", "관리 역할이 있는 멤버만 들어올 수 있어요."], ["서버 관리", "왼쪽 메뉴에서 원하는 작업을 골라요."]]
        .map(([a, b]) => card(el("b", {}, a), el("p", {}, b))))));
  try {
    const bot = await api("public");
    title.textContent = bot.name;
    status.textContent = `정상 작동 중 · 멤버 ${bot.members.toLocaleString()}명`;
    enter.append(btn("디스코드로 로그인", () => {
      const state = crypto.randomUUID();
      sessionStorage.setItem("state", state);
      location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: bot.id, response_type: "token", scope: "identify", redirect_uri: HOME, state });
    }, "primary"));
  } catch {
    status.textContent = window.API_URL.includes("여기에") ? "config.js 에 터널 주소를 넣어 주세요." : `봇에 연결할 수 없어요. 주소를 확인하세요: ${window.API_URL}`;
  }
}

async function dashboard() {
  const [guild] = await api("bot/guilds");
  if (!guild) return app.replaceChildren(el("div", { className: "how" }, el("h1", {}, "접속 권한이 없어요"), btn("로그아웃", logout)));
  const who = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: "Bearer " + token } }).then(r => r.json()).then(u => u.username).catch(() => null) || "관리자";
  const base = "bot/g/" + guild.id, main = el("main"), navs = [];
  const open = (name, title, page, q) => {
    navs.forEach(n => n.ariaCurrent = String(n.textContent === name));
    const view = el("div");
    main.replaceChildren(el("h1", {}, title), view);
    run(() => page(base, view, q));
  };
  const search = el("input", { placeholder: "유저 검색 후 Enter" });
  search.onkeydown = e => e.key === "Enter" && open("유저", "유저 관리", members, search.value);
  const side = el("aside", {}, brand(guild.name), search);
  for (const [group, items] of [["홈", [["대시보드", "대시보드", home]]], ["멤버", [["유저", "유저 관리", members], ["상담", "상담 내역", consults]]], ["서버", [["명령 실행", "명령 실행", commands], ["보안", "보안 설정", settings]]]]) {
    const nav = el("nav", {}, ...items.map(([name, title, page]) => { const b = btn("", () => open(name, title, page)); b.append(icon(name), name); navs.push(b); return b; }));
    side.append(el("small", { className: "group" }, group), nav);
  }
  side.append(el("div", { className: "me" }, el("i", {}, who[0].toUpperCase()), el("span", {}, who), btn("나가기", logout)));
  app.replaceChildren(el("div", { className: "console" }, side, main));
  navs[0].click();
}

async function home(base, view) {
  const d = await api(base);
  view.append(el("div", { className: "banner" }, el("b", {}, `${d.name} 정상 작동 중`), el("span", {}, today())),
    el("div", { className: "stats" }, ...Object.entries(d.stats).map(([k, v]) => card(el("span", {}, k), el("b", {}, String(v))))),
    el("h3", {}, "최근 처벌"), table(d.cases), el("h3", {}, "역할"), table(d.roles));
}

async function members(base, view, q = "") {
  const list = el("div", { className: "card list" }), detail = el("div", {}, el("p", { className: "empty" }, "왼쪽에서 유저를 선택하세요."));
  const input = el("input", { value: q, placeholder: "유저 검색" });
  const order = select([["name", "이름순"], ["id", "가입 계정순"]]);
  const load = async () => {
    const found = await api(`${base}/members?q=${encodeURIComponent(input.value)}`);
    found.sort((a, b) => order.value === "name" ? a.name.localeCompare(b.name) : a.id.localeCompare(b.id));
    list.replaceChildren(...found.map(m => {
      const b = el("button", { onclick: () => { [...list.children].forEach(x => x.ariaCurrent = String(x === b)); run(() => member(base, detail, m.id)); } }, m.name, el("small", {}, m.id));
      return b;
    }));
  };
  input.oninput = () => { clearTimeout(input.t); input.t = setTimeout(() => run(load), 300); };
  order.onchange = () => run(load);
  view.append(el("div", { className: "split" }, el("div", {}, input, order, list), detail));
  await load();
}

async function member(base, view, id) {
  const path = `${base}/members/${id}`, d = await api(path);
  const act = select(["경고", "타임아웃10분", "타임아웃해제", "닉네임", "역할추가", "역할제거", "음성끊기", "추방", "차단"].map(a => [a, a]));
  const role = select(d.roles.map(r => [r.id, r.name])), text = el("input", { placeholder: "사유 또는 새 닉네임" });
  const save = btn("실행", () => confirm(`${d.name}: ${act.value} 할까요?`) && run(async () => {
    await api(path, { act: act.value, text: text.value, role: role.value }); say("처리했어요."); await member(base, view, id);
  }), "primary");
  view.replaceChildren(el("div", { className: "head" }, el("div", {}, el("h2", {}, d.name), el("span", { className: "badge" }, `기록 ${d.cases.length}건`)), save));
  tabs(view, [
    ["기본", () => card(line("정보", el("span", {}, d.info)), line("역할", el("span", {}, d.has.join(", ") || "없음")))],
    ["조치", () => card(line("작업", act), line("역할", role), line("사유 / 닉네임", text))],
    ["기록", () => table(d.cases)]]);
}

async function consults(base, view) {
  const rows = await api(base + "/consults");
  tabs(view, ["전체", "상담대기", "상담중", "상담완료", "거부"].map(s => [s, () => table(rows.filter(r => s === "전체" || r.상태 === s))]));
}

async function commands(base, view) {
  const meta = await api(base + "/meta");
  const pick = list => select([["", "선택"], ...list.map(x => [x.id, x.name])]);
  const make = { channel: () => ["채널", pick(meta.channels)], role: () => ["역할", pick(meta.roles)], title: () => ["제목 / 이름", el("input")],
    num: () => ["숫자", el("input", { type: "number", min: 0 })], text: () => ["내용", el("textarea")] };
  const form = ([cmd, label, names]) => {
    const fields = names.split(" ").filter(Boolean).map(n => [n, ...make[n]()]);
    const go = btn("실행", () => confirm(label + " 실행할까요?") && run(async () => {
      await api(base + "/run", { cmd, ...Object.fromEntries(fields.map(([n, , i]) => [n, i.value])) }); say("처리했어요.");
    }), "primary");
    return [el("h3", {}, label), card(...fields.map(([, name, i]) => line(name, i)), line("", go))];
  };
  const groups = {
    메시지: [["announce", "공지 보내기", "channel title text"], ["purge", "메시지 청소 (개수)", "channel num"], ["welcome", "환영 메시지 ({user} {server} {count})", "channel title text"]],
    채널: [["slowmode", "슬로우모드 (초)", "channel num"], ["lock", "채널 잠금", "channel"], ["unlock", "잠금 해제", "channel"], ["newchannel", "채널 만들기", "title"]],
    서버: [["lockdown", "서버 전체 잠금", ""], ["unlockdown", "전체 잠금 해제", ""], ["newrole", "역할 만들기", "title"]],
    설정: [["autorole", "자동 역할 (선택 없이 실행하면 해제)", "role"], ["log", "로그 채널 지정", "channel"], ["accountage", "최소 계정 나이 (일)", "num"]] };
  tabs(view, Object.entries(groups).map(([name, list]) => [name, () => list.flatMap(form)]));
}

async function settings(base, view) {
  const d = await api(base + "/settings");
  const boxes = Object.entries(d.toggles).map(([k, v]) => [k, el("input", { type: "checkbox", checked: v, disabled: !d.canEdit })]);
  const words = el("textarea", { value: d.words, disabled: !d.canEdit, placeholder: "쉼표로 구분" });
  const save = btn("저장", () => run(async () => {
    await api(base + "/settings", { toggles: Object.fromEntries(boxes.map(([k, b]) => [k, b.checked])), words: words.value }); say("저장했어요.");
  }), "primary");
  view.append(el("div", { className: "head" }, el("span", {}, d.canEdit ? "바꾼 뒤 저장을 누르세요." : "설정 변경은 관리자만 할 수 있어요."), d.canEdit ? save : null));
  tabs(view, [["자동 차단", () => card(...boxes.map(([k, b]) => line(k, b)))], ["금칙어", () => card(line("금칙어", words))]]);
}

token ? run(dashboard) : login();
