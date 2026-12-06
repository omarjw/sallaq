(function mountHallaqStudio() {
  if (document.getElementById("hq-studio")) return;

  const clean = text => (text || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[_-]/g, " ")
    .toLowerCase()
    .trim();

  const channels = {
    wa: {
      name: "واتساب",
      title: "واتساب الزبون",
      description: "اختر خدمة ووقتًا مناسبًا، ثم أكّد موعدك.",
      action: "ابدأ حجز موعد",
      match: /واتس\s*[اآأ]?ب|whats\s*app|\bwa\b/,
      icon: `<path fill="none" stroke="currentColor" stroke-width="1.8"
        d="M21 11.7a9 9 0 0 1-13.2 8L3 21l1.3-4.7A9 9 0 1 1 21 11.7Z"/>
        <path fill="currentColor" d="M8.4 6.8c-.8 0-1.6.9-1.6 2 0 2.8 4.3 7.5 8.2 7.7.9 0 2.1-.8 2.2-1.7 0-.3-.1-.5-.4-.6l-2-1c-.3-.1-.5-.1-.7.2l-.8 1c-1.6-.7-2.8-1.8-3.6-3.3l.7-.9c.2-.2.2-.5.1-.8l-.9-2.1c-.2-.4-.6-.5-1.2-.5Z"/>`
    },
    tg: {
      name: "تليجرام",
      title: "تليجرام الحلّاق",
      description: "اضبط دوام الصالون، وافتح جدول اليوم لترى الحجز الذي أنشأته.",
      action: "افتح لوحة الحلّاق",
      match: /ت[ي]?ل[ي]?[جغ]رام|telegram|\btg\b/,
      icon: `<path fill="currentColor" d="m21.6 3.6-3.1 16c-.2 1-.8 1.2-1.6.7l-4.7-3.5-2.3 2.2c-.3.3-.5.5-.9.5l.4-5.2 8.8-7.9c.4-.4.1-.6-.4-.3L6.9 13l-4.6-1.5c-1-.3-1-.9.2-1.4l18-6.9c.7-.3 1.3-.1 1.1.4Z"/>`
    }
  };

  // شعار عمود الحلاقة الكلاسيكي (Barber Pole) بالأحمر والأبيض والأزرق
  const barberPoleSvg = `
    <div class="hq-pole-badge" aria-hidden="true" title="حلّاق">
      <svg viewBox="0 0 64 96" fill="none">
        <defs>
          <linearGradient id="chromeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#94a3b8"/>
            <stop offset="35%" stop-color="#f8fafc"/>
            <stop offset="65%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#64748b"/>
          </linearGradient>
          <clipPath id="poleGlass">
            <rect x="18" y="20" width="28" height="56" rx="4"/>
          </clipPath>
          <linearGradient id="glassShine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/>
            <stop offset="30%" stop-color="#ffffff" stop-opacity="0.05"/>
            <stop offset="85%" stop-color="#0f172a" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="#0f172a" stop-opacity="0.25"/>
          </linearGradient>
        </defs>
        <!-- القبة العلوية -->
        <circle cx="32" cy="8" r="5" fill="url(#chromeGrad)"/>
        <path d="M14 16 C14 10, 50 10, 50 16 Z" fill="url(#chromeGrad)"/>
        <rect x="13" y="16" width="38" height="4" rx="2" fill="url(#chromeGrad)"/>
        <!-- جسم الأسطوانة الزجاجية -->
        <rect x="18" y="20" width="28" height="56" fill="#ffffff"/>
        <g clip-path="url(#poleGlass)">
          <g class="hq-pole-stripes">
            <path d="M8 22 L56 -4 L56 10 L8 36 Z" fill="#dc2626"/>
            <path d="M8 50 L56 24 L56 38 L8 64 Z" fill="#1d4ed8"/>
            <path d="M8 78 L56 52 L56 66 L8 92 Z" fill="#dc2626"/>
            <path d="M8 106 L56 80 L56 94 L8 120 Z" fill="#1d4ed8"/>
          </g>
          <rect x="18" y="20" width="28" height="56" fill="url(#glassShine)"/>
        </g>
        <rect x="18" y="20" width="28" height="56" stroke="#cbd5e1" stroke-width="1.2"/>
        <!-- القاعدة السفلية -->
        <rect x="13" y="76" width="38" height="4" rx="2" fill="url(#chromeGrad)"/>
        <path d="M15 80 L49 80 L45 87 L19 87 Z" fill="url(#chromeGrad)"/>
        <circle cx="32" cy="90" r="4" fill="url(#chromeGrad)"/>
      </svg>
    </div>`;

  const board = document.createElement("section");
  board.id = "hq-studio";
  board.dir = "rtl";
  board.setAttribute("aria-labelledby", "hq-studio-title");
  board.innerHTML = `
    <div class="hq-head">
      <div class="hq-brand-title">
        ${barberPoleSvg}
        <div>
          <span class="hq-kicker">تجربة تفاعلية حيّة • دون تسجيل</span>
          <h2 id="hq-studio-title">احجز على واتساب.<br><em>تابع الموعد على تليجرام.</em></h2>
        </div>
      </div>
      <button type="button" class="hq-auto" hidden>
        <span aria-hidden="true">▶</span> تشغيل حجز تلقائي
      </button>
    </div>
    <div class="hq-guide-box" id="hq-guide-slot"></div>
    <div class="hq-roles"></div>`;

  const isGuideTitle = el => el.textContent.length < 95 &&
    /كيف.{0,22}تجر.{0,32}(?:النظام|خطوات)/.test(clean(el.textContent));

  const heading = [...document.querySelectorAll("h1,h2,h3,h4,strong,b,[role='heading']")].find(isGuideTitle)
    || [...document.querySelectorAll("div,p")].find(el => !el.childElementCount && isGuideTitle(el));

  let guide = heading?.parentElement;
  while (guide && !guide.matches("body,main,html") && !/تقويم|الاشعار/.test(clean(guide.textContent))) {
    guide = guide.parentElement;
  }

  const guideSlot = board.querySelector("#hq-guide-slot");
  if (guide && !guide.matches("body,main,html") &&
      !guide.querySelector("button,a,input,iframe,form,[onclick],[role='button'],[role='log']")) {
    for (let p = guide.parentElement; p && p !== document.body && p.children.length === 1; p = p.parentElement) {
      p.classList.add("hq-demo-shell");
    }
    guide.before(board);
    guideSlot.append(guide);
    guide.classList.add("hq-guide");
  } else {
    guideSlot.innerHTML = `
      <div class="hq-guide">
        <strong>📋 دليل التجربة خطوة بخطوة:</strong>
        <ol>
          <li>اضغط على <b>حجز موعد</b> في نافذة واتساب الزبون واختر الخدمة والوقت.</li>
          <li>بعد تأكيد الحجز، افتح <b>لوحة الحلّاق</b> في تليجرام لمشاهدة الموعد في جدولك وإدارته.</li>
        </ol>
      </div>`;
    const panels = document.getElementById("panels");
    const bar = document.querySelector("header,.topbar,.top-bar,nav");
    if (panels) panels.before(board);
    else if (bar) bar.after(board);
    else (document.querySelector("main") || document.body).prepend(board);
  }

  function hideFloatingLaunchers() {
    document.querySelectorAll("button,[role='button'],[id*='fab' i],[class*='fab' i],[class*='float' i],[class*='dock' i]").forEach(el => {
      if (board.contains(el) || el.closest("header,.topbar,.top-bar,nav,dialog,[role='dialog']")) return;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (style.position === "fixed" && rect.bottom > window.innerHeight - 160 && rect.left < 220) {
        el.classList.add("hq-hidden-fab");
        if (el.parentElement && getComputedStyle(el.parentElement).position === "fixed") {
          el.parentElement.classList.add("hq-hidden-fab");
        }
      }
    });
  }

  const visible = el => el.getClientRects().length &&
    !el.closest("[hidden],[inert],[aria-hidden='true']") &&
    getComputedStyle(el).visibility !== "hidden";

  const controls = "button,[role='button'],a[href^='#'],[onclick]";
  const launchers = controls + ",[tabindex='0'],[title],[aria-label],[id*='fab' i],[class*='fab' i],[id*='toggle' i],[class*='launcher' i]";

  function findChat(key) {
    const own = channels[key].match;
    const other = channels[key === "wa" ? "tg" : "wa"].match;
    const belongs = value => own.test(value) && !other.test(value);

    const panels = document.querySelectorAll("#panels > section,dialog[open],[role='dialog'],.chat-window,.chat-panel,[data-chat-panel]");
    for (const panel of panels) {
      const title = panel.querySelector(".channel")?.textContent || panel.querySelector("h2,h3")?.textContent;
      const label = clean([panel.id, panel.dataset.channel, panel.getAttribute("aria-label"), title].join(" "));
      if (visible(panel) && belongs(label)) return { panel };
    }

    let fallback;
    for (const el of document.querySelectorAll(launchers)) {
      if (!(el instanceof HTMLElement) || board.contains(el) || !visible(el)) continue;
      if (el.matches(":disabled,[aria-disabled='true']") || el.closest("form,dialog,[role='dialog'],[role='log']")) continue;
      if (!el.matches(controls) && (el.querySelector(controls) || getComputedStyle(el).cursor !== "pointer")) continue;
      if (el.matches("a[href]") && !el.getAttribute("href").startsWith("#")) continue;

      const label = clean([
        el.id, el.className, el.title, el.getAttribute("aria-label"), el.getAttribute("aria-controls"),
        el.getAttribute("data-channel"), el.getAttribute("onclick"), el.textContent
      ].join(" "));

      if (/إغلاق|اغلاق|إرسال|ارسال|إلغاء|الغاء|اشترك|اشتراك|دفع|close|dismiss|send|reset|delete|checkout/.test(label)) continue;
      if (belongs(label)) return { opener: el };

      const nearby = clean(el.parentElement?.innerText);
      if (!fallback && nearby.length < 45 && belongs(nearby) && el.parentElement.querySelectorAll(controls).length <= 1) {
        fallback = el;
      }
    }
    return fallback && { opener: fallback };
  }

  const updateCards = [];
  for (const [key, channel] of Object.entries(channels)) {
    const card = document.createElement("article");
    card.className = "hq-role hq-" + key;
    card.innerHTML = `
      <div class="hq-role-head">
        <span class="hq-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${channel.icon}</svg></span>
        <h3>${channel.title}</h3>
      </div>
      <p>${channel.description}</p>
      <button type="button" hidden>${channel.action}<span aria-hidden="true">←</span></button>
      <small>جارٍ تجهيز المحادثة...</small>`;

    board.querySelector(".hq-roles").append(card);
    const button = card.querySelector("button");
    const hint = card.querySelector("small");

    function sync() {
      const target = findChat(key);
      button.hidden = !target;
      hint.hidden = !!target;
      return target;
    }
    updateCards.push(sync);

    button.addEventListener("click", () => {
      const target = sync();
      if (!target) return;
      board.querySelectorAll(".hq-role").forEach(item => item.classList.toggle("hq-active", item === card));

      if (target.opener) {
        if (target.opener.getAttribute("aria-expanded") !== "true") target.opener.click();
        else target.opener.focus();
        return;
      }

      target.panel.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
      });
      const focus = target.panel.querySelector("[role='log'],h2,h3") || target.panel;
      if (!focus.hasAttribute("tabindex")) focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    });
  }

  const auto = board.querySelector(".hq-auto");
  const autoTrigger = () => [...document.querySelectorAll(controls)].find(el =>
    !board.contains(el) && visible(el) && el.textContent.length < 45 && /حجز\s+تلقائي/.test(clean(el.textContent)));

  auto.addEventListener("click", () => {
    const original = autoTrigger();
    if (original && !original.matches(":disabled,[aria-disabled='true']")) original.click();
  });

  let pending = false;
  function refresh() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      hideFloatingLaunchers();
      updateCards.forEach(sync => sync());
      const original = autoTrigger();
      auto.hidden = !original;
      auto.disabled = !!original?.matches(":disabled,[aria-disabled='true']");
    });
  }

  new MutationObserver(changes => {
    if (changes.some(change => !board.contains(change.target))) refresh();
  }).observe(document.body, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ["hidden", "class", "aria-expanded", "aria-hidden", "aria-disabled", "disabled"]
  });
  window.addEventListener("load", refresh, { once: true });
  refresh();
})();


