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
  상담: "M4 5h16v11H9l-5 4z", "명령 실행": "M5 6l6 6-6 6M13 18h6", 보안: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z", 기록: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" };
const icon = name => { const s = el("span"); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICON[name]}"/></svg>`; return s.firstChild; };
const card = (...kids) => el("div", { className: "card" }, ...kids);
const line = (label, control) => el("div", { className: "line" }, el("span", {}, label), control);
const select = list => el("select", {}, ...list.map(([value, name]) => el("option", { value }, name)));
const brand = sub => el("div", { className: "brand" }, el("img", { className: "mark", src: "logo.svg", alt: "" }), el("span", {}, "서버 운영", el("small", {}, sub)));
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

const bars = n => Array.from({ length: n }, () => el("i"));

async function login() {
  const status = el("p", { className: "status" }, "봇 상태를 확인하는 중이에요."), actions = el("div", { className: "actions" }), corner = el("div", { className: "end" });
  const title = el("span", {}, "서버 관리봇");
  const features = [["보안", "서버 보안", "초대·피싱 링크와 금칙어 차단\n레이드와 테러 방지"], ["유저", "멤버 관리", "경고, 처벌, 역할, 닉네임\n메모와 조치 내역"],
    ["상담", "DM 상담", "웹에서 바로 답장\n담당자 배정과 종료"], ["명령 실행", "웹에서 실행", "공지, 청소, 채널, 역할\n음성과 초대 관리"],
    ["기록", "기록 확인", "처벌과 차단 목록\n초대와 감사 로그"], ["대시보드", "한눈에 현황", "멤버, 채널, 역할\n서버 통계 채널"]];
  app.replaceChildren(el("div", { className: "lp" },
    el("nav", {}, brand("관리자 콘솔"), el("a", { href: "#features" }, "기능"), el("a", { href: "#start" }, "시작하기"), corner),
    el("section", { className: "intro" },
      el("div", {}, el("h1", {}, title, "로\n서버 운영을 한 화면에서"), el("p", {}, "보안, 처벌, 상담까지 관리 역할이 있는 멤버가 웹에서 바로 처리해요."), actions, status),
      el("div", { className: "mock", ariaHidden: "true" }, el("div", { className: "ms" }, ...bars(7)),
        el("div", { className: "mm" }, el("div", { className: "mc" }, ...bars(3)), el("div", { className: "mt" }, ...bars(5))))),
    el("section", { className: "sec", id: "features" }, el("h2", {}, "할 수 있는 일"),
      el("div", { className: "grid" }, ...features.map(([ic, name, desc]) => el("article", {}, icon(ic), el("h3", {}, name), el("p", {}, desc))))),
    el("section", { className: "sec", id: "start" }, el("h2", {}, "시작하기"),
      el("div", { className: "grid" }, ...[["1. 로그인", "디스코드 계정으로 로그인해요."], ["2. 권한 확인", "관리 역할이 있어야 들어올 수 있어요."], ["3. 관리", "왼쪽 메뉴에서 작업을 골라요."]]
        .map(([a, b]) => el("article", {}, el("h3", {}, a), el("p", {}, b))))),
    el("footer", {}, "서버 관리봇 관리자 콘솔")));
  try {
    const bot = await api("public");
    title.textContent = bot.name;
    status.textContent = `● 정상 작동 중 · 멤버 ${bot.members.toLocaleString()}명`;
    const start = () => {
      const state = crypto.randomUUID();
      sessionStorage.setItem("state", state);
      location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: bot.id, response_type: "token", scope: "identify", redirect_uri: HOME, state });
    };
    actions.append(btn("디스코드로 로그인", start, "primary"));
    corner.append(btn("로그인", start, "primary"));
  } catch {
    status.textContent = window.API_URL.includes("여기에") ? "config.js 에 터널 주소를 넣어 주세요." : `● 봇에 연결할 수 없어요: ${window.API_URL}`;
    actions.append(btn("다시 시도", () => location.reload()));
  }
}

