(() => {
  const QR = (() => {
    const VERSIONS = [
      null,
      { size: 21, dataCW: 19, eccCW: 7, align: null },
      { size: 25, dataCW: 34, eccCW: 10, align: 18 },
      { size: 29, dataCW: 55, eccCW: 15, align: 22 },
      { size: 33, dataCW: 80, eccCW: 20, align: 26 },
      { size: 37, dataCW: 108, eccCW: 26, align: 30 }
    ];

    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    (() => {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        GF_EXP[i] = x;
        GF_LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
      }
      for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
    })();

    const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

    function rsCompute(data, eccLen) {
      let poly = [1];
      for (let i = 0; i < eccLen; i++) {
        const next = new Array(poly.length + 1).fill(0);
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
        }
        poly = next;
      }
      const res = new Uint8Array(eccLen);
      for (let i = 0; i < data.length; i++) {
        const factor = data[i] ^ res[0];
        res.copyWithin(0, 1);
        res[eccLen - 1] = 0;
        for (let j = 0; j < eccLen; j++) res[j] ^= gfMul(poly[j + 1], factor);
      }
      return res;
    }

    function draw(canvas, text) {
      const bytes = new TextEncoder().encode(text);
      const spec = VERSIONS.slice(1).find((s) => bytes.length + 2 <= s.dataCW);
      if (!spec || !canvas) return;

      const bits = [];
      const push = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
      };
      push(0b0100, 4);
      push(bytes.length, 8);
      for (const b of bytes) push(b, 8);
      push(0, Math.min(4, spec.dataCW * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);

      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let byte = 0;
        for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
        cw.push(byte);
      }
      const pads = [0xec, 0x11];
      for (let p = 0; cw.length < spec.dataCW; p++) cw.push(pads[p % 2]);

      const full = cw.concat(Array.from(rsCompute(cw, spec.eccCW)));
      const allBits = [];
      for (const b of full) for (let i = 7; i >= 0; i--) allBits.push((b >>> i) & 1);

      const n = spec.size;
      const mod = Array.from({ length: n }, () => new Int8Array(n));
      const func = Array.from({ length: n }, () => new Uint8Array(n));
      const setF = (r, c, dark) => {
        if (r >= 0 && r < n && c >= 0 && c < n) {
          mod[r][c] = dark ? 1 : -1;
          func[r][c] = 1;
        }
      };

      const finder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const out = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const brd = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const inn = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            setF(r0 + dr, c0 + dc, out && (brd || inn));
          }
        }
      };
      finder(0, 0);
      finder(0, n - 7);
      finder(n - 7, 0);

      if (spec.align) {
        const a = spec.align;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) setF(a + dr, a + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }

      for (let i = 8; i < n - 8; i++) {
        setF(6, i, i % 2 === 0);
        setF(i, 6, i % 2 === 0);
      }

      for (let i = 0; i <= 8; i++) if (i !== 6) { setF(8, i, false); setF(i, 8, false); }
      for (let i = 0; i < 8; i++) setF(8, n - 1 - i, false);
      for (let i = 0; i < 7; i++) setF(n - 1 - i, 8, false);
      setF(n - 8, 8, true);

      let idx = 0, up = true;
      for (let rCol = n - 1; rCol >= 1; rCol -= 2) {
        if (rCol === 6) rCol = 5;
        for (let s = 0; s < n; s++) {
          const r = up ? n - 1 - s : s;
          for (let dx = 0; dx < 2; dx++) {
            const c = rCol - dx;
            if (!func[r][c]) {
              const bit = idx < allBits.length ? allBits[idx++] : 0;
              mod[r][c] = (((r + c) % 2 === 0) ? (bit ^ 1) : bit) ? 1 : -1;
            }
          }
        }
        up = !up;
      }

      const fmt = 0x77c4;
      const fb = (i) => ((fmt >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) setF(8, i, fb(14 - i));
      setF(8, 7, fb(8)); setF(8, 8, fb(7)); setF(7, 8, fb(6));
      for (let i = 0; i <= 5; i++) setF(5 - i, 8, fb(5 - i));
      for (let i = 0; i <= 7; i++) setF(8, n - 1 - i, fb(i));
      for (let i = 0; i <= 6; i++) setF(n - 7 + i, 8, fb(14 - i));

      const quiet = 3, total = n + quiet * 2;
      const ctx = canvas.getContext("2d");
      const size = canvas.width;
      const cell = size / total;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#0f172a";
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mod[r][c] === 1) {
            ctx.fillRect(Math.floor((c + quiet) * cell), Math.floor((r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
    }

    return { draw };
  })();

  function normalizeWaPhone(raw) {
    let d = String(raw || "").replace(/[^0-9]/g, "");
    if (!d) return "972500000000";
    if (d.startsWith("00")) d = d.slice(2);
    if (d.startsWith("0") && d.length === 10) d = "972" + d.slice(1);
    return d;
  }

  document.addEventListener("DOMContentLoaded", async () => {
    let selectedMode = "dedicated";
    const optDedicated = document.getElementById("optDedicated");
    const optPersonal = document.getElementById("optPersonal");
    const panelDedicated = document.getElementById("panelDedicated");
    const panelPersonal = document.getElementById("panelPersonal");
    const phoneFieldLabel = document.getElementById("phoneFieldLabel");
    const form = document.getElementById("quickSetupForm");
    const feedback = document.getElementById("formFeedback");

    const qrTitleInput = document.getElementById("qrSalonTitle");
    const qrPhoneInput = document.getElementById("qrBotPhone");
    const previewSalon = document.getElementById("previewSalonName");
    const previewLink = document.getElementById("previewWaLink");
    const qrCanvas = document.getElementById("qrCanvas");
    const qrStatus = document.getElementById("qrStatus");

    const migrationMsg = document.getElementById("migrationMsg");
    const btnCopyMigration = document.getElementById("btnCopyMigration");
    const btnShareMigration = document.getElementById("btnShareMigration");
    const migrationStatus = document.getElementById("migrationStatus");

    function selectOption(mode) {
      selectedMode = mode;
      const isDed = mode === "dedicated";
      optDedicated.classList.toggle("active", isDed);
      optDedicated.setAttribute("aria-pressed", String(isDed));
      optPersonal.classList.toggle("active", !isDed);
      optPersonal.setAttribute("aria-pressed", String(!isDed));

      panelDedicated.classList.toggle("hidden", !isDed);
      panelPersonal.classList.toggle("hidden", isDed);

      const inputEl = document.getElementById("barberPhone");
      phoneFieldLabel.childNodes[0].nodeValue = isDed
        ? "رقم هاتفك للتواصل (أو رقم eSIM الجديد)\n            "
        : "رقمك الشخصي الحالي المراد ربطه\n            ";
      if (inputEl) inputEl.placeholder = isDed ? "050-0000000" : "054-7737376";
    }

    optDedicated.addEventListener("click", () => selectOption("dedicated"));
    optPersonal.addEventListener("click", () => selectOption("personal"));

    function getBookingUrl() {
      const wa = normalizeWaPhone(qrPhoneInput.value || document.getElementById("barberPhone").value);
      return "https://wa.me/" + wa + "?text=" + encodeURIComponent("حجز موعد");
    }

    function updateDynamicAssets() {
      const salon = (qrTitleInput.value || document.getElementById("salonName").value || "صالون عمر").trim();
      const url = getBookingUrl();
      previewSalon.textContent = salon + " 💈";
      previewLink.textContent = url.replace("https://", "").split("?")[0];
      QR.draw(qrCanvas, url);

      const textForOldClients =
        "مرحباً 👋 لتسهيل حجز المواعيد في " + salon +
        " بدون انتظار، أصبح الحجز الآن تلقائياً عبر رقمنا الجديد على واتساب:\n" +
        url + "\nاحفظ الرقم واحجز موعدك خلال ثوانٍ 💈";
      if (migrationMsg) migrationMsg.value = textForOldClients;
      if (btnShareMigration) {
        btnShareMigration.href = "https://wa.me/?text=" + encodeURIComponent(textForOldClients);
      }
    }

    qrTitleInput.addEventListener("input", updateDynamicAssets);
    qrPhoneInput.addEventListener("input", updateDynamicAssets);
    document.getElementById("salonName").addEventListener("input", (e) => {
      if (e.target.value.trim()) {
        qrTitleInput.value = e.target.value.trim();
        updateDynamicAssets();
      }
    });
    document.getElementById("barberPhone").addEventListener("input", (e) => {
      if (e.target.value.trim()) {
        qrPhoneInput.value = e.target.value.trim();
        updateDynamicAssets();
      }
    });

    updateDynamicAssets();

    btnCopyMigration.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(migrationMsg.value);
        migrationStatus.textContent = "✅ تم نسخ رسالة الانتقال! الصقها في حالة الواتساب أو الرد التلقائي على رقمك القديم.";
      } catch {
        migrationStatus.textContent = "حدّد النص أعلاه وانسخه لإرساله لزبائنك.";
      }
    });

    document.getElementById("btnDownloadQr").addEventListener("click", () => {
      updateDynamicAssets();
      const salon = (qrTitleInput.value || "صالون عمر").trim();
      const poster = document.createElement("canvas");
      poster.width = 600;
      poster.height = 760;
      const ctx = poster.getContext("2d");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 600, 760);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 8;
      ctx.strokeRect(20, 20, 560, 720);

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(salon, 300, 105);

      ctx.fillStyle = "#059669";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText("احجز موعدك الآن عبر واتساب", 300, 155);

      ctx.drawImage(qrCanvas, 120, 195, 360, 360);

      ctx.fillStyle = "#334155";
      ctx.font = "22px sans-serif";
      ctx.fillText("امسح الكود بكاميرا الهاتف وابدأ الحجز فوراً", 300, 615);

      const a = document.createElement("a");
      a.download = "qr-" + salon.replace(/\s+/g, "-") + ".png";
      a.href = poster.toDataURL("image/png");
      a.click();
    });

    document.getElementById("btnCopyLink").addEventListener("click", async () => {
      const url = getBookingUrl();
      try {
        await navigator.clipboard.writeText(url);
        qrStatus.textContent = "✅ تم نسخ رابط الحجز: " + url;
      } catch {
        qrStatus.textContent = "الرابط المباشر: " + url;
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const salon = document.getElementById("salonName").value.trim();
      const barber = document.getElementById("barberName").value.trim();
      const phone = document.getElementById("barberPhone").value.trim();
      const services = document.getElementById("salonServices").value.trim();
      const code = new URLSearchParams(window.location.search).get("code") || "";

      const modeLabel = selectedMode === "dedicated"
        ? "رقم جديد مخصص للبوت (eSIM)"
        : "التفعيل على الرقم الشخصي الحالي (Coexistence)";

      const msg = [
        "مرحبًا، أريد تفعيل بوت حلّاق (تفعيل سريع بدون تعقيد):",
        "• الصالون: " + salon,
        "• الاسم: " + barber,
        "• الهاتف: " + phone,
        "• طريقة الربط: " + modeLabel,
        services ? "• الخدمات: " + services : "",
        code ? "• كود التفعيل: " + code : ""
      ].filter(Boolean).join("\n");

      let supportWa = "";
      try {
        const res = await fetch("/api/landing");
        if (res.ok) {
          const data = await res.json();
          supportWa = String(data.supportWa || data.support_wa || "").replace(/[^0-9]/g, "");
        }
      } catch {}

      if (supportWa) {
        feedback.textContent = "جاري تحويلك إلى واتساب لإتمام التفعيل خلال دقائق...";
        window.open("https://wa.me/" + supportWa + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
      } else {
        try { await navigator.clipboard.writeText(msg); } catch {}
        feedback.textContent = "✅ تم تجهيز طلبك ونسخه! أرسله الآن لفريق التفعيل:\n" + msg;
      }
    });

    // بوت المساعدة السريعة
    const toggle = document.getElementById("assistantToggle");
    const box = document.getElementById("assistantBox");
    const closeBtn = document.getElementById("assistantClose");
    const msgs = document.getElementById("assistantMessages");

    const ANSWERS = {
      "كيف أنقل زبائني لرقم الـ eSIM الجديد؟": "بعد تفعيل شريحة eSIM الجديدة، انسخ رسالة الإعلان الجاهزة في الصفحة وانشرها في حالة الواتساب (Status) على رقمك القديم، أو ضعها كردّ تلقائي على رقمك القديم، وعلّق ملصق الـ QR في الصالون.",
      "هل يرد البوت على أهلي إذا فعلت رقمي الشخصي؟": "لا! البوت مبرمج بقاعدة «الصمت الذكي»؛ يتجاهل الرسائل العادية من أهلك وأصدقائك ولا يتدخل إلا عند مسح كود QR الصالون أو كتابة كلمة حجز (حجز / موعد / أسعار). وإذا رددت أنت بيدك يتوقف البوت فوراً.",
      "كيف تصلني الحجوزات؟": "فور تأكيد الزبون لموعده في واتساب، يصلك إشعار مباشر على تليجرام مع جدول مواعيدك اليومي وزر لإلغاء أو إغلاق الأوقات.",
      "هل أحتاج بطاقة فيزا في Meta؟": "لا تحتاج أي بطاقة فيزا في Meta؛ استقبال حجوزات الزبائن مجاني، وتذكير الزبون قبل موعده يتم عبر زر إضافة الموعد لتقويم هاتفه."
    };

    function addBubble(who, text) {
      const div = document.createElement("div");
      div.className = "msg " + who;
      div.textContent = text;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
    }

    toggle.addEventListener("click", () => {
      const opening = box.classList.contains("hidden");
      box.classList.toggle("hidden", !opening);
      toggle.setAttribute("aria-expanded", String(opening));
      if (opening && msgs.children.length === 0) {
        addBubble("bot", "أهلاً بك 👋 اضغط على أي سؤال في الأسفل لمعرفة التفاصيل فوراً:");
      }
    });

    closeBtn.addEventListener("click", () => {
      box.classList.add("hidden");
      toggle.setAttribute("aria-expanded", "false");
    });

    document.querySelectorAll(".assistant-quick button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = btn.dataset.q || btn.textContent;
        addBubble("user", q);
        setTimeout(() => addBubble("bot", ANSWERS[q] || "نجهّز لك البوت بالكامل خلال دقائق!"), 180);
      });
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get("admin") === "1") {
      const adminPanel = document.getElementById("adminPanel");
      const adminInfo = document.getElementById("adminOrderInfo");
      adminPanel.classList.remove("hidden");
      const code = params.get("code");
      if (code) {
        try {
          const r = await fetch("/api/portal/state?code=" + encodeURIComponent(code));
          const data = await r.json();
          adminInfo.textContent = JSON.stringify(data, null, 2);
        } catch (err) {
          adminInfo.textContent = "تعذر جلب حالة الطلب: " + String(err);
        }
      } else {
        adminInfo.textContent = "أضف ?code=YOUR_CODE&admin=1 لعرض بيانات الطلب التقنية.";
      }
    }
  });
})();
