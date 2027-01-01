const API = window.API_URL ? window.API_URL.replace(/\/$/, "") + "/api/" : "";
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
  if (!API) throw new Error("봇 연결 주소가 설정되지 않았어요.");
  const headers = {};
  if (token && path !== "public") headers.Authorization = "Bearer " + token;
  if (body) headers["Content-Type"] = "application/json";
  const r = await fetch(API + path, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
  if (r.status === 401) logout();
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

const ICON = { 대시보드: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", 유저: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6",
  상담: "M4 5h16v11H9l-5 4z", "명령 실행": "M5 6l6 6-6 6M13 18h6", 보안: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z", 기록: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
  상태: "M3 12h4l3 8 4-16 3 8h4", 음성: "M5 9v6M9 5v14M13 8v8M17 10v4", 역할: "M3 12V3h9l9 9-9 9zM8 8h.01", 차단: "M12 3a9 9 0 100 18 9 9 0 000-18zM6 6l12 12",
  시간: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 3", 공지: "M3 10v4l13 5V5zM19 9v6", 청소: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", 환영: "M5 21V3h10v18zM3 21h16M12 12h.01",
  패널: "M4 4h16v16H4zM4 9h16M9 9v11", 채널: "M9 3L7 21M17 3l-2 18M4 8h17M3 16h17", 링크: "M10 14l4-4M9 17l-1 1a4 4 0 01-5-5l4-4M15 7l1-1a4 4 0 015 5l-4 4", 설정: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4" };
const logo = () => { const s = el("span"); s.innerHTML = '<svg class="mark" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#2f6fe4"/><path d="M32 11l18 7v13c0 11-7 18-18 23-11-5-18-12-18-23V18z" fill="#fff"/><path d="M23 32l7 7 12-13" fill="none" stroke="#f7b52c" stroke-width="6"/></svg>'; return s.firstChild; };
const icon = name => { const s = el("span"); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICON[name]}"/></svg>`; return s.firstChild; };
const card = (...kids) => el("div", { className: "card" }, ...kids);
const line = (label, control) => el("div", { className: "line" }, el("span", {}, label), control);
const select = list => el("select", {}, ...list.map(([value, name]) => el("option", { value }, name)));
const brand = sub => el("div", { className: "brand" }, logo(), el("span", {}, "서버 운영", el("small", {}, sub)));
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

const setTheme = mode => { document.documentElement.dataset.theme = mode; localStorage.setItem("theme", mode); };
const themeButton = () => {
  const b = btn("", () => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    document.querySelectorAll(".theme-toggle").forEach(updateThemeButton);
  }, "theme-toggle");
  updateThemeButton(b);
  return b;
};
function updateThemeButton(b) {
  const dark = document.documentElement.dataset.theme === "dark";
  b.textContent = dark ? "☀" : "☾";
  b.title = dark ? "밝은 모드" : "다크 모드";
  b.setAttribute("aria-label", b.title);
}
setTheme(localStorage.getItem("theme") || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

// ── 로그인 전: 회사 홈페이지처럼 여러 페이지 ──
let botName = window.BOT_NAME || localStorage.getItem("botName") || "서버 관리봇", botInfo = null, botError = "";

function startLogin() {
  if (!botInfo) return say(botError || "봇 연결을 확인하고 있어요.");
  const state = crypto.randomUUID();
  sessionStorage.setItem("state", state);
  location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: botInfo.id, response_type: "token", scope: "identify", redirect_uri: HOME, state });
}

const block = (title, ...kids) => el("section", { className: "block" }, el("h2", {}, title), ...kids);
const pageHead = (title, sub) => el("div", { className: "page-head" }, el("h1", {}, title), el("p", {}, sub));
const items = list => el("div", { className: "items" }, ...list.map(([a, b], i) => el("div", {}, el("span", { className: "item-number" }, String(i + 1).padStart(2, "0")), el("h3", {}, a), el("p", {}, b))));
const steps = list => el("ol", { className: "steps-list" }, ...list.map(t => el("li", {}, t)));
const FEATURES = [["메시지 검열", "수정한 글까지 확인하고 나쁜 뜻일 때만 지워요."], ["서버 보안", "초대·피싱 링크, 레이드, 대량 삭제를 막아요."], ["백업과 복구", "채널, 역할, 권한을 저장해 두고 되살려요."],
  ["DM 상담", "신청을 받고 담당자를 배정해 답장해요."], ["처벌과 기록", "경고가 쌓이면 규칙대로 조치하고 남겨요."], ["채널과 역할", "웹에서 채널, 역할, 운영진 권한을 바꿔요."]];

