import makeQR from './qr.mjs';
export async function drawPoster(canvas,salon,link,phone) {
  await Promise.all([document.fonts.load('bold 60px Salon'),document.fonts.load('40px Salon')]);
  const w=2480,h=3508;canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d'), q=makeQR(0,'M');q.addData(link,'Byte');q.make();
  c.fillStyle='#f8f4e8';c.fillRect(0,0,w,h);c.fillStyle='#163d31';c.fillRect(0,0,w,480);
  c.strokeStyle='#a7ab90';c.lineWidth=5;c.strokeRect(68,68,w-136,h-136);
  c.direction='rtl';c.textAlign='center';c.fillStyle='#e0eda8';c.font='bold 128px Salon';c.fillText('حلّاق',w/2,305);
  c.fillStyle='#173d32';let size=162;c.font='bold '+size+'px Salon';
  while(c.measureText(salon).width>w-290 && size>35){size-=3;c.font='bold '+size+'px Salon';}
  c.fillText(salon,w/2,800,w-280);
  c.font='bold 91px Salon';c.fillText('احجز موعدك القادم',w/2,1070);c.font='72px Salon';c.fillText('عبر واتساب في ثوانٍ 💈',w/2,1230);
  const n=q.getModuleCount(),unit=Math.floor(1590/(n+8)),side=(n+8)*unit,x=Math.floor((w-side)/2),y=1420;
  c.fillStyle='white';c.fillRect(x,y,side,side);c.fillStyle='#102820';
  for(let r=0;r<n;r++)for(let col=0;col<n;col++)if(q.isDark(r,col))c.fillRect(x+(col+4)*unit,y+(r+4)*unit,unit,unit);
  c.direction='ltr';c.font='bold 87px Arial';c.fillText('+'+phone,w/2,3220);
}
// A4 at 300 dpi. Browsers normally tag a canvas PNG at 96 dpi.
async function printDensity(blob) {
  const bytes=new Uint8Array(await blob.arrayBuffer()), view=new DataView(bytes.buffer);
  const info=new Uint8Array(21), header=new DataView(info.buffer);
  header.setUint32(0,9);info.set([112,72,89,115],4);
  header.setUint32(8,11811);header.setUint32(12,11811);info[16]=1;
  let crc=0xffffffff;
  for(const value of info.subarray(4,17)){crc^=value;for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  header.setUint32(17,(crc^0xffffffff)>>>0);
  const parts=[bytes.slice(0,8)];
  for(let at=8;at<bytes.length;){
    const end=at+12+view.getUint32(at),type=String.fromCharCode(...bytes.slice(at+4,at+8));
    if(type!=='pHYs')parts.push(bytes.slice(at,end));if(type==='IHDR')parts.push(info);
    at=end;
  }
  return new Blob(parts,{type:'image/png'});
}
export async function savePoster(canvas) {
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('تعذّر تجهيز ملف الطباعة.');
  const href=URL.createObjectURL(await printDensity(blob)),a=document.createElement('a');
  a.href=href;a.download='hallaq-booking-A4.png';a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
}
