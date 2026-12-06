(function () {
  function findChatPanelByInput(inputHint, mustHaveText, mustNotHaveText) {
    var inputs = Array.prototype.slice.call(document.querySelectorAll("input, textarea"));
    var targetInput = inputs.find(function (inp) {
      var ph = (inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "");
      return ph.indexOf(inputHint) !== -1;
    });

    if (!targetInput) {
      var candidates = Array.prototype.slice.call(document.querySelectorAll("section, article, div"));
      for (var i = 0; i < candidates.length; i++) {
        var el = candidates[i];
        var txt = el.textContent || "";
        if (txt.indexOf(mustHaveText) !== -1 && txt.indexOf(mustNotHaveText) === -1 && el.querySelector("input")) {
          targetInput = el.querySelector("input");
          break;
        }
      }
    }
    if (!targetInput) return null;

    var cur = targetInput.parentElement;
    while (cur && cur.parentElement && cur.parentElement !== document.body) {
      var parentText = cur.parentElement.textContent || "";
      if (
        parentText.indexOf(mustNotHaveText) !== -1 ||
        parentText.indexOf("العودة للرئيسية") !== -1 ||
        parentText.indexOf("محاكاة حجز كامل") !== -1
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function initFullScreenHeads() {
    if (document.getElementById("msgrBtnTg")) return true;

    var tgCard = document.getElementById("tgPane");
    var waCard = document.getElementById("waPane");
    if (!tgCard || !waCard) return false;

    var splitParent = tgCard.parentElement;

    Array.prototype.forEach.call(splitParent.children, function (child) {
      if (child !== tgCard && child !== waCard && (child.textContent || "").indexOf("مزامنة فورية") !== -1) {
        child.style.display = "none";
      }
    });

    var guideWrap = document.createElement("section");
    guideWrap.className = "msgr-guide-wrap";
    guideWrap.innerHTML =
      '<div class="msgr-guide-card">' +
        '<h2>كيف تجرّب النظام في 3 خطوات بسيطة؟</h2>' +
        '<p class="msgr-guide-lead">' +
          'الشاشة التفاعلية أعلاه تربط بين <strong>تليجرام الحلاق</strong> و<strong>واتساب الزبون</strong> في نفس اللحظة. جرّب الدورة الكاملة من البداية:' +
        '</p>' +
        '<ol class="msgr-steps">' +
          '<li class="msgr-step">' +
            '<div class="msgr-step-title"><span class="msgr-step-num">1</span> جهّز صالونك من تليجرام (لوحة الحلاق)</div>' +
            '<p>اضغط على <strong>✂️ الخدمات والأسعار</strong> لإضافة خدمات صالونك، واضبط <strong>⏰ أوقات الدوام والإجازات</strong> من القائمة.</p>' +
          '</li>' +
          '<li class="msgr-step">' +
            '<div class="msgr-step-title"><span class="msgr-step-num">2</span> احجز موعداً كزبون من واتساب + أضفه لتقويمك</div>' +
            '<p>انتقل إلى شاشة واتساب، اختر الخدمة والموعد وأكّد الحجز. سيظهر لك فوراً زر <strong>«📅 أضف الموعد للتقويم»</strong> لحفظ الموعد في تقويم هاتفك بضغطة واحدة.</p>' +
          '</li>' +
          '<li class="msgr-step">' +
            '<div class="msgr-step-title"><span class="msgr-step-num">3</span> استلم الإشعار في تليجرام وتحكّم بالمواعيد</div>' +
            '<p>شاهد وصول الحجز فوراً إلى تليجرام الحلاق، وتصفّح <strong>📅 مواعيد الأسبوع</strong> أو جرّب <strong>❌ إلغاء المواعيد</strong> ليصل تنبيه الإلغاء للزبون تلقائياً.</p>' +
          '</li>' +
        '</ol>' +
      '</div>';

    splitParent.parentElement.insertBefore(guideWrap, splitParent);
    splitParent.style.display = "none";

    var ui = document.createElement("div");
    ui.innerHTML =
      '<div class="msgr-dock" aria-label="أيقونات التطبيقات العائمة">' +
        '<div class="msgr-head-item">' +
          '<span class="msgr-head-label">تليجرام (الحلاق)</span>' +
          '<button type="button" class="msgr-circle msgr-circle-tg" id="msgrBtnTg" aria-label="فتح تليجرام بكامل الشاشة">' +
            '<svg viewBox="0 0 24 24" width="27" height="27" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>' +
            '<span class="msgr-badge" id="msgrBadgeTg">1</span>' +
          '</button>' +
        '</div>' +
        '<div class="msgr-head-item">' +
          '<span class="msgr-head-label">واتساب (الزبون)</span>' +
          '<button type="button" class="msgr-circle msgr-circle-wa" id="msgrBtnWa" aria-label="فتح واتساب بكامل الشاشة">' +
            '<svg viewBox="0 0 24 24" width="27" height="27" fill="currentColor"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-3.825 3.113-6.937 6.937-6.937 1.856.001 3.598.723 4.907 2.034 1.31 1.311 2.031 3.054 2.03 4.908-.001 3.825-3.113 6.938-6.937 6.938z"/></svg>' +
            '<span class="msgr-badge msgr-hidden" id="msgrBadgeWa">0</span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="msgr-fullscreen msgr-hidden" id="msgrFsTg">' +
        '<div class="msgr-fs-bar">' +
          '<span class="msgr-fs-title">✈️ تليجرام المدير — وضع ملء الشاشة</span>' +
          '<div class="msgr-fs-actions">' +
            '<button type="button" class="msgr-switch-btn" data-msgr-open="wa">انتقل لواتساب 💬 <span id="msgrSwitchBadgeWa"></span></button>' +
            '<button type="button" class="msgr-close-btn" data-msgr-close>✕ تصغير</button>' +
          '</div>' +
        '</div>' +
        '<div class="msgr-fs-body" id="msgrSlotTg"></div>' +
      '</div>' +

      '<div class="msgr-fullscreen msgr-hidden" id="msgrFsWa">' +
        '<div class="msgr-fs-bar">' +
          '<span class="msgr-fs-title">💬 واتساب الزبائن — وضع ملء الشاشة</span>' +
          '<div class="msgr-fs-actions">' +
            '<button type="button" class="msgr-switch-btn" data-msgr-open="tg">ارجع لتليجرام ✈️ <span id="msgrSwitchBadgeTg"></span></button>' +
            '<button type="button" class="msgr-close-btn" data-msgr-close>✕ تصغير</button>' +
          '</div>' +
        '</div>' +
        '<div class="msgr-fs-body" id="msgrSlotWa"></div>' +
      '</div>';

    document.body.appendChild(ui);

    document.getElementById("msgrSlotTg").appendChild(tgCard);
    document.getElementById("msgrSlotWa").appendChild(waCard);

    var fsTg = document.getElementById("msgrFsTg");
    var fsWa = document.getElementById("msgrFsWa");
    var btnTg = document.getElementById("msgrBtnTg");
    var btnWa = document.getElementById("msgrBtnWa");
    var badgeTg = document.getElementById("msgrBadgeTg");
    var badgeWa = document.getElementById("msgrBadgeWa");
    var swBadgeTg = document.getElementById("msgrSwitchBadgeTg");
    var swBadgeWa = document.getElementById("msgrSwitchBadgeWa");

    var active = null;
    var unreadTg = 0;
    var unreadWa = 0;

    function renderBadges() {
      badgeTg.textContent = String(unreadTg);
      badgeTg.classList.toggle("msgr-hidden", unreadTg <= 0 || active === "tg");
      badgeWa.textContent = String(unreadWa);
      badgeWa.classList.toggle("msgr-hidden", unreadWa <= 0 || active === "wa");
      swBadgeTg.textContent = unreadTg > 0 ? "(" + unreadTg + ")" : "";
      swBadgeWa.textContent = unreadWa > 0 ? "(" + unreadWa + ")" : "";
    }

    function openApp(which) {
      active = which;
      requestAnimationFrame(function () {
        var log = document.getElementById(which === "tg" ? "tgMessages" : "waMessages");
        log.scrollTop = log.scrollHeight;
      });
      fsTg.classList.toggle("msgr-hidden", which !== "tg");
      fsWa.classList.toggle("msgr-hidden", which !== "wa");
      document.body.style.overflow = "hidden";
      if (which === "tg") unreadTg = 0;
      if (which === "wa") unreadWa = 0;
      renderBadges();
    }

    function closeApps() {
      active = null;
      fsTg.classList.add("msgr-hidden");
      fsWa.classList.add("msgr-hidden");
      document.body.style.overflow = "";
      renderBadges();
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeApps();
    });

    btnTg.addEventListener("click", function () { openApp("tg"); });
    btnWa.addEventListener("click", function () { openApp("wa"); });

    Array.prototype.forEach.call(document.querySelectorAll("[data-msgr-open]"), function (b) {
      b.addEventListener("click", function () { openApp(b.getAttribute("data-msgr-open")); });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-msgr-close]"), function (b) {
      b.addEventListener("click", closeApps);
    });

    new MutationObserver(function (records) {
      var added = records.reduce(function (count, r) {
        return count + Array.from(r.addedNodes).filter(function (n) {
          return n.nodeType === 1 && n.matches(".msg-wrap.bot");
        }).length;
      }, 0);
      if (added && active !== "tg") {
        unreadTg += added;
        renderBadges();
        btnTg.classList.remove("msgr-bounce");
        void btnTg.offsetWidth;
        btnTg.classList.add("msgr-bounce");
      }
    }).observe(document.getElementById("tgMessages"), { childList: true });

    new MutationObserver(function (records) {
      var added = records.reduce(function (count, r) {
        return count + Array.from(r.addedNodes).filter(function (n) {
          return n.nodeType === 1 && n.matches(".msg-wrap.bot");
        }).length;
      }, 0);
      if (added && active !== "wa") {
        unreadWa += added;
        renderBadges();
        btnWa.classList.remove("msgr-bounce");
        void btnWa.offsetWidth;
        btnWa.classList.add("msgr-bounce");
      }
    }).observe(document.getElementById("waMessages"), { childList: true });

    renderBadges();
    return true;
  }

  if (!initFullScreenHeads()) {
    var obs = new MutationObserver(function () {
      if (initFullScreenHeads()) obs.disconnect();
    });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    else document.addEventListener("DOMContentLoaded", initFullScreenHeads);
  }
})();
