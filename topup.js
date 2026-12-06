(function(){
  const p500 = document.getElementById("pack500");
  const p1000 = document.getElementById("pack1000");
  const btn = document.getElementById("topupSubmitBtn");
  const fb = document.getElementById("topupFeedback");
  let selected = "1000";
  let supportBase = "";

  fetch("/api/public").then(r => r.ok ? r.json() : null).then(d => {
    if (d && d.support) supportBase = d.support.split("?")[0];
  }).catch(() => {});

  function pick(val) {
    selected = val;
    p500.classList.toggle("is-selected", val === "500");
    p1000.classList.toggle("is-selected", val === "1000");
    btn.textContent = val === "500"
      ? "طلب شحن 500 رسالة (35 ₪ כולל מע\"מ) ←"
      : "طلب شحن 1,000 رسالة (59 ₪ כולל מע\"מ) ←";
  }

  p500.addEventListener("click", () => pick("500"));
  p1000.addEventListener("click", () => pick("1000"));

  document.getElementById("topupForm").addEventListener("submit", function(e){
    e.preventDefault();
    const name = document.getElementById("salonName").value.trim();
    const phone = document.getElementById("salonPhone").value.trim();
    const packText = selected === "500"
      ? "500 رسالة إضافية (35 ₪ כולל מע\"מ)"
      : "1,000 رسالة إضافية (59 ₪ כולל מע\"מ)";
    const msg = [
      "طلب شحن رسائل إضافية — حلّاق",
      "الباقة: " + packText,
      "اسم الصالون: " + name,
      "رقم واتساب الصالون: " + phone
    ].join("\n");

    if (supportBase) {
      window.open(supportBase + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
      fb.textContent = "✅ تم فتح واتساب الدعم بطلب الشحن الجاهز لإتمام الدفع وتفعيل الرصيد فوراً.";
    } else {
      fb.textContent = "تعذّر تحميل رابط الدعم حالياً، يرجى المحاولة بعد ثوانٍ.";
    }
  });
})();