// 공개 홈페이지의 대시보드 예시
function dashboardPreview() {
  const chart = el("div", { className: "preview-chart", ariaHidden: "true" });
  chart.innerHTML = `<svg viewBox="0 0 400 130" preserveAspectRatio="none">
    <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#658cff" stop-opacity=".34"/><stop offset="1" stop-color="#658cff" stop-opacity="0"/></linearGradient></defs>
    <path d="M0 24H400M0 60H400M0 96H400" stroke="#e5eaf5" stroke-width="1" stroke-dasharray="4 5" fill="none"/>
    <path d="M0 104 C18 105 23 91 42 91 S65 102 83 86 S105 61 124 68 S147 82 165 69 S187 48 205 55 S228 70 247 48 S271 28 290 38 S315 49 331 32 S358 22 373 25 S389 18 400 11 L400 130 L0 130Z" fill="url(#chart-fill)"/>
    <path d="M0 104 C18 105 23 91 42 91 S65 102 83 86 S105 61 124 68 S147 82 165 69 S187 48 205 55 S228 70 247 48 S271 28 290 38 S315 49 331 32 S358 22 373 25 S389 18 400 11" fill="none" stroke="#486ef0" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
  const metric = (label, value, tone) => el("div", { className: "preview-metric" },
    el("span", { className: "metric-dot " + tone }), el("small", {}, label), el("strong", {}, value));
  const graph = el("div", { className: "preview-graph" },
    el("div", { className: "graph-label" }, el("b", {}, "인원 추이"), el("small", {}, "최근 24시간")),
    chart, el("div", { className: "graph-times" }, ...["00시", "06시", "12시", "18시", "24시"].map(t => el("span", {}, t))));
  const content = el("div", { className: "preview-content" },
    el("div", { className: "preview-heading" }, el("div", {}, el("small", {}, "WORKSPACE"), el("h2", {}, "서버 대시보드")), el("span", { className: "preview-status" }, "●  운영 중")),
    el("div", { className: "preview-metrics" }, metric("전체 멤버", "1,284", "blue"), metric("온라인", "326", "mint")), graph);
  const windowView = el("div", { className: "preview-window" },
    el("div", { className: "preview-bar" }, el("span", { className: "window-dots" }, el("i"), el("i"), el("i")), el("span", {}, "Server workspace"), el("span", { className: "preview-live" }, "●  예시 화면")),
    el("div", { className: "preview-body" },
      el("div", { className: "preview-side" }, el("img", { src: "logo.svg", alt: "" }), el("i"), el("i"), el("i"), el("i")), content));
  return el("div", { className: "preview-wrap" }, windowView,
    el("div", { className: "preview-caption" }, el("span", { className: "caption-line" }), "대시보드 미리보기"));
}

function homePage() {
  const hero = el("section", { className: "landing-hero" },
    el("div", { className: "landing-inner" },
      el("div", { className: "landing-copy" },
        el("div", { className: "eyebrow" }, el("span", { className: "eyebrow-dot" }), "DISCORD SERVER WORKSPACE"),
        el("h1", {}, "서버 운영의 모든 순간을", el("br"), el("span", {}, "한곳에서.")),
        el("p", {}, "멤버 관리부터 상담, 공지와 운영 기록까지. 필요한 도구를 하나의 워크스페이스에서 만나보세요."),
        el("div", { className: "landing-actions" },
          el("button", { className: "landing-primary", onclick: startLogin }, "디스코드로 로그인", el("span", { ariaHidden: "true" }, " →")),
          el("a", { className: "landing-secondary", href: "#features" }, "기능 살펴보기")),
        botError ? el("small", { className: "connection-note" }, botError) : null),
      dashboardPreview()));
  return [hero, el("section", { className: "landing-features block" },
    el("div", { className: "section-kicker" }, "WORKSPACE TOOLS"),
    el("h2", {}, "운영에 필요한 도구를 한눈에"),
    el("p", { className: "section-intro" }, "자주 쓰는 기능을 메뉴별로 정리했어요."),
    items(FEATURES.slice(0, 3)), el("a", { className: "more", href: "#features" }, "전체 기능 보기 →"))];
}

const aboutPage = () => [pageHead(`${botName} 소개`, "운영진의 일을 덜어 주는 디스코드 서버 관리 봇이에요."),
  block("지키는 원칙", items([["안전하게", "위험한 행동을 빠르게 막고 되돌릴 수 있게 준비해요."], ["간단하게", "복잡한 명령어 대신 웹에서 눌러 관리해요."], ["투명하게", "처벌과 설정 변경은 로그로 남겨요."]]))];
const featuresPage = () => [pageHead("기능", "서버 운영에 필요한 것을 한곳에 모았어요."), block("전체 기능", items(FEATURES))];
const guidePage = () => [pageHead("이용 안내", "운영진은 세 단계면 시작할 수 있어요."),
  block("시작하기", steps(["오른쪽 위 로그인을 눌러 디스코드 계정으로 들어와요.", "관리 역할이 있는지 봇이 확인해요.", "왼쪽 메뉴에서 원하는 작업을 골라요."])),
  block("자주 묻는 질문", ...[["누가 들어올 수 있나요?", "서버 소유자와 관리 역할이 있는 멤버만요."], ["명령어는 어디서 보나요?", "디스코드에서 !help 를 입력하세요."], ["비밀번호를 저장하나요?", "아니요. 디스코드 로그인으로 계정만 확인해요."]]
    .map(([q, a]) => el("details", {}, el("summary", {}, q), el("p", {}, a))))];
const contactPage = () => [pageHead("문의", "봇에게 DM을 보내면 운영진과 상담할 수 있어요."),
  block("상담 신청 방법", steps(["서버에서 봇 프로필을 눌러 DM 창을 열어요.", "/consult 를 입력해요.", "문의 종류를 고르고 내용을 적어 보내요."])),
  block("문의 종류", el("p", {}, "일반문의, 유저신고, 오류제보, 협력문의, 사업문의, 제재 이의신청, 건의사항, 복구 요청, 직업 지원, 후원 문의, 기타문의"))];

const PAGES = { "": ["홈", homePage], about: ["소개", aboutPage], features: ["기능", featuresPage], guide: ["이용 안내", guidePage], contact: ["문의", contactPage] };

function site() {
  const key = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "";
  const [title, page] = PAGES[key];
  document.title = key ? `${title} | ${botName}` : botName;
  app.replaceChildren(el("div", { className: "site" },
    el("header", { className: "top-bar site-header" }, el("a", { href: "#", className: "logo" }, el("img", { src: "logo.svg", alt: "" }), el("b", {}, botName)),
      el("nav", {}, ...Object.entries(PAGES).filter(([k]) => k).map(([k, [label]]) => el("a", { href: "#" + k, ariaCurrent: String(k === key) }, label))),
      el("div", { className: "end-tools" }, themeButton(), el("button", { className: "pill", onclick: startLogin }, "로그인"))),
    el("div", { className: "page" }, ...page()),
    el("footer", { className: "site-footer" }, el("b", {}, botName), el("span", {}, "검열을 위해 서버 메시지가 Google Gemini로 전송될 수 있어요."))));
  window.scrollTo(0, 0);
}

async function login() {
  window.onhashchange = site;
  site();
  try {
    botInfo = await api("public");
    botName = window.BOT_NAME || botInfo.name;
    localStorage.setItem("botName", botName);
  } catch (e) {
    console.warn("봇 연결 실패", window.API_URL, e);
    botError = !API ? "관리자가 봇 연결 주소를 설정하면 로그인을 사용할 수 있어요." : "지금은 봇에 연결할 수 없어요. 잠시 뒤 새로고침해 주세요.";
  }
  site();
}

const avatar = (src, deco, status, cls = "") => el("span", { className: "av " + cls }, el("img", { src, alt: "" }),
  deco ? el("img", { src: deco, alt: "", className: "deco" }) : null, status ? el("i", { className: "dot " + status }) : null);
const tint = (node, color, color2) => {
  if (color2) { node.style.backgroundImage = `linear-gradient(90deg, ${color}, ${color2})`; node.classList.add("grad"); } else if (color) node.style.color = color;
  return node;
};
const chips = list => el("div", { className: "chips" }, ...list.map(r => {
  const dot = el("i"); dot.style.background = r.color;
  return el("span", {}, dot, r.name, r.count != null ? el("b", {}, String(r.count)) : null);
}));
const chip = me => el("div", { className: "me" }, avatar(me.avatar), el("span", {}, me.name), btn("나가기", logout));

async function dashboard() {
  const [guild] = await api("bot/guilds");
  if (!guild) return app.replaceChildren(el("div", { className: "sec" }, el("h1", {}, "접속 권한이 없어요"), btn("로그아웃", logout)));
  const u = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: "Bearer " + token } }).then(r => r.json()).catch(() => ({}));
  const pic = !u.id ? "logo.svg" : u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`;
  await api("public").then(b => botName = window.BOT_NAME || b.name).catch(() => {});
  await hub({ guild, base: "bot/g/" + guild.id, me: { name: u.global_name || u.username || "관리자", avatar: pic } });
}

