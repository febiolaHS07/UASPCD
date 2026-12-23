/* Antarmuka: membaca citra, menampilkan parameter dan memanggil algoritma. */
'use strict';
const A=PCD, C=Compression, M=Morphology, $=id=>document.getElementById(id);
const range=(key,label,min,max,step,value)=>({key,label,min,max,step,value});
const select=(key,label,options,value)=>({key,label,options,value});
const categories=[
 {id:'morphology',icon:'▦',name:'Morfologi citra',desc:'Amati perubahan bentuk objek biner melalui erosion, dilation, opening, dan closing.',methods:[['morphCompare','Bandingkan semua operasi'],['erosion','Erosion'],['dilation','Dilation'],['opening','Opening'],['closing','Closing']]},
 {id:'color',icon:'◉',name:'Konversi warna',desc:'Ubah representasi warna RGB menjadi grayscale, biner, HSV, atau YCbCr.',methods:[['gray','RGB → Grayscale'],['binary','RGB → Biner'],['hsv','RGB → HSV'],['ycbcr','RGB → YCbCr']]},
 {id:'arithmetic',icon:'±',name:'Operasi aritmetika',desc:'Lakukan operasi matematis piksel dengan dua citra A dan B.',methods:[['add','Penjumlahan'],['subtract','Pengurangan'],['multiply','Perkalian'],['divide','Pembagian']]},
 {id:'logic',icon:'⊕',name:'Operasi logika',desc:'Terapkan operasi bitwise pada nilai 8-bit masing-masing kanal RGB.',methods:[['and','AND'],['or','OR'],['not','NOT'],['xor','XOR']]},
 {id:'intensity',icon:'☼',name:'Operasi intensitas',desc:'Ubah kecerahan, kontras, atau invert nilai intensitas citra.',methods:[['brightness','Brightness'],['contrast','Contrast'],['negative','Image Negative']]},
 {id:'threshold',icon:'◐',name:'Operasi ambang',desc:'Pisahkan area terang dan gelap menggunakan ambang global atau lokal.',methods:[['global','Global Thresholding'],['adaptive','Adaptive Thresholding']]},
 {id:'hist',icon:'▥',name:'Histogram citra',desc:'Analisis distribusi intensitas dan bandingkan sebelum serta sesudah pengolahan.',methods:[['grayhist','Histogram Grayscale'],['rgbhist','Histogram RGB'],['normhist','Histogram Normalisasi'],['matching','Histogram Matching'],['stretch','Histogram Stretching']]},
 {id:'geometry',icon:'⌑',name:'Transformasi geometri',desc:'Ubah koordinat posisi piksel tanpa mengubah nilai warna sumbernya.',methods:[['translate','Translasi'],['rotate','Rotasi'],['scale','Scaling'],['flip','Flipping']]},
 {id:'compression',icon:'⇲',name:'Pemampatan citra',desc:'Uji JPEG lossy, DCT dan kuantisasi, serta RLE dan Huffman lossless.',methods:[['compressCompare','JPEG vs RLE vs Huffman'],['jpeg','JPEG · Lossy'],['dct','DCT + Kuantisasi'],['rle','RLE · Lossless'],['huffman','Huffman · Lossless']]}
];
const specs={
 gray:{summary:'Mengubah tiga kanal RGB menjadi satu intensitas luminansi.',formulas:[['Luminansi','Y = 0.299R + 0.587G + 0.114B']],note:'Masing-masing piksel hasil mempunyai R = G = B = Y.'},
 binary:{params:[range('t','Nilai ambang',0,255,1,128)],summary:'Konversi RGB ke grayscale, kemudian menjadi dua nilai.',formulas:[['Thresholding','G ≥ T → 255\nG < T → 0']],note:'Putih untuk intensitas minimal T; hitam untuk intensitas di bawah T.'},
 hsv:{params:[select('channel','Kanal ditampilkan',[['0','H · Hue'],['1','S · Saturation'],['2','V · Value']],'0')],summary:'Warna direpresentasikan oleh corak, kejenuhan, dan terang maksimum.',formulas:[['HSV','V = max(R′,G′,B′)\nS = Δ / V (jika V > 0)\nH dihitung dari kanal maksimum']],note:'R′, G′, B′ berada pada 0–1; H pada 0–360°. Kanal yang dipilih dipetakan ke grayscale 0–255 agar mudah dilihat. Jika Δ = 0, H = 0.'},
 ycbcr:{params:[select('channel','Kanal ditampilkan',[['0','Y · Luminansi'],['1','Cb · Chroma biru'],['2','Cr · Chroma merah']],'0')],summary:'Memisahkan luminansi dari komponen perbedaan warna.',formulas:[['Transformasi BT.601 (full range)','Y = .299R + .587G + .114B\nCb = 128 − .168736R − .331264G + .5B\nCr = 128 + .5R − .418688G − .081312B']],note:'Kanal yang dipilih divisualisasikan sebagai grayscale 8-bit; Cb/Cr netral bernilai sekitar 128.'},
 add:{ref:true,summary:'Menjumlahkan nilai piksel A dan B per kanal.',formulas:[['Rumus','C = clamp(A + B, 0, 255)']],note:'Citra B disesuaikan dengan ukuran A. Nilai lebih dari 255 dijadikan 255.'},
 subtract:{ref:true,summary:'Mengurangi nilai piksel B dari citra A.',formulas:[['Rumus','C = clamp(A − B, 0, 255)']],note:'Citra B disesuaikan dengan ukuran A. Nilai negatif menjadi 0.'},
 multiply:{ref:true,summary:'Perkalian intensitas dengan normalisasi untuk 8-bit.',formulas:[['Rumus','C = A × B / 255']],note:'Normalisasi menghindari saturasi hasil perkalian. B disesuaikan dengan ukuran A.'},
 divide:{ref:true,summary:'Pembagian nilai piksel A dengan B secara ternormalisasi.',formulas:[['Rumus','C = clamp(255 × A / B, 0, 255)\nJika B = 0, C = 0']],note:'Nilai hasil dipotong ke rentang 8-bit. B disesuaikan dengan ukuran A.'},
 and:{ref:true,summary:'Bit hasil 1 jika kedua bit masukan 1.',formulas:[['Bitwise','11001010 AND 10110100\n= 10000000']],note:'Operasi dilakukan per bit setiap kanal RGB. B disesuaikan dengan ukuran A.'},
 or:{ref:true,summary:'Bit hasil 1 jika minimal satu bit masukan 1.',formulas:[['Bitwise','11001010 OR 10110100\n= 11111110']],note:'Operasi dilakukan per bit setiap kanal RGB. B disesuaikan dengan ukuran A.'},
 not:{summary:'Setiap bit masukan dibalik.',formulas:[['Bitwise','NOT 11001010 = 00110101\nC = 255 − A']],note:'NOT citra 8-bit menghasilkan nilai sama dengan image negative per kanal.'},
 xor:{ref:true,summary:'Bit hasil 1 jika kedua bit masukan berbeda.',formulas:[['Bitwise','11001010 XOR 10110100\n= 01111110']],note:'Operasi dilakukan per bit setiap kanal RGB. B disesuaikan dengan ukuran A.'},
 brightness:{params:[range('value','Perubahan terang',-255,255,1,45)],summary:'Menambah atau mengurangi konstanta pada nilai RGB.',formulas:[['Rumus','C = clamp(A + β, 0, 255)']],note:'β positif mencerahkan, β negatif menggelapkan.'},
 contrast:{params:[range('value','Faktor kontras',0,3,.1,1.5)],summary:'Memperbesar atau memperkecil jarak intensitas dari titik tengah.',formulas:[['Rumus','C = clamp((A − 128) × α + 128, 0, 255)']],note:'α = 1 mempertahankan warna; α > 1 meningkatkan kontras.'},
 negative:{summary:'Mengubah nilai intensitas menjadi komplemennya.',formulas:[['Rumus','C = 255 − A']],note:'Piksel hitam menjadi putih, dan sebaliknya.'},
 global:{params:[range('t','Nilai ambang',0,255,1,128)],summary:'Menggunakan satu nilai ambang untuk semua piksel.',formulas:[['Rumus','G ≥ T → 255\nG < T → 0']],note:'Cocok untuk pencahayaan relatif seragam. Menggunakan grayscale.'},
 adaptive:{params:[range('window','Ukuran jendela',3,51,2,15),range('c','Konstanta C',-30,30,1,5)],summary:'Menggunakan rata-rata lokal di sekitar setiap piksel.',formulas:[['Rumus','T(x,y) = mean lokal − C\nG(x,y) ≥ T → 255; lainnya 0']],note:'Jendela di tepi dipotong sesuai batas citra. Integral image mempercepat perhitungan rata-rata lokal.'},
 grayhist:{summary:'Menghitung jumlah piksel pada setiap intensitas grayscale.',formulas:[['Histogram','h(k) = jumlah piksel dengan G = k\nk = 0, 1, ..., 255']],note:'Histogram tidak mengubah citra; grafik memakai hasil grayscale.'},
 rgbhist:{summary:'Menghitung frekuensi nilai pada tiga kanal RGB.',formulas:[['Histogram kanal','hR(k), hG(k), hB(k)']],note:'Tiga kurva digambar bersama untuk melihat distribusi warna. Citra tidak dimodifikasi.'},
 normhist:{summary:'Frekuensi grayscale dibagi jumlah piksel.',formulas:[['Rumus','p(k) = h(k) / (W × H)\nΣ p(k) = 1']],note:'Normalisasi menghasilkan peluang, bukan pengubahan intensitas citra.'},
 matching:{ref:true,summary:'Menyesuaikan distribusi grayscale A mendekati distribusi citra referensi B.',formulas:[['Rumus','CDF(k) = Σ p(i), i = 0..k\nC(i) = argmin |CDF A(i) − CDF B(j)|']],note:'CDF diskret sumber dicocokkan ke CDF referensi terdekat. Ukuran B tidak harus sama; distribusi hasil dapat berbeda karena kuantisasi.'},
 stretch:{summary:'Meregangkan rentang intensitas grayscale ke 0–255.',formulas:[['Rumus','C = 255 × (G − min) / (max − min)']],note:'Jika citra memiliki satu intensitas saja, nilai dipertahankan agar tidak terjadi pembagian nol.'},
 translate:{params:[range('x','Geser X (px)',-250,250,1,45),range('y','Geser Y (px)',-250,250,1,30)],summary:'Memindahkan posisi piksel dengan offset horizontal dan vertikal.',formulas:[['Koordinat','x′ = x + tx\ny′ = y + ty']],note:'Ukuran kanvas tetap; area kosong berwarna hitam dan bagian luar kanvas terpotong.'},
 rotate:{params:[range('angle','Sudut (°)',-180,180,1,30)],summary:'Memutar citra terhadap pusat koordinat.',formulas:[['Koordinat relatif pusat','x′ = x cos θ − y sin θ\ny′ = x sin θ + y cos θ']],note:'Sudut positif searah jarum jam pada layar. Inverse mapping, nearest-neighbor; kanvas tetap.'},
 scale:{params:[range('scale','Skala',.25,2,.25,1.5)],summary:'Mengubah ukuran citra secara proporsional.',formulas:[['Ukuran','W′ = round(W × s)\nH′ = round(H × s)']],note:'Nearest-neighbor memilih piksel sumber terdekat. Scaling dibatasi 0,25× sampai 2×.'},
 flip:{params:[select('axis','Arah',[['horizontal','Horizontal'],['vertical','Vertikal'],['both','Keduanya']],'horizontal')],summary:'Mencerminkan citra terhadap sumbu horizontal atau vertikal.',formulas:[['Koordinat','Horizontal: x′ = W − 1 − x\nVertikal: y′ = H − 1 − y']],note:'Tidak mengubah ukuran atau intensitas piksel.'}
};
const qualityParam=range('quality','Kualitas JPEG (1–100)',1,100,1,50);
specs.compressCompare={params:[qualityParam],summary:'Bandingkan ukuran file aktual dari tiga codec pada data RGB yang sama.',formulas:[['Lossy · JPEG','RGB → transformasi warna → DCT → kuantisasi → pengkodean'],['Lossless · RLE / Huffman','RLE: (jumlah, nilai RGB)\nHuffman: simbol sering → kode pendek'],['Ukuran & kualitas','Rasio = byte RGB / byte terkompresi\nMSE = Σ(A − B)² / (3WH)\nPSNR = 10 log10(255² / MSE)']],note:'JPEG dibuat melalui encoder browser. RLE dan Huffman diimplementasikan sendiri dan didekode kembali; MSE 0 membuktikan piksel RGB persis sama. Header file dihitung. Rasio dibandingkan byte RGB mentah, bukan ukuran JPG/PNG masukan.'};
specs.jpeg={params:[qualityParam],summary:'JPEG menggunakan kompresi lossy; kualitas lebih rendah umumnya menghasilkan ukuran lebih kecil.',formulas:[['Alur','RGB → transformasi warna → DCT → kuantisasi → pengkodean'],['Rasio','Rasio = byte RGB mentah / byte JPEG']],note:'File JPEG nyata dibuat dengan canvas.toBlob. Parameter kualitas diteruskan ke encoder browser, bukan persentase data yang hilang. Untuk mempelajari proses DCT secara eksplisit, pilih DCT + Kuantisasi.'};
specs.dct={params:[range('quality','Kualitas kuantisasi',1,100,1,45),range('bx','Blok X (0–7)',0,7,1,3),range('by','Blok Y (0–7)',0,7,1,3)],summary:'Simulasi kompresi lossy grayscale: DCT 8×8, kuantisasi, dekuantisasi, dan IDCT.',formulas:[['DCT & kuantisasi','F(u,v) = DCT(G − 128)\nQ(u,v) = round(F(u,v) / T(u,v))'],['Rekonstruksi','Ĝ = IDCT(Q × T) + 128']],note:'Matriks kuantisasi luminansi standar diskalakan dengan kualitas. Tepi blok dipad menggunakan piksel terdekat. Tampilkan blok terpilih dari area kiri atas (koordinat dibatasi 0–7). Ini simulasi transformasi, bukan bitstream JPEG; ukuran file tidak dihitung dari koefisien nonnol.'};
specs.rle={summary:'Kelompokkan piksel RGB berurutan yang identik menjadi pasangan panjang run dan nilai.',formulas:[['Contoh','(A,A,A,B,B) → (3,A),(2,B)']],note:'File RLE memakai header 12 byte dan setiap run 5 byte: count 16-bit + RGB 3 byte. Ukuran bisa bertambah pada foto yang memiliki banyak variasi.'};
specs.huffman={summary:'Hitung frekuensi setiap byte RGB, bentuk pohon Huffman dan kodekan simbol dengan bit yang panjangnya bervariasi.',formulas:[['Alur','Frekuensi simbol → pohon prefix → bitstream → decoding']],note:'File memuat dimensi, tabel frekuensi, panjang bitstream, dan bitstream yang dipadatkan. Decoder membangun ulang pohon secara deterministik; data RGB dipulihkan tanpa kehilangan.'};
const morphParams=[
 select('size','SE Square',[['3','3 × 3'],['5','5 × 5'],['7','7 × 7']],'3'),
 range('threshold','Ambang biner',0,255,1,128),
 select('foreground','Objek yang diproses',[['light','Objek terang'],['dark','Objek gelap']],'light')
];
const morphNames={erosion:'Erosion',dilation:'Dilation',opening:'Opening',closing:'Closing'};
const morphNotes={
 erosion:'Erosion menghapus piksel objek jika ada bagian SE yang menyentuh latar belakang. Objek menipis dan bintik kecil dapat hilang.',
 dilation:'Dilation menambahkan piksel objek jika minimal satu elemen SE menyentuh objek. Objek menebal dan celah sempit dapat menyatu.',
 opening:'Opening = erosion dilanjutkan dilation. Bintik dan struktur kecil dapat hilang, sementara bentuk utama relatif dipertahankan.',
 closing:'Closing = dilation dilanjutkan erosion. Celah/lubang kecil dapat tertutup, sementara bentuk utama relatif dipertahankan.'
};
const morphFormulas={erosion:['Erosion','A ⊖ B : semua nilai di SE = 1'],dilation:['Dilation','A ⊕ B : minimal satu nilai di SE = 1'],opening:['Opening','A ○ B = (A ⊖ B) ⊕ B'],closing:['Closing','A ● B = (A ⊕ B) ⊖ B']};
specs.morphCompare={params:morphParams,summary:'Morfologi memproses bentuk objek, menggunakan Square SE yang sama pada seluruh operasi.',formulas:Object.values(morphFormulas),note:'Citra diubah menjadi grayscale kemudian mask biner. Putih = foreground (1), hitam = background (0). Square SE berisi seluruh nilai 1 dengan pusat di tengah; di luar citra dianggap latar belakang.'};
for(const key of Object.keys(morphNames))specs[key]={params:morphParams,summary:morphNotes[key],formulas:[morphFormulas[key]],note:'SE Square dan ambang yang sama digunakan pada mask biner. Di luar citra = latar belakang. Untuk opening/closing, padding dipertahankan hingga kedua tahap selesai.'};
let category='morphology',method='morphCompare',original=null,reference=null,first=null,second=null,firstName='',secondName='',busy=false,dirty=false,loadA=0,loadB=0,pendingRun=false;
function spec(){return specs[method];}
function setStatus(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function draw(id,img){const c=$(id);c.width=img.width;c.height=img.height;c.getContext('2d').putImageData(new ImageData(img.data,img.width,img.height),0,0);}
function imageMeta(img){return img.width+' × '+img.height+' px';}
function fromCanvas(c){return c.getContext('2d').getImageData(0,0,c.width,c.height);}
function demo(isReference=false){
 const c=document.createElement('canvas');c.width=640;c.height=480;const ctx=c.getContext('2d');
 // Citra sintetis dengan tepi tajam, lengkung, gradasi, dan pola halus.
 ctx.fillStyle=isReference?'#d89b6a':'#334e59';ctx.fillRect(0,0,640,480);
 const grad=ctx.createLinearGradient(0,0,640,480);grad.addColorStop(0,isReference?'#faf0c8':'#7898a1');grad.addColorStop(1,isReference?'#72534a':'#192d39');ctx.fillStyle=grad;ctx.fillRect(0,0,640,480);
 ctx.fillStyle=isReference?'#8b412e':'#b5d3bc';ctx.fillRect(42,48,260,200);
 ctx.fillStyle=isReference?'#e5c296':'#ebc581';ctx.beginPath();ctx.arc(454,156,98,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#263e43';ctx.beginPath();ctx.moveTo(75,426);ctx.lineTo(190,280);ctx.lineTo(305,426);ctx.closePath();ctx.fill();
 const soft=ctx.createLinearGradient(350,0,590,0);soft.addColorStop(0,'#304a55');soft.addColorStop(1,'#bfc6b9');ctx.fillStyle=soft;ctx.fillRect(350,285,240,135);
 ctx.strokeStyle='#f1e8d7';ctx.lineWidth=5;ctx.strokeRect(63,69,218,158);
 ctx.strokeStyle='#577b80';ctx.lineWidth=2;for(let x=365;x<590;x+=13){ctx.beginPath();ctx.moveTo(x,285);ctx.lineTo(x,420);ctx.stroke();}
 if(!isReference){
  // Pola diagonal, detail halus, dan noise reproducible: pembeda gradien.
  ctx.save();ctx.beginPath();ctx.rect(350,285,240,135);ctx.clip();
  ctx.strokeStyle='#879e99';ctx.lineWidth=1.4;
  for(let x=260;x<650;x+=17){ctx.beginPath();ctx.moveTo(x,285);ctx.lineTo(x+100,420);ctx.stroke();}
  ctx.restore();
  const patch=ctx.getImageData(355,290,230,125);let seed=173;
  for(let i=0;i<patch.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=(seed>>>24)%21-10;for(let j=0;j<3;j++)patch.data[i+j]+=n;}
  ctx.putImageData(patch,355,290);
  ctx.fillStyle='#e5cc90';ctx.beginPath();ctx.moveTo(192,292);ctx.lineTo(213,371);ctx.lineTo(258,398);ctx.lineTo(216,406);ctx.lineTo(192,427);ctx.closePath();ctx.fill();
 }
 return fromCanvas(c);
}
function morphDemo(){
 const c=document.createElement('canvas');c.width=320;c.height=240;const ctx=c.getContext('2d');
 ctx.fillStyle='#282332';ctx.fillRect(0,0,320,240);
 // Objek besar, lubang kecil, celah sempit, garis tipis, dan bintik.
 ctx.fillStyle='#f3d375';ctx.fillRect(28,25,110,74);
 ctx.fillStyle='#282332';for(let y=36;y<93;y+=11)for(let x=39;x<131;x+=13)ctx.fillRect(x,y,3,3);
 ctx.fillRect(80,25,2,38);ctx.fillRect(28,70,25,3);
 ctx.fillStyle='#8fe0d5';ctx.beginPath();ctx.arc(236,64,43,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#282332';ctx.beginPath();ctx.arc(236,64,19,0,Math.PI*2);ctx.fill();
 ctx.fillRect(235,21,3,25);ctx.fillRect(235,83,3,24);
 ctx.fillStyle='#eb9eb8';
 for(let x=29;x<138;x+=15)ctx.fillRect(x,145,12,59);
 ctx.fillStyle='#d5caee';ctx.fillRect(194,145,83,48);ctx.fillRect(230,129,13,16);ctx.fillRect(193,169,83,2);
 ctx.fillStyle='#282332';ctx.fillRect(208,156,3,3);ctx.fillRect(248,176,4,4);
 let seed=42;for(let i=0;i<125;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%316;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed%236;
  // Noise putih kecil di latar, noise hitam kecil di area objek.
  ctx.fillStyle=i%3===0?'#282332':'#f7eedd';ctx.fillRect(x,y,i%4===0?2:1,i%4===0?2:1);
 }
 return fromCanvas(c);
}
function setOriginal(img,name,detail=''){original=img;$('fileName').textContent=name;$('fileName').title=name;$('dimensions').textContent=imageMeta(img)+(detail?' · '+detail:'');draw('original',img);$('originalMeta').textContent=imageMeta(img);run();}
function setReference(img,name){reference=img;$('referenceName').textContent=name+' · '+imageMeta(img);if(spec().ref)run();}
async function readFile(file,isRef){
 if(!file)return;
 const serial=isRef?++loadB:++loadA;
 try{
  if(/\.(rle|huf)$/i.test(file.name)){
   const buf=new Uint8Array(await file.arrayBuffer()),img=file.name.toLowerCase().endsWith('.rle')?C.rleDecode(buf):C.huffmanDecode(buf);
   if(serial!==(isRef?loadB:loadA))return;
   if(isRef)setReference(img,file.name);else setOriginal(img,file.name,'hasil decoding lossless');return;
  }
  const url=URL.createObjectURL(file);
  let image=new Image();
  try{image.src=url;await image.decode();}finally{URL.revokeObjectURL(url);}
  if(serial!==(isRef?loadB:loadA))return;
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w||!h)throw Error('Ukuran gambar tidak valid.');
  const ratio=Math.min(1,1000/Math.max(w,h));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio));
  const cx=c.getContext('2d',{willReadFrequently:true});cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);cx.drawImage(image,0,0,c.width,c.height);
  const img=fromCanvas(c);
  if(isRef)setReference(img,file.name);
  else setOriginal(img,file.name,ratio<1?'diperkecil dari '+w+'×'+h:'');
 }catch(e){setStatus('Gagal membaca file. Gunakan JPG, PNG, WebP, atau file RLE/HUF Morfologi Lab yang valid.',true);}
}
function renderNav(){
 $('nav').replaceChildren();
 categories.forEach(cat=>{
  if(cat.id==='morphology'||cat.id==='color'||cat.id==='compression'){
   const label=document.createElement('div');label.className='nav-group-label';label.textContent=cat.id==='morphology'?'PILIHAN NPM 2':cat.id==='compression'?'BONUS':'FITUR WAJIB';$('nav').appendChild(label);
  }
  const button=document.createElement('button');button.className='nav-button'+(cat.id===category?' active':'');
  button.innerHTML='<span class="nav-icon" aria-hidden="true">'+cat.icon+'</span><span>'+cat.name+'</span>';
  if(cat.id===category)button.setAttribute('aria-current','page');
  button.addEventListener('click',()=>{if(busy)return;category=cat.id;method=cat.methods[0][0];renderCategory();run();});
  $('nav').appendChild(button);
 });
}
function renderCategory(){
 renderNav();let cat=categories.find(c=>c.id===category);$('heading').textContent=cat.name;$('description').textContent=cat.desc;$('sectionLabel').textContent=category==='morphology'?'FITUR PILIHAN · NPM AKHIR 2':category==='compression'?'FITUR BONUS · LOSSY & LOSSLESS':'FITUR WAJIB';
 $('method').replaceChildren();cat.methods.forEach(([v,l])=>{$('method').appendChild(new Option(l,v));});$('method').value=method;renderParams();
}
function renderParams(){
 $('params').replaceChildren();
 for(const p of spec().params||[]){
  const box=document.createElement('div');box.className='field';
  const label=document.createElement('label');label.textContent=p.label;label.htmlFor='param-'+p.key;
  let input;
  if(p.options){input=document.createElement('select');p.options.forEach(([v,l])=>input.appendChild(new Option(l,v)));}
  else{input=document.createElement('input');input.type='range';input.min=p.min;input.max=p.max;input.step=p.step;
   const out=document.createElement('output');out.textContent=p.value;label.appendChild(out);input.addEventListener('input',()=>out.textContent=input.value);}
  input.id='param-'+p.key;input.value=p.value;
  input.addEventListener('input',()=>{dirty=true;setStatus('Parameter berubah · klik Terapkan');});
  box.append(label,input);$('params').appendChild(box);
 }
 $('referencePanel').classList.toggle('hidden',!spec().ref);
 $('theorySummary').textContent=spec().summary;
 $('formula').replaceChildren();
 const grid=document.createElement('div');grid.className='formula-grid';
 for(const [label,formula] of spec().formulas){
  const box=document.createElement('div');box.className='formula-box';
  const strong=document.createElement('strong');strong.textContent=label;
  const pre=document.createElement('pre');pre.textContent=formula;box.append(strong,pre);grid.appendChild(box);
 }
 if(spec().formulas.length===1)grid.style.gridTemplateColumns='1fr';
 $('formula').appendChild(grid);$('methodNote').textContent=spec().note;
}
function values(){return Object.fromEntries((spec().params||[]).map(p=>[p.key,p.options?$('param-'+p.key).value:Number($('param-'+p.key).value)]));}
function stats(img){
 const bin=A.histogram(img)[0],n=img.width*img.height;let sum=0,white=0;
 for(let i=0;i<256;i++){sum+=i*bin[i];if(i===255)white=bin[i];}
 return {mean:sum/n,lo:bin.findIndex(v=>v>0),hi:bin.findLastIndex(v=>v>0),white:100*white/n};
}
function showStats(img,isBinary=false){
 $('metrics').replaceChildren();
  const before=stats(original),after=stats(img);
  $('analysisSummary').textContent='Perbandingan intensitas grayscale sebelum dan sesudah.';
  const grid=document.createElement('div');grid.className='stat-grid';
  const items=[['Rata-rata asli',before.mean.toFixed(2)],['Rata-rata hasil',after.mean.toFixed(2)],['Rentang hasil',after.lo+'–'+after.hi],isBinary?['Piksel putih',after.white.toFixed(2)+'%']:['Jumlah piksel',(img.width*img.height).toLocaleString('id-ID')]];
  for(const [label,val] of items){const div=document.createElement('div');div.className='stat';const small=document.createElement('small');small.textContent=label;const strong=document.createElement('strong');strong.textContent=val;div.append(small,strong);grid.appendChild(div);}
  $('metrics').appendChild(grid);
  $('interpretation').textContent=category==='geometry'?'Perhatikan pergeseran bentuk, posisi, atau ukuran. Area di luar sumber diisi hitam.':isBinary?'Proporsi putih menunjukkan bagian citra yang memenuhi ambang; piksel lainnya hitam.':category==='hist'&&['grayhist','rgbhist','normhist'].includes(method)?'Grafik memperlihatkan sebaran intensitas, bukan lokasi piksel. Histogram normalisasi menggunakan proporsi terhadap seluruh piksel.':after.mean>before.mean+.01?'Rata-rata luminansi meningkat. Bandingkan detail visual untuk mengetahui dampak operasi.':after.mean<before.mean-.01?'Rata-rata luminansi menurun. Periksa perubahan detail dan rentang nilai pada hasil.':'Rata-rata luminansi hampir sama; perubahan dapat terlihat pada pola, warna, atau distribusi piksel.';
}
function plotHistogram(id,img,mode,maxY){
 const c=$(id),ctx=c.getContext('2d'),w=c.width,h=c.height,g={left:51,right:15,top:15,bottom:29};
 const bins=mode==='norm'? [A.normalizedHistogram(img)]:A.histogram(img,mode==='rgb'?'rgb':'gray');
 const colors=mode==='rgb'?['#d05151','#229063','#3981cc']:['#176c5d'];
 const max=maxY||Math.max(1,...bins.flat());const plotW=w-g.left-g.right,plotH=h-g.top-g.bottom;
 ctx.clearRect(0,0,w,h);ctx.font='12px Segoe UI, sans-serif';ctx.fillStyle='#65736e';ctx.strokeStyle='#dbe3dd';ctx.textAlign='right';
 for(let i=0;i<=4;i++){let y=g.top+plotH*i/4;ctx.beginPath();ctx.moveTo(g.left,y);ctx.lineTo(w-g.right,y);ctx.stroke();ctx.fillText(mode==='norm'?(max*(1-i/4)).toFixed(3):Math.round(max*(1-i/4)).toLocaleString('id-ID'),g.left-5,y+4);}
 ctx.textAlign='center';[0,64,128,192,255].forEach(n=>ctx.fillText(n,g.left+plotW*n/255, h-9));
 bins.forEach((arr,j)=>{ctx.strokeStyle=colors[j];ctx.fillStyle=colors[j];if(mode==='rgb'){ctx.lineWidth=1.7;ctx.beginPath();arr.forEach((n,i)=>{let x=g.left+plotW*i/255,y=g.top+plotH*(1-n/max);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();}
 else{arr.forEach((n,i)=>{const height=n/max*plotH;ctx.fillRect(g.left+plotW*i/256,g.top+plotH-height,Math.max(1,plotW/256),height);});}});
}
function showHistogram(){
 let show=category==='hist';$('histPanel').classList.toggle('hidden',!show);if(!show)return;
 let mode=method==='rgbhist'?'rgb':method==='normhist'?'norm':'gray',comparison=['matching','stretch'].includes(method);
 $('histResult').classList.toggle('hidden',!comparison);$('histA').parentElement.parentElement.style.gridTemplateColumns=comparison?'':'1fr';
 const bins=img=>mode==='norm'?[A.normalizedHistogram(img)]:A.histogram(img,mode==='rgb'?'rgb':'gray');
 const max=Math.max(mode==='norm'?0.001:1,...bins(original).flat(),...(comparison?bins(first).flat():[]));
 plotHistogram('histA',original,mode,max);if(comparison)plotHistogram('histB',first,mode,max);
 $('histSubtitle').textContent=mode==='norm'?'Probabilitas untuk tiap tingkat keabuan (jumlah = 1).':comparison?'Sumbu Y kedua grafik memakai skala yang sama.':'Nilai piksel 0–255 pada sumbu horizontal.';
 $('histUnit').textContent=mode==='norm'?'Probabilitas':'Frekuensi (piksel)';
 $('histLegend').innerHTML=mode==='rgb'?'<span><i style="background:#d05151"></i>Merah</span><span><i style="background:#229063"></i>Hijau</span><span><i style="background:#3981cc"></i>Biru</span>':'<span><i style="background:#176c5d"></i>Grayscale</span>';
}
function showResult(img,other,title,title2,format){
 first=img;second=other;firstName=title;secondName=title2;
 draw('result',img);$('resultTitle').textContent=title;$('resultMeta').textContent=imageMeta(img);$('resultType').textContent=format;
 $('secondCard').classList.toggle('hidden',!other);
 if(other){draw('result2',other);$('secondTitle').textContent=title2;$('secondMeta').textContent=imageMeta(other);$('secondType').textContent=format;}
 const withReference=!!(spec().ref&&reference);$('referenceCard').classList.toggle('hidden',!withReference);
 if(withReference){draw('refCanvas',reference);$('refMeta').textContent=imageMeta(reference);}
 $('workspace').classList.toggle('three',!!other||withReference);
 $('firstCard').classList.remove('hidden');$('downloadA').disabled=false;$('downloadB').disabled=!other;
}
function clearMorph(){
 $('morphPanel').classList.add('hidden');$('binaryCard').classList.add('hidden');
 for(const key of Object.keys(morphNames))$(key+'Card').classList.add('hidden');
}
function showMorphology(result,p){
 const all=method==='morphCompare',keys=all?Object.keys(morphNames):[method];
 $('binaryCard').classList.remove('hidden');draw('binaryMask',result.binary);
 $('binaryMeta').textContent=imageMeta(result.binary);
 $('referenceCard').classList.add('hidden');$('secondCard').classList.add('hidden');
 $('workspace').classList.add('three');
 if(all){
  first=null;second=null;$('firstCard').classList.add('hidden');
  for(const key of keys){
   const r=result.results[key];$(key+'Card').classList.remove('hidden');draw(key+'Canvas',r.image);
   $(key+'Meta').textContent=r.percent.toFixed(2)+'% putih';
  }
 }else{
  showResult(result.results[method].image,null,morphNames[method],'','Biner');$('workspace').classList.add('three');
 }
 $('morphPanel').classList.remove('hidden');
 const se=$('seMatrix');se.replaceChildren();se.style.gridTemplateColumns='repeat('+result.size+', 1fr)';
 for(let y=0;y<result.size;y++)for(let x=0;x<result.size;x++){
  const cell=document.createElement('span');cell.textContent='1';
  if(x===(result.size-1)/2&&y===(result.size-1)/2){cell.className='center';cell.title='Titik pusat';}
  se.appendChild(cell);
 }
 $('seInfo').textContent=result.size+' × '+result.size+' · '+(result.size*result.size)+' elemen aktif';
 const container=$('morphTable');container.replaceChildren();const table=document.createElement('table');table.className='metric-table';
 const addRow=(values,head=false)=>{const tr=document.createElement('tr');values.forEach(v=>{const c=document.createElement(head?'th':'td');c.textContent=v;tr.appendChild(c);});table.appendChild(tr);};
 const n=v=>v.toLocaleString('id-ID'),pct=v=>v.toFixed(2)+'%';
 addRow(['Metode','Objek putih','Proporsi','Tambah','Hilang'],true);
 addRow(['Mask input',n(result.source),pct(100*result.source/result.total),'—','—']);
 for(const key of keys){const r=result.results[key];addRow([morphNames[key],n(r.foreground),pct(r.percent),n(r.added),n(r.removed)]);}
 container.appendChild(table);
 $('metrics').replaceChildren();
 $('analysisSummary').textContent='Ukuran dan perubahan objek terhadap mask masukan.';
 const grid=document.createElement('div');grid.className='stat-grid';
 const items=all?[
  ['Piksel objek awal',n(result.source)],['Total piksel',n(result.total)],
  ['Erosion: piksel hilang',n(result.results.erosion.removed)],
  ['Dilation: piksel bertambah',n(result.results.dilation.added)]
 ]:[
  ['Piksel putih awal',n(result.source)],['Piksel putih hasil',n(result.results[method].foreground)],
  ['Piksel bertambah',n(result.results[method].added)],['Piksel hilang',n(result.results[method].removed)]
 ];
 items.forEach(([label,v])=>{const div=document.createElement('div');div.className='stat';const small=document.createElement('small');small.textContent=label;const strong=document.createElement('strong');strong.textContent=v;div.append(small,strong);grid.appendChild(div);});$('metrics').appendChild(grid);
 $('interpretation').textContent=all?'Erosion menipiskan, dilation menebalkan, opening menghapus bintik kecil, dan closing mengisi celah sempit. Bandingkan bentuk dan jumlah piksel. SE yang lebih besar memberi efek lebih kuat.':morphNotes[method];
}
function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function jpegCompress(img,quality){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').putImageData(new ImageData(img.data,img.width,img.height),0,0);
 const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b&&b.type==='image/jpeg'?resolve(b):reject(Error('Encoder JPEG tidak tersedia.')),'image/jpeg',quality/100));
 const url=URL.createObjectURL(blob),image=new Image();
 try{image.src=url;await image.decode();const decode=document.createElement('canvas');decode.width=img.width;decode.height=img.height;decode.getContext('2d').drawImage(image,0,0);return {name:'JPEG',kind:'Lossy',image:fromCanvas(decode),blob,size:blob.size,extension:'jpg'};}
 finally{URL.revokeObjectURL(url);}
}
function losslessCompress(img,codec){
 const r=codec==='rle'?C.rleEncode(img):C.huffmanEncode(img);
 const decoded=codec==='rle'?C.rleDecode(r.bytes):C.huffmanDecode(r.bytes);
 const metrics=C.qualityMetrics(img,decoded);if(!metrics.exact)throw Error('Verifikasi round-trip lossless gagal.');
 return {name:codec==='rle'?'RLE':'Huffman',kind:'Lossless',image:decoded,blob:new Blob([r.bytes],{type:'application/octet-stream'}),size:r.bytes.length,extension:codec==='rle'?'rle':'huf',details:r,metrics};
}
function formatBytes(n){return n>=1048576?(n/1048576).toFixed(2)+' MiB':n>=1024?(n/1024).toFixed(2)+' KiB':n+' B';}
function displayQuality(metrics){return metrics.psnr===Infinity?'∞':metrics.psnr.toFixed(2)+' dB';}
function showCompression(source,results,dct){
 const panel=$('compressionPanel'),tableContainer=$('compressionMetrics'),example=$('compressionExample');
 panel.classList.remove('hidden');tableContainer.replaceChildren();example.replaceChildren();example.className='compression-example hidden';
 $('rawSize').textContent=dct?'Sumber grayscale':'RGB mentah · '+formatBytes(C.bytes(source));
 $('compressionSubtitle').textContent=dct?'Analisis transformasi blok dan rekonstruksi grayscale.':'Ukuran file aktual termasuk header. Pembanding: '+C.bytes(source).toLocaleString('id-ID')+' byte RGB mentah.';
 $('metrics').replaceChildren();
 $('analysisSummary').textContent=dct?'Rekonstruksi DCT dibandingkan dengan grayscale sebelum DCT.':'MSE 0 dan PSNR ∞ berarti semua nilai RGB hasil identik dengan sumber.';
 if(dct){
  const stat=document.createElement('div');stat.className='stat-grid';
  [['Koefisien nol',dct.zeroPercent.toFixed(2)+'%'],['MSE grayscale',dct.quality.mse.toFixed(2)],['PSNR',displayQuality(dct.quality)],['Piksel berubah',dct.quality.changed.toFixed(2)+'%']].forEach(([label,v])=>{const el=document.createElement('div');el.className='stat';const small=document.createElement('small');small.textContent=label;const strong=document.createElement('strong');strong.textContent=v;el.append(small,strong);stat.appendChild(el);});
  tableContainer.appendChild(stat);$('compressionNote').textContent='Koefisien nol yang lebih banyak membantu pengkodean berikutnya, tetapi tidak langsung sama dengan rasio kompresi. Simulasi ini tidak menghasilkan file JPEG.';
  const matrixGrid=document.createElement('div');matrixGrid.className='matrix-grid';example.classList.remove('hidden');
  const title=document.createElement('h3');title.textContent='Blok 8×8 pada ('+dct.example.blockX+', '+dct.example.blockY+')';example.appendChild(title);
  [['Koefisien DCT (dibulatkan)',dct.example.coefficients],['Tabel kuantisasi',dct.example.quant],['Koefisien setelah kuantisasi',dct.example.quantized]].forEach(([name,arr],idx)=>{
   const box=document.createElement('div');box.className='matrix';const heading=document.createElement('strong');heading.textContent=name;const tab=document.createElement('table');
   for(let y=0;y<8;y++){const tr=document.createElement('tr');for(let x=0;x<8;x++){const v=arr[y*8+x],td=document.createElement('td');td.textContent=v;if(idx===2&&v!==0)td.className='nonzero';tr.appendChild(td);}tab.appendChild(tr);}
   box.append(heading,tab);matrixGrid.appendChild(box);
  });example.appendChild(matrixGrid);
  $('interpretation').textContent='Kecilkan kualitas untuk meningkatkan kuantisasi. Lebih banyak koefisien menjadi nol, tetapi rekonstruksi dapat kehilangan detail. Lihat matriks sebelum dan sesudah.';return;
 }
 const raw=C.bytes(source),table=document.createElement('table');table.className='metric-table';
 const header=document.createElement('tr');['Metode','Ukuran file','Rasio','Hemat','MSE','PSNR','File'].forEach(x=>{const th=document.createElement('th');th.textContent=x;header.appendChild(th);});table.appendChild(header);
 for(const r of results){
  r.metrics=r.metrics||C.qualityMetrics(source,r.image);
  const tr=document.createElement('tr'),ratio=raw/r.size,saving=100*(1-r.size/raw);
  const vals=[r.name+' · '+r.kind,formatBytes(r.size),ratio.toFixed(2)+':1',saving.toFixed(2)+'%',r.metrics.mse.toFixed(3),displayQuality(r.metrics)];
  vals.forEach((val,i)=>{const td=document.createElement('td');td.textContent=val;td.title=i===1?r.size+' byte':'';if(i===1){const bar=document.createElement('div');bar.className='compression-bar'+(r.size>raw?' overflow':'');const fill=document.createElement('span');fill.style.width=Math.min(100,100*r.size/raw)+'%';bar.appendChild(fill);td.appendChild(bar);}tr.appendChild(td);});
  const td=document.createElement('td'),btn=document.createElement('button');btn.className='ghost';btn.textContent='↓ .'+r.extension;btn.onclick=()=>downloadBlob(r.blob,'morfologi-lab-'+r.name.toLowerCase()+'.'+r.extension);td.appendChild(btn);tr.appendChild(td);table.appendChild(tr);
 }
 tableContainer.appendChild(table);$('compressionNote').textContent='Panjang bar = ukuran file dibandingkan RGB mentah. RLE / Huffman adalah format edukasi Morfologi Lab (bukan PNG); file dapat diunggah kembali melalui Unggah citra. Hemat negatif berarti file lebih besar dari RGB mentah.';
 const loss=results.filter(r=>r.kind==='Lossless'),jpeg=results.find(r=>r.name==='JPEG');
 const grid=document.createElement('div');grid.className='stat-grid';
 const items=[['Piksel RGB sumber',(source.width*source.height).toLocaleString('id-ID')],['Lossless terverifikasi',loss.length?loss.filter(x=>x.metrics.exact).length+'/'+loss.length:'–'],['Piksel JPEG berubah',jpeg?jpeg.metrics.changed.toFixed(2)+'%':'–'],['File terkecil',results.reduce((a,b)=>a.size<=b.size?a:b).name]];
 items.forEach(([label,v])=>{const div=document.createElement('div');div.className='stat';const small=document.createElement('small');small.textContent=label;const strong=document.createElement('strong');strong.textContent=v;div.append(small,strong);grid.appendChild(div);});$('metrics').appendChild(grid);
 $('interpretation').textContent=loss.length?'RLE/Huffman didekode lalu diverifikasi terhadap setiap kanal RGB asli. File lossless bisa lebih besar dari sumber; kualitas tetap identik. JPEG mengorbankan ketepatan piksel untuk mengurangi ukuran.':'JPEG menghasilkan file yang dapat dibuka pada editor foto biasa. Turunkan kualitas untuk melihat perubahan ukuran dan detail.';
 if(results.length===1&&results[0].details){
  const r=results[0],heading=document.createElement('h3'),list=document.createElement('div');list.className='compression-examples';heading.textContent=r.name==='RLE'?'Lima run pertama (jumlah × RGB)':'Lima simbol paling sering (nilai → kode bit)';example.appendChild(heading);example.appendChild(list);example.classList.remove('hidden');
  for(const x of r.details.example){const span=document.createElement('span');span.textContent=r.name==='RLE'?x[0]+'× ('+x.slice(1).join(', ')+')':x.symbol+' → '+x.code+' ('+x.n+'×)';list.appendChild(span);}
 }
}
function lockInputs(lock){for(const id of ['method','runBtn','resetBtn','fileA','fileB','demoBtn','demoB'])$(id).disabled=lock;for(const btn of $('nav').querySelectorAll('button'))btn.disabled=lock;}
async function run(){
 if(!original)return;if(busy){pendingRun=true;return;}
 clearMorph();$('compressionPanel').classList.add('hidden');
 if(spec().ref&&!reference){
  first=null;second=null;$('firstCard').classList.add('hidden');$('secondCard').classList.add('hidden');$('referenceCard').classList.add('hidden');$('workspace').classList.remove('three');$('histPanel').classList.add('hidden');$('metrics').replaceChildren();$('analysisSummary').textContent='Tambahkan citra B untuk memulai.';$('interpretation').textContent='Pilih file referensi atau klik Contoh B.';setStatus('Citra B diperlukan',true);return;
 }
 busy=true;const start=performance.now();let img,other=null,format='RGB',p=values(),title=$('method').selectedOptions[0].textContent,title2='',binary=false;
 try{
  if(category==='compression'){
   lockInputs(true);setStatus('Memproses pemampatan…');const src=original;
   if(method==='dct'){
    const d=C.dctQuantize(src,p.quality,p.bx,p.by);showResult(d.image,null,'DCT + Kuantisasi','','Grayscale');showCompression(d.source,[],d);
   }else{
    const results=[];
    if(method==='compressCompare'||method==='jpeg')results.push(await jpegCompress(src,p.quality));
    if(method==='compressCompare'||method==='rle')results.push(losslessCompress(src,'rle'));
    if(method==='compressCompare'||method==='huffman')results.push(losslessCompress(src,'huffman'));
    const preview=results[0];showResult(preview.image,null,preview.name+' · rekonstruksi','','RGB');
    showCompression(src,results,null);
   }
   showHistogram();dirty=false;setStatus('Selesai · '+Math.round(performance.now()-start)+' ms');return;
  }
  if(category==='morphology'){
   const result=M.apply(original,Number(p.size),p.threshold,p.foreground);showMorphology(result,p);showHistogram();
   dirty=false;setStatus('Selesai · '+Math.round(performance.now()-start)+' ms');return;
  }else if(category==='color'){
   format='Grayscale';
   if(method==='gray')img=A.grayscale(original);
   else if(method==='binary'){img=A.threshold(original,p.t);format='Biner';binary=true;}
   else{img=A.channel(original,method,Number(p.channel));title=(method.toUpperCase()+' · '+(method==='hsv'?['H','S','V']:['Y','Cb','Cr'])[Number(p.channel)]);format='Visualisasi kanal';}
  }else if(category==='arithmetic'||category==='logic'){
   const b=spec().ref?A.resize(reference,original.width,original.height):null;img=A.arithmetic(original,b,method);
  }else if(category==='intensity')img=A.intensity(original,method,p.value);
  else if(category==='threshold'){img=method==='adaptive'?A.adaptive(original,p.window,p.c):A.threshold(original,p.t);format='Biner';binary=true;}
  else if(category==='hist'){
   if(method==='matching')img=A.matching(original,reference);
   else if(method==='stretch')img=A.stretch(original);
   else if(method==='rgbhist')img=original;
   else img=A.grayscale(original);
   format=method==='rgbhist'?'RGB':'Grayscale';
  }else img=A.transform(original,method,p);
  showResult(img,other,title,title2,format);showStats(img,binary);showHistogram();
  dirty=false;setStatus('Selesai · '+Math.round(performance.now()-start)+' ms');
 }catch(e){setStatus('Gagal: '+e.message,true);console.error(e);}
 finally{busy=false;lockInputs(false);if(pendingRun){pendingRun=false;queueMicrotask(run);}}
}
function download(canvas,name){
 if(!name)return;
 $(canvas).toBlob(blob=>{
  if(!blob){setStatus('Gagal mengunduh hasil.',true);return;}
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='morfologi-lab-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 },'image/png');
}
$('method').addEventListener('change',()=>{method=$('method').value;renderParams();run();});
$('fileA').addEventListener('change',e=>{readFile(e.target.files[0],false);e.target.value='';});
$('fileB').addEventListener('change',e=>{readFile(e.target.files[0],true);e.target.value='';});
$('demoBtn').addEventListener('click',()=>{++loadA;setOriginal(category==='morphology'?morphDemo():demo(),'Citra contoh','sintetis');});
$('demoB').addEventListener('click',()=>{++loadB;setReference(demo(true),'Contoh B');});
$('runBtn').addEventListener('click',run);$('resetBtn').addEventListener('click',()=>{renderParams();run();});
$('downloadA').addEventListener('click',()=>{if(first)download('result',firstName);});$('downloadB').addEventListener('click',()=>{if(second)download('result2',secondName);});
$('helpBtn').addEventListener('click',()=>$('help').showModal());$('closeHelp').addEventListener('click',()=>$('help').close());
$('downloadBinary').addEventListener('click',()=>download('binaryMask','mask-biner'));
for(const key of Object.keys(morphNames))$('download-'+key).addEventListener('click',()=>download(key+'Canvas',key));
renderCategory();setOriginal(morphDemo(),'Citra contoh morfologi','sintetis');
