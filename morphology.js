/* Morfologi biner: Square SE, pusat di tengah, background di luar citra = 0.
   Dipisahkan dari antarmuka agar algoritma mudah dipahami dan diuji. */
(function(root){
'use strict';
const P=typeof module!=='undefined'&&module.exports?require('./algorithms'):root.PCD;
function binaryMask(img,threshold=128,foreground='light'){
  const mask=new Uint8Array(img.width*img.height);
  for(let i=0,j=0;i<img.data.length;i+=4,j++){
    const y=P.luma(img.data[i],img.data[i+1],img.data[i+2]);
    mask[j]=foreground==='dark'?(y<threshold?1:0):(y>=threshold?1:0);
  }return mask;
}
function maskToImage(mask,w,h){
  const out=P.make(w,h);
  for(let p=0;p<mask.length;p++){const i=p*4,v=mask[p]*255;out.data[i]=out.data[i+1]=out.data[i+2]=v;out.data[i+3]=255;}
  return out;
}
// Jumlah nilai 1 di jendela persegi dihitung dengan integral image: O(W×H).
function squareFilter(src,w,h,size,operation){
  if(![3,5,7].includes(size))throw Error('Ukuran SE harus 3, 5, atau 7.');
  if(!['erosion','dilation'].includes(operation))throw Error('Operasi dasar tidak dikenal.');
  const stride=w+1,sat=new Uint32Array(stride*(h+1)),out=new Uint8Array(w*h),r=(size-1)/2;
  for(let y=1;y<=h;y++){let sum=0;for(let x=1;x<=w;x++){sum+=src[(y-1)*w+x-1];sat[y*stride+x]=sat[(y-1)*stride+x]+sum;}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const x0=Math.max(0,x-r),y0=Math.max(0,y-r),x1=Math.min(w,x+r+1),y1=Math.min(h,y+r+1);
    const count=sat[y1*stride+x1]-sat[y0*stride+x1]-sat[y1*stride+x0]+sat[y0*stride+x0];
    // Erosion: semua elemen SE harus 1. Dilation: sedikitnya satu harus 1.
    out[y*w+x]=operation==='erosion'?(count===size*size?1:0):(count>0?1:0);
  }return out;
}
function erosion(mask,w,h,size){return squareFilter(mask,w,h,size,'erosion');}
function dilation(mask,w,h,size){return squareFilter(mask,w,h,size,'dilation');}
function pad(mask,w,h,r){
  const pw=w+2*r,ph=h+2*r,out=new Uint8Array(pw*ph);
  for(let y=0;y<h;y++)out.set(mask.subarray(y*w,(y+1)*w),(y+r)*pw+r);
  return {mask:out,w:pw,h:ph};
}
function crop(mask,w,h,r,pw){
  const out=new Uint8Array(w*h);
  for(let y=0;y<h;y++)out.set(mask.subarray((y+r)*pw+r,(y+r)*pw+r+w),y*w);
  return out;
}
function compare(before,after){
  let source=0,foreground=0,added=0,removed=0;
  for(let i=0;i<before.length;i++){
    source+=before[i];foreground+=after[i];
    if(before[i]!==after[i]){if(after[i])added++;else removed++;}
  }
  return {source,foreground,added,removed,changed:added+removed,percent:100*foreground/before.length,delta:foreground-source};
}
function apply(img,size=3,threshold=128,foreground='light'){
  size=Number(size);if(![3,5,7].includes(size))throw Error('Ukuran SE tidak valid.');
  const w=img.width,h=img.height,src=binaryMask(img,threshold,foreground),r=(size-1)/2;
  // Padding dipertahankan sampai operasi kombinasi selesai:
  // closing tidak kehilangan objek yang bersentuhan dengan tepi akibat crop terlalu awal.
  const p=pad(src,w,h,r);
  const er=erosion(p.mask,p.w,p.h,size),di=dilation(p.mask,p.w,p.h,size);
  const op=dilation(er,p.w,p.h,size),cl=erosion(di,p.w,p.h,size);
  const masks={erosion:crop(er,w,h,r,p.w),dilation:crop(di,w,h,r,p.w),opening:crop(op,w,h,r,p.w),closing:crop(cl,w,h,r,p.w)};
  const results={};for(const [key,mask] of Object.entries(masks))results[key]={image:maskToImage(mask,w,h),...compare(src,mask)};
  return {binary:maskToImage(src,w,h),source:src.reduce((a,b)=>a+b,0),total:w*h,size,results};
}
const api={binaryMask,maskToImage,squareFilter,erosion,dilation,apply,compare};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Morphology=api;
})(typeof globalThis!=='undefined'?globalThis:this);