const roleLines = list => card(...list.map((r, i) => {
  const dot = el("i"); dot.style.background = r.color;
  return el("div", { className: "rline" }, el("span", {}, `[${i + 1}]`), dot, el("b", {}, r.name), el("small", {}, `${r.count}명`));
}));
const roleBars = list => {
  const shown = list.filter(r => r.count).sort((a, b) => b.count - a.count).slice(0, 12), max = shown[0]?.count || 1;
  return el("div", { className: "bars" }, ...shown.map(r => {
    const fill = el("i"); fill.style.width = `${(r.count / max) * 100}%`; fill.style.background = r.color;
    return el("div", {}, el("span", {}, r.name), el("em", {}, fill), el("b", {}, `${r.count}명`));
  }));
};

// 계정 메뉴: 닉네임 변경, 화면 모드, 로그아웃
function account(ctx) {
  const menu = el("div", { className: "menu", hidden: true }), nick = el("input", { placeholder: "새 서버 닉네임" });
  menu.append(el("b", {}, ctx.me.name), el("small", {}, "서버 닉네임 바꾸기"),
    row(nick, btn("저장", () => run(async () => { await api(ctx.base + "/run", { cmd: "mynick", text: nick.value }); say("닉네임을 바꿨어요."); }))),
    themeButton(), btn("로그아웃", logout, "danger"));
  return el("div", { className: "account" }, el("button", { className: "acct", title: "내 계정", onclick: () => menu.hidden = !menu.hidden }, avatar(ctx.me.avatar), el("span", {}, ctx.me.name)), menu);
}

// 로그인 뒤 첫 화면
async function hub(ctx) {
  const d = await api(ctx.base);
  const go = name => () => openConsole(ctx, name);
  document.title = botName;
  app.replaceChildren(el("div", { className: "site" },
    el("header", { className: "top-bar on-blue" }, el("span", { className: "logo" }, el("img", { src: "logo.svg", alt: "" }), el("b", {}, botName)),
      el("nav", { className: "hubnav" }, ...[["유저", "유저"], ["상담", "상담"], ["자동 차단", "보안"], ["백업·복구", "백업"]].map(([name, label]) => el("button", { className: "navlink", onclick: go(name) }, label)), account(ctx))),
    el("section", { className: "hub-hero" }, d.icon ? el("img", { src: d.icon, alt: "" }) : null, el("h1", {}, `${ctx.me.name}님, 어서 오세요`),
      el("p", {}, `${d.name} 서버의 지금 상태예요.`), el("button", { className: "pill solid", onclick: go("대시보드") }, "관리하기")),
    el("div", { className: "hub-stats" }, ...Object.entries(d.stats).map(([k, v]) => el("div", {}, el("b", {}, String(v)), el("span", {}, k)))),
    block("최근 처벌", table(d.cases)), block("역할별 인원", roleBars(d.roles || []))));
}

function openConsole(ctx, start) {
  const { guild, base, me } = ctx, main = el("main"), navs = [];
  const shell = el("div", { className: "console" });
  const menuToggle = btn("☰ 메뉴", () => setMenu(!shell.classList.contains("menu-open")), "mobile-menu-toggle");
  const setMenu = open => {
    shell.classList.toggle("menu-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  };
  menuToggle.setAttribute("aria-expanded", "false");
  const shade = btn("메뉴 닫기", () => setMenu(false), "menu-shade");
  const open = (name, page, q) => {
    setMenu(false);
    navs.forEach(n => n.ariaCurrent = String(n.textContent === name));
    const view = el("div");
    main.replaceChildren(el("div", { className: "top" }, menuToggle, el("h1", {}, name), btn("홈으로", () => run(() => hub(ctx))), btn("새로고침", () => open(name, page, q)), themeButton(), btn("로그아웃", logout)), view);
    main.classList.add("loading");
    run(() => page(base, view, q)).finally(() => main.classList.remove("loading"));
  };
  const search = el("input", { placeholder: "메뉴·유저 검색  Ctrl+K" });
  search.oninput = () => navs.forEach(b => b.hidden = !b.textContent.includes(search.value.trim()));
  search.onkeydown = e => {
    const q = search.value.trim();
    if (e.key !== "Enter" || !q) return;
    const hit = navs.find(b => !b.hidden);
    hit ? hit.click() : open("유저", members, q);
    search.value = ""; search.oninput();
  };
  document.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); search.focus(); } };
  const side = el("aside", {}, btn("메뉴 닫기 ×", () => setMenu(false), "mobile-menu-close"), brand(guild.name), search);
  for (const [group, list] of MENU) side.append(el("small", { className: "group" }, group), el("nav", {}, ...list.map(([name, ic, page]) => {
    const b = btn("", () => open(name, page)); b.append(icon(ic), name); navs.push(b); return b;
  })));
  shell.append(shade, side, main);
  app.replaceChildren(shell);
  (navs.find(n => n.textContent === start) || navs[0]).click();
}

