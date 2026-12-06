(() => {
  const $ = (id) => document.getElementById(id);
  const paidBanner = $("paidBanner");
  const payControls = $("payControls");
  const planMonthly = $("planMonthly");
  const planYearly = $("planYearly");
  const planPro = $("planPro");
  const payBtn = $("payBtn");
  const proPreRegAction = $("proPreRegAction");
  const payFeedback = $("payFeedback");
  const pendingBox = $("pendingBox");
  const manualSupportLink = $("manualSupportLink");
  const codeForm = $("codeForm");
  const codeInput = $("codeInput");
  const codeBtn = $("codeBtn");
  const codeFeedback = $("codeFeedback");
  const step1Badge = $("step1Badge");
  const metaConnectLink = $("metaConnectLink");
  const metaLockNote = $("metaLockNote");

  let selectedPlan = "monthly";
  let isAuthenticated = false;
  let pollTimer = null;
  let pollAttempts = 0;

  async function api(path, body) {
    const r = await fetch("/api/" + path, {
      credentials: "same-origin",
      cache: "no-store",
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    let data = {};
    try { data = await r.json(); } catch {}
    if (!r.ok) {
      const err = new Error(data.error || "تعذّر إتمام الطلب.");
      err.status = r.status;
      throw err;
    }
    return data;
  }

  function setPlan(plan) {
    selectedPlan = plan === "yearly" ? "yearly" : plan === "pro" ? "pro" : "monthly";
    planMonthly.classList.toggle("is-selected", selectedPlan === "monthly");
    planYearly.classList.toggle("is-selected", selectedPlan === "yearly");
    if (planPro) planPro.classList.toggle("is-selected", selectedPlan === "pro");

    if (selectedPlan === "pro") {
      payBtn.hidden = true;
      if (proPreRegAction) proPreRegAction.hidden = false;
      payFeedback.textContent = "باقة الفريق (Pro / Team) قيد التجهيز؛ التسجيل المسبق يحجز لك خصم 25% على الشهر الأول عند الإطلاق دون دفع مبكر.";
    } else {
      payBtn.hidden = false;
      if (proPreRegAction) proPreRegAction.hidden = true;
      payFeedback.textContent = "";
      payBtn.textContent = selectedPlan === "yearly"
        ? "ادفع 799 ₪ سنوياً כולל מע\"מ عبر Gumroad ←"
        : "ادفع 49 ₪ للشهر الأول כולל מע\"מ عبر Gumroad ←";
    }
  }

  function setUnlocked(unlocked) {
    isAuthenticated = unlocked;
    if (unlocked) {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      paidBanner.hidden = false;
      payControls.hidden = true;
      pendingBox.hidden = true;
      step1Badge.textContent = "✅ الخطوة 1 مكتملة — تم تأكيد الاشتراك";
      metaConnectLink.href = "/meta-step.html";
      metaConnectLink.classList.remove("hq-btn-locked");
      metaConnectLink.removeAttribute("aria-disabled");
      if (metaLockNote) metaLockNote.hidden = true;
    } else {
      paidBanner.hidden = true;
      payControls.hidden = false;
      metaConnectLink.classList.add("hq-btn-locked");
      metaConnectLink.setAttribute("aria-disabled", "true");
      if (metaLockNote) metaLockNote.hidden = false;
    }
  }

  async function checkReceipt() {
    try {
      const res = await api("checkout-status", {});
      if (res.authenticated) { setUnlocked(true); return true; }
      pendingBox.hidden = !res.pending;
      if (res.pending && !pollTimer) {
        pollAttempts = 0;
        pollTimer = setInterval(async () => {
          if (++pollAttempts > 45) { clearInterval(pollTimer); pollTimer = null; return; }
          await checkReceipt();
        }, 4000);
      }
      return false;
    } catch { return false; }
  }

  planMonthly.addEventListener("click", () => setPlan("monthly"));
  planYearly.addEventListener("click", () => setPlan("yearly"));
  if (planPro) planPro.addEventListener("click", () => setPlan("pro"));

  metaConnectLink.addEventListener("click", (e) => {
    if (!isAuthenticated) {
      e.preventDefault();
      if (metaLockNote) {
        metaLockNote.textContent = "⚠️ يجب إتمام الدفع أو إدخال كود التفعيل في الخطوة 1 أولاً لفتح زر «ابدأ الربط المباشر مع Meta الآن».";
        metaLockNote.hidden = false;
      }
      $("paySection").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  payBtn.addEventListener("click", async () => {
    payFeedback.textContent = "";
    const checkoutTab = window.open("about:blank", "_blank");
    if (checkoutTab) checkoutTab.opener = null;
    payBtn.disabled = true;
    const prevText = payBtn.textContent;
    payBtn.textContent = "جاري فتح صفحة الدفع الآمنة في Gumroad…";
    try {
      const { url } = await api("checkout", { plan: selectedPlan, vertical: "barber" });
      if (checkoutTab && !checkoutTab.closed) {
        checkoutTab.location.replace(url);
        pendingBox.hidden = false;
        void checkReceipt();
      } else {
        location.assign(url);
      }
    } catch (err) {
      if (checkoutTab && !checkoutTab.closed) checkoutTab.close();
      payFeedback.textContent = err.message;
    } finally {
      payBtn.disabled = false;
      payBtn.textContent = prevText;
    }
  });

  codeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = codeInput.value.trim();
    if (!code) return;
    codeFeedback.textContent = "";
    codeBtn.disabled = true;
    codeBtn.textContent = "جاري التحقق…";
    try {
      await api("session", { code, vertical: "barber" });
      setUnlocked(true);
    } catch (err) {
      codeFeedback.textContent = err.message;
    } finally {
      codeBtn.disabled = false;
      codeBtn.textContent = "تفعيل الكود";
    }
  });

  async function init() {
    const params = new URL(location.href).searchParams;
    const urlPlan = params.get("plan");
    setPlan(urlPlan === "yearly" ? "yearly" : urlPlan === "pro" ? "pro" : "monthly");
    setUnlocked(false);

    const incomingCode = params.get("token") || params.get("code");
    if (incomingCode) {
      const clean = new URL(location.href);
      clean.searchParams.delete("token");
      clean.searchParams.delete("code");
      history.replaceState(null, "", clean);
      try {
        await api("session", { code: incomingCode.trim(), vertical: "barber" });
        setUnlocked(true);
        return;
      } catch (err) {
        codeFeedback.textContent = err.message;
      }
    }

    try {
      const state = await api("state");
      if (state && state.active) { setUnlocked(true); return; }
    } catch {}

    try {
      const cfg = await api("public");
      if (!cfg.checkout && selectedPlan !== "pro") {
        payBtn.disabled = true;
        payFeedback.textContent = "بوابة الدفع بالبطاقة قيد التجهيز حالياً. يمكنك استخدام كود التفعيل أو التواصل معنا.";
      }
      if (cfg.support) {
        manualSupportLink.href = cfg.support;
        manualSupportLink.hidden = false;
      }
    } catch {}

    await checkReceipt();
  }

  void init();
})();