/* hq-barber-pole:start */
;(() => {
  function addEdges(parent, sides) {
    for (const side of sides) {
      if (parent.querySelector(`:scope > [data-hq-edge="${side}"]`)) continue;
      const edge = document.createElement("i");
      edge.dataset.hqEdge = side;
      edge.setAttribute("aria-hidden", "true");
      parent.append(edge);
    }
  }

  function animatePole(head) {
    if (!head || head.querySelector(".hq-live-pole")) return;

    const pole = document.createElement("span");
    pole.className = "hq-live-pole";
    pole.setAttribute("aria-hidden", "true");

    const walker = document.createTreeWalker(head, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      if (text.parentElement.closest("button,svg,script,style")) continue;
      const match = /💈\uFE0F?/u.exec(text.data);
      if (match) {
        text.replaceWith(text.data.slice(0, match.index), pole, text.data.slice(match.index + match[0].length));
        return;
      }
    }

    const logo = head.querySelector('.hq-pole,.barber-pole,img[src*="pole" i],img[src*="1f488" i],img[alt*="عمود"]');
    if (logo) {
      logo.before(pole);
      logo.setAttribute("hidden", "");
    } else if (!head.querySelector('img,svg,[role="img"]')) {
      head.querySelector("#hq-studio-title,h1,h2")?.prepend(pole, " ");
    }
  }

  function applyTheme() {
    const board = document.getElementById("hq-studio");
    const row = board?.querySelector(".hq-roles");
    const tg = row?.querySelector(":scope > .hq-tg");
    const wa = row?.querySelector(":scope > .hq-wa");
    if (!tg || !wa) return false;

    if (wa.compareDocumentPosition(tg) & Node.DOCUMENT_POSITION_FOLLOWING) wa.before(tg);

    board.classList.add("hq-pole-board");
    addEdges(document.body, ["top", "bottom"]);
    addEdges(board, ["top", "right", "bottom", "left"]);

    const previous = row.previousElementSibling;
    const guide = board.querySelector(".hq-guide,.hq-instructions,.instructions")
      || (previous && !previous.matches(".hq-head") && /خطوات/.test(previous.textContent) ? previous : null);

    if (guide) {
      guide.classList.add("hq-white-guide");
      addEdges(guide, ["top", "bottom"]);
    }
    animatePole(board.querySelector(".hq-head"));

    const run = [...document.querySelectorAll("button,a,[role=button]")].find(el =>
      !board.contains(el) && /حجز\s+تلقائي/.test(el.textContent));
    const bar = run?.closest("header,nav,.topbar,.top-bar,.toolbar,#topbar") || run?.parentElement;
    if (bar && bar !== document.body) {
      bar.classList.add("hq-pole-toolbar");
      run.classList.add("hq-pole-run");
    }
    return true;
  }

  if (!applyTheme()) {
    const observer = new MutationObserver(() => {
      if (applyTheme()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
/* hq-barber-pole:end */
