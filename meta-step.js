(async function(){
  const note = document.getElementById("metaStatusNote");
  try {
    const r = await fetch("/api/state", { credentials: "same-origin", cache: "no-store" });
    if (r.ok) {
      const st = await r.json();
      if (st && st.active) return;
    }
    const cr = await fetch("/api/checkout-status", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
    if (cr.ok) {
      const cs = await cr.json();
      if (cs && cs.authenticated) return;
    }
  } catch {}
  if (note) {
    note.innerHTML = '⚠️ لم يتم العثور على اشتراك نشط بعد. <a href="/onboard.html" style="font-weight:700;text-decoration:underline;">انتقل لإتمام الدفع أو إدخال كود التفعيل</a>.';
  }
})();
