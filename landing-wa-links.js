(function(){
  fetch('/api/public').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    if (!d || !d.support) return;
    var base = d.support.split('?')[0];
    var pro = document.getElementById('hqProPreRegBtn');
    if (pro) {
      pro.href = base + '?text=' + encodeURIComponent('مرحباً، أرغب بالتسجيل المسبق المجاني لباقة الفريق (Pro / Team) في حلّاق لحجز خصم الإطلاق للشهر الأول.');
      pro.target = '_blank'; pro.rel = 'noopener';
    }
    var topup = document.getElementById('hqQuotaTopUpBtn');
    if (topup) {
      topup.href = "/topup.html";
    }
  }).catch(function(){});
})();
