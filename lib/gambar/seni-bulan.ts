// Gambar bulanan, dipindahkan apa adanya dari mockup yang disetujui: gunung, sawah, laut, balon, dan kereta.
// Satu palet per bulan. Keluarannya tidak pernah memuat teks dari pemilik.
const PAL = [['#FBE3C0','#F9CFA5','#E8502B','#C9D8DC','#6E94A6','#3C6278','#5E8F74','#2F6250','#173C38'],['#FCEBC8','#F8D49C','#E5472A','#BFD3C6','#5F8F86','#2F5F62','#8DB255','#4E8748','#1D4A3A'],['#FADCD0','#F6BFA6','#DE3B30','#D9C9DE','#8C7BA8','#54487E','#6F6596','#40386A','#231F45'],['#D9EDF0','#BFE0E4','#F2A33A','#E3EEE8','#6FA9A8','#357682','#4AA3AE','#23788A','#0F4354'],['#FBE7B8','#F6CB83','#DD5328','#D8D3AE','#94945A','#5A6239','#9BA552','#616F34','#2E3B1F'],['#FBD9C5','#F5B08C','#D7392B','#D8BFC4','#93687F','#5B3B5B','#2F7F94','#1C5870','#0F2F47'],['#DDEBF3','#C2DCEB','#F0B03C','#EDF1F1','#86A9C2','#476F92','#76A46E','#3F7552','#1B4338'],['#FCE4D2','#F9C6A5','#D32F27','#E6D3CB','#B07F78','#744A4E','#A5603F','#6F3B2E','#3A1F1E'],['#F6E9C6','#EFD393','#E0662B','#D3D9C2','#7F9A7C','#48664F','#B99B45','#7B6E30','#37381E'],['#E3E6F4','#C8CEEA','#EE7B3A','#DDE0EF','#7F8DBB','#465388','#36719B','#224D78','#122C4E'],['#D9E6E0','#BCD3CA','#E9903A','#DCE7E1','#7BA097','#41685F','#5E8C64','#335F49','#163730'],['#FBDDC9','#F3B59A','#CF3024','#EADBE0','#9A7C99','#5C4A6E','#476C82','#2A4A62','#152B40']] as const
const MOT = ['kereta','sawah','balon','laut','sawah','laut','balon','sawah','kereta','laut','sawah','kereta'];
type Acak = () => number
function rnd(s: number): Acak{return()=>(s=(s*9301+49297)%233280)/233280}
// bayangan antar lapisan: garis tepi bertumpuk, lebih ringan daripada filter blur
const bay=(d: string,x=7,y=3)=>`<g transform="translate(${x} ${y})" fill="#0B1A22" stroke="#0B1A22" stroke-linejoin="round">${[18,13,8,3].map(w=>`<path d="${d}" stroke-width="${w}" opacity=".08"/>`).join('')}</g>`;
const bentuk=(d: string,c: string)=>bay(d)+`<path d="${d}" fill="${c}"/>`;
function gunung(cx: number,top: number,w: number,base: number,L: string,M: string,D: string,r: Acak){const rim=w*.05;let s=bentuk(`M${cx-w/2} ${base}Q${cx-w*.16} ${top+(base-top)*.5} ${cx-rim} ${top}l${rim*.5} 4 ${rim*.6}-3 ${rim*.9} 5Q${cx+w*.17} ${top+(base-top)*.5} ${cx+w/2} ${base}Z`,M);
const px=(f: number,t: number)=>cx+f*(rim+(w/2-rim)*Math.pow(t,1.55));const N=9;
for(let i=0;i<N;i++){const f=-1+2*i/N+.04,g=f+.09+r()*.07,e=.62+r()*.38,col=f<.05?L:D;const a: string[]=[],b: string[]=[];for(let j=0;j<=6;j++){const t=.02+j/6*e,y=top+3+(base-top)*t,z=(r()-.5)*w*.012;a.push(`${(px(f,t)+z).toFixed(1)} ${y.toFixed(1)}`);b.unshift(`${(px(f+(g-f)*Math.sin(Math.PI*Math.min(1,j/6+.12)),t)-z).toFixed(1)} ${y.toFixed(1)}`)}s+=`<path d="M${a.join('L')}L${b.join('L')}Z" fill="${col}" opacity="${f<.05?.92:.8}"/>`}return s}
const pohon=(x: number,y: number,h: number,c: string)=>`<path d="M${x} ${y-h}l${h*.16} ${h*.36}h-${h*.07}l${h*.15} ${h*.32}h-${h*.08}l${h*.12} ${h*.32}h-${h*.56}l${h*.12}-${h*.32}h-${h*.08}l${h*.15}-${h*.32}h-${h*.07}Z" fill="${c}"/>`;
const DAUN=[[-40,-84,-16,-112],[-30,-62,-10,-98],[2,-122,10,-116],[70,-84,48,-114],[62,-60,40,-98],[44,-126,34,-112],[4,-54,6,-84]].map(([a,b,q,w])=>`M24-88Q${q} ${w} ${a} ${b}Q${q+5} ${w+15} 24-85Z`).join('')+'M-3 0Q8-48 22-88l5 2Q14-46 5 0Z';
const nyiur=(x: number,y: number,h: number,c: string,m=1)=>([[9,5,'#0B1A22',.22],[0,0,c,1]] as const).map(([a,b,w,o])=>`<g transform="translate(${x+a} ${y+b}) scale(${m*h/100} ${h/100})"><path d="${DAUN}" fill="${w}" opacity="${o}"/></g>`).join('');
// lima lapisan dari langit sampai latar depan, masing-masing SVG sendiri supaya bisa bergeser
function gambar(m: number): string{const [s1,s2,sun,L,M,D,h1,h2,fg]=PAL[m],r=rnd(m*37+11),mo=MOT[m],laut=mo==='laut',cx=laut?705:568,cy=laut?116:104,R=laut?66:60;
const b=(x: number,y: number,z: number)=>`<path d="M${x} ${y}q${6*z}-${6*z} ${11*z} 0q${5*z}-${6*z} ${11*z}-${1*z}" fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round"/>`;
const A=['','','','',''];
A[0]=`<rect x="-60" width="1120" height="240" fill="${s1}"/><path d="M-60 120Q300 92 620 118T1060 104V240H-60Z" fill="${s2}"/>`;
A[1]=`<g class="sun">${bentuk(`M${cx-R} ${cy}a${R} ${R} 0 1 0 ${2*R} 0a${R} ${R} 0 1 0-${2*R} 0Z`,sun)}</g><g class="hz" stroke="${s1}" stroke-width="4" stroke-linecap="round"><path d="M430 96h118M470 106h64M640 74h70M610 118h54"/></g><g class="hz">${b(455,46,1)+b(486,60,.8)+b(430,64,.7)}</g>`;
if(laut){A[2]=`<g opacity=".86">${gunung(905,84,360,172,L,M,D,r)}${gunung(480,132,210,172,L,M,D,r)}</g>`;
A[3]=bentuk('M-60 166H1060V260H-60Z',h1)+`<g stroke="${s1}" stroke-width="3" stroke-linecap="round" opacity=".75"><path d="M650 176h110M676 186h62M690 198h36M400 182h40M850 184h52"/></g>`+bay('M498 196 560 108Q610 148 622 190L642 194Q632 212 608 212H530Q510 212 498 196Z',10,8)+`<g transform="translate(560 200)"><path d="M-4-2 0-92Q50-52 62-10Z" fill="${sun}"/><path d="M-1-64Q24-50 38-42L52-26Q22-36-2-40Z" fill="${s1}"/><path d="M-10-4-7-78Q-34-42-42-8Z" fill="${s1}"/><path d="M-62-4Q-50 12-30 12H48Q70 10 82-6 60 0 0 0T-62-4Z" fill="${fg}"/><path d="M-46 17H62" stroke="${fg}" stroke-width="4" stroke-linecap="round"/></g>`;
A[4]=bentuk('M-60 206q60-8 125 0t125 0 125 0 125 0 125 0 125 0 125 0 125 0 125 0v60H-60Z',h2)+bentuk('M800 246Q880 204 1060 206v54H800Z',fg)+nyiur(915,222,128,fg,-1)+nyiur(962,224,96,fg)}
else{A[2]=`<g opacity=".8">${gunung(905,96,330,214,L,M,D,r)}${gunung(430,132,250,212,L,M,D,r)}</g>`;
A[2]+=gunung(705,48,440,218,L,M,D,r);
A[3]=bentuk('M-60 204Q130 158 290 184T560 190 800 180 1060 168V260H-60Z',h1);
if(mo==='sawah'){for(let i=0;i<5;i++){const y=190+i*10,d=`M-60 ${y+8}C170 ${y-14+i*3} 300 ${y+17} 500 ${y+4}S800 ${y-16+i*2} 1060 ${y+2}`;A[3]+=`<path d="${d}V260H-60Z" transform="translate(3 -3)" fill="#0B1A22" opacity=".2"/><path d="${d}V260H-60Z" fill="${i%2?h1:h2}"/><path d="${d}" fill="none" stroke="${s1}" stroke-width="1.800" opacity=".62"/>`}
A[3]+=bay('M796 170 836 136 876 170 860 190H812Z',9,6)+`<g transform="translate(836 190)"><path d="M-24 0V-24M24 0V-24M-24-7H24" stroke="${fg}" stroke-width="4"/><path d="M-40-20Q-14-30 0-54 14-30 40-20Z" fill="${sun}"/><path d="M0-54Q14-30 40-20H4Z" fill="${fg}" opacity=".35"/></g>`;
A[4]=bentuk('M-60 234Q240 214 480 232T1060 218v42H-60Z',fg)+nyiur(932,226,132,fg)+nyiur(890,230,84,fg,-1)}
if(mo==='balon'){A[3]+=bentuk('M-60 216Q200 184 420 210T820 204 1060 190v70H-60Z',h2);for(const [x,y,z,c1,c2] of [[842,78,1.12,sun,s1],[470,62,.62,h2,s1],[935,48,.5,s1,sun]] as const){const d='M0-46C34-46 46-20 40 4 35 23 14 36 9 48L6 73H-6L-9 48C-14 36-35 23-40 4-46-20-34-46 0-46Z';A[3]+=`<g transform="translate(${x} ${y}) scale(${z})">${bay(d,16,12)}<path d="M0-46C34-46 46-20 40 4 35 23 14 36 9 48H-9C-14 36-35 23-40 4-46-20-34-46 0-46Z" fill="${c1}"/><path d="M0-46C15-46 21-20 18 4 15 24 7 38 4 48H-4C-7 38-15 24-18 4-21-20-15-46 0-46Z" fill="${c2}"/><path d="M8-46C34-44 46-20 40 4 35 23 14 36 9 48H4C16 30 30 14 28-8 27-26 20-40 8-46Z" fill="#0B1A22" opacity=".2"/><path d="M-8 48-6 62M8 48 6 62" stroke="${fg}" stroke-width="1.600"/><path d="M-8 61H8L6 73H-6Z" fill="${fg}"/></g>`}}
if(mo==='kereta'){A[3]+=bentuk('M-60 218Q220 190 460 214T1060 202v58H-60Z',h2)+bay('M380 150H1060V186H380Z',5,8)+`<path d="M380 178H1060V186H380Z" fill="${fg}"/>`;for(let x=392;x<1060;x+=52)A[3]+=`<path d="M${x} 186h52v46h-9q0-32-17-32t-17 32h-9Z" fill="${fg}"/>`;
for(let i=0;i<5;i++){const x=560+i*98;A[3]+=`<rect x="${x}" y="149" width="94" height="27" rx="3" fill="${sun}"/><rect x="${x}" y="167" width="94" height="4" fill="${s1}"/><rect x="${x}" y="172" width="94" height="4" fill="#0B1A22" opacity=".25"/>`;for(let j=0;j<5;j++)A[3]+=`<rect x="${x+8+j*17}" y="154" width="11" height="9" rx="1.500" fill="${s1}"/>`}A[3]+=`<path d="M562 149Q536 152 530 176H562Z" fill="${sun}"/><path d="M556 154Q546 156 543 164H556Z" fill="${fg}"/>`}
if(mo!=='sawah'){A[4]=bentuk('M-60 230Q200 212 430 230T1060 216v44H-60Z',fg);for(let x=-40;x<1050;x+=13+r()*20)A[4]+=pohon(x,234,x<250||x>880?16+r()*30:7+r()*9,fg)}}
return A.map((a,i)=>`<svg class="lp" style="--k:${i}" viewBox="0 0 1000 240" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${a}</svg>`).join('')}

const simpanan = new Map<number, string>()

/** Lima lapis SVG untuk satu bulan (0 sampai 11). */
export function seni(bulan: number): string {
  let hasil = simpanan.get(bulan)
  if (!hasil) simpanan.set(bulan, (hasil = gambar(bulan)))
  return hasil
}