async function home(base, view) {
  const d = await api(base);
  view.append(el("div", { className: "stats" }, ...Object.entries(d.stats).map(([k, v]) => card(el("span", {}, k), el("b", {}, String(v))))),
    el("h3", {}, "최근 처벌"), table(d.cases), el("h3", {}, "역할별 인원"), roleBars(d.roles || []));
}

const level = n => n >= 10 ? "red" : n >= 5 ? "yellow" : "green"; // 4건 이하 초록, 5~9건 노랑, 10건 이상 빨강
const row = (...kids) => el("div", { className: "btns" }, ...kids);

async function members(base, view, q = "") {
  const meta = await api(base + "/meta");
  const list = el("div", { className: "card list members" }), total = el("small", {}), count = el("small", {}), picked = new Set();
  const detail = el("div", {}, el("p", { className: "empty" }, "왼쪽에서 유저를 선택하세요. 체크하면 여러 명을 한 번에 처리해요."));
  const input = el("input", { value: q, placeholder: "이름 · 고번 · ID 검색" });
  const order = select([["no", "고번순"], ["role", "역할별"], ["count", "기록 많은순"], ["name", "이름순"]]);
  const color = select([["", "전체"], ["green", "초록 (0~4건)"], ["yellow", "노랑 (5~9건)"], ["red", "빨강 (10건 이상)"]]);
  const role = pick(meta.roles);
  const bulk = (action, label) => {
    if (!picked.size) return say("유저를 먼저 체크하세요.");
    confirm(`${picked.size}명에게 ${label} 할까요?`) && run(async () => {
      const r = await api(base + "/run", { cmd: "bulk_mem", action, role: role.value, ids: [...picked] });
      say(`${r.done}명 처리, ${r.skipped}명 제외`); picked.clear(); count.textContent = ""; await load();
    });
  };
  let rows = [];
  const draw = () => {
    const shown = rows.filter(m => !color.value || level(m.count) === color.value);
    if (order.value === "count") shown.sort((a, b) => b.count - a.count);
    if (order.value === "name") shown.sort((a, b) => a.name.localeCompare(b.name, "ko"));
    if (order.value === "role") shown.sort((a, b) => b.gpos - a.gpos);
    total.textContent = `${shown.length}명`;
    let last;
    list.replaceChildren(...shown.flatMap(m => {
      const box = el("input", { type: "checkbox", checked: picked.has(m.id), ariaLabel: m.name });
      box.onchange = () => { box.checked ? picked.add(m.id) : picked.delete(m.id); count.textContent = picked.size ? `선택 ${picked.size}명` : ""; };
      const b = el("button", { title: m.name, onclick: () => run(() => member(base, detail, m.id, load)) },
        avatar(m.avatar, m.deco, m.status),
        el("span", { className: "who" }, el("span", {}, tint(el("strong", {}, m.name), m.color, m.color2), m.tag ? el("em", { className: "tag" }, m.tag) : null), m.activity ? el("small", {}, m.activity) : null),
        el("span", { className: "lv " + level(m.count || 0) }, String(m.count || 0)));
      const wrap = el("div", { className: "mrow" }, box, b);
      if (order.value !== "role" || m.group === last) return [wrap];
      last = m.group;
      return [el("div", { className: "grp" }, `${m.group} — ${shown.filter(x => x.group === m.group).length}`), wrap];
    }));
  };
  const load = async () => { rows = await api(`${base}/members?q=${encodeURIComponent(input.value)}`); draw(); };
  input.oninput = () => { clearTimeout(input.t); input.t = setTimeout(() => run(load), 300); };
  order.value = "no"; color.value = "";
  order.onchange = color.onchange = draw;
  view.append(el("div", { className: "split wide" }, el("div", {}, input, row(order, color), row(total, count),
    row(role, btn("역할 추가", () => bulk("addrole", "역할 추가")), btn("역할 제거", () => bulk("removerole", "역할 제거")), btn("10분 타임아웃", () => bulk("timeout", "타임아웃")), btn("추방", () => bulk("kick", "추방"), "danger")),
    list), detail));
  await load();
}

async function member(base, view, id, reload) {
  const path = `${base}/members/${id}`, d = await api(path);
  const send = (act, text = "", role = "") => confirm(`${d.name} — ${act} 할까요?`) && run(async () => {
    await api(path, { act, text, role }); say("처리했어요."); await member(base, view, id, reload); if (reload) await reload();
  });
  const reason = el("input", { placeholder: "사유 (선택)" }), nick = el("input", { placeholder: "새 닉네임" }), memo = el("input", { placeholder: "메모 내용" });
  const role = select(d.roles.map(r => [r.id, r.name]));
  const quick = [["경고", "경고"], ["타임아웃10분", "타임아웃 10분"], ["타임아웃해제", "타임아웃 해제"], ["음성끊기", "음성 끊기"], ["추방", "추방", "danger"], ["차단", "차단", "danger"]]
    .map(([act, label, cls]) => btn(label, () => send(act, reason.value), cls));
  const f = d.profile, banner = el("div", { className: "p-banner" });
  if (f.banner) banner.append(el("img", { src: f.banner, alt: "" })); else banner.style.background = f.accent || "#5865f2";
  view.replaceChildren(
    el("div", { className: "profile" }, banner,
      el("div", { className: "p-head" }, avatar(f.avatar, f.deco, f.status, "big"), f.activity ? el("div", { className: "bubble" }, f.activity) : null),
      el("div", { className: "p-body" }, tint(el("h2", {}, d.name), f.color, f.color2), el("p", {}, f.username, f.tag ? el("em", { className: "tag" }, f.tag) : null),
        row(el("span", { className: "lv " + level(d.cases.length) }, `기록 ${d.cases.length}건`), btn("ID 복사", () => navigator.clipboard.writeText(id).then(() => say("복사했어요.")))),
        f.badges.length ? el("p", {}, f.badges.join(", ")) : null,
        el("h3", {}, "가입일"), el("p", {}, `디스코드 ${f.created}, 서버 ${f.joined}`), el("h3", {}, "역할"), chips(d.has))),
    card(line("빠른 조치", row(reason, ...quick))),
    card(line("역할", row(role, btn("추가", () => send("역할추가", "", role.value)), btn("제거", () => send("역할제거", "", role.value)))),
      line("닉네임", row(nick, btn("변경", () => send("닉네임", nick.value)))), line("메모", row(memo, btn("저장", () => send("메모", memo.value))))),
    el("h3", {}, "처벌 기록"), d.cases.length ? card(...d.cases.map(c => line(`#${c.번호} ${c.처벌}`, row(el("span", {}, c.사유), btn("삭제", () => send("기록삭제", String(c.번호))))))) : el("p", { className: "empty" }, "기록이 없어요."),
    el("h3", {}, "메모"), table(d.notes));
}