async function dashboard() {
  const [guild] = await api("bot/guilds");
  if (!guild) return app.replaceChildren(el("div", { className: "sec" }, el("h1", {}, "접속 권한이 없어요"), btn("로그아웃", logout)));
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
  for (const [group, items] of [["홈", [["대시보드", "대시보드", home], ["기록", "기록", records]]], ["멤버", [["유저", "유저 관리", members], ["상담", "상담 내역", consults]]], ["서버", [["명령 실행", "명령 실행", commands], ["보안", "보안 설정", settings]]]]) {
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
  const act = select(["경고", "타임아웃10분", "타임아웃해제", "닉네임", "역할추가", "역할제거", "음성끊기", "메모", "기록삭제", "추방", "차단"].map(a => [a, a]));
  const role = select(d.roles.map(r => [r.id, r.name])), text = el("input", { placeholder: "사유 · 새 닉네임 · 메모 · 삭제할 기록 번호" });
  const save = btn("실행", () => confirm(`${d.name}: ${act.value} 할까요?`) && run(async () => {
    await api(path, { act: act.value, text: text.value, role: role.value }); say("처리했어요."); await member(base, view, id);
  }), "primary");
  view.replaceChildren(el("div", { className: "head" }, el("div", {}, el("h2", {}, d.name), el("span", { className: "badge" }, `기록 ${d.cases.length}건`)), save));
  tabs(view, [
    ["기본", () => card(line("정보", el("span", {}, d.info)), line("역할", roleList(d.has)))],
    ["조치", () => card(line("작업", act), line("역할", role), line("사유 / 닉네임", text))],
    ["기록", () => table(d.cases)], ["메모", () => table(d.notes)]]);
}

const roleList = roles => !roles.length ? el("span", {}, "없음") : el("ol", { className: "roles" }, ...roles.map((r, i) => {
  const dot = el("i"); dot.style.background = r.color;
  return el("li", {}, el("span", {}, `[${i + 1}]`), dot, r.name);
}));

async function records(base, view) {
  tabs(view, [["처벌", "cases"], ["차단", "bans"], ["초대", "invites"], ["감사 로그", "audit"]].map(([name, kind]) => [name, () => {
    const box = el("div");
    run(async () => box.replaceChildren(table(await api(`${base}/data/${kind}`))));
    return box;
  }]));
}

async function consults(base, view) {
  const rows = await api(base + "/consults"), list = el("div", { className: "card list" });
  const detail = el("div", {}, el("p", { className: "empty" }, "왼쪽에서 상담을 선택하세요."));
  const filter = select(["전체", "상담대기", "상담중", "상담완료", "거부"].map(x => [x, x]));
  const draw = () => list.replaceChildren(...rows.filter(r => filter.value === "전체" || r.상태 === filter.value).map(r =>
    el("button", { onclick: () => run(() => consult(base, detail, r.번호)) }, `#${r.번호} ${r.종류}`, el("small", {}, `${r.상태} · ${r.유저}`))));
  filter.onchange = draw;
  filter.value = "전체";
  draw();
  view.append(el("div", { className: "split" }, el("div", {}, filter, list), detail));
}

async function consult(base, view, no) {
  const path = `${base}/consults/${no}`, d = await api(path);
  const send = (body, done) => run(async () => { await api(path, body); say(done); await consult(base, view, no); });
  const reply = el("textarea", { placeholder: "신청자 DM으로 전달돼요" }), note = el("textarea", { placeholder: "비우면 요약 또는 기본 안내" });
  const staff = select([["", "담당자 선택"], ...d.staff.map(x => [x.id, x.name])]);
  staff.value = d.assignee;
  const images = text => (text.match(/https:\/\/cdn\.discordapp\.com\/\S+?\.(png|jpe?g|gif|webp)\S*/gi) || []).map(src => el("img", { src, alt: "첨부" }));
  view.replaceChildren(el("div", { className: "head" }, el("h2", {}, `#${no} ${d.kind} · ${d.user}`), el("span", { className: "badge" }, d.status)));
  tabs(view, [
    ["대화", () => [card(...(d.messages.length ? d.messages.map(m => el("div", { className: "msg" }, el("b", {}, m.name), el("span", { className: "pre" }, m.text), ...images(m.text))) : [el("p", { className: "empty" }, "아직 대화가 없어요.")])),
      ...(d.open ? [el("h3", {}, "답장"), card(line("내용", reply), line("", btn("보내기", () => send({ act: "reply", text: reply.value }, "보냈어요."), "primary")))] : [])]],
    ["접수 내용", () => card(line("내용", el("span", { className: "pre" }, d.form.replaceAll("**", ""))))],
    ["배정·종료", () => !d.open ? el("p", { className: "empty" }, "종료된 상담이에요.") : card(line("담당자", staff), line("", btn("배정", () => send({ act: "assign", staff: staff.value }, "배정했어요."), "primary")),
      line("종료 메모", note), line("", el("div", {}, btn("상담 완료", () => confirm("완료 처리할까요?") && send({ act: "done", text: note.value }, "완료했어요."), "primary"), " ",
        btn("거부", () => confirm("거부할까요?") && send({ act: "deny", text: note.value }, "거부했어요.")))))]]);
}

async function commands(base, view) {
  const meta = await api(base + "/meta");
  const pick = list => select([["", "선택"], ...list.map(x => [x.id, x.name])]);
  const make = { channel: () => ["채널", pick(meta.channels)], voice: () => ["음성 채널", pick(meta.voices)], role: () => ["역할", pick(meta.roles)],
    title: () => ["이름 / 값", el("input")], user: () => ["유저 ID", el("input", { inputMode: "numeric" })], num: () => ["숫자", el("input", { type: "number", min: 0 })], text: () => ["내용", el("textarea")] };
  const groups = {
    메시지: "announce:공지 (제목·내용):channel title text|purge:메시지 청소 (개수):channel num|welcome:환영 메시지 {user} {server} {count}:channel title text",
    채널: "newchannel:채널 만들기:title|rename:채널 이름 변경:channel title|delchannel:채널 삭제:channel|slowmode:슬로우모드 (초):channel num|lock:채널 잠금:channel|unlock:잠금 해제:channel|hide:채널 숨기기:channel|unhide:숨김 해제:channel|lockdown:서버 전체 잠금:|unlockdown:전체 잠금 해제:",
    역할: "newrole:역할 만들기:title|delrole:역할 삭제:role|rolename:역할 이름 변경:role title|rolecolor:역할 색 변경 (#ff8800):role title|roleall:전체 지급:role|unroleall:전체 회수:role|reactionrole:반응 역할 (이름=메시지 링크, 내용=이모지):title text role",
    "음성·유저": "move:음성 이동:user voice|vmute:마이크 끄기:user|vunmute:마이크 켜기:user|disconnect:음성 끊기:user|unban:차단 해제:user|massban:일괄 차단 (ID 여러 개):text|prune:비활성 멤버 정리 (7~30일):num",
    설정: "autorole:자동 역할 (선택 없으면 해제):role|log:로그 채널:channel|warnpunish:경고 처벌 (숫자=횟수, 값=타임아웃·추방·차단·해제):num title|accountage:최소 계정 나이 (일):num|stats_on:통계 채널 만들기:|stats_off:통계 채널 삭제:|invitedelete:초대 삭제 (값=코드):title|dashrole:대시보드 역할 (소유자):role" };
  const form = spec => {
    const [cmd, label, names] = spec.split(":");
    const fields = names.split(" ").filter(Boolean).map(n => [n, ...make[n]()]);
    const go = btn("실행", () => confirm(label + " 실행할까요?") && run(async () => {
      await api(base + "/run", { cmd, ...Object.fromEntries(fields.map(([n, , i]) => [n, i.value])) }); say("처리했어요.");
    }), "primary");
    return [el("h3", {}, label), card(...fields.map(([, name, i]) => line(name, i)), line("", go))];
  };
  tabs(view, Object.entries(groups).map(([name, list]) => [name, () => list.split("|").flatMap(form)]));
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
