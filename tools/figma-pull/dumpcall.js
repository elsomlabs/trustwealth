const R2=v=>Math.round(v*100)/100;
const C255=c=>[Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255)];
const VECT=new Set(['VECTOR','ELLIPSE','STAR','LINE','POLYGON','BOOLEAN_OPERATION']);
const SVG={}; const IMGS={};
function paints(ps){ if(!ps||ps===figma.mixed) return []; const out=[];
 for(const p of ps){ if(p.visible===false) continue;
  if(p.type==='SOLID') out.push({c:C255(p.color),a:R2(p.opacity??1)});
  else if(p.type==='IMAGE'){ out.push({img:(p.imageHash||'').slice(0,10),m:p.scaleMode}); }
  else if(p.type.startsWith('GRADIENT')) out.push({g:p.type,t:p.gradientTransform,st:p.gradientStops.map(s=>[...C255(s.color),R2(s.color.a*(p.opacity??1)),R2(s.position)])});
 } return out; }
async function dump(n,ox,oy){
 const o={id:n.id,n:n.name.slice(0,60),t:n.type.slice(0,3),x:R2(n.x-ox),y:R2(n.y-oy),w:R2(n.width),h:R2(n.height)};
 if(!n.visible) o.hid=1;
 if('fills' in n){const f=paints(n.fills); if(f.length) o.f=f; for(const p of f) if(p.img) IMGS[p.img]=n.id;}
 if('strokes' in n){const s=paints(n.strokes).filter(p=>p.c); const sw=n.strokeWeight;
   if(s.length&&(sw===figma.mixed||sw>0)){o.s=s; o.sw=(sw===figma.mixed||('strokeTopWeight' in n&&(n.strokeTopWeight!==n.strokeBottomWeight||n.strokeLeftWeight!==n.strokeRightWeight||n.strokeTopWeight!==n.strokeLeftWeight)))?[n.strokeTopWeight,n.strokeRightWeight,n.strokeBottomWeight,n.strokeLeftWeight]:sw;}}
 if('cornerRadius' in n){const r=n.cornerRadius; if(r===figma.mixed) o.rad=[n.topLeftRadius,n.topRightRadius,n.bottomRightRadius,n.bottomLeftRadius]; else if(r) o.rad=r;}
 if('effects' in n&&n.effects.length){const fx=[]; for(const e of n.effects){ if(e.visible===false) continue; const t={DROP_SHADOW:'D',INNER_SHADOW:'I',LAYER_BLUR:'L',BACKGROUND_BLUR:'B'}[e.type]; if(!t) continue; const x={t,b:e.radius}; if(e.color){x.c=[...C255(e.color),R2(e.color.a)]; x.x=e.offset.x; x.y=e.offset.y; x.sp=e.spread||0;} fx.push(x);} if(fx.length) o.fx=fx;}
 if('clipsContent' in n&&n.clipsContent&&n.type!=='GROUP') o.clip=1;
 if('opacity' in n&&n.opacity<1) o.op=R2(n.opacity);
 if(n.rotation) o.rot=R2(n.rotation);
 if(n.isMask) o.mask=1;
 if(VECT.has(n.type)){ o.vec=1; if(n.visible){ try{ SVG[n.id]=await n.exportAsync({format:'SVG_STRING'});}catch(e){} } }
 if(n.type==='TEXT'){
  o.c=n.characters; o.al={LEFT:'L',CENTER:'C',RIGHT:'R',JUSTIFIED:'J'}[n.textAlignHorizontal]; o.ar={WIDTH_AND_HEIGHT:'W',HEIGHT:'H',NONE:'N',TRUNCATE:'T'}[n.textAutoResize];
  o.seg=n.getStyledTextSegments(['fontName','fontSize','fills','letterSpacing','lineHeight','textCase']).map(s=>({i:[s.start,s.end],font:s.fontName.family+'/'+s.fontName.style,fs:s.fontSize,fill:paints(s.fills),ls:R2(s.letterSpacing.unit==='PIXELS'?s.letterSpacing.value:s.letterSpacing.value*s.fontSize/100),lh:s.lineHeight.unit==='AUTO'?'auto':R2(s.lineHeight.unit==='PIXELS'?s.lineHeight.value:s.lineHeight.value*s.fontSize/100),case:s.textCase}));
 } else if('children' in n && !VECT.has(n.type)){
  const gx=n.type==='GROUP'?n.x:0, gy=n.type==='GROUP'?n.y:0;
  o.k=[]; for(const c of n.children) o.k.push(await dump(c,gx,gy));
 }
 return o;
}

const home=await figma.getNodeByIdAsync('9:2'); const hb=home.absoluteBoundingBox;
const frames=[]; for(const id of IDS) frames.push(await dump(await figma.getNodeByIdAsync(id),0,0));
const canvas=[]; const skipped=[];
if(CANVAS){for(const c of figma.currentPage.children){ if(c.id==='9:2') continue; const b=c.absoluteBoundingBox; if(!b) continue;
 const ix=Math.max(0,Math.min(b.x+b.width,hb.x+hb.width)-Math.max(b.x,hb.x)), iy=Math.max(0,Math.min(b.y+b.height,hb.y+hb.height)-Math.max(b.y,hb.y));
 if(ix*iy<=0) continue; const frac=ix*iy/(b.width*b.height);
 if(frac<0.5){skipped.push({id:c.id,n:c.name,frac:R2(frac)}); continue;}
 canvas.push(await dump(c,home.x,home.y)); }}
const out={frames,canvas,skipped,order:figma.currentPage.children.map(c=>c.id),homeOrder:home.children.map(c=>c.id),IMGS};
if(WITHSVG) out.SVG=SVG; else out.svgIds=Object.keys(SVG);
return JSON.stringify(out);