function pick(list) {
  const s = select([["", "선택"]]), groups = {};
  for (const x of list) {
    const option = el("option", { value: x.id }, x.name);
    if (!x.group) { s.append(option); continue; }
    if (!groups[x.group]) s.append(groups[x.group] = el("optgroup", { label: x.group }));
    groups[x.group].append(option);
  }
  return s;
}

const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok({ name: f.name, data: r.result.split(",")[1] }); r.onerror = no; r.readAsDataURL(f); });

async function welcomePage(base, view) {
  const meta = await api(base + "/meta"), saved = await api(base + "/data/welcome");
  tabs(view, ["입장", "퇴장"].map(kind => [kind, () => {
    const s = saved[kind] || {};
    const channel = pick(meta.channels), content = el("input", { value: s.content || "", placeholder: "예: {user} 님 환영해요" });
    const body = el("textarea", { value: s.body || "", placeholder: "{user} {username} {server} {count} 를 쓸 수 있어요" });
    const file = el("input", { type: "file", accept: ".png,.jpg,.jpeg,.gif,.webp,.mp4,.mov,.webm" });
    const current = el("small", {}, s.image ? `등록된 파일: ${s.image}` : "등록된 파일 없음");
    channel.value = s.channel || "";
    const send = async (cmd, extra = {}) => {
      await api(base + "/run", { cmd, kind, ...extra }); say("처리했어요.");
      if (cmd !== "wtest") { Object.assign(saved, await api(base + "/data/welcome")); current.textContent = saved[kind]?.image ? `등록된 파일: ${saved[kind].image}` : "등록된 파일 없음"; }
    };
    const save = btn("저장", () => run(async () => {
      const f = file.files[0];
      if (f && f.size > 10e6) return say("파일은 10MB 이하만 올릴 수 있어요.");
      await send("wsave", { channel: channel.value, title: content.value, text: body.value, file: f && await readFile(f) });
    }), "primary");
    return card(line("채널", channel), line("임베드 위 문구", content), line("본문", body), line("파일 (사진·GIF·영상)", row(file, current)),
      line("", row(save, btn("테스트 보내기", () => run(() => send("wtest"))), btn("파일 빼기", () => run(() => send("wfileoff"))))));
  }]));
  view.append(...await forms(base, "autorole:자동 역할 (선택 없으면 해제):role|welcome_off:환영·퇴장 모두 끄기:"));
}

const MARK = { text: "#", news: "#", voice: "🔊", stage_voice: "🎙", forum: "💬" };

// 마우스·터치 공통: 0.4초 누른 뒤 끌어서 옮기기
function sortable(list, drop) {
  let timer, source = null, start = null, dragged = false;
  const at = e => document.elementFromPoint(e.clientX, e.clientY)?.closest(".chrow[data-id]");
  const clear = () => list.querySelectorAll(".over").forEach(x => x.classList.remove("over"));
  const end = () => { clearTimeout(timer); source?.classList.remove("dragging"); source = null; };
  list.onpointerdown = e => {
    const item = e.target.closest(".chrow[data-id]");
    dragged = false;
    if (!item || e.target.closest("input, .mini")) return;
    start = [e.clientX, e.clientY];
    timer = setTimeout(() => { source = item; dragged = true; item.classList.add("dragging"); navigator.vibrate?.(30); }, 400);
  };
  list.onpointermove = e => {
    if (!source) { if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 8) clearTimeout(timer); return; }
    clear(); at(e)?.classList.add("over");
  };
  list.onpointerup = e => { const from = source, to = from && at(e); end(); if (to && to !== from) { clear(); drop(from.dataset, to.dataset); } else if (from) clear(); };
  list.onpointercancel = () => { end(); clear(); };
  list.oncontextmenu = e => e.preventDefault();
  list.addEventListener("touchmove", e => source && e.preventDefault(), { passive: false });
  list.addEventListener("click", e => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
}

