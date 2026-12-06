(() => {
  const $ = id => document.getElementById(id);
  const incoming = new URL(location.href).searchParams.get('code');
  if (!$('metaApp')) {
    const link = $('metaConnectLink');
    if (link && incoming) link.href = '/meta-connect.html?code=' + encodeURIComponent(incoming);
    return;
  }
  if (incoming) {const clean=new URL(location.href);clean.searchParams.delete('code');history.replaceState(null,'',clean);}
  let settings, sdkReady=false, nonce='', running=null;
  const say = text => {$('feedback').textContent=text;};
  async function api(path,body) {
    const r=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    let data;try {data=await r.json();} catch {throw Error('لم يستجب الخادم بصيغة صحيحة. تأكد من نسخ ملفات API وإعادة تشغيل الحاوية.');}
    if(!r.ok) {const e=Error(data.error||'تعذّر إتمام الطلب.');e.status=r.status;throw e;}
    return data;
  }
  function buttonReady() {$('metaButton').disabled=!!running || !nonce || !sdkReady;}
  async function prepare() {
    nonce='';buttonReady();
    if(!settings?.ready) return;
    try {nonce=(await api('meta-connect',{action:'prepare'})).nonce;$('metaStatus').textContent='اضغط لفتح نافذة Meta الرسمية.';}
    catch(e) {$('metaStatus').textContent=e.message;}
    buttonReady();
  }
  function render(s) {
    for(const id of ['access','telegram','done']) $(id).hidden=true;
    $('meta').hidden=false;
    if(!s.active) {say('طلب التفعيل غير نشط.');return;}
    if(s.step===1 || s.step===2) {$('telegram').hidden=false;$('tgLink').hidden=s.linked;}
    if(s.step>=3) {$('meta').hidden=false;void prepare();}
    if(s.step===4) {
      $('done').hidden=false;$('booking').href=s.booking;
      $('metaButton').textContent='تجديد ربط الرقم نفسه';
      $('expiry').textContent=s.tokenExpires?'تنتهي صلاحية ربط Meta في '+new Date(s.tokenExpires*1000).toLocaleDateString('ar')+'؛ جدّد الربط قبل ذلك.':'';
    }
  }
  function handle(el, fn) {$(el).addEventListener(el.endsWith('Form')?'submit':'click',async e=>{
    e.preventDefault();const button=e.currentTarget.tagName==='FORM'?e.currentTarget.querySelector('button'):e.currentTarget;
    button.disabled=true;say('جارٍ التنفيذ…');
    try {await fn(e);say('');} catch(err) {say(err.message);} finally {button.disabled=false;}
  });}
  async function login(code) {await api('session',{code});render(await api('state'));}
  handle('accessForm',()=>login($('activationCode').value.trim()));
  
  handle('tgLink',async()=>{const d=await api('telegram-link',{});$('tgOpen').href=d.url;$('tgOpen').hidden=false;});
  handle('tgNext',async()=>render(await api('telegram-next',{})));
  function finishError(run,message) {
    if(running!==run) return;
    clearTimeout(run.timer);clearTimeout(run.timeout);running=null;nonce='';say(message);void prepare();
  }
  async function complete(run) {
    if(running!==run || run.sending || !run.code || !run.ids) return;
    run.sending=true;clearTimeout(run.timer);clearTimeout(run.timeout);say('جارٍ تسجيل الرقم وربطه بالصالون…');
    try {
      const result=await api('meta-connect',{nonce:run.nonce,code:run.code,event:'FINISH',waba:run.ids.waba_id,phoneId:run.ids.phone_number_id});
      if(running!==run) return;
      running=null;render(result);say('تم ربط الرقم مع Meta. اختبر الحجز من زر واتساب.');
    } catch(e) {finishError(run,e.message);}
  }
  window.addEventListener('message',e=>{
    let origin;try {origin=new URL(e.origin);} catch {return;}
    if(origin.protocol!=='https:' || !(origin.hostname==='facebook.com' || origin.hostname.endsWith('.facebook.com'))) return;
    let d;try {d=typeof e.data==='string'?JSON.parse(e.data):e.data;} catch {return;}
    const run=running;if(!run || !d || d.type!=='WA_EMBEDDED_SIGNUP') return;
    if(d.event==='FINISH') {run.ids=d.data;void complete(run);}
    else if(d.event==='CANCEL') finishError(run,'أُغلقت نافذة Meta قبل اكتمال الربط. يمكنك المحاولة مجدداً.');
    else if(d.event==='ERROR') finishError(run,'تعذّرت خطوة داخل Meta. راجع الرسالة في نافذتها ثم أعد المحاولة.');
    else if(String(d.event).startsWith('FINISH_')) finishError(run,'اختر مسار ربط رقم مستقل بـ Cloud API في هذه التجربة.');
  });
  $('metaButton').addEventListener('click',()=>{
    if(!sdkReady || !nonce || running) return;
    const run={nonce,code:null,ids:null,sending:false,timer:null,timeout:null};running=run;buttonReady();say('أكمل نافذة Meta واضغط Finish في نهايتها.');
    run.timeout=setTimeout(()=>finishError(run,'انتهت مهلة المحاولة. أغلق نافذة Meta القديمة ثم أعد الربط.'),25*60*1000);
    try {window.FB.login(response=>{
      if(running!==run) return;
      if(!response.authResponse?.code) {finishError(run,'لم يكتمل التفويض. افتح الربط من جديد واضغط Finish.');return;}
      run.code=response.authResponse.code;
      if(!run.ids) run.timer=setTimeout(()=>finishError(run,'لم تصل بيانات الرقم من Meta. أعد الربط واضغط Finish.'),5000);
      void complete(run);
    },{config_id:settings.configId,response_type:'code',override_default_response_type:true,extras:{setup:{}}});}
    catch {finishError(run,'تعذّر فتح نافذة Meta. اسمح بالنوافذ المنبثقة لهذا الموقع.');}
  });
  async function init() {
    settings=await api('meta-connect');
    $('configStatus').textContent=settings.ready?'إعدادات الربط موجودة. صلاحيات Meta ستُفحص أثناء الربط.':'الربط الحقيقي غير جاهز بعد. أكمل على الخادم:\n'+settings.missing.join('\n')+'\nيمكنك فتح هذه الصفحة محليًا لمعاينتها؛ Meta تتطلب HTTPS للربط.';
    if(settings.ready && location.protocol==='https:') {
      window.fbAsyncInit=()=>{window.FB.init({appId:settings.appId,version:settings.version,xfbml:false,autoLogAppEvents:false});sdkReady=true;buttonReady();};
      const script=document.createElement('script');script.src='https://connect.facebook.net/ar_AR/sdk.js';script.async=true;script.defer=true;script.crossOrigin='anonymous';
      script.onerror=()=>say('تعذر تحميل نافذة Meta. تحقق من الإنترنت أو مانع الإعلانات.');document.head.append(script);
    }
    if(incoming) await login(incoming);
    else {try {render(await api('state'));} catch(e) {if(e.status!==401) throw e;}}
  }
  init().catch(e=>say(e.message));
})();
