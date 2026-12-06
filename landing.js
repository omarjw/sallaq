import {call,one,busy} from './shared.js';
const dialog=one('#resume-box'), form=one('#resume-form');
one('#resume').onclick=()=>{dialog.showModal();form.code.focus();};
one('.close').onclick=()=>dialog.close();
form.onsubmit=async e=>{
  e.preventDefault();const done=busy(form.querySelector('.primary'),'جاري التحقق…');
  try{await call('session',{code:form.code.value.trim()});location.assign('/onboard');}
  catch(err){one('.feedback',form).textContent=err.message;}finally{done();}
};
const pay = one('#pay');
let cfg = {};
try {
  cfg = await call('public');
  if (cfg.checkout) {
    pay.disabled = false;
    one('#card-details').hidden = false;
  } else {
    pay.textContent = 'الدفع عبر Gumroad غير متاح حالياً';
  }
} catch (error) {
  pay.textContent = 'تعذّر تحميل خيارات الدفع';
  one('#payment-help').textContent = error.message;
}
for(const [id,url,target,message] of [
  ['#demo',cfg.demo,'#demo-help','رقم البوت التجريبي لم يُضبط بعد.'],
  ['#manual',cfg.support,'#payment-help','رقم واتساب الدعم لم يُضبط بعد.']]) {
  const a=one(id);
  if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer';}
  else a.onclick=e=>{e.preventDefault();one(target).textContent=message;};
}
pay.onclick=async()=>{
  const checkout=window.open('about:blank','_blank');
  if(checkout) checkout.opener=null;
  const done=busy(pay,'جاري فتح Gumroad…');
  try {
    const {url}=await call('checkout',{});
    if(checkout && !checkout.closed){checkout.location.replace(url);location.assign('/onboard');}
    else location.assign(url);
  }catch(err){checkout?.close();one('#payment-help').textContent=err.message;}finally{done();}
};
// Offer the pending checkout to buyers returning before the payment notification arrives.
async function returned(){
  try {
    const receipt = await call('checkout-status',{});
    if (receipt.authenticated) location.replace('/onboard');
    else one('#pending-payment').hidden = !receipt.pending;
  } catch {}
}
window.addEventListener('pageshow',e=>{if(e.persisted) returned();});
returned();
