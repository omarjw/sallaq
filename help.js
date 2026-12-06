(() => {
  const qEl = document.getElementById("q");
  const cards = Array.from(document.querySelectorAll("#cards details.card"));
  const emptyEl = document.getElementById("empty");
  const listEl = document.getElementById("cards");
  const vertical = document.body.dataset.vertical || "barber";

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[\u064B-\u0652]/g, "")
      .trim();
  }

  const indexed = cards.map((el, idx) => ({
    el,
    idx,
    title: norm(el.querySelector("summary")?.textContent || ""),
    kw: norm(el.dataset.keywords || ""),
    body: norm(el.querySelector(".body")?.textContent || "")
  }));

  function filter(query) {
    const nq = norm(query);
    const tokens = nq ? nq.split(/\s+/).filter(Boolean) : [];
    const scored = indexed.map((item) => {
      if (!tokens.length) return { item, score: 1 };
      let score = 0;
      for (const t of tokens) {
        if (item.title.includes(t)) score += 5;
        if (item.kw.includes(t)) score += 4;
        if (item.body.includes(t)) score += 1;
      }
      return { item, score };
    });

    const visible = scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.item.idx - b.item.idx);
    const visibleSet = new Set(visible.map((x) => x.item.el));

    indexed.forEach(({ el }) => {
      if (!visibleSet.has(el)) {
        el.style.display = "none";
        el.open = false;
      }
    });

    visible.forEach(({ item }, i) => {
      item.el.style.display = "";
      listEl.appendChild(item.el);
      if (tokens.length && i === 0) item.el.open = true;
      else if (!tokens.length) item.el.open = false;
    });

    if (emptyEl) emptyEl.style.display = visible.length ? "none" : "block";
  }

  if (qEl) qEl.addEventListener("input", () => filter(qEl.value));

  const form = document.getElementById("sugForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const inp = document.getElementById("sugInput");
      const btn = document.getElementById("sugBtn");
      const msg = document.getElementById("sugMsg");
      const val = inp.value.trim();
      if (val.length < 4) {
        msg.textContent = "⚠️ يرجى كتابة السؤال بوضوح (4 أحرف على الأقل).";
        return;
      }
      btn.disabled = true;
      msg.textContent = "جاري الحفظ...";
      try {
        const r = await fetch("/api/help-suggest", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ question: val, vertical })
        });
        const ct = r.headers.get("content-type") || "";
        if (!ct.includes("application/json")) {
          throw new Error("تعذّر التحقق من الحفظ (استجابة غير صالحة من الخادم).");
        }
        const data = await r.json();
        if (!r.ok || data.ok !== true) {
          throw new Error(data.error || "تعذّر حفظ الاقتراح حالياً.");
        }
        inp.value = "";
        msg.textContent = "✅ تم تسجيل اقتراحك لتحسين الدليل. شكراً لك.";
      } catch (err) {
        msg.textContent = "⚠️ " + (err.message || "حدث خطأ أثناء الإرسال.");
      } finally {
        btn.disabled = false;
      }
    });
  }
})();
