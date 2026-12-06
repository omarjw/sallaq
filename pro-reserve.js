(function(){
  const form = document.getElementById("proReserveForm");
  const box = document.getElementById("tgResultBox");
  const ta = document.getElementById("tgMessageText");
  const copyBtn = document.getElementById("copyMsgBtn");
  const tgBtn = document.getElementById("openTgBotBtn");
  const fb = document.getElementById("copyFeedback");
  let botUsername = "";

  fetch("/api/public").then(r => r.ok ? r.json() : null).then(d => {
    if (d && d.botUsername) botUsername = String(d.botUsername).replace(/^@/, "");
  }).catch(() => {});

  form.addEventListener("submit", function(e){
    e.preventDefault();
    const salon = document.getElementById("salonName").value.trim();
    const phone = document.getElementById("ownerPhone").value.trim();
    const staff = document.getElementById("staffCount").value;
    const need = document.getElementById("priorityNeed").value;

    const payload = { salon, phone, staff, need, discount: "25%", plan: "pro_team_189" };
    try { localStorage.setItem("hallaq_pro_prereg", JSON.stringify(payload)); } catch {}

    const msg = [
      "حجز مسبق — باقة الفريق (Pro / Team — خصم 25%)",
      "الصالون: " + salon,
      "الهاتف: " + phone,
      "عدد الطاقم: " + staff,
      "الأولوية: " + need
    ].join("\n");

    ta.value = msg;
    box.hidden = false;
    fb.textContent = "تم تجهيز رسالتك وحفظ مسودة الطلب محلياً. عند جاهزية البوت المستقبلي يمكنك إرسالها مباشرة.";

    if (botUsername) {
      const startParam = encodeURIComponent("pro_" + btoa(unescape(encodeURIComponent(salon))).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 36));
      tgBtn.href = "https://t.me/" + botUsername + "?start=" + startParam;
    } else {
      tgBtn.href = "https://t.me/";
    }
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  copyBtn.addEventListener("click", async function(){
    try {
      await navigator.clipboard.writeText(ta.value);
      fb.textContent = "✅ تم نسخ الرسالة بنجاح.";
    } catch {
      ta.select();
      document.execCommand("copy");
      fb.textContent = "✅ تم تحديد/نسخ الرسالة.";
    }
  });
})();