async function channelPage(base, view) {
  const panel = el("div", {}, el("p", { className: "empty" }, "이름을 누르면 설정을 바꾸고, 꾹 누른 채 끌면 순서를 옮겨요."));
  const list = el("div", { className: "card chlist" }), count = el("b", {}, "선택 0개"), picked = new Set();
  const slow = el("input", { type: "number", min: 0, placeholder: "슬로우모드 초" });
  const update = () => count.textContent = `선택 ${picked.size}개`;
  const send = (body, message) => run(async () => { await api(base + "/run", body); say(message); await load(); });
  const bulk = (action, label, extra = {}, ids = [...picked]) => {
    if (!ids.length) return say("채널을 먼저 체크하세요.");
    confirm(`채널 ${ids.length}개를 ${label} 할까요?`) && send({ cmd: "bulk_ch", action, ids, ...extra }, "처리했어요.");
  };
  const load = async () => {
    const tree = await api(base + "/data/tree");
    picked.clear(); update();
    list.replaceChildren(...tree.flatMap(cat => {
      const boxes = [];
      const rows = cat.channels.map(c => {
        const box = el("input", { type: "checkbox", ariaLabel: c.name });
        box.onchange = () => { box.checked ? picked.add(c.id) : picked.delete(c.id); update(); };
        boxes.push([box, c.id]);
        const name = btn("", () => manage(base, panel, c, load), "chname");
        name.append(el("i", {}, MARK[c.type] || "#"), c.name);
        const item = el("div", { className: "chrow" }, box, name, c.locked ? el("em", { className: "tag locked" }, "잠김") : null, c.hidden ? el("em", { className: "tag" }, "숨김") : null,
          c.slow ? el("em", { className: "tag" }, `${c.slow}초`) : null, btn(c.locked ? "해제" : "잠금", () => bulk(c.locked ? "unlock" : "lock", c.locked ? "잠금 해제" : "잠금", {}, [c.id]), "mini"));
        Object.assign(item.dataset, { id: c.id, cat: cat.id });
        return item;
      });
      const all = el("input", { type: "checkbox", ariaLabel: "카테고리 전체 선택" });
      all.onchange = () => { boxes.forEach(([b, id]) => { b.checked = all.checked; all.checked ? picked.add(id) : picked.delete(id); }); update(); };
      const title = cat.id ? btn(cat.name, () => manage(base, panel, { id: cat.id, name: cat.name, type: "category" }, load), "chname") : el("span", {}, "카테고리 없음");
      const top = el("div", { className: "chrow cat" }, all, title);
      if (cat.id) Object.assign(top.dataset, { id: cat.id, kind: "category" });
      return [top, ...rows];
    }));
  };
  sortable(list, (from, to) => {
    const target = from.kind === "category" && to.kind !== "category" ? to.cat : to.id;
    if (target && target !== from.id) confirm("이 위치로 옮길까요?") && send({ cmd: "move_ch", channel: from.id, target }, "옮겼어요.");
  });
  view.append(card(el("div", { className: "tools" }, count,
    btn("잠금", () => bulk("lock", "잠금"), "primary"), btn("30분 잠금", () => bulk("templock", "30분 잠금", { value: "30m" })), btn("1시간 잠금", () => bulk("templock", "1시간 잠금", { value: "1h" })),
    btn("잠금 해제", () => bulk("unlock", "잠금 해제")), btn("숨기기", () => bulk("hide", "숨김 처리")), btn("보이기", () => bulk("unhide", "숨김 해제")),
    slow, btn("적용", () => bulk("slowmode", "슬로우모드 설정", { num: slow.value })),
    btn("서버 전체 잠금", () => confirm("모든 채널을 잠글까요?") && send({ cmd: "lockdown" }, "잠갔어요."), "danger"), btn("전체 해제", () => confirm("전체 잠금을 풀까요?") && send({ cmd: "unlockdown" }, "풀었어요.")))),
    el("div", { className: "split ch" }, list, panel), ...await forms(base, "newchannel:채널 만들기:title|newcategory:카테고리 만들기:title"));
  await load();
}

function manage(base, panel, c, reload) {
  const send = (label, cmd, extra = {}) => confirm(`${c.name}: ${label} 할까요?`) && run(async () => {
    await api(base + "/run", { cmd, channel: c.id, ...(c.type === "voice" && { voice: c.id }), ...extra }); say("처리했어요."); await reload();
  });
  const b = (label, cmd, cls) => btn(label, () => send(label, cmd), cls);
  const name = el("input", { value: c.name }), topic = el("input", { placeholder: "새 주제" }), num = el("input", { type: "number", min: 0, placeholder: c.type === "voice" ? "인원 (0=제한 없음)" : "초" });
  name.onkeydown = e => e.key === "Enter" && send("이름 변경", "rename", { title: name.value });
  const lines = [line("이름", row(name, btn("변경", () => send("이름 변경", "rename", { title: name.value }))))];
  if (c.type === "voice") lines.push(line("입장", row(num, btn("잠금", () => send("음성 잠금", "voicelock", { title: "lock", num: num.value })), btn("해제", () => send("음성 잠금 해제", "voicelock", { title: "unlock", num: num.value })))));
  else if (c.type !== "category") lines.push(line("주제", row(topic, btn("변경", () => send("주제 변경", "topic", { text: topic.value })))),
    line("슬로우모드", row(num, btn("적용", () => send("슬로우모드", "slowmode", { num: num.value })))), line("채팅", row(b("잠금", "lock"), b("잠금 해제", "unlock"))));
  lines.push(line("보기", row(b("숨기기", "hide"), b("숨김 해제", "unhide"))), line("삭제", row(c.type === "category" ? "" : b("내용 초기화", "nuke", "danger"), b("삭제", "delchannel", "danger"))));
  panel.replaceChildren(el("h2", {}, c.name), card(...lines));
}

const roleList = roles => !roles.length ? el("span", {}, "없음") : el("ol", { className: "roles" }, ...roles.map((r, i) => {
  const dot = el("i"); dot.style.background = r.color;
  return el("li", {}, el("span", {}, `[${i + 1}]`), dot, r.name);
}));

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

async function forms(base, specs) {
  const meta = await api(base + "/meta");
  const make = { channel: () => ["채널", pick(meta.channels)], voice: () => ["음성 채널", pick(meta.voices)], voice2: () => ["도착 채널", pick(meta.voices)],
    role: () => ["역할", pick(meta.roles)], roles: () => { const s = pick(meta.roles); s.multiple = true; s.size = 8; return ["역할 (Ctrl+클릭)", s]; },
    title: () => ["이름 / 값", el("input")], user: () => ["유저 ID", el("input", { inputMode: "numeric" })], num: () => ["숫자", el("input", { type: "number", min: 0 })], text: () => ["내용", el("textarea")] };
  return specs.split("|").flatMap(spec => {
    const [cmd, label, names] = spec.split(":");
    const fields = names.split(" ").filter(Boolean).map(n => [n, ...make[n]()]);
    const go = btn("실행", () => confirm(label + " 실행할까요?") && run(async () => {
      const values = fields.map(([n, , i]) => [n, n === "roles" ? [...i.selectedOptions].map(o => o.value).filter(Boolean) : i.value]);
      await api(base + "/run", { cmd, ...Object.fromEntries(values) }); say("처리했어요.");
    }), "primary");
    return [el("h3", {}, label), card(...fields.map(([, name, i]) => line(name, i)), line("", go))];
  });
}

