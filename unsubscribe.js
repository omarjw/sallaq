(() => {
  const form = document.getElementById("unsubForm");
  const identifier = document.getElementById("salonIdentifier");
  const notes = document.getElementById("unsubNotes");
  const confirmBox = document.getElementById("confirmDelete");
  const submitBtn = document.getElementById("submitCancel");
  const rescueBox = document.getElementById("rescueBox");
  const rescueTitle = document.getElementById("rescueTitle");
  const rescueText = document.getElementById("rescueText");
  const rescueLink = document.getElementById("rescueLink");
  const resultBox = document.getElementById("resultBox");
  const resultSummary = document.getElementById("resultSummary");
  const sendCancelTg = document.getElementById("sendCancelTg");

  // إنشاء حاوية بوت التشخيص التفاعلي داخل rescueBox
  const botArea = document.createElement("div");
  botArea.id = "autoRescueBot";
  botArea.style.marginTop = "12px";
  rescueBox.appendChild(botArea);

  const reasonLabels = {
    meta_issue: "مشكلة في استكمال الربط مع Meta / واتساب",
    tech_issue: "مشكلة تقنية في عمل البوت أو الإشعارات",
    price: "سعر الاشتراك مرتفع حالياً",
    not_needed: "لم أعد بحاجة للنظام حالياً",
    other: "سبب آخر"
  };

  const quickFlows = {
    meta_issue: [
      {
        q: "لم يصلني رمز SMS من Meta",
        a: "تأكّد أن الرقم غير مربوط بحساب واتساب عادي مفتوح حالياً، واختر «مكالمة صوتية» بدلاً من SMS داخل نافذة Meta. إذا كان الرقم جديداً (eSIM)، أعد تشغيل الشبكة ثم أعد المحاولة من <a href='/meta-step.html' style='color:#34d399;font-weight:700;'>صفحة الربط المباشر</a>."
      },
      {
        q: "لا أريد استخدام رقمي الشخصي",
        a: "لا تحتاج لهاتف ثانٍ؛ يمكنك تفعيل شريحة <strong>eSIM</strong> على نفس هاتفك خلال دقائق، وربطها بالبوت ليبقى رقمك الشخصي مفصولاً بالكامل."
      },
      {
        q: "أُغلقت نافذة Meta قبل الاكتمال",
        a: "اشتراكك ما زال محفوظاً. افتح <a href='/meta-step.html' style='color:#34d399;font-weight:700;'>صفحة ربط Meta</a> واضغط «ابدأ الربط المباشر» لاستكمال الخطوة دون دفع جديد."
      }
    ],
    tech_issue: [
      {
        q: "البوت لا يرد على زبائن واتساب",
        a: "افحص 3 أمور سريعة من بوت الإدارة على تليجرام: 1) أن ساعات العمل مفتوحة لليوم الحالي. 2) أن جدول الموظف مفعّل وليس في إجازة. 3) أنك أضفت خدمة واحدة على الأقل."
      },
      {
        q: "المواعيد تتأخر في تقويم أندرويد",
        a: "تجنّب تقويم Google البطيء؛ من بوت الإدارة ← «👥 الطاقم والربط» ← «📅 رابط التقويم»، انسخ <strong>رابط جدول الأسبوع الفوري</strong> وثبّته كأيقونة على الشاشة الرئيسية (تحديث فوري 0 ثانية)."
      },
      {
        q: "توقفت تذكيرات المواعيد التلقائية",
        a: "الحجوزات لا تتوقف أبداً، لكن التذكيرات تتوقف فقط عند استنفاد الـ 1,200 رسالة الشهرية. يمكنك <a href='/topup.html' style='color:#34d399;font-weight:700;'>شحن باقة رسائل إضافية من هنا</a> وتُرحّل تلقائياً دون انتهاء صلاحية."
      }
    ],
    price: [
      {
        q: "كيف أوفّر 341 ₪ سنوياً؟",
        a: "الباقة السنوية بـ <strong>799 ₪ כולל מע\"מ</strong> (تعادل <strong>66.5 ₪ شهرياً</strong> بدلاً من 95 ₪). يمكنك التبديل إليها مباشرة من <a href='/onboard.html?plan=yearly' style='color:#34d399;font-weight:700;'>صفحة الباقات</a>."
      }
    ]
  };

  function renderBotButtons(val) {
    botArea.innerHTML = "";
    const items = quickFlows[val];
    if (!items) return;

    const btnWrap = document.createElement("div");
    btnWrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;";

    const ansBox = document.createElement("div");
    ansBox.style.cssText = "display:none;padding:12px;border-radius:10px;background:rgba(15,23,42,0.75);border:1px solid rgba(52,211,153,0.35);font-size:0.9rem;line-height:1.65;";

    items.forEach((item) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "💡 " + item.q;
      b.style.cssText = "background:rgba(56,189,248,0.14);color:#e0f2fe;border:1px solid rgba(56,189,248,0.4);border-radius:8px;padding:7px 11px;cursor:pointer;font-family:inherit;font-size:0.86rem;";
      b.addEventListener("click", () => {
        ansBox.innerHTML = item.a;
        ansBox.style.display = "block";
      });
      btnWrap.appendChild(b);
    });

    botArea.appendChild(btnWrap);
    botArea.appendChild(ansBox);
  }

  function updateRescue(val) {
    if (rescueLink) rescueLink.style.display = "none"; // إخفاء زر التليجرام اليدوي لمنع الإزعاج
    if (val === "meta_issue") {
      rescueTitle.textContent = "🤖 مساعد الربط التلقائي مع Meta";
      rescueText.textContent = "اختر المشكلة التي واجهتك ليظهر لك الحل الفوري دون انتظار:";
      rescueBox.classList.remove("hidden");
      renderBotButtons(val);
    } else if (val === "tech_issue") {
      rescueTitle.textContent = "🤖 التشخيص التقني الفوري";
      rescueText.textContent = "اختر العطل الذي واجهته لحلّه خلال ثوانٍ قبل إلغاء الاشتراك:";
      rescueBox.classList.remove("hidden");
      renderBotButtons(val);
    } else if (val === "price") {
      rescueTitle.textContent = "هل تعلم أن الباقة السنوية توفّر 341 ₪؟";
      rescueText.textContent = "مع الباقة السنوية (799 ₪ כולל מע\"מ) تصبح التكلفة 66.5 ₪ شهرياً فقط بدلاً من 95 ₪.";
      rescueBox.classList.remove("hidden");
      renderBotButtons(val);
    } else {
      rescueBox.classList.add("hidden");
      botArea.innerHTML = "";
    }
  }

  form.querySelectorAll('input[name="reason"]').forEach((radio) => {
    radio.addEventListener("change", () => updateRescue(radio.value));
  });

  // تفعيل البوت تلقائياً للخيار المحدد افتراضياً عند فتح الصفحة
  const initial = form.querySelector('input[name="reason"]:checked');
  if (initial) updateRescue(initial.value);

  confirmBox.addEventListener("change", () => {
    submitBtn.disabled = !confirmBox.checked;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const selected = form.querySelector('input[name="reason"]:checked');
    if (!selected || !confirmBox.checked) return;

    const idVal = identifier.value.trim();
    if (!idVal || /^(\+?972|0)?5\d{8}$/.test(idVal.replace(/[\s-]/g, ''))) {
      alert("لحماية صالونك، يرجى إدخال كود التفعيل (HA-...) بدلاً من رقم الهاتف.");
      return;
    }
    const reasonKey = selected.value;
    const reasonText = reasonLabels[reasonKey] || reasonKey;
    const extra = notes.value.trim();

    submitBtn.disabled = true;
    const prevTxt = submitBtn.textContent;
    submitBtn.textContent = "جاري تسجيل الطلب تلقائياً...";

    try {
      const r = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: idVal, reason: reasonKey, notes: extra, vertical: "barber" })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "تعذّر تسجيل الطلب حالياً.");

      const summary =
        `✅ تم استلام طلب إلغاء الاشتراك تلقائياً (مرجع: #${data.ref})\n` +
        `• الصالون / الكود: ${idVal}\n` +
        `• السبب: ${reasonText}\n` +
        `• الحالة: قيد المعالجة التلقائية. إذا كنت ضمن أول 7 أيام يُعاد كامل المبلغ خلال 3–5 أيام عمل.\n` +
        `• لحماية صالونك من الإلغاء غير المصرح به، يمكنك أيضاً إيقاف البوت فوراً من داخل بوت الإدارة على تليجرام.`;

      resultSummary.textContent = summary;
      if (sendCancelTg) sendCancelTg.style.display = "none";
      form.classList.add("hidden");
      resultBox.classList.remove("hidden");
    } catch (err) {
      alert(err.message);
      submitBtn.disabled = false;
      submitBtn.textContent = prevTxt;
    }
  });
})();
