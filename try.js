window.downloadIcs = function(title, salon, dateStr, timeStr, durMin) {
  const d = (dateStr || new Date().toISOString().slice(0,10)).replace(/-/g, "");
  const parts = (timeStr || "10:00").split(":").map(Number);
  const startM = (parts[0] || 10) * 60 + (parts[1] || 0);
  const endM = startM + (Number(durMin) || 30);
  const fmt = (m) => String(Math.floor(m/60)).padStart(2,"0") + String(m%60).padStart(2,"0") + "00";
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hallaq//Booking//AR",
    "BEGIN:VEVENT",
    "DTSTART:" + d + "T" + fmt(startM),
    "DTEND:" + d + "T" + fmt(endM),
    "SUMMARY:" + title + " - " + salon,
    "DESCRIPTION:موعد مؤكد في " + salon,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "hallaq-appointment-" + d + ".ics";
  a.click();
};

(() => {
  const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  function buildUpcomingDays(count = 14) {
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    const list = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      const dow = d.getDay();
      list.push({ offset: i, iso, dow, dayName: DAYS_AR[dow], shortDate: `${dd}/${mm}`, fullDate: `${dd}/${mm}/${yyyy}` });
    }
    return list;
  }

  function toMin(hhmm) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || "").trim());
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  }

  function fromMin(total) {
    const h = String(Math.floor(total / 60)).padStart(2, "0");
    const m = String(total % 60).padStart(2, "0");
    return `${h}:${m}`;
  }

  function createInitialState() {
    return {
      setupComplete: false,
      salonName: "صالونك الجديد",
      barbers: [],
      days: buildUpcomingDays(14),
      workingDays: { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true, 6: false },
      draftWorkingDays: null,
      workStart: "09:00",
      workEnd: "20:00",
      nextBookingId: 101,
      services: [],
      bookings: [],
      wa: {
        registered: false,
        step: "ASK_NAME",
        name: "",
        phone: "054-9876543",
        draft: { selectedServiceIds: [], barber: null, dateIso: null, startTime: null, confirmedId: null }
      },
      tg: { step: "WIZARD_SALON_NAME", temp: {} },
      unreadTg: 0,
      unreadWa: 0,
      activeApp: "tg"
    };
  }

  let state = createInitialState();
  const $ = (id) => document.getElementById(id);
  const tgBox = $("tgMessages");
  const waBox = $("waMessages");
  const nowClock = () => new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });

  function flashSync(text) {
    const toast = $("toastBanner");
    if (!toast) return;
    toast.textContent = `⚡ ${text}`;
    toast.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.add("hidden"), 3600);
  }

  function updateBadges() {
    if ($("tgSalonTitle")) $("tgSalonTitle").textContent = state.setupComplete ? `إدارة ${state.salonName}` : "معالج إعداد الصالون";
    if ($("waSalonTitle")) $("waSalonTitle").textContent = state.salonName;
    if ($("salonOpenBadge")) {
      $("salonOpenBadge").textContent = state.setupComplete
        ? `🟢 مفتوح (${state.workStart}–${state.workEnd})`
        : "🛠️ أكمل خطوات الإعداد بالأسفل";
    }

    const tgB = $("msgrBadgeTg");
    const waB = $("msgrBadgeWa");
    const swTg = $("msgrSwitchBadgeTg");
    const swWa = $("msgrSwitchBadgeWa");
    if (tgB) { tgB.textContent = state.unreadTg; tgB.classList.toggle("hidden", state.unreadTg === 0 || state.activeApp === "tg"); }
    if (waB) { waB.textContent = state.unreadWa; waB.classList.toggle("hidden", state.unreadWa === 0 || state.activeApp === "wa"); }
    if (swTg) swTg.textContent = state.unreadTg > 0 ? `(${state.unreadTg})` : "";
    if (swWa) swWa.textContent = state.unreadWa > 0 ? `(${state.unreadWa})` : "";
  }

  function openApp(which) {
    state.activeApp = which;
    const fsTg = $("msgrFsTg");
    const fsWa = $("msgrFsWa");
    if (which === "tg") {
      fsTg?.classList.remove("hidden");
      fsWa?.classList.add("hidden");
      state.unreadTg = 0;
      document.body.style.overflow = "hidden";
      if (tgBox) tgBox.scrollTop = tgBox.scrollHeight;
    } else if (which === "wa") {
      fsWa?.classList.remove("hidden");
      fsTg?.classList.add("hidden");
      state.unreadWa = 0;
      document.body.style.overflow = "hidden";
      if (waBox) waBox.scrollTop = waBox.scrollHeight;
    } else {
      fsTg?.classList.add("hidden");
      fsWa?.classList.add("hidden");
      document.body.style.overflow = "";
    }
    updateBadges();
  }

  function addMsg(container, who, text, buttons = [], platform = "tg") {
    if (!container) return null;
    const wrap = document.createElement("div");
    wrap.className = `msg-wrap ${who}`;
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.textContent = text;
    wrap.appendChild(bubble);

    if (buttons && buttons.length > 0) {
      const kb = document.createElement("div");
      kb.className = "inline-keyboard";
      buttons.forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = platform === "tg" ? "tg-inline-btn" : "wa-inline-btn";
        btn.textContent = b.label;
        btn.addEventListener("click", b.onClick);
        kb.appendChild(btn);
      });
      wrap.appendChild(kb);
    }

    const ts = document.createElement("span");
    ts.className = "msg-time";
    ts.textContent = platform === "wa" && who === "user" ? `${nowClock()} ✓✓` : nowClock();
    wrap.appendChild(ts);
    container.appendChild(wrap);
    container.scrollTop = container.scrollHeight;

    if (who === "bot") {
      if (platform === "tg" && state.activeApp !== "tg") state.unreadTg += 1;
      if (platform === "wa" && state.activeApp !== "wa") state.unreadWa += 1;
      updateBadges();
    }
    return bubble;
  }

  function getDayInfo(iso) { return state.days.find((d) => d.iso === iso) || state.days[0]; }

  function getAvailableSlots(dateIso, barber, duration) {
    const day = getDayInfo(dateIso);
    if (!day || !state.workingDays[day.dow]) return [];

    const startMin = toMin(state.workStart);
    const endMin = toMin(state.workEnd);
    const dayBookings = state.bookings.filter(
      (b) => b.dateIso === dateIso && b.status === "مؤكّد" &&
      (barber === "توزيع تلقائي على الحلاقين" || b.barber === barber)
    );

    const slots = [];
    for (let t = startMin; t + duration <= endMin; t += 30) {
      const tEnd = t + duration;
      const conflict = dayBookings.some((b) => {
        const bs = toMin(b.startTime);
        const be = toMin(b.endTime);
        return t < be && tEnd > bs;
      });
      if (!conflict) slots.push(fromMin(t));
    }
    return slots;
  }

  function formatDayLabel(day) {
    if (day.offset === 0) return `اليوم — ${day.dayName} ${day.shortDate}`;
    if (day.offset === 1) return `غداً — ${day.dayName} ${day.shortDate}`;
    return `${day.dayName} ${day.shortDate}`;
  }

  function startSalonSetupWizard() {
    state.tg.step = "WIZARD_SALON_NAME";
    addMsg(
      tgBox,
      "bot",
      "أهلاً بك في لوحة إعداد صالونك على تليجرام 💈\n\nسنقوم معاً بإنشاء صالونك في خطوات سريعة ليصبح جاهزاً لاستقبال حجوزات الزبائن على واتساب:\n\n1️⃣ الخطوة الأولى: ما هو اسم صالونك؟\n(اكتبه في الأسفل أو اضغط الزر للاختيار السريع)",
      [
        { label: "✍️ استخدام اسم: صالون الأناقة للحلاقة", onClick: () => handleTgText("صالون الأناقة للحلاقة") },
        { label: "⚡ تعبئة تلقائية سريعة للصالون (للتجربة الفورية)", onClick: () => quickDemoFill() }
      ],
      "tg"
    );
  }

  function quickDemoFill() {
    state.salonName = "صالون الأناقة للحلاقة";
    state.workStart = "09:00";
    state.workEnd = "20:00";
    state.barbers = ["عمر", "أحمد"];
    state.services = [
      { id: 1, name: "قص شعر", duration: 30, price: 50, active: true },
      { id: 2, name: "حلاقة وتحديد لحية", duration: 20, price: 35, active: true },
      { id: 3, name: "تنظيف بشرة وبخار", duration: 30, price: 60, active: true }
    ];
    state.setupComplete = true;
    state.tg.step = "MENU";
    updateBadges();
    waBox.innerHTML = "";
    waSendStartPrompt();
    flashSync("تم إنشاء الصالون والخدمات بنجاح! يمكنك الآن تجربة الحجز من واتساب.");
    tgShowMainMenu(`🎉 تم تجهيز «${state.salonName}» بنجاح!\n\n• ساعات العمل: ${state.workStart} – ${state.workEnd}\n• الخدمات المضافة: 3 خدمات\n\nاضغط على الزر الأخضر بالأعلى للانتقال إلى واتساب وتجربة الحجز كزبون!`);
  }

  function wizardStepDays(resetDraft = false) {
    state.tg.step = "WIZARD_DAYS";
    if (resetDraft || !state.draftWorkingDays) state.draftWorkingDays = { ...state.workingDays };
    const btns = DAYS_AR.map((name, idx) => ({
      label: `${state.draftWorkingDays[idx] ? "✅" : "⬜"} ${name}`,
      onClick: () => { state.draftWorkingDays[idx] = !state.draftWorkingDays[idx]; wizardStepDays(false); }
    }));
    btns.push({
      label: "⬅️ حفظ الأيام والمتابعة لساعات العمل",
      onClick: () => {
        state.workingDays = { ...state.draftWorkingDays };
        tgPickWorkHours("WIZARD");
      }
    });
    addMsg(tgBox, "bot", `تم حفظ اسم الصالون: «${state.salonName}» 💈\n\n2️⃣ الخطوة الثانية: حدّد أيام عمل الصالون في الأسبوع:`, btns, "tg");
  }

  function wizardStepBarbers() {
    state.tg.step = "WIZARD_BARBERS";
    addMsg(
      tgBox,
      "bot",
      "4️⃣ الخطوة الرابعة: اكتب أسماء الحلاقين في الصالون (مفصولة بفاصلة، مثلاً: عمر، أحمد):",
      [{ label: "💈 إضافة: عمر، أحمد", onClick: () => handleTgText("عمر، أحمد") }],
      "tg"
    );
  }

  function wizardStepFirstService() {
    state.tg.step = "WIZARD_SRV_NAME";
    addMsg(
      tgBox,
      "bot",
      "5️⃣ الخطوة الخامسة والأخيرة: أضف أول خدمة يقدمها صالونك!\nاكتب اسم الخدمة (مثلاً: قص شعر) أو اختر خدمة جاهزة:",
      [
        { label: "✂️ إضافة: قص شعر (30 د • 50 ₪)", onClick: () => addWizardQuickService("قص شعر", 30, 50) },
        { label: "🧔 إضافة: حلاقة وتحديد لحية (20 د • 35 ₪)", onClick: () => addWizardQuickService("حلاقة وتحديد لحية", 20, 35) }
      ],
      "tg"
    );
  }

  function addWizardQuickService(name, duration, price) {
    state.services.push({ id: Date.now(), name, duration, price, active: true });
    finishSetupWizard();
  }

  function finishSetupWizard() {
    state.setupComplete = true;
    state.tg.step = "MENU";
    updateBadges();
    waBox.innerHTML = "";
    waSendStartPrompt();
    flashSync("صالونك جاهز الآن! انتقل لواتساب وجرّب الحجز كزبون.");

    addMsg(
      tgBox,
      "bot",
      `🎉 مبروك! تم إنشاء «${state.salonName}» بنجاح!\n\n` +
        `• ساعات الدوام: ${state.workStart} – ${state.workEnd}\n` +
        `• الحلاقون: ${state.barbers.join("، ")}\n` +
        `• الخدمات المضافة: ${state.services.map((s) => `${s.name} (${s.price} ₪)`).join(" | ")}\n\n` +
        `الآن يمكنك إضافة خدمات أخرى أو الانتقال مباشرة إلى واتساب لتجربة الحجز كزبون!`,
      [
        { label: "💬 انتقل لواتساب وجرّب الحجز الآن", onClick: () => openApp("wa") },
        { label: "➕ إضافة خدمة أخرى", onClick: () => { state.tg.step = "NEW_SRV_NAME"; addMsg(tgBox, "bot", "اكتب اسم الخدمة الإضافية:", [], "tg"); } },
        { label: "🏠 القائمة الرئيسية للإدارة", onClick: () => tgShowMainMenu() }
      ],
      "tg"
    );
  }

  function tgShowMainMenu(introText) {
    if (!state.setupComplete) return startSalonSetupWizard();
    state.tg.step = "MENU";
    state.tg.temp = {};
    const header = introText || `لوحة إدارة «${state.salonName}» 💈\nاختر العملية المطلوبة:`;
    addMsg(
      tgBox,
      "bot",
      header,
      [
        { label: "💬 افتح واتساب لتجربة الحجز كزبون", onClick: () => openApp("wa") },
        { label: "📅 مواعيد الأسبوع", onClick: () => tgWeekScheduleMenu() },
        { label: "➕ حجز يدوي", onClick: () => tgManualBookingMenu() },
        { label: "❌ إلغاء المواعيد", onClick: () => tgCancelBookingsMenu() },
        { label: "👥 الطاقم والربط", onClick: () => tgStaffMenu() },
        { label: "⏰ أوقات الدوام والإجازات", onClick: () => tgScheduleMenu() },
        { label: "✂️ الخدمات والأسعار", onClick: () => tgServicesMenu() },
        { label: "🔔 الملخص اليومي", onClick: () => tgReminderMenu() },
        { label: "📖 دليل الاستخدام", onClick: () => window.open("/help.html", "_blank", "noopener") }
      ],
      "tg"
    );
  }

  function tgManualBookingMenu() {
    const today = state.days[0];
    const srv = state.services[0] || { name: "خدمة سريعة", duration: 30, price: 50 };
    const staff = (state.barbers && state.barbers[0]) || "الطاقم";
    addMsg(
      tgBox,
      "bot",
      `➕ حجز يدوي سريع ليوم ${today.dayName} (${today.shortDate}):`,
      [
        {
          label: `✅ تثبيت حجز (${srv.name} — 16:00 مع ${staff})`,
          onClick: () => {
            state.bookings.push({
              id: Date.now(),
              clientName: "زبون يدوي",
              serviceName: srv.name,
              price: srv.price,
              barber: staff,
              dateIso: today.iso,
              dateLabel: `${today.dayName} ${today.shortDate}`,
              time: "16:00",
              status: "مؤكّد"
            });
            updateBadges();
            tgShowMainMenu(`✅ تم تثبيت الحجز اليدوي لـ «زبون يدوي» الساعة 16:00 مع ${staff}.`);
          }
        },
        { label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() }
      ],
      "tg"
    );
  }

  function tgCancelBookingsMenu() {
    const active = state.bookings.filter((b) => b.status === "مؤكّد");
    if (!active.length) {
      return addMsg(tgBox, "bot", "لا توجد مواعيد مؤكّدة لإلغائها حالياً.", [
        { label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() }
      ], "tg");
    }
    const btns = active.slice(0, 6).map((b) => ({
      label: `❌ إلغاء: ${b.clientName || "زبون"} — ${b.time} (${b.dateLabel || b.dateIso})`,
      onClick: () => {
        b.status = "ملغى";
        updateBadges();
        tgShowMainMenu(`❌ تم إلغاء موعد ${b.time} وإشعار الزبون تلقائياً.`);
      }
    }));
    btns.push({ label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() });
    addMsg(tgBox, "bot", "❌ اختر الموعد الذي تريد إلغاءه:", btns, "tg");
  }

  function tgStaffMenu() {
    const list = (state.barbers || []).map((b, i) => `${i + 1}. ${b}`).join("\n") || "لا يوجد طاقم مضاف";
    addMsg(
      tgBox,
      "bot",
      `👥 الطاقم والربط (الحلاقون):\n${list}\n\nيمكن لكل الحلاق ربط حسابه في تليجرام لاستلام إشعارات مواعيده فقط.`,
      [
        { label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() }
      ],
      "tg"
    );
  }

  function tgWeekScheduleMenu() {
    const btns = state.days.slice(0, 7).map((d) => {
      const count = state.bookings.filter((b) => b.dateIso === d.iso && b.status === "مؤكّد").length;
      const prefix = d.offset === 0 ? "اليوم — " : d.offset === 1 ? "غداً — " : "";
      const badge = count > 0 ? ` (${count} حجز)` : "";
      return {
        label: `${prefix}${d.dayName} ${d.shortDate}${badge}`,
        onClick: () => tgShowDayBookings(d.iso, `${prefix}${d.dayName} ${d.shortDate}`)
      };
    });
    btns.push({ label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() });
    addMsg(tgBox, "bot", "📅 مواعيد الأسبوع — اختر اليوم:", btns, "tg");
  }

  function tgShowDayBookings(dateIso, titleLabel) {
    const list = state.bookings.filter((b) => b.dateIso === dateIso && b.status === "مؤكّد");
    if (!list.length) {
      addMsg(tgBox, "bot", `📅 ${titleLabel}\nلا توجد حجوزات مؤكدة لهذا اليوم بعد.`, [{ label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() }], "tg");
      return;
    }
    const itemsText = list.map((b) =>
      `🕒 ${b.startTime}–${b.endTime} | ${b.customerName}\n   ✂️ ${b.serviceNames} (${b.price} ₪)\n   💈 الحلّاق: ${b.barber}`
    ).join("\n\n");

    const btns = list.map((b) => ({
      label: `🔔 تذكير 24س لحجز #${b.id} (${b.customerName})`,
      onClick: () => tgSend24hReminder(b.id)
    }));
    btns.push({ label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() });
    addMsg(tgBox, "bot", `📅 ${titleLabel} (${list.length} مواعيد):\n\n${itemsText}`, btns, "tg");
  }

  function tgReminderMenu() {
    const active = state.bookings.filter((b) => b.status === "مؤكّد");
    if (!active.length) {
      addMsg(tgBox, "bot", "لا توجد مواعيد محجوزة حالياً. انتقل لواتساب واحجز موعداً أولاً!", [{ label: "💬 افتح واتساب", onClick: () => openApp("wa") }], "tg");
      return;
    }
    const btns = active.map((b) => ({
      label: `🔔 إرسال تذكير 24س إلى ${b.customerName} (${b.startTime})`,
      onClick: () => tgSend24hReminder(b.id)
    }));
    btns.push({ label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() });
    addMsg(tgBox, "bot", "اختر الموعد لإرسال رسالة التأكيد التلقائية قبل 24 ساعة عبر واتساب:", btns, "tg");
  }

  function tgSend24hReminder(bookingId) {
    const b = state.bookings.find((x) => x.id === bookingId && x.status === "مؤكّد");
    if (!b) return;
    const d = getDayInfo(b.dateIso);
    flashSync(`أُرسل تذكير الـ 24 ساعة إلى ${b.customerName} في واتساب!`);

    addMsg(
      tgBox,
      "bot",
      `✅ تم إرسال تذكير الـ 24 ساعة عبر واتساب إلى ${b.customerName}. افتح واتساب للرد وتأكيد الحضور!`,
      [{ label: "💬 انتقل لواتساب للرد", onClick: () => openApp("wa") }],
      "tg"
    );

    addMsg(
      waBox,
      "bot",
      `🔔 تذكير تلقائي من ${state.salonName} (قبل 24 ساعة):\n\nأهلاً ${b.customerName} 👋\nنذكّرك بموعدك:\n• الخدمات: ${b.serviceNames}\n• الحلّاق: ${b.barber}\n• الوقت: ${d.dayName} ${d.shortDate} الساعة ${b.startTime}\n\nيرجى تأكيد حضورك:`,
      [
        {
          label: "✅ نعم، أؤكد حضوري",
          onClick: () => {
            addMsg(waBox, "user", "✅ نعم، أؤكد حضوري", [], "wa");
            addMsg(waBox, "bot", "شكراً لتأكيدك 💈 تم اعتماد حضورك في جدول الصالون.", [], "wa");
            flashSync(`أكّد ${b.customerName} حضوره لموعد #${b.id}!`);
            addMsg(tgBox, "bot", `✅ أكّد الزبون ${b.customerName} حضوره لموعد #${b.id} (${b.startTime}).`, [], "tg");
          }
        },
        { label: "❌ أعتذر، إلغاء الموعد", onClick: () => waExecuteCancel(b.id) }
      ],
      "wa"
    );
  }

  function tgServicesMenu() {
    state.tg.step = "MENU";
    const btns = state.services.map((s) => ({
      label: `✂️ ${s.name} — ${s.price} ₪ (${s.duration} د)`,
      onClick: () => {
        state.services = state.services.filter((x) => x.id !== s.id);
        flashSync(`تم حذف "${s.name}" وتحديث واتساب!`);
        tgServicesMenu();
      }
    }));
    btns.push({
      label: "➕ إضافة خدمة جديدة",
      onClick: () => { state.tg.step = "NEW_SRV_NAME"; addMsg(tgBox, "bot", "اكتب اسم الخدمة الجديدة:", [], "tg"); }
    });
    btns.push({
      label: "💈 إضافة حلّاق جديد",
      onClick: () => { state.tg.step = "NEW_BARBER_NAME"; addMsg(tgBox, "bot", "اكتب اسم الحلّاق الجديد:", [], "tg"); }
    });
    btns.push({ label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() });
    addMsg(tgBox, "bot", `✂️ الخدمات الحالية (${state.services.length}):\n(اضغط على أي خدمة لحذفها أو أضف خدمة جديدة)`, btns, "tg");
  }

  function tgPickWorkHours(mode) {
    state.tg.step = mode === "WIZARD" ? "WIZARD_HOURS" : "EDIT_HOURS";
    const starts = ["08:00", "08:30", "09:00", "09:30", "10:00", "11:00", "12:00"];
    const ends = ["16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00"];
    const showEnd = (startVal) => {
      const endBtns = ends.map((e) => ({
        label: `🌙 ${e}`,
        onClick: () => {
          state.workStart = startVal;
          state.workEnd = e;
          updateBadges();
          if (mode === "WIZARD") {
            wizardStepBarbers();
          } else {
            state.tg.step = "MENU";
            flashSync(`تم تحديث ساعات العمل (${state.workStart}–${state.workEnd})!`);
            tgShowMainMenu();
          }
        }
      }));
      endBtns.push({ label: "↩️ تغيير ساعة البداية", onClick: () => tgPickWorkHours(mode) });
      addMsg(tgBox, "bot", `بداية الدوام: ${startVal} ✅\n${"الآن اختر ساعة نهاية الدوام:"}`, endBtns, "tg");
    };
    const startBtns = starts.map((s) => ({ label: `🕘 ${s}`, onClick: () => showEnd(s) }));
    if (mode !== "WIZARD") startBtns.push({ label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() });
    addMsg(tgBox, "bot", `3️⃣ ${"اختر ساعة بداية الدوام:"}`, startBtns, "tg");
  }

  function tgScheduleMenu() {
    const openDaysNames = DAYS_AR.filter((_, i) => state.workingDays[i]).join("، ");
    addMsg(
      tgBox,
      "bot",
      `⏰ إعدادات الدوام الحالية:\n• أيام العمل: ${openDaysNames}\n• الساعات: ${state.workStart} – ${state.workEnd}`,
      [
        { label: "🕘 تعديل ساعات العمل", onClick: () => tgPickWorkHours("EDIT") },
        { label: "↩️ القائمة الرئيسية", onClick: () => tgShowMainMenu() }
      ],
      "tg"
    );
  }

  function handleTgText(raw) {
    const text = raw.trim();
    addMsg(tgBox, "user", text, [], "tg");

    if (text === "/start") return tgShowMainMenu();
    if (text === "/week") return tgWeekScheduleMenu();
    if (text === "/services") return tgServicesMenu();
    if (text === "/hours") return tgScheduleMenu();
    if (text === "/remind") return tgReminderMenu();

    if (state.tg.step === "WIZARD_SALON_NAME") {
      state.salonName = text;
      updateBadges();
      wizardStepDays(true);
      return;
    }

    if (state.tg.step === "WIZARD_HOURS" || state.tg.step === "EDIT_HOURS") {
      const norm = text
        .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
        .replace(/[^\d:]/g, " ")
        .trim();
      const tokens = norm.match(/\d{1,2}(?::\d{2})?/g) || [];
      const parseTok = (t) => {
        const [hStr, mStr] = t.split(":");
        const h = Number(hStr), m = mStr ? Number(mStr) : 0;
        if (h < 0 || h > 23 || m < 0 || m > 59) return null;
        return { min: h * 60 + m, fmt: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` };
      };
      const a = tokens[0] ? parseTok(tokens[0]) : null;
      const b = tokens[1] ? parseTok(tokens[1]) : null;
      if (!a || !b || b.min <= a.min) {
        tgPickWorkHours(state.tg.step === "WIZARD_HOURS" ? "WIZARD" : "EDIT");
        return;
      }
      state.workStart = a.fmt;
      state.workEnd = b.fmt;
      updateBadges();
      if (state.tg.step === "WIZARD_HOURS") {
        wizardStepBarbers();
      } else {
        state.tg.step = "MENU";
        flashSync(`تم تحديث ساعات العمل (${state.workStart}–${state.workEnd})!`);
        tgShowMainMenu();
      }
      return;
    }

    if (state.tg.step === "WIZARD_BARBERS") {
      const list = text.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
      state.barbers = list.length ? list : ["الحلّاق الرئيسي"];
      wizardStepFirstService();
      return;
    }

    if (state.tg.step === "WIZARD_SRV_NAME" || state.tg.step === "NEW_SRV_NAME") {
      const isWizard = state.tg.step === "WIZARD_SRV_NAME";
      state.tg.temp = { name: text, isWizard };
      state.tg.step = "SRV_DURATION";
      addMsg(tgBox, "bot", `كم مدة خدمة «${text}» بالدقائق؟ (مثلاً: 30 أو 45)`, [], "tg");
      return;
    }

    if (state.tg.step === "SRV_DURATION") {
      const dur = parseInt(text, 10);
      if (isNaN(dur) || dur < 5) { addMsg(tgBox, "bot", "أدخل مدة صحيحة بالدقائق (مثل: 30):", [], "tg"); return; }
      state.tg.temp.duration = dur;
      state.tg.step = "SRV_PRICE";
      addMsg(tgBox, "bot", `ما هو سعر خدمة «${state.tg.temp.name}» بالشيكل؟ (مثلاً: 50)`, [], "tg");
      return;
    }

    if (state.tg.step === "SRV_PRICE") {
      const price = parseInt(text, 10);
      if (isNaN(price) || price < 0) { addMsg(tgBox, "bot", "أدخل سعراً صحيحاً بالأرقام (مثل: 50):", [], "tg"); return; }
      const { name, duration, isWizard } = state.tg.temp;
      state.services.push({ id: Date.now(), name, duration, price, active: true });
      if (isWizard) {
        finishSetupWizard();
      } else {
        state.tg.step = "MENU";
        flashSync(`أُضيفت خدمة "${name}" (${price} ₪) وظهرت في واتساب!`);
        tgServicesMenu();
      }
      return;
    }

    if (state.tg.step === "NEW_BARBER_NAME") {
      state.barbers.push(text);
      state.tg.step = "MENU";
      flashSync(`أُضيف الحلّاق "${text}"!`);
      tgServicesMenu();
      return;
    }

    tgShowMainMenu();
  }

  function waSendStartPrompt() {
    state.wa.step = "ASK_NAME";
    if (!state.setupComplete) {
      addMsg(
        waBox,
        "bot",
        "⚠️ لم يتم إكمال إعداد الصالون في تليجرام بعد!\n\nارجع إلى نافذة تليجرام وأكمل خطوات إنشاء الصالون (الاسم، الساعات، الخدمات)، ثم عد هنا لتجربة الحجز كزبون.",
        [{ label: "✈️ ارجع لتيليجرام لإكمال الإعداد", onClick: () => openApp("tg") }],
        "wa"
      );
      return;
    }

    addMsg(
      waBox,
      "bot",
      `أهلاً بك في ${state.salonName} 💈\nأنا مساعد الحجوزات الآلي (24/7).\n\nاكتب اسمك الكريم أو اضغط الزر بالأسفل لبدء حجز موعدك:`,
      [{ label: "✍️ متابعة باسم: محمد الخطيب", onClick: () => handleWaText("محمد الخطيب") }],
      "wa"
    );
  }

  function waShowMainMenu() {
    if (!state.setupComplete) return waSendStartPrompt();
    state.wa.step = "MENU";
    addMsg(
      waBox,
      "bot",
      `أهلاً ${state.wa.name} 👋\nكيف يمكننا خدمتك في ${state.salonName}؟`,
      [
        { label: "✂️ حجز باقة خدمات (متعددة)", onClick: () => waStartMultiServiceBooking(true) },
        { label: "📋 مواعيدي وإلغاء موعد", onClick: () => waShowMyBookings() },
        { label: "💈 قائمة الخدمات والأسعار", onClick: () => waShowServices() },
        { label: "🕘 ساعات العمل", onClick: () => waShowWorkingHours() }
      ],
      "wa"
    );
  }

  function waStartMultiServiceBooking(reset = false) {
    if (!state.setupComplete || !state.services.length) return waSendStartPrompt();
    if (reset) state.wa.draft = { selectedServiceIds: [], barber: null, dateIso: null, startTime: null, confirmedId: null };

    const selected = state.services.filter((s) => state.wa.draft.selectedServiceIds.includes(s.id));
    const totalDur = selected.reduce((sum, s) => sum + s.duration, 0);
    const totalPrice = selected.reduce((sum, s) => sum + s.price, 0);

    const header = selected.length
      ? `✅ الخدمات المختارة (${selected.length}):\n${selected.map((s) => `• ${s.name} (${s.duration} د — ${s.price} ₪)`).join("\n")}\n\n⏱️ المدة الإجمالية: ${totalDur} دقيقة | 💰 الإجمالي: ${totalPrice} ₪\n\nأضف خدمة أخرى أو اضغط «متابعة»:`
      : `${state.wa.name}، اختر خدمة أو أكثر لدمجها في نفس الموعد:`;

    const btns = state.services.map((s) => {
      const isPicked = state.wa.draft.selectedServiceIds.includes(s.id);
      return {
        label: `${isPicked ? "✓ إزالة:" : "+ إضافة:"} ${s.name} (${s.duration} د • ${s.price} ₪)`,
        onClick: () => {
          if (isPicked) state.wa.draft.selectedServiceIds = state.wa.draft.selectedServiceIds.filter((id) => id !== s.id);
          else state.wa.draft.selectedServiceIds.push(s.id);
          waStartMultiServiceBooking(false);
        }
      };
    });

    if (selected.length > 0) btns.push({ label: "⬅️ متابعة لاختيار الحلّاق", onClick: () => waChooseBarber() });
    btns.push({ label: "رجوع للقائمة", onClick: () => waShowMainMenu() });
    addMsg(waBox, "bot", header, btns, "wa");
  }

  function waChooseBarber() {
    const btns = [
      { label: "⚡ توزيع تلقائي على الحلاقين", onClick: () => { state.wa.draft.barber = "توزيع تلقائي على الحلاقين"; waShowDaySelection(); } },
      ...state.barbers.map((b) => ({
        label: `💈 ${b}`,
        onClick: () => { state.wa.draft.barber = b; waShowDaySelection(); }
      }))
    ];
    addMsg(waBox, "bot", "اختر الحلّاق المفضل:", btns, "wa");
  }

  function getSelectedPackageStats() {
    const selected = state.services.filter((s) => state.wa.draft.selectedServiceIds.includes(s.id));
    return {
      names: selected.map((s) => s.name).join(" + "),
      duration: selected.reduce((sum, s) => sum + s.duration, 0),
      price: selected.reduce((sum, s) => sum + s.price, 0)
    };
  }

  function waShowDaySelection() {
    const pkg = getSelectedPackageStats();
    const availableDays = state.days.filter((d) => getAvailableSlots(d.iso, state.wa.draft.barber, pkg.duration).length > 0);
    if (!availableDays.length) {
      addMsg(waBox, "bot", "لا توجد أوقات متاحة تكفي للمدة الإجمالية في الأيام القريبة.", [{ label: "تغيير الخدمات", onClick: () => waStartMultiServiceBooking(true) }], "wa");
      return;
    }
    const btns = availableDays.slice(0, 5).map((d) => ({
      label: formatDayLabel(d),
      onClick: () => waSelectDay(d.iso)
    }));
    addMsg(waBox, "bot", `اخترنا: ${pkg.names} (${pkg.duration} دقيقة)\nاختر اليوم المناسب لك:`, btns, "wa");
  }

  function waSelectDay(dateIso) {
    const pkg = getSelectedPackageStats();
    const day = getDayInfo(dateIso);
    state.wa.draft.dateIso = dateIso;
    const slots = getAvailableSlots(dateIso, state.wa.draft.barber, pkg.duration);
    const btns = slots.slice(0, 6).map((t) => ({ label: `🕒 ${t}`, onClick: () => waShowReview(t) }));
    addMsg(waBox, "bot", `الأوقات المتاحة يوم ${day.dayName} ${day.shortDate}:`, btns, "wa");
  }

  function waShowReview(startTime) {
    const pkg = getSelectedPackageStats();
    const day = getDayInfo(state.wa.draft.dateIso);
    state.wa.draft.startTime = startTime;
    const text =
      `ملخص حجزك في ${state.salonName} 💈\n` +
      `• الزبون: ${state.wa.name}\n` +
      `• الباقة: ${pkg.names}\n` +
      `• الحلّاق: ${state.wa.draft.barber}\n` +
      `• اليوم: ${day.dayName} ${day.fullDate}\n` +
      `• الساعة: ${startTime}\n` +
      `• المدة الإجمالية: ${pkg.duration} دقيقة\n` +
      `• السعر الإجمالي: ${pkg.price} ₪`;
    addMsg(waBox, "bot", text, [{ label: "✅ تأكيد الحجز الآن", onClick: () => waConfirmBooking() }], "wa");
  }

  function waConfirmBooking() {
    const draft = state.wa.draft;
    if (draft.confirmedId) return;
    const pkg = getSelectedPackageStats();
    const day = getDayInfo(draft.dateIso);
    const id = state.nextBookingId++;
    const endTime = fromMin(toMin(draft.startTime) + pkg.duration);

    const booking = {
      id, customerName: state.wa.name, customerPhone: state.wa.phone, isSimUser: true,
      barber: draft.barber, serviceNames: pkg.names, duration: pkg.duration, price: pkg.price,
      dateIso: day.iso, startTime: draft.startTime, endTime, status: "مؤكّد"
    };
    state.bookings.push(booking);
    draft.confirmedId = id;

    addMsg(
      waBox,
      "bot",
      `✅ تم تأكيد موعدك يا ${state.wa.name}!\n📅 ${day.dayName} ${day.shortDate} الساعة ${booking.startTime}\n💈 الحلّاق: ${booking.barber}\nرقم الحجز: #${id}`,
      [
        { label: "📅 أضف الموعد لتقويم الهاتف", onClick: () => window.downloadIcs(booking.serviceNames, state.salonName, booking.dateIso, booking.startTime, booking.duration) },
        { label: "✈️ ارجع لتيليجرام لمشاهدة الحجز وتجربة التذكير", onClick: () => openApp("tg") }
      ],
      "wa"
    );

    flashSync(`وصل حجز جديد #${id} إلى تليجرام إدارة الصالون!`);
    addMsg(
      tgBox,
      "bot",
      `🔔 حجز جديد وصل للتو عبر واتساب!\n` +
        `رقم الحجز: #${id}\n` +
        `الزبون: ${booking.customerName}\n` +
        `الخدمات: ${booking.serviceNames} (${booking.duration} د — ${booking.price} ₪)\n` +
        `الحلّاق: ${booking.barber}\n` +
        `الموعد: ${day.dayName} ${day.shortDate}، ${booking.startTime}–${booking.endTime}`,
      [
        { label: "🔔 إرسال تذكير 24 ساعة للزبون الآن", onClick: () => tgSend24hReminder(id) },
        { label: "📅 جدول مواعيد الأسبوع", onClick: () => tgWeekScheduleMenu() }
      ],
      "tg"
    );
  }

  function waShowMyBookings() {
    const mine = state.bookings.filter((b) => b.isSimUser && b.status === "مؤكّد");
    if (!mine.length) {
      addMsg(waBox, "bot", "ليس لديك مواعيد قادمة حالياً.", [{ label: "✂️ حجز باقة خدمات", onClick: () => waStartMultiServiceBooking(true) }], "wa");
      return;
    }
    const btns = mine.map((b) => ({ label: `❌ إلغاء حجز #${b.id} (${b.startTime})`, onClick: () => waExecuteCancel(b.id) }));
    addMsg(waBox, "bot", "مواعيدك القادمة:", btns, "wa");
  }

  function waExecuteCancel(id) {
    const b = state.bookings.find((x) => x.id === id && x.status === "مؤكّد");
    if (!b) return;
    b.status = "ملغى";
    addMsg(waBox, "bot", "✅ تم إلغاء موعدك وإعادة فتح الوقت في الجدول.", [], "wa");
    flashSync(`ألغى الزبون الحجز #${b.id}!`);
    addMsg(tgBox, "bot", `⚠️ إلغاء موعد من الزبون: حجز #${b.id} (${b.customerName})`, [], "tg");
  }

  function waShowServices() {
    const list = state.services.map((s) => `✂️ ${s.name}: ${s.price} ₪ (${s.duration} دقيقة)`).join("\n");
    addMsg(waBox, "bot", `قائمة خدمات ${state.salonName}:\n${list}`, [{ label: "✂️ احجز الآن", onClick: () => waStartMultiServiceBooking(true) }], "wa");
  }

  function waShowWorkingHours() {
    const rows = DAYS_AR.map((name, idx) => state.workingDays[idx] ? `${name}: ${state.workStart}–${state.workEnd}` : `${name}: مغلق`).join("\n");
    addMsg(waBox, "bot", `🕘 ساعات عمل ${state.salonName}:\n${rows}`, [], "wa");
  }

  function handleWaText(raw) {
    const text = raw.trim();
    addMsg(waBox, "user", text, [], "wa");
    if (!state.setupComplete) return waSendStartPrompt();

    if (!state.wa.registered) {
      if (text === "مرحبا" || text === "مرحبًا" || text.length < 2) {
        addMsg(waBox, "bot", "اكتب اسمك الكريم للبدء:", [{ label: "✍️ متابعة باسم: محمد الخطيب", onClick: () => handleWaText("محمد الخطيب") }], "wa");
        return;
      }
      state.wa.name = text;
      state.wa.registered = true;
      waShowMainMenu();
      return;
    }

    if (text.includes("حجز")) return waStartMultiServiceBooking(true);
    if (text.includes("مواعيدي")) return waShowMyBookings();
    if (text.includes("الخدمات")) return waShowServices();
    if (text.includes("ساعات")) return waShowWorkingHours();
    waShowMainMenu();
  }

  $("tgForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("tgInput");
    if (!inp.value.trim()) return;
    handleTgText(inp.value);
    inp.value = "";
  });

  $("waForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("waInput");
    if (!inp.value.trim()) return;
    handleWaText(inp.value);
    inp.value = "";
  });

  document.querySelectorAll("[data-tg-cmd]").forEach((b) => b.addEventListener("click", () => handleTgText(b.dataset.tgCmd)));
  document.querySelectorAll("[data-wa-msg]").forEach((b) => b.addEventListener("click", () => handleWaText(b.dataset.waMsg)));

  $("msgrBtnTg")?.addEventListener("click", () => openApp("tg"));
  $("msgrBtnWa")?.addEventListener("click", () => openApp("wa"));
  $("btnLaunchTg")?.addEventListener("click", () => openApp("tg"));
  $("btnLaunchWa")?.addEventListener("click", () => openApp("wa"));

  document.querySelectorAll("[data-msgr-open]").forEach((b) => b.addEventListener("click", () => openApp(b.getAttribute("data-msgr-open"))));
  document.querySelectorAll("[data-msgr-close]").forEach((b) => b.addEventListener("click", () => openApp(null)));

  $("btnResetSim")?.addEventListener("click", () => {
    state = createInitialState();
    tgBox.innerHTML = "";
    waBox.innerHTML = "";
    updateBadges();
    startSalonSetupWizard();
    waSendStartPrompt();
    openApp("tg");
  });

  updateBadges();
  startSalonSetupWizard();
  waSendStartPrompt();
  openApp("tg");
})();
