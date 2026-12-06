export async function call(path,body) {
  const options=body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
  let response;
  try {response=await fetch('/api/'+path,{...options,credentials:'same-origin',cache:'no-store'});}
  catch {throw Error('تعذّر الاتصال. تحقق من الإنترنت وأعد المحاولة.');}
  let data;try{data=await response.json();}catch{throw Error('الخادم غير متاح الآن. أعد المحاولة بعد قليل.');}
  if(!response.ok){const error=Error(data.error||'تعذّر إتمام الطلب.');error.status=response.status;throw error;}
  return data;
}
export const one=(selector,root=document)=>root.querySelector(selector);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function busy(button,label) {
  const original=button.textContent;button.disabled=true;button.textContent=label;
  return ()=>{button.disabled=false;button.textContent=original;};
}
