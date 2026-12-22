const paths={
 home:'M3 10 12 3l9 7v11H3z M9 21v-8h6v8',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5Q17 3 12 6v15',
 chart:'M4 20v-7m7 7V4m7 16V9',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1',
 bulb:'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4',
 swap:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 check:'m4 12 5 5L20 6',arrow:'M3 12h18m-7-7 7 7-7 7',
 target:'M21 12a9 9 0 1 1-9-9m4 9a4 4 0 1 1-4-4m0 4 9-9m-4 4V3m0 4h4',
 lesson:'M4 5h16v14H4z M8 9h8M8 13h6',
 play:'M6 4l14 8-14 8z',
 shield:'M12 3l8 4v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V7z'
};
function icon(k){return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
const suits='万条筒', cn='一二三四五六七八九';
function label(t){return t%9+1+suits[Math.floor(t/9)]}
const red='#bf2923',blue='#193c77',green='#00704f';
let showIdx=false;
try{showIdx=localStorage.getItem('quetang-idx')==='1'}catch{}
function bamboo(x,y,scale,color,rot=0){
 return '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+scale+')" fill="'+color+'"><rect x="-4" y="-11" width="8" height="22" rx="3"/>'+[-10,0,10].map(p=>'<rect x="-7" y="'+(p-2)+'" width="14" height="4" rx="2"/>').join('')+'<path stroke="white" d="M-2-8v6m0 4v6"/></g>';
}
function face(t){
 const n=t%9+1;
 let art='';
 if(t<9) art='<g font-family="KaiTi,STKaiti,serif" text-anchor="middle" font-weight="900"><text x="30" y="36" font-size="38" fill="#182724">'+cn[n-1]+'</text><text x="30" y="73" font-size="40" fill="'+red+'">萬</text></g>';
 else if(t===9) art='<path fill="'+green+'" d="M28 22Q17 2 9 18L3 23l10-1Q11 51 37 51L21 74l22-14 10 13-6-32Z"/><path fill="'+blue+'" d="M16 25Q44 26 48 58Q20 44 16 25"/><circle cx="15" cy="16" r="3" fill="white"/><path stroke="'+red+'" stroke-width="4" d="M13 10 9 4m11 7 2-7m7 46-9 11h-8"/>';
 else if(t===16){
  // 经典 W/M 形八条，手机小屏也能一眼和六条/九条区分
  art=[
   bamboo(13,20,.78,green),bamboo(47,20,.78,green),
   bamboo(23,22,.72,green,-28),bamboo(37,22,.72,green,28),
   bamboo(13,59,.78,green),bamboo(47,59,.78,green),
   bamboo(23,57,.72,green,28),bamboo(37,57,.72,green,-28)
  ].join('');
 }else{
  const coords=[[],[[30,40]],[[30,22],[30,58]],[[15,16],[30,40],[45,64]],[[16,23],[44,23],[16,57],[44,57]],[[15,16],[45,16],[30,40],[15,64],[45,64]],...[6,7,8,9].map(v=>Array.from({length:v},(_,i)=>v===8?[16+28*(i%2),11+19*(i>>1)]:v===9?[12+18*(i%3),16+24*Math.floor(i/3)]:v===7&&i<3?[12+i*18,10+i*6]:[17+26*((i+v)%2),(v===7?43:15)+(v===7?24:25)*Math.floor((i-v%2*3)/2)]))][n];
  coords.forEach(([x,y],i)=>{
   const c=(n===5&&i===2||n===7&&i<3||n===6&&i>=2||n===3&&i===2||n===9&&i>=6)?red:(n===2&&i===0||n===3&&!i||n===4&&(i===1||i===2)||n===6||n===9&&i<3||n===1)?green:blue;
   if(t>=18){
    const r=[0,24,13,11,11,10,10,8,8.6,8][n];
    art+='<g transform="translate('+x+' '+y+') scale('+r/10+')" fill="'+c+'"><circle r="10"/><circle r="6.3" stroke="ivory" stroke-width="1.25"/><circle r="2" fill="ivory"/><circle r="8.3" stroke="white" stroke-width=".7" opacity=".65" stroke-dasharray="1 1.6"/>'+(n===1?'<circle r="4" fill="'+red+'" stroke="white"/><circle r="1.5" fill="white"/>':'')+'</g>';
   }else art+=bamboo(x,y,n>6?.72:n>4?.86:1,c===blue?green:c);
  });
 }
 const badge=showIdx?'<i class="idx" aria-hidden="true">'+(t%9+1)+'</i>':'';
 return badge+'<svg viewBox="0 0 60 80" aria-hidden="true">'+art+'</svg>';
}
function tile(t,cls=''){return '<span class="tile '+cls+'" title="'+label(t)+'" aria-label="'+label(t)+'">'+face(t)+'</span>'}
// 按花色自动加微间距的手牌渲染
function handTiles(arr,highlight=[],markNew=[]){
 const newPool=markNew.slice();
 return arr.map((t,i)=>{
  const gap=i>0&&Math.floor(arr[i-1]/9)!==Math.floor(t/9)?' suit-gap':'';
  const hi=Array.isArray(highlight)&&highlight.includes(t)?' lit':'';
  let isNew='';
  const ni=newPool.indexOf(t);
  if(ni>=0){newPool.splice(ni,1);isNew=' new-tile';}
  return tile(t,(gap+hi+isNew).trim());
 }).join('');
}
function miniDraws(pairs){
 return '<span class="mini-draws">'+pairs.map(([t,n])=>'<span class="mini-item">'+tile(t,'mini')+'<em>×'+n+'</em></span>').join('')+'</span>';
}