const page = (kind, specs) => async (base, view) => {
  if (kind) view.append(table(await api(`${base}/data/${kind}`)));
  if (specs) view.append(...await forms(base, specs));
};

async function commandList(base, view) {
  const d = await api(base + "/commands");
  const input = el("input", { placeholder: "명령어 검색" }), box = card();
  const draw = () => box.replaceChildren(...d.commands.filter(c => (c.name + c.desc).includes(input.value)).map(c => {
    const rule = select([["mod", "모더 이상"], ["admin", "관리자만"], ["off", "사용 안 함"]]);
    rule.value = c.rule; rule.disabled = !d.canEdit;
    rule.onchange = () => run(async () => { await api(base + "/commands", { name: c.name, rule: rule.value }); c.rule = rule.value; say(`/${c.name} 저장했어요.`); });
    return el("div", { className: "cmd" }, el("div", {}, el("b", {}, c.usage), el("small", {}, c.desc)), rule);
  }));
  input.oninput = draw; draw();
  view.append(el("p", {}, `전체 ${d.commands.length}개 · 디스코드에서 누가 쓸 수 있는지 정해요.`), input, box);
}

async function backupPage(base, view) {
  const d = await api(base + "/data/backups");
  const reload = async () => { view.replaceChildren(); await backupPage(base, view); };
  const act = (msg, body) => confirm(msg) && run(async () => { await api(base + "/run", body); say("시작했어요. 잠시 후 새로고침하세요."); await reload(); });
  view.append(el("p", {}, d.status || "6시간마다 자동으로 저장해요. 메시지는 복구되지 않아요."),
    row(btn("지금 백업", () => run(async () => { await api(base + "/run", { cmd: "backup_save" }); say("저장했어요."); await reload(); }), "primary")),
    el("h3", {}, "저장된 백업"), ...(d.items || []).map(b => card(line(`${b.시각} · ${b.종류}`, row(el("span", {}, `채널 ${b.채널} · 역할 ${b.역할} · 멤버 ${b.멤버}`),
      btn("복구", () => act("빠진 채널·역할·권한을 복구할까요?", { cmd: "backup_restore", title: b.id })),
      btn("복구 + 새로 생긴 것 삭제", () => act("이 백업 뒤에 만들어진 채널과 역할이 모두 삭제돼요. 계속할까요?", { cmd: "backup_restore", title: b.id, text: "purge" }), "danger"))))));
}

async function historyPage(base, view) {
  const h = await api(base + "/data/history");
  if (!h.length) return view.append(el("p", { className: "empty" }, "3분마다 기록해요. 잠시 뒤 다시 확인하세요."));
  const ns = h.map(x => x.n), min = Math.min(...ns), max = Math.max(...ns);
  const points = ns.map((n, i) => `${(i / (ns.length - 1 || 1)) * 600},${140 - ((n - min) / (max - min || 1)) * 120}`).join(" ");
  const chart = el("div", { className: "card chart" });
  chart.innerHTML = `<svg viewBox="0 0 600 160" preserveAspectRatio="none"><polyline points="${points}"/></svg>`;
  view.append(el("p", {}, `현재 ${ns.at(-1)}명 · 최저 ${min} · 최고 ${max} (최근 24시간)`), chart);
}

async function permsPage(base, view) {
  const d = await api(base + "/data/perms");
  const reload = async () => { view.replaceChildren(); await permsPage(base, view); };
  const act = (body, msg) => confirm(msg) && run(async () => { await api(base + "/run", body); say("저장했어요."); await reload(); });
  const group = (kind, title, can) => {
    const role = pick(d.roles), user = pick(d.members);
    const list = d[kind].map(x => line(x.name, x.fixed ? el("small", {}, "config.py에 설정됨") : can ? row(btn("빼기", () => act({ cmd: "staff_remove", title: kind, role: x.id }, `${x.name} 을(를) 뺄까요?`), "danger")) : el("span", {})));
    const add = can ? [line("역할 추가", row(role, btn("추가", () => role.value && act({ cmd: "staff_add", title: kind, role: role.value }, "추가할까요?")))),
      line("유저 추가", row(user, btn("추가", () => user.value && act({ cmd: "staff_add", title: kind, user: user.value }, "추가할까요?"))))] : [];
    return [el("h3", {}, title), card(...list, ...add)];
  };
  const target = pick(d.roles), boxes = d.keys.map(([key, label]) => [key, el("input", { type: "checkbox" }), label]);
  target.onchange = () => { const r = d.roles.find(x => x.id === target.value); boxes.forEach(([k, b]) => b.checked = !!r && r.perms.includes(k)); };
  view.append(...group("admins", "관리자 (서버 소유자만 변경)", d.owner), ...group("mods", "모더", true),
    el("h3", {}, "디스코드 역할 권한"), card(line("역할", target), ...boxes.map(([, b, label]) => line(label, b)),
      line("", row(btn("권한 저장", () => target.value && act({ cmd: "roleperms", role: target.value, perms: boxes.filter(([, b]) => b.checked).map(([k]) => k) }, "이 역할의 권한을 바꿀까요?"), "primary")))));
}

const rolesPage = specs => async (base, view) => {
  const d = await api(base);
  view.append(roleLines(d.roles || []), ...await forms(base, specs));
};

async function announcePage(base, view) {
  const meta = await api(base + "/meta");
  const channel = pick(meta.channels), title = el("input", { placeholder: "제목" }), body = el("textarea", { placeholder: "내용" });
  const when = select([["", "바로 보내기"], ["10m", "10분 뒤"], ["1h", "1시간 뒤"], ["1d", "하루 뒤"]]);
  const head = el("b", {}), text = el("p", {});
  const draw = () => { head.textContent = title.value || "제목 미리보기"; text.textContent = body.value || "내용이 여기에 보여요."; };
  title.oninput = body.oninput = draw; when.value = ""; draw();
  const send = () => confirm("공지를 보낼까요?") && run(async () => {
    const joined = [title.value && `**${title.value}**`, body.value].filter(Boolean).join("\n");
    await api(base + "/run", when.value ? { cmd: "schedule", channel: channel.value, title: when.value, text: joined } : { cmd: "announce", channel: channel.value, title: title.value, text: body.value });
    say(when.value ? "예약했어요. 예약 작업에서 취소할 수 있어요." : "보냈어요.");
  });
  view.append(card(line("채널", channel), line("제목", title), line("내용", body), line("보내는 때", when), line("", row(btn("보내기", send, "primary")))),
    el("h3", {}, "미리보기"), el("div", { className: "preview" }, head, text), ...await forms(base, "infopanel:안내 패널:channel title text"));
}

