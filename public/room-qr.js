// QR Model 2, version 4-L, byte mode, mask 0. Local encoder for short ASCII invitation URLs.
// 80 data codewords + 20 Reed-Solomon codewords, one block.
export function qrMatrix(text){
 if(typeof text!=='string'||text.length>78||/[^\x00-\x7f]/.test(text))throw Error('Invitasjonslenken er for lang for QR-koden.');
 const bits=[],push=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
 push(4,4);push(text.length,8);for(const c of text)push(c.charCodeAt(0),8);
 push(0,Math.min(4,640-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>2*a+b,0));
 for(let i=0;data.length<80;i++)data.push(i%2?17:236);
 function mul(a,b){let r=0;while(b){if(b&1)r^=a;b>>>=1;a=(a<<1)^((a&128)?0x11d:0)}return r}
 let g=[1],root=1;for(let i=0;i<20;i++){const h=Array(g.length+1).fill(0);for(let j=0;j<g.length;j++){h[j]^=g[j];h[j+1]^=mul(g[j],root)}g=h;root=mul(root,2)}
 const rem=[...data,...Array(20).fill(0)];for(let i=0;i<80;i++){const f=rem[i];for(let j=0;j<g.length;j++)rem[i+j]^=mul(g[j],f)}
 const words=[...data,...rem.slice(80)],n=33,m=Array.from({length:n},()=>Array(n).fill(null));
 for(const [y,x] of [[0,0],[0,26],[26,0]])for(let dy=-1;dy<=7;dy++)for(let dx=-1;dx<=7;dx++){
 const r=y+dy,c=x+dx;if(r<0||c<0||r>=n||c>=n)continue;
 m[r][c]=((dy>=0&&dy<=6&&(dx===0||dx===6))||(dx>=0&&dx<=6&&(dy===0||dy===6))||(dy>=2&&dy<=4&&dx>=2&&dx<=4));}
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)m[26+y][26+x]=Math.max(Math.abs(x),Math.abs(y))!==1;
 for(let i=8;i<n-8;i++){if(m[i][6]===null)m[i][6]=i%2===0;if(m[6][i]===null)m[6][i]=i%2===0}
 const fmt=0x77c4;for(let i=0;i<15;i++){const v=!!((fmt>>i)&1);m[i<6?i:i<8?i+1:n-15+i][8]=v;m[8][i<8?n-1-i:i===8?7:14-i]=v}m[n-8][8]=true;
 let k=0,up=true;for(let col=n-1;col>0;col-=2){if(col===6)col--;for(let t=0;t<n;t++){const r=up?n-1-t:t;for(const c of [col,col-1]){if(m[r][c]!==null)continue;const bit=k<words.length*8?((words[k>>3]>>(7-(k&7)))&1):0;k++;m[r][c]=Boolean(bit^((r+c)%2===0?1:0))}}up=!up}
 return m;
}
export function invitationUrl(code){if(!/^[A-F0-9]{16}$/.test(code))throw Error('Ugyldig spillkode.');return 'https://jula2026-1754b.web.app/multi.html?room='+code}
export function qrSvg(text){const m=qrMatrix(text);let d='';for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 41 41" role="img" aria-label="Skann QR-koden for å bli med i spillrommet" shape-rendering="crispEdges"><rect width="41" height="41" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}
