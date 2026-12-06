(function() {
  // تمييز بطاقة Meta في الأعلى بشريط الهوية وتحديث نصها ليوضح الربط الفوري
  const cards = [...document.querySelectorAll("section, div")];
  const metaCard = cards.find(el =>
    el.textContent.includes("ربط الرقم مباشرة مع Meta") &&
    el.textContent.length < 320
  );
  if (metaCard) {
    metaCard.classList.add("hq-meta-banner");
    const desc = metaCard.querySelector("p");
    if (desc) {
      desc.textContent = "اربط رقم صالونك رسمياً عبر نافذة Meta خلال دقيقتين، وابدأ باستقبال الحجوزات وإدارتها من تليجرام فوراً.";
    }
  }
})();