async function textsPage(base, view) {
  const list = await api(base + "/data/texts");
  view.append(el("p", {}, "{user}, {no} 는 자동으로 바뀌어요. 패널은 저장한 뒤 다시 게시해 주세요."), ...list.map(x => {
    const input = el("textarea", { value: x.value });
    const save = value => run(async () => { await api(base + "/run", { cmd: "settext", title: x.key, text: value }); say("저장했어요."); input.value = value || x.default; });
    return card(line(x.name, input), line("", row(btn("저장", () => save(input.value), "primary"), btn("기본 문구", () => save("")))));
  }));
}

const MENU = [
  ["홈", [["대시보드", "대시보드", home], ["서버 상태", "상태", page("status")], ["음성 접속자", "음성", page("voice")]]],
  ["멤버", [["유저", "유저", members], ["상담", "상담", consults],
    ["역할", "역할", rolesPage("newrole:역할 만들기:title|delrole:역할 삭제:role|rolename:이름 변경:role title|rolecolor:색 변경 (#ff8800):role title|mentionable:멘션 허용 전환:role|roleall:전체 지급:role|unroleall:전체 회수:role")],
    ["메모", "기록", page("notes", "delnote:메모 삭제 (숫자=번호):num")]]],
  ["처벌", [["처벌 기록", "기록", page("cases", "reason:사유 수정 (숫자=번호):num text")],
    ["차단 목록", "차단", page("bans", "unban:차단 해제:user|softban:소프트밴:user text|massban:일괄 차단 (ID 여러 개):text")],
    ["경고 규칙", "설정", page("rules", "warnpunish:규칙 변경 (값=타임아웃·추방·차단·해제):num title")],
    ["기간제", "시간", page("timers", "temprole:임시 역할 (값=1d, 2h):user role title")]]],
  ["메시지", [["공지", "공지", announcePage],
    ["청소", "청소", page(null, "purge:메시지 청소 (개수):channel num|purgeby:골라 청소 (값=봇·링크·파일):channel title num|purgeuser:유저 메시지 전체 삭제 (숫자=시간):user num")],
    ["환영·퇴장", "환영", welcomePage],
    ["역할 패널", "패널", page(null, "rolepanel:역할 선택 패널:channel title text roles|reactionrole:반응 역할 (값=메시지 링크, 내용=이모지):title text role|verifypanel:인증 패널:channel role text")]]],
  ["채널", [["채널 관리", "채널", channelPage],
    ["음성 관리", "음성", page("voice", "move:이동:user voice|moveall:전체 이동:voice voice2|vmute:마이크 끄기:user|vunmute:마이크 켜기:user|deafen:헤드셋 차단:user|undeafen:헤드셋 해제:user|disconnect:연결 끊기:user|voicelock:음성 채널 잠금 (값=lock·unlock, 숫자=인원 제한):voice title num")],
    ["초대 링크", "링크", page("invites", "invitedelete:초대 삭제 (값=코드):title")]]],
  ["보안", [["자동 차단", "보안", settings],
    ["잠금·예외", "차단", page(null, "lockdown:서버 전체 잠금:|unlockdown:전체 잠금 해제:|whitelist:검열 예외 추가·해제:channel role user|accountage:최소 계정 나이 (일):num|prune:비활성 멤버 정리 (7~30일):num")],
    ["감사 로그", "기록", page("audit")], ["명령 기록", "기록", page("cmdlog")],
    ["검열 단어", "상태", page("aiwords", "aiwords:감지 단어 바꾸기 (값=욕설·패드립·사건, 내용=쉼표 구분):title text")],
    ["세부 설정", "설정", page(null, "warndays:경고 자동 만료 (일, 0=끔):num|raidn:레이드 감지 인원 (10초 안):num|nuken:테러방지 작업 횟수:num|badmin:금칙어 타임아웃 (분, 0=끔):num|logignore:로그 제외 채널 켜기·끄기:channel")]]],
  ["자동화", [["예약·자동화", "시간", page(null, "schedule:예약 공지 (값=1h, 2d):channel title text|templock:기간 잠금 (값=30m):channel title|sticky:고정 안내 (내용 비우면 해제):channel text|mediaonly:사진 전용 채널 켜기·끄기:channel|autothread:자동 스레드 켜기·끄기:channel")],
    ["예약 작업", "시간", page("timers", "cancel:예약 취소 (숫자=번호):num")], ["백업·복구", "기록", backupPage], ["인원 추이", "상태", historyPage]]],
  ["봇", [["명령어 관리", "명령 실행", commandList],
    ["상담 종류", "상담", page("ctypes", "ctype_add:종류 추가 (값=이름, 내용=항목 쉼표 구분):title text|ctype_remove:종류 숨기기 (값=이름):title")],
    ["역할 메뉴", "패널", page("menus", "menu_save:메뉴 만들기 (값=이름, 내용=설명):title text|menu_role:역할 넣기 (값=이름, 내용=이모지):title role text|menu_send:게시 (값=이름):channel title|menu_delete:삭제 (값=이름):title")],
    ["권한 관리", "보안", permsPage], ["점검", "상태", page("diagnose", "ignoretoggle:명령어 차단 켜기·끄기:channel role user")],
    ["안내 문구", "공지", textsPage], ["서버 설정", "설정", page(null, "log:로그 채널:channel|consultsetup:상담 패널 만들기:channel|stats_on:통계 채널 만들기:|stats_add:카운터 추가 (값=total·human·bot·boost·channel·role·date):title text|stats_off:통계 채널 삭제:|dashrole:대시보드 역할 (소유자):role")]]]
];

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
