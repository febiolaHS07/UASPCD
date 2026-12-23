/* Pemampatan: encode/decode RLE dan Huffman yang benar-benar reversibel,
   serta simulasi DCT + kuantisasi grayscale 8×8. */
(function(root){
'use strict';
const P=typeof module!=='undefined'&&module.exports?require('./algorithms'):root.PCD;
const bytes=img=>img.width*img.height*3;
function sourceRGB(img){const out=new Uint8Array(bytes(img));for(let i=0,j=0;i<img.data.length;i+=4){out[j++]=img.data[i];out[j++]=img.data[i+1];out[j++]=img.data[i+2];}return out;}
function imageRGB(data,w,h){if(data.length!==w*h*3)throw Error('Panjang data RGB tidak valid.');const out=P.make(w,h);for(let i=0,j=0;i<data.length;i+=3,j+=4){out.data[j]=data[i];out.data[j+1]=data[i+1];out.data[j+2]=data[i+2];out.data[j+3]=255;}return out;}
function header(buf,magic,w,h){for(let i=0;i<4;i++)buf[i]=magic.charCodeAt(i);const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);dv.setUint32(4,w);dv.setUint32(8,h);return dv;}
function readHeader(buf,magic){if(buf.length<12||String.fromCharCode(...buf.subarray(0,4))!==magic)throw Error('Format file tidak valid.');const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),w=dv.getUint32(4),h=dv.getUint32(8);if(!w||!h||w>1000||h>1000)throw Error('Dimensi file tidak valid (maksimal 1000 px per sisi).');return {dv,w,h};}
function rleEncode(img){
 const rgb=sourceRGB(img),n=img.width*img.height;
 // Alokasi maksimum 5 byte/piksel; potong sesuai jumlah run untuk menghindari array objek besar.
 const out=new Uint8Array(12+5*n),dv=header(out,'RCR1',img.width,img.height),example=[];let offset=12,runs=0;
 for(let i=0;i<n;){let j=i+1;while(j<n&&j-i<65535&&rgb[3*i]===rgb[3*j]&&rgb[3*i+1]===rgb[3*j+1]&&rgb[3*i+2]===rgb[3*j+2])j++;
  const count=j-i,r=rgb[3*i],g=rgb[3*i+1],b=rgb[3*i+2];dv.setUint16(offset,count);out[offset+2]=r;out[offset+3]=g;out[offset+4]=b;
  if(runs<5)example.push([count,r,g,b]);offset+=5;runs++;i=j;
 }
 return {bytes:out.slice(0,offset),runs,example};
}
function rleDecode(buf){
 const {dv,w,h}=readHeader(buf,'RCR1');if((buf.length-12)%5)throw Error('Data RLE terpotong.');
 const out=new Uint8Array(w*h*3);let p=0;
 for(let i=12;i<buf.length;i+=5){const count=dv.getUint16(i);if(count===0||p+3*count>out.length)throw Error('Run RLE tidak valid.');for(let j=0;j<count;j++){out[p++]=buf[i+2];out[p++]=buf[i+3];out[p++]=buf[i+4];}}
 if(p!==out.length)throw Error('Jumlah piksel RLE tidak sesuai.');return imageRGB(out,w,h);
}
function treeFromFreq(freq){
 const nodes=[];for(let i=0;i<256;i++)if(freq[i])nodes.push({symbol:i,n:freq[i],min:i});
 if(!nodes.length)throw Error('Tabel frekuensi kosong.');
 while(nodes.length>1){nodes.sort((a,b)=>a.n-b.n||a.min-b.min);const a=nodes.shift(),b=nodes.shift();nodes.push({left:a,right:b,n:a.n+b.n,min:Math.min(a.min,b.min)});}return nodes[0];
}
function huffmanEncode(img){
 const rgb=sourceRGB(img),freq=new Uint32Array(256);for(const v of rgb)freq[v]++;
 const root=treeFromFreq(freq),codes=new Array(256);function walk(node,s){if(node.symbol!==undefined){codes[node.symbol]=s||'0';return;}walk(node.left,s+'0');walk(node.right,s+'1');}walk(root,'');
 let bitCount=0,count=0;for(let i=0;i<256;i++)if(freq[i]){count++;bitCount+=freq[i]*codes[i].length;}
 const offset=18+count*5,out=new Uint8Array(offset+Math.ceil(bitCount/8)),dv=header(out,'RCH1',img.width,img.height);dv.setUint16(12,count);dv.setUint32(14,bitCount);
 let p=18;for(let i=0;i<256;i++)if(freq[i]){out[p]=i;dv.setUint32(p+1,freq[i]);p+=5;}
 let bit=0;for(const v of rgb){const code=codes[v];for(let j=0;j<code.length;j++,bit++)if(code[j]==='1')out[offset+(bit>>>3)]|=1<<(7-(bit&7));}
 const popular=Array.from(freq,(n,symbol)=>({symbol,n,code:codes[symbol]})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,5);
 return {bytes:out,bitCount,unique:count,example:popular};
}
function huffmanDecode(buf){
 const {dv,w,h}=readHeader(buf,'RCH1');if(buf.length<18)throw Error('Header Huffman tidak lengkap.');
 const count=dv.getUint16(12),bits=dv.getUint32(14),start=18+count*5,n=w*h*3;
 if(count<1||count>256||start+Math.ceil(bits/8)!==buf.length)throw Error('Panjang stream Huffman tidak valid.');
 const freq=new Uint32Array(256);let total=0;
 for(let p=18;p<start;p+=5){const symbol=buf[p],f=dv.getUint32(p+1);if(!f||freq[symbol])throw Error('Tabel frekuensi tidak valid.');freq[symbol]=f;total+=f;}
 if(total!==n)throw Error('Jumlah simbol Huffman tidak sesuai.');
 const tree=treeFromFreq(freq),rgb=new Uint8Array(n);let cursor=0,node=tree;
 if(tree.symbol!==undefined){if(bits!==n)throw Error('Panjang kode tunggal salah.');for(let i=start;i<buf.length;i++)if(buf[i]!==0)throw Error('Kode tunggal tidak valid.');rgb.fill(tree.symbol);return imageRGB(rgb,w,h);}
 for(let bit=0;bit<bits;bit++){node=((buf[start+(bit>>>3)]>>(7-(bit&7)))&1)?node.right:node.left;if(!node)throw Error('Kode Huffman tidak valid.');if(node.symbol!==undefined){if(cursor>=n)throw Error('Terlalu banyak data Huffman.');rgb[cursor++]=node.symbol;node=tree;}}
 if(cursor!==n||node!==tree)throw Error('Data Huffman terpotong.');return imageRGB(rgb,w,h);
}
function qualityMetrics(a,b){
 if(a.width!==b.width||a.height!==b.height)throw Error('Dimensi citra berbeda.');
 let err=0,changed=0;for(let i=0;i<a.data.length;i+=4){let diff=false;for(let c=0;c<3;c++){const d=a.data[i+c]-b.data[i+c];err+=d*d;diff=diff||d!==0;}if(diff)changed++;}
 const mse=err/bytes(a);return {mse,psnr:mse===0?Infinity:10*Math.log10(255*255/mse),changed:100*changed/(a.width*a.height),exact:mse===0};
}
// Matriks kuantisasi luminansi JPEG standar; DCT separable dengan basis ortonormal.
const Q=[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99];
const basis=Array.from({length:8},(_,u)=>Array.from({length:8},(_,x)=>(u===0?Math.sqrt(1/8):.5)*Math.cos((2*x+1)*u*Math.PI/16)));
function dctQuantize(img,quality=50,blockX=0,blockY=0){
 const gray=P.grayscale(img),w=gray.width,h=gray.height,out=P.make(w,h),factor=quality<50?5000/quality:200-2*quality;
 const quant=Q.map(v=>Math.max(1,Math.min(255,Math.floor((v*factor+50)/100))));
 let zero=0,total=0,example=null;
 blockX=Math.min(Math.floor((w-1)/8),Math.max(0,blockX));blockY=Math.min(Math.floor((h-1)/8),Math.max(0,blockY));
 const spatial=new Float64Array(64),temp=new Float64Array(64),coef=new Float64Array(64),dequant=new Float64Array(64),q=new Int16Array(64);
 for(let by=0;by<h;by+=8)for(let bx=0;bx<w;bx+=8){
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)spatial[y*8+x]=gray.data[(Math.min(h-1,by+y)*w+Math.min(w-1,bx+x))*4]-128;
  for(let y=0;y<8;y++)for(let u=0;u<8;u++){let sum=0;for(let x=0;x<8;x++)sum+=spatial[y*8+x]*basis[u][x];temp[y*8+u]=sum;}
  for(let v=0;v<8;v++)for(let u=0;u<8;u++){let sum=0;for(let y=0;y<8;y++)sum+=temp[y*8+u]*basis[v][y];const i=v*8+u;coef[i]=sum;q[i]=Math.round(sum/quant[i]);dequant[i]=q[i]*quant[i];zero+=q[i]===0?1:0;total++;}
  if(bx===blockX*8&&by===blockY*8)example={coefficients:Array.from(coef,n=>Math.round(n)),quantized:Array.from(q),quant,blockX,blockY};
  for(let y=0;y<8;y++)for(let u=0;u<8;u++){let sum=0;for(let v=0;v<8;v++)sum+=dequant[v*8+u]*basis[v][y];temp[y*8+u]=sum;}
  for(let y=0;y<8&&by+y<h;y++)for(let x=0;x<8&&bx+x<w;x++){let sum=0;for(let u=0;u<8;u++)sum+=temp[y*8+u]*basis[u][x];const v=Math.max(0,Math.min(255,Math.round(sum+128))),i=((by+y)*w+bx+x)*4;out.data[i]=out.data[i+1]=out.data[i+2]=v;out.data[i+3]=255;}
 }
 return {source:gray,image:out,zeroPercent:100*zero/total,example,quality:qualityMetrics(gray,out)};
}
const api={bytes,sourceRGB,imageRGB,rleEncode,rleDecode,huffmanEncode,huffmanDecode,qualityMetrics,dctQuantize};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Compression=api;
})(typeof globalThis!=='undefined'?globalThis:this);
