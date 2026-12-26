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
const now = () => el("div", { className: "clock" }, new Date().toLocaleString("ko-KR", { month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" }));
const train = (time, line, title, desc, num, label) => el("div", { className: "train" }, el("time", {}, time), el("i", {}, line),
  el("h3", {}, title), el("p", {}, desc), el("span", {}, label, el("b", {}, String(num))));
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
  const status = el("p", {}, "봇 상태를 확인하는 중이에요."), go = el("div"), title = el("b", {}, "서버 운영판");
  const features = [["01", "보안", "서버 지키기", "초대·피싱 링크 차단\n레이드와 테러 방지", 1], ["02", "처벌", "경고와 제재", "경고 누적 처벌\n처벌 기록", 2],
    ["03", "상담", "DM 상담", "사진·영상 전달\n담당자 배정", 3], ["04", "멤버", "유저 관리", "역할·닉네임\n메모와 정보", 4], ["05", "운영", "채널과 공지", "공지, 청소, 잠금\n환영 메시지", 5]];
  app.replaceChildren(el("div", { className: "top" }, title, now()),
    el("div", { className: "notice" }, el("h1", {}, "관리 역할이 있는 멤버만 탑승할 수 있어요"), status, go),
    el("div", { className: "board" }, ...features.map(([t, line, name, desc, n]) => train(t, line, name, desc, n, "타는 곳"))));
  try {
    const bot = await api("public");
    title.textContent = bot.name + " 운영판";
    status.textContent = `지금 정상 운행 중 · 멤버 ${bot.members.toLocaleString()}명`;
    go.append(btn("디스코드로 로그인", () => {
      const state = crypto.randomUUID();
      sessionStorage.setItem("state", state);
      location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: bot.id, response_type: "token", scope: "identify", redirect_uri: HOME, state });
    }, "primary"));
  } catch {
    status.textContent = window.API_URL.includes("여기에") ? "config.js 에 터널 주소를 아직 넣지 않았어요." : `봇에 연결할 수 없어요. 터널 주소를 확인하세요: ${window.API_URL}`;
  }
}

async function dashboard() {
  const [guild] = await api("bot/guilds");
  if (!guild) return app.replaceChildren(el("div", { className: "notice" }, el("h1", {}, "접속 권한이 없어요"), btn("로그아웃", logout)));
  const base = "bot/g/" + guild.id, view = el("div"), side = el("aside", {}, el("b", {}, guild.name));
  const tabs = [];
  for (const [group, items] of [["홈", [["현황판", home]]], ["시민", [["멤버", members], ["상담", consults]]], ["서버", [["명령 실행", commands], ["보안", settings]]]]) {
    side.append(el("small", {}, group), ...items.map(([name, page]) => {
      const t = btn(name, () => { tabs.forEach(x => x.ariaCurrent = String(x === t)); run(() => page(base, view)); });
      tabs.push(t); return t;
    }));
  }
  side.append(el("small", {}, "계정"), btn("로그아웃", logout));
  app.replaceChildren(el("div", { className: "console" }, side, el("main", {}, el("div", { className: "top" }, el("b", {}, "서버 운영판"), now()), view)));
  tabs[0].click();
}

async function home(base, view) {
  const d = await api(base);
  view.replaceChildren(el("div", { className: "board" }, ...Object.entries(d.stats).map(([k, v], i) => train(`0${i + 1}`, "현황", k, "", v, ""))),
    el("h2", {}, "최근 처벌"), table(d.cases), el("h2", {}, "역할"), table(d.roles));
}

async function members(base, view) {
  const list = el("div", { className: "box list" }), detail = el("div", {}, el("p", {}, "왼쪽에서 멤버를 선택하세요."));
  const input = el("input", { placeholder: "이름 또는 ID 검색" });
  const load = async () => list.replaceChildren(...(await api(`${base}/members?q=${encodeURIComponent(input.value)}`)).map(m => btn(m.name, () => run(() => member(base, detail, m.id)))));
  input.oninput = () => { clearTimeout(input.t); input.t = setTimeout(() => run(load), 300); };
  view.replaceChildren(el("div", { className: "split" }, el("div", {}, input, list), detail));
  await load();
}

async function member(base, view, id) {
  const path = `${base}/members/${id}`, d = await api(path);
  const act = el("select", {}, ...["경고", "타임아웃10분", "타임아웃해제", "닉네임", "역할추가", "역할제거", "음성끊기", "추방", "차단"].map(a => el("option", {}, a)));
  const text = el("input", { placeholder: "사유 또는 새 닉네임" }), role = el("select", {}, ...d.roles.map(r => el("option", { value: r.id }, r.name)));
  view.replaceChildren(el("h2", {}, d.name), el("p", {}, d.info), el("p", {}, "역할: " + (d.has.join(", ") || "없음")),
    el("div", { className: "box form" }, act, role, text, btn("실행", () => confirm(`${d.name}: ${act.value} 할까요?`) && run(async () => {
      await api(path, { act: act.value, text: text.value, role: role.value }); say("처리했어요."); await member(base, view, id);
    }), "primary")), table(d.cases));
}

async function consults(base, view) { view.replaceChildren(el("h2", {}, "상담 내역"), table(await api(base + "/consults"))); }

async function commands(base, view) {
  const meta = await api(base + "/meta");
  const pick = list => el("select", {}, el("option", { value: "" }, "선택"), ...list.map(x => el("option", { value: x.id }, x.name)));
  const make = { channel: () => pick(meta.channels), role: () => pick(meta.roles), title: () => el("input", { placeholder: "제목 / 이름" }),
    num: () => el("input", { type: "number", min: 0, placeholder: "숫자" }), text: () => el("textarea", { placeholder: "내용" }) };
  const list = [["announce", "공지 보내기", "channel title text"], ["purge", "메시지 청소 (개수)", "channel num"], ["slowmode", "슬로우모드 (초)", "channel num"],
    ["lock", "채널 잠금", "channel"], ["unlock", "잠금 해제", "channel"], ["lockdown", "서버 전체 잠금", ""], ["unlockdown", "전체 잠금 해제", ""],
    ["newchannel", "채널 만들기", "title"], ["newrole", "역할 만들기", "title"], ["welcome", "환영 메시지 ({user} {server} {count})", "channel title text"],
    ["autorole", "자동 역할 (선택 없이 실행하면 해제)", "role"], ["log", "로그 채널 지정", "channel"], ["accountage", "최소 계정 나이 (일)", "num"]];
  view.replaceChildren(...list.map(([cmd, label, names]) => {
    const fields = names.split(" ").filter(Boolean).map(n => [n, make[n]()]);
    return el("div", { className: "box form" }, el("b", {}, label), ...fields.map(f => f[1]), btn("실행", () => confirm(label + " 실행할까요?") && run(async () => {
      await api(base + "/run", { cmd, ...Object.fromEntries(fields.map(([n, i]) => [n, i.value])) }); say("처리했어요.");
    }), "primary"));
  }));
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
