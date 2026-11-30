'use strict';
const $ = id => document.getElementById(id);
const svg = $('circle');
const X=246,Y=248,R=157;
let angle=480,dragging=false,frameId=null,lastFrame=0;
const notable=[0,30,45,60,90,120,135,150,180,210,225,240,270,300,315,330];
const radLabels=['0 / 2π','π/6','π/4','π/3','π/2','2π/3','3π/4','5π/6','π','7π/6','5π/4','4π/3','3π/2','5π/3','7π/4','11π/6'];
const loc=(n)=>Object.is(n,-0)?0:n;
const mod=(a,n)=>((a%n)+n)%n;
const xy=(d,r=R)=>[X+r*Math.cos(d*Math.PI/180),Y-r*Math.sin(d*Math.PI/180)];
const line=(x1,y1,x2,y2,color,width=1,dash='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
const circle=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const text=(x,y,content,color='#d9e2ed',size=12)=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" font-family="system-ui">${content}</text>`;
const fmt=n=>Math.abs(n)<1e-10?'0':loc(n).toLocaleString('pt-BR',{maximumFractionDigits:4});
const gcd=(a,b)=>b?gcd(b,a%b):a;
function rad(d){if(d===0)return '0 rad';if(!Number.isInteger(d))return fmt(d*Math.PI/180)+' rad';const g=gcd(Math.abs(d),180),n=d/g,k=180/g;return (n===1?'':n===-1?'−':n)+'π'+(k===1?'':'/'+k)+' rad'}
function exact(v){if(!Number.isFinite(v))return 'Indefinida';let table=[[0,'0'],[0.5,'1/2'],[Math.SQRT1_2,'√2/2'],[Math.sqrt(3)/2,'√3/2'],[1,'1'],[1/Math.sqrt(3),'√3/3'],[Math.sqrt(3),'√3']];const found=table.find(([n])=>Math.abs(Math.abs(v)-n)<1e-9);return found?(v < -1e-9?'−':'')+found[1]:fmt(v)}
// A full circle requires two SVG arcs: a single A command cannot represent 360°.
function arc(degrees,r,color,width=2){if(degrees<=0)return '';if(degrees>=360)return `<circle cx="${X}" cy="${Y}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;let p=xy(0,r),q=xy(degrees,r);return `<path d="M${p.join(' ')} A${r} ${r} 0 ${degrees>180?1:0} 0 ${q.join(' ')}" fill="none" stroke="${color}" stroke-width="${width}"/>`}
let base=`<circle cx="${X}" cy="${Y}" r="${R}" fill="#0b1321" stroke="#a2acbb" stroke-width="1.7"/>`+line(40,Y,454,Y,'#64748b')+line(X,40,X,456,'#64748b');
for(let d=0;d<360;d+=5)base+=line(...xy(d),...xy(d,notable.includes(d)?R-9:R-4),'#64748b');
notable.forEach((d,i)=>{let p=xy(d),q=xy(d,R-23),t=xy(d,R+28);base+=circle(...p,2.4,'#d8e2ef')+text(q[0],q[1]+4,d+'°','#e8edf5',11)+text(t[0],t[1]+4,radLabels[i],'#c5d1e1',12)});
base+=text(X+15,28,'Y','#4ce1aa',13)+text(465,Y-13,'X','#f280d8',13);
// Normalized coordinate markers for conventional unit-circle values.
for(const n of [-1,-Math.sqrt(3)/2,-Math.SQRT1_2,-0.5,0.5,Math.SQRT1_2,Math.sqrt(3)/2,1])base+=circle(X+n*R,Y,2.4,'#f280d8')+circle(X,Y-n*R,2.4,'#4ce1aa');
$('base').innerHTML=base;
function setAngle(value){if(!Number.isFinite(value)||Math.abs(value)>1e9)return;angle=Math.round(value*10000)/10000;update()}
function update(){let first=mod(angle,360);if(Math.abs(first-360)<1e-8||Math.abs(first)<1e-8)first=0;let alpha=first<=90?first:first<=180?180-first:first<=270?first-180:360-first;
const radian=first*Math.PI/180,s=Math.sin(radian),c=Math.cos(radian),t=Math.abs(c)<1e-10?NaN:s/c;
const p=xy(first),q=xy(alpha);let output='';
if($('show-first').checked)output+=arc(first,R+14,'#ffb45f',3);
if($('show-reduction').checked){output+=line(X,Y,...q,'#71b9ff',4,'7 7')+arc(alpha,44,'#71b9ff',3)+circle(...q,5,'#71b9ff');if(first!==alpha)output+=line(...p,...q,'#71b9ff',1.5,'4 7')}
if($('show-cos').checked){output+=line(...p,p[0],Y,'#f280d8',1.5,'4 4')+line(X,Y,p[0],Y,'#f280d8',5);if(Math.abs(c)>.13)output+=text((X+p[0])/2,Y+20,'cos θ','#f280d8',12)}
if($('show-sin').checked){output+=line(...p,X,p[1],'#4ce1aa',1.5,'4 4')+line(X,Y,X,p[1],'#4ce1aa',5);if(Math.abs(s)>.13)output+=text(X-28,(Y+p[1])/2,'sen θ','#4ce1aa',12)}
// The tangent ray is drawn against the vertical line x = 1; a finite clipped segment indicates large values.
if($('show-tan').checked){const tx=X+R;output+=line(tx,27,tx,470,'#ff786c',1,'4 6');if(Number.isFinite(t)) {const ty=Y-R*t,clippedY=Math.max(29,Math.min(467,ty));output+=line(tx,Y,tx,clippedY,'#ff786c',5)+circle(tx,clippedY,4,'#ff786c');if(Math.abs(ty-clippedY)<.1)output+=line(X,Y,tx,ty,'#ff786c',1.5,'5 6');else output+=text(tx+24,clippedY<Y?42:462,clippedY<Y?'↑':'↓','#ff786c',20)}else output+=text(tx+45,60,'indef.','#ff786c',12)}
output+=arc(first,28,'#f2dc72',2.5)+line(X,Y,...p,'#fff',3.3)+circle(...p,6,'#fff')+circle(X,Y,3,'#fff');{let lbl=(Math.round(angle*10)/10).toString().replace('.',',')+'°',w=lbl.length*8+46,b=xy(first,R+100),bx=Math.min(Math.max(b[0],w/2-36),536-w/2),by=Math.min(Math.max(b[1],-24),524),t=xy(first,R+12),s0=xy(first,R+78),dx=t[0]-s0[0],dy=t[1]-s0[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,h1=[t[0]-ux*9-uy*5,t[1]-uy*9+ux*5],h2=[t[0]-ux*9+uy*5,t[1]-uy*9-ux*5];output+=`<g pointer-events="none"><line x1="${s0[0]}" y1="${s0[1]}" x2="${t[0]-ux*6}" y2="${t[1]-uy*6}" stroke="#f8fafc" stroke-width="2"/><polygon points="${t.join(',')} ${h1.join(',')} ${h2.join(',')}" fill="#f8fafc"/><rect x="${bx-w/2}" y="${by-13}" width="${w}" height="26" rx="8" fill="#f8fafc"/><text x="${bx}" y="${by+5}" text-anchor="middle" font-size="14" font-weight="700" fill="#0b0f19">θ = ${lbl}</text></g>`}$('dynamic').innerHTML=output;
$('angle-slider').value=angle>=-720&&angle<=1080?angle:angle<-720?-720:1080;
$('first-value').textContent=fmt(first)+'°';$('first-rad').textContent=rad(first);$('reduction-value').textContent=fmt(alpha)+'°';$('reduction-rad').textContent=rad(alpha);
for(const [key,v] of [['sin',s],['cos',c],['tan',t]]){$(key+'-exact').textContent=exact(v);$(key+'-decimal').textContent=Number.isFinite(v)?'≈ '+fmt(v):'Divisão por zero'}
const onAxis=first%90===0,quadrant=onAxis?'Sobre um eixo':Math.ceil(first/90)+'º quadrante';$('quadrant').textContent=quadrant;$('turns').textContent='Voltas completas: '+Math.floor(angle/360);
const reduction=first<=90?fmt(first)+'°':first<=180?'180° − '+fmt(first)+'°':first<=270?fmt(first)+'° − 180°':'360° − '+fmt(first)+'°';const sign=v=>v < -1e-10?'−':'';
let instructions=[`Primeira determinação: ${fmt(angle)}° = ${Math.floor(angle/360)} × 360° + ${fmt(first)}°`,`Localização: ${quadrant}.`,`Ângulo de referência: α = ${reduction} = ${fmt(alpha)}°.`,`sen(${fmt(angle)}°) = ${sign(s)}sen(${fmt(alpha)}°) = ${exact(s)}.`,`cos(${fmt(angle)}°) = ${sign(c)}cos(${fmt(alpha)}°) = ${exact(c)}.`,Number.isFinite(t)?`tan(${fmt(angle)}°) = sen θ / cos θ = ${exact(t)}.`:`tan(${fmt(angle)}°) não definida: cos θ = 0.`];
$('steps-list').replaceChildren(...instructions.map(t=>{let li=document.createElement('li');li.textContent=t;return li}));
}
function stop(){if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;lastFrame=0;$('animate').textContent='▶ Animar rotação'}
function movePointer(e){const transform=svg.getScreenCTM();if(!transform)return;let point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;point=point.matrixTransform(transform.inverse());let target=mod(Math.atan2(Y-point.y,point.x-X)*180/Math.PI,360),first=mod(angle,360),delta=mod(target-first+180,360)-180;setAngle(Math.round(angle+delta));$('angle').value=angle}
svg.addEventListener('pointerdown',e=>{stop();dragging=true;svg.setPointerCapture(e.pointerId);movePointer(e)});
svg.addEventListener('pointermove',e=>{if(dragging)movePointer(e)});svg.addEventListener('pointerup',()=>dragging=false);svg.addEventListener('pointercancel',()=>dragging=false);
$('angle').addEventListener('input',e=>{stop();if(e.target.value.trim()!=='')setAngle(Number(e.target.value))});$('angle-slider').addEventListener('input',e=>{stop();setAngle(Number(e.target.value));$('angle').value=angle});
for(const id of ['show-sin','show-cos','show-tan','show-first','show-reduction'])$(id).addEventListener('change',update);
for(const d of [-120,0,30,45,60,90,120,135,150,180,210,225,240,270,300,315,330,360,480,765]){let button=document.createElement('button');button.type='button';button.textContent=d+'°';button.addEventListener('click',()=>{stop();setAngle(d);$('angle').value=d});$('quick').append(button)}
function animate(ts){if(frameId===null)return;if(lastFrame){setAngle(angle+(ts-lastFrame)*.015);$('angle').value=angle.toFixed(1)}lastFrame=ts;frameId=requestAnimationFrame(animate)}
$('animate').addEventListener('click',()=>{if(frameId!==null){stop();return}$('animate').textContent='⏸ Pausar rotação';frameId=requestAnimationFrame(animate)});
update();

document.getElementById('show-results').addEventListener('change',e=>document.querySelector('.graph-body').classList.toggle('no-results',!e.target.checked));
