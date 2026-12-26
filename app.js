import * as THREE from './vendor/three.module.min.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {getPlotDetails,formatArea} from './plot-details.js';
import {amenities,groups,models,wallSegments,drainPaths,sewerPaths} from './amenities.js';
import {drainGeometry,lightModels,lightPositions,buildWaterModels,sewerModels,roadsideDrains,strip} from './infrastructure.js';
import {internalRoads,detailedBoxes,pitchedRoofs,slides,gardenPath,flowerBeds,closeups} from './realism.js';
const byId=id=>document.getElementById(id);
const plots=[];
const add=(n,points)=>plots.push({n,points,center:[points.reduce((s,p)=>s+p[0],0)/points.length,points.reduce((s,p)=>s+p[1],0)/points.length]});
function column(x1,x2,rows,numbers,bottom){numbers.forEach((n,i)=>{let ya=rows[i],yb=rows[i+1],yl=yb,yr=yb;if(i===numbers.length-1&&bottom){yl=bottom[0];yr=bottom[1]}add(n,[[x1,ya],[x2,ya],[x2,yr],[x1,yl]])})}
const range=(a,b)=>Array.from({length:Math.abs(b-a)+1},(_,i)=>a+Math.sign(b-a)*i);
column(898,962,[97,137,178,219,261,302,343],range(1,6));
add(7,[[1009,384],[1066,384],[1060,467],[1009,467]]);
add(8,[[962,384],[1009,384],[1009,467],[962,467]]);
column(898,962,[384,426,467,508,550,592,633,674,716,757,798,884],range(9,19),[877,884]);
column(790,857,[95,137,178,219,261,302,343,384,426,467,508,550,592,633,674,716,757,798,873],range(37,20),[866,873]);
column(724,790,[385,426,467,508,550,592,633,674,716,757,798,866],range(38,48),[860,866]);
column(619,684,[389,426,467,508,550,592,633,674,716,757,798,853],range(59,49),[846,853]);
column(554,619,[389,426,467,508,550,592,633,674,716,757,798,846],range(60,70),[839,846]);
column(449,513,[389,426,467,508,550,592,633,674,716,757,834],range(80,71),[827,834]);
column(383,449,[389,426,467,508,550,592,633,674,716,757,827],range(81,90),[820,827]);
column(278,344,[470,508,550,592,633,674,716,757,815],range(98,91),[809,815]);
column(212,278,[470,508,550,592,633,674,716,757,809],range(99,106),[802,809]);
add(107,[[213,939],[286,948],[286,988],[213,988]]);
add(108,[[213,988],[286,988],[286,1027],[213,1027]]);
add(109,[[213,1027],[286,1027],[286,1074],[213,1070]]);
column(59,159,[470,525,580,635,690,748],range(114,110));
plots.sort((a,b)=>a.n-b.n);
if(plots.length!==114||new Set(plots.map(p=>p.n)).size!==114)throw Error('Plot geometry validation failed.');
const plotMap=new Map(plots.map(p=>[p.n,p]));
let fallback=null;
let summaryDismissed=false,dragMode='move',expandedMap=false;
const compactMap=()=>window.innerWidth<=780||expandedMap;
const mapMagnification=width=>width<=780?1.67:1.22;
const VIEW_CENTER=[690,610],CLOSE_CENTER=[590,585];
const VIEW_BOUNDS=[[59,470],[303,470],[338,385],[789,385],[789,93],[930,95],[937,70],[1085,102],[1023,890],[1085,897],[1130,875],[1145,845],[1184,137],[1318,166],[1264,1174],[1131,1174],[1132,1100],[1111,1052],[1066,1034],[289,960],[289,1075],[158,1072],[158,750],[59,750]];
let lightingMode='night',lightingRig=null,selectedMaterial=null,selectedOutlineMaterial=null,soldMaterial=null,soldSelectedMaterial=null,soldOutlineMaterial=null;
const inventory={sold:new Set(),loaded:false,stale:false,canEdit:false,supportsCode:false,configured:false};
const isSold=p=>inventory.sold.has(typeof p==='number'?p:p.n);
const plotStatus=p=>isSold(p)?'Sold':inventory.loaded&&!inventory.stale?'Not marked sold':'Status unconfirmed';
const LIFT_PLAN=29,LIFT_WORLD=4.205;
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
plots.forEach(p=>p.lift=0);
let selected=null, scene,camera,renderer,controls,touring=false,raf=0,dragStart,ready=false,hovered=null;
const stage=byId('stage'), viewport=byId('viewport'), detail=byId('details'), sidebar=byId('sidebar');
const contact=number=>'https://wa.me/918374334443?text='+encodeURIComponent('Hello Acres to Squares, I am interested in YARVIKA plot '+number+'. Please confirm its availability, dimensions and price.');
function mobileOpen(){if(compactMap()){sidebar.classList.add('open');byId('mobile-panel').textContent='Close details'}}
function setDragMode(mode){dragMode=mode==='rotate'?'rotate':'move';const btn=byId('drag-mode'),moving=dragMode==='move';btn.textContent=moving?'Move':'Rotate';btn.setAttribute('aria-pressed',String(moving));btn.setAttribute('aria-label','Drag mode: '+dragMode+'. Switch to '+(moving?'rotate':'move')+'.');btn.classList.toggle('view-active',moving);document.querySelector('.hint').textContent='Drag to '+dragMode+' · pinch to zoom · tap any plot';if(controls){controls.mouseButtons.LEFT=moving?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;controls.touches.ONE=moving?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;}if(fallback)fallback.draw();}
byId('drag-mode').onclick=()=>setDragMode(dragMode==='move'?'rotate':'move');
function expandMap(value){expandedMap=!!value;document.body.classList.toggle('map-expanded',expandedMap);const btn=byId('expand-map');btn.textContent=expandedMap?'Exit large':'Expand';btn.setAttribute('aria-pressed',String(expandedMap));btn.setAttribute('aria-label',expandedMap?'Exit expanded map':'Expand map to full screen');btn.classList.toggle('view-active',expandedMap);sidebar.classList.remove('open');byId('mobile-panel').textContent=selected?'Plot '+selected.n+' details':'Plots & amenities';if(expandedMap)setDragMode('move');updatePlotSummary();}
byId('expand-map').onclick=()=>expandMap(!expandedMap);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&expandedMap&&!document.querySelector('dialog[open]'))expandMap(false)});
function setLighting(mode){
 lightingMode=mode==='day'?'day':'night';document.body.dataset.lighting=lightingMode;
 byId('day-view').setAttribute('aria-pressed',String(lightingMode==='day'));byId('night-view').setAttribute('aria-pressed',String(lightingMode==='night'));
 if(lightingRig){const night=lightingMode==='night';lightingRig.hemi.intensity=night?.75:1.45;lightingRig.hemi.color.set(night?0x9dbdff:0xeaf4ff);lightingRig.hemi.groundColor.set(night?0x26364a:0x70835b);lightingRig.sun.intensity=night?.58:2.8;lightingRig.sun.color.set(night?0x9dbdff:0xffe7b9);scene.background.set(night?0x101e31:0xbfcdb4);scene.fog.color.copy(scene.background);renderer.toneMappingExposure=night?.96:1.03;lightingRig.nightGroup.visible=night;}
 if(selectedMaterial)selectedMaterial.emissiveIntensity=lightingMode==='night'?.73:.22; if(soldMaterial)soldMaterial.emissiveIntensity=lightingMode==='night'?.42:.12;if(soldSelectedMaterial)soldSelectedMaterial.emissiveIntensity=lightingMode==='night'?.8:.3;
 if(fallback)fallback.draw();
}
byId('day-view').onclick=()=>setLighting('day');byId('night-view').onclick=()=>setLighting('night');
function refreshPlotMaterials(){plots.forEach(p=>{if(!p.mesh||!p.outline||!p.baseMaterial||!selectedMaterial)return;const sold=isSold(p);p.mesh.material=sold?(p===selected?soldSelectedMaterial:soldMaterial):p===selected?selectedMaterial:p.baseMaterial;p.outline.material=sold?soldOutlineMaterial:p===selected?selectedOutlineMaterial:p.baseOutlineMaterial;if(!sold&&p!==selected)p.baseMaterial.color.set(p===hovered?0xd5df93:p.color);});}
function stepPlotLift(dt){
 let moving=false;const f=reducedMotion?1:1-Math.exp(-Math.min(60,Math.max(1,dt))/105);
 for(const p of plots){const target=p===selected?1:0;if(Math.abs(target-p.lift)>.002){p.lift+=(target-p.lift)*f;moving=true;}else p.lift=target;
  if(p.mesh&&p.label&&p.outline){p.mesh.scale.y=1+p.lift*LIFT_WORLD/.24;p.label.position.y=.83+p.lift*LIFT_WORLD;p.outline.position.y=p.lift*LIFT_WORLD;}
 }return moving;
}
function plotMetrics(d){
 const approx=d.estimated?'≈ ':'';
 return '<dl class="plot-metrics"><div><dt>Area (sq ft)</dt><dd>'+approx+formatArea(d.squareFeet)+'</dd></div><div><dt>Akkanams</dt><dd>'+approx+formatArea(d.akkanams)+'</dd></div><div class="facing-metric"><dt>Road-facing direction</dt><dd>'+d.roadSides.join(' / ')+'</dd></div></dl>';
}
function areaNote(d){
 return d.estimated?'Estimated from brochure dimensions'+(d.usedStripDepth?' using the marked strip depth.':'.')+' Verify against the official area schedule.':'Calculated from the printed brochure dimensions. Verify against the official area schedule.';
}
function updatePlotSummary(){
 const panel=byId('quick-plot-details');
 const visible=activePanel==='plots'&&!!selected&&!summaryDismissed;
 panel.hidden=!visible;stage.classList.toggle('has-plot-summary',visible);
}
byId('close-quick-plot').onclick=()=>{summaryDismissed=true;updatePlotSummary()};
function choose(n,{focus=false,show=true}={}){
 const p=plotMap.get(Number(n));if(!p)return;
 selected=p;summaryDismissed=false;setPanel('plots');refreshPlotMaterials();
 document.querySelectorAll('.plot-list button').forEach(b=>{b.classList.toggle('chosen',+b.dataset.plot===p.n);b.setAttribute('aria-pressed',String(+b.dataset.plot===p.n))});
 renderSelectedDetails(p);
 if(focus)focusPlot(p);
 if(fallback)fallback.animateSelection();
 if(compactMap()){sidebar.classList.remove('open');byId('mobile-panel').textContent='Plot '+p.n+' details';}else if(show)mobileOpen();
 updatePlotSummary();sidebar.scrollTo({top:0,behavior:reducedMotion?'auto':'smooth'});
}
function renderSelectedDetails(p){
 const d=getPlotDetails(p.n);
 const sold=isSold(p),status=plotStatus(p),canManage=inventory.configured&&(inventory.canEdit||inventory.supportsCode);
 const subtitle=d.roadSides.length>1?'Corner plot · '+d.roadSides.length+' road-facing sides':d.facing+'-facing plot';
 const roads=d.roads.map(r=>'<li><strong>'+r.direction+'</strong><span>'+r.feature+'</span></li>').join('');
 byId('search').value=p.n;
 detail.innerHTML='<div class="detail-card"><div class="detail-top"><h3>Plot '+p.n+'</h3><span class="plot-status '+(sold?'sold-status':'')+'">'+status+'</span></div><span class="selected-plot-tag">Highlighted on 3D map</span><p class="plot-subtitle">'+subtitle+'</p>'+plotMetrics(d)+'<div class="plot-dimensions"><div><span>Width</span><strong>'+d.width+'</strong></div><div><span>Depth</span><strong>'+d.depth+'</strong></div></div><ul class="plot-road-list">'+roads+'</ul><p class="plot-area-note">'+areaNote(d)+'</p><p class="plot-conversion">1 akkanam = 36 sq ft</p>'+(sold?'<div class="sold-notice">This plot has been marked sold.</div>':'<a class="primary" href="'+contact(p.n)+'" target="_blank" rel="noopener">Enquire on WhatsApp</a>')+(canManage?'<button class="manage-plot" id="manage-selected" type="button">Manage plot status</button>':'')+'<button id="center-plot">Focus on plot</button></div>';
 byId('quick-plot-heading').textContent='Plot '+p.n;
 const statusEl=byId('quick-plot-status');statusEl.textContent=status;statusEl.classList.toggle('sold-status',sold);
 byId('quick-plot-manage').hidden=!canManage;
 if(canManage)byId('manage-selected').onclick=()=>openInventory(p.n);

 byId('quick-plot-metrics').innerHTML=plotMetrics(d);
 byId('quick-plot-note').textContent=(d.estimated?'Estimated area · ':'Calculated area · ')+'1 akkanam = 36 sq ft. Verify official area.';
 byId('center-plot').onclick=()=>{focusPlot(p);if(compactMap()){sidebar.classList.remove('open');byId('mobile-panel').textContent='Plot '+p.n+' details'}};
}
function focusPlot(p){if(fallback){fallback.focus(p);return;}if(!ready)return;stopTour();const target=world(...p.center);const offset=camera.position.clone().sub(controls.target);controls.target.copy(new THREE.Vector3(target[0],0,target[1]));camera.position.copy(controls.target).add(offset);camera.zoom=p.zoom||Math.max(camera.zoom,Math.min(5,2.45*mapMagnification(viewport.clientWidth)/1.22));camera.updateProjectionMatrix();controls.update();}
const list=byId('plot-list');plots.forEach(p=>{const b=document.createElement('button');b.textContent=p.n;b.dataset.plot=p.n;b.setAttribute('aria-label','Plot '+p.n);b.setAttribute('aria-pressed','false');b.onclick=()=>choose(p.n,{focus:true});list.appendChild(b);});
function search(){const n=Number(byId('search').value.trim());if(!plotMap.has(n)){byId('search').setCustomValidity('Enter a plot number from 1 to 114.');byId('search').reportValidity();return;}byId('search').setCustomValidity('');choose(n,{focus:true});const btn=list.querySelector('[data-plot="'+n+'"]');if(btn)list.scrollTop=Math.max(0,btn.offsetTop-list.offsetTop-list.clientHeight/2);}
byId('search').addEventListener('input',()=>byId('search').setCustomValidity(''));byId('search').addEventListener('keydown',e=>{if(e.key==='Enter')search()});byId('find').onclick=search;
byId('source').onclick=()=>byId('plan-dialog').showModal();
function showSource(brochure){byId('plan-image').src=brochure?'brochure-layout.jpg':'layout-plan.jpeg';byId('plan-image').alt=brochure?'YARVIKA brochure layout and all sixteen project amenities':'Original YARVIKA plot layout, showing all 114 plots and proposed road widths';byId('source-plan').classList.toggle('source-active',!brochure);byId('source-brochure').classList.toggle('source-active',brochure)}
byId('source-plan').onclick=()=>showSource(false);byId('source-brochure').onclick=()=>showSource(true);
const renderViews=[
 {id:'night',name:'Night aerial',file:'architectural-night.jpg',caption:'Illustrative nighttime masterplan with warm streetlights, illuminated entrance and landscape lighting.'},
 {id:'aerial',name:'Aerial masterplan',file:'architectural-aerial.jpg',caption:'Complete 114-plot masterplan, including proposed roads, drains, water taps, streetlights and landscape.'},
 {id:'recreation',name:'Play area & hut',file:'architectural-recreation.jpg',caption:'Illustrative playground, shaded hut and rainwater harvesting area.'},
 {id:'entrance',name:'Entrance & utilities',file:'architectural-entrance.jpg',caption:'Illustrative grand entry arch, roadside drains, streetlights, water connections and sewer access.'},
 {id:'landscape',name:'Landscaped park',file:'architectural-landscape.jpg',caption:'Landscaped open space with a walking path, planted beds and seating.'}
];
function showRender(id){const r=renderViews.find(v=>v.id===id)||renderViews[0];byId('render-image').src=r.file;byId('render-image').alt=r.name+' — illustrative 3D architectural rendering';byId('render-caption').textContent=r.caption;document.querySelectorAll('.render-tab').forEach(b=>b.classList.toggle('source-active',b.dataset.render===r.id))}
renderViews.forEach(r=>{const b=document.createElement('button');b.className='render-tab';b.dataset.render=r.id;b.textContent=r.name;b.onclick=()=>showRender(r.id);byId('render-tabs').append(b)});
byId('render-button').onclick=()=>{showRender(lightingMode==='night'?'night':'aerial');byId('render-dialog').showModal()};
byId('close-render').onclick=()=>byId('render-dialog').close();
byId('render-dialog').addEventListener('click',e=>{if(e.target===byId('render-dialog'))byId('render-dialog').close()});
byId('close-plan').onclick=()=>byId('plan-dialog').close();byId('plan-dialog').addEventListener('click',e=>{if(e.target===byId('plan-dialog'))byId('plan-dialog').close()});
byId('mobile-panel').onclick=()=>{let open=sidebar.classList.toggle('open');byId('mobile-panel').textContent=open?'Close details':selected?'Plot '+selected.n+' details':'Plots & amenities'};
let selectedAmenity=null,activePanel='amenities';
const amenityMarkerMap=new Map(), amenityById=new Map(amenities.map(a=>[a.id,a]));
const markerLayer=byId('amenity-markers'),amenityList=byId('amenity-list');
function setPanel(panel){
 activePanel=panel;
 byId('plot-panel').hidden=panel!=='plots';
 byId('amenity-panel').hidden=panel!=='amenities';
 byId('tab-plots').setAttribute('aria-selected',String(panel==='plots'));
 byId('tab-amenities').setAttribute('aria-selected',String(panel==='amenities'));
 byId('panel-heading').textContent=panel==='plots'?'Find your plot.':'Explore YARVIKA.';
 byId('panel-description').textContent=panel==='plots'?'Select any plot to enquire directly.':'Discover the layout and brochure-listed amenities.';
 markerLayer.hidden=panel!=='amenities';
 updatePlotSummary();
 if(fallback)fallback.draw();
}
function selectAmenity(id,focus=false){
 const a=amenityById.get(id);if(!a)return;
 selectedAmenity=a;setPanel('amenities');
 amenityList.querySelectorAll('.amenity-row').forEach(b=>{b.classList.toggle('active',b.dataset.amenity===id);b.setAttribute('aria-pressed',String(b.dataset.amenity===id))});
 amenityMarkerMap.forEach((b,key)=>b.classList.toggle('active',key===id));
 byId('amenity-detail').innerHTML='<div class="amenity-card"><span class="tag">'+(a.at?'Illustrative location':'Project-wide feature')+'</span><h3>'+a.icon+' '+a.name+'</h3><p>'+a.description+'</p>'+(a.at?'<button id="amenity-focus">Focus on map</button>':'')+'</div>';
 if(a.at){byId('amenity-focus').onclick=()=>{focusPlot({center:a.at,zoom:['entrance','play','hut','rain','cctv','security'].includes(a.id)?3.4:2.4});if(compactMap()){sidebar.classList.remove('open');byId('mobile-panel').textContent='Plots & amenities'}};if(focus)focusPlot({center:a.at,zoom:['entrance','play','hut','rain','cctv','security'].includes(a.id)?3.4:2.4});}
 if(fallback)fallback.draw();mobileOpen();sidebar.scrollTo({top:0,behavior:'smooth'});
}
groups.forEach(group=>{const g=document.createElement('section');g.className='amenity-list-group';const h=document.createElement('h3');h.textContent=group;g.append(h);amenities.filter(a=>a.group===group).forEach(a=>{const b=document.createElement('button');b.className='amenity-row';b.dataset.amenity=a.id;b.setAttribute('aria-pressed','false');b.innerHTML='<span class="a-icon">'+a.icon+'</span><span class="a-title">'+a.name+'</span>'+(a.at?'<span class="a-pin" aria-hidden="true">●</span>':'');b.onclick=()=>selectAmenity(a.id,!!a.at);g.append(b)});amenityList.append(g)});
amenities.filter(a=>a.at).forEach(a=>{const b=document.createElement('button');b.className='amenity-marker'+(['play','hut','entrance','landscape','rain'].includes(a.id)?' major':'');b.setAttribute('aria-label',a.name+' (illustrative marker)');b.title=a.name;b.innerHTML='<span aria-hidden="true">'+a.icon+'</span><span class="marker-text">'+({entrance:'Grand entrance',play:'Play area',hut:'Hut',landscape:'Landscaped park',rain:'Rainwater harvesting'}[a.id]||a.name)+'</span>';b.onclick=()=>selectAmenity(a.id);markerLayer.append(b);amenityMarkerMap.set(a.id,b);});
byId('tab-plots').onclick=()=>setPanel('plots');byId('tab-amenities').onclick=()=>setPanel('amenities');
closeups.forEach(c=>{const b=document.createElement('button');b.className='closeup';b.textContent=c.label;b.onclick=()=>{selectAmenity(c.id,true);if(compactMap()){sidebar.classList.remove('open');byId('mobile-panel').textContent='Plots & amenities'}};byId('closeup-buttons').append(b)});
function markerPositions(project,W,H){
 if(activePanel!=='amenities')return;
 const offsets={cctv:[-22,-4],security:[28,8],entrance:[0,0],rain:[15,4],hut:[-7,0],play:[-4,-2]};
 amenities.filter(a=>a.at).forEach(a=>{const b=amenityMarkerMap.get(a.id),[x,y]=project(a.at, (a.id==='entrance'?49:['play','hut'].includes(a.id)?44:8)),off=offsets[a.id]||[0,0];b.style.left=(x+off[0])+'px';b.style.top=(y+off[1])+'px';b.style.display=(x<10||x>W-10||y<12||y>H-12)?'none':'flex'});
}
function frontage(p){
 let n=p.n;let xs=p.points.map(v=>v[0]),ys=p.points.map(v=>v[1]);if(n===7||n===8)return [p.center[0],Math.min(...ys)+3];
 const facingRight=(n>=20&&n<=37)||(n>=49&&n<=59)||(n>=71&&n<=80)||(n>=91&&n<=98)||(n>=110&&n<=114);
 return [facingRight?Math.max(...xs)-3:Math.min(...xs)+3,p.center[1]];
}
const allWaterModels=buildWaterModels(plots,frontage);
const fixtureModels=[...models,...detailedBoxes,...lightModels,...allWaterModels,...sewerModels];
let overlayMeshes={};
const S=.145, world=(x,y)=>[(x-690)*S,(y-610)*S];
let seed=137;function rand(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}
function mat(color,roughness=1){return new THREE.MeshStandardMaterial({color,roughness})}
function shape(points){let s=new THREE.Shape();points.forEach(([x,y],i)=>{let [u,v]=world(x,y);i?s.lineTo(u,-v):s.moveTo(u,-v)});s.closePath();return s}
function surface(points,material,height=0,depth=0){const geo=depth?new THREE.ExtrudeGeometry(shape(points),{depth,bevelEnabled:false}):new THREE.ShapeGeometry(shape(points));geo.rotateX(-Math.PI/2);const m=new THREE.Mesh(geo,material);m.position.y=height;m.receiveShadow=true;scene.add(m);return m}
function inset(points,f=.96){let cx=points.reduce((s,p)=>s+p[0],0)/points.length,cy=points.reduce((s,p)=>s+p[1],0)/points.length;return points.map(([x,y])=>[cx+(x-cx)*f,cy+(y-cy)*f])}
function canvasTexture(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function label(text,center,{size=4.3,bg=null,color='#f9fae9',height=.75,road=false}={}){
 const tex=canvasTexture(256,road?64:128,(c,w,h)=>{c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(26,12,w-52,h-24,22);c.fill()}c.font=(road?'600 35px Arial':'800 93px Arial');c.strokeStyle=road?'#454c45':'rgba(31,59,27,.92)';c.lineWidth=road?2:7;c.strokeText(text,w/2,h/2);c.fillStyle=color;c.fillText(text,w/2,h/2)});
 const [x,z]=world(...center);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false}));sp.position.set(x,height,z);sp.scale.set(size,size*(road?.25:.5),1);sp.renderOrder=8;scene.add(sp);return sp;
}
function flatLabel(text,center,rotation,width){const tex=canvasTexture(1024,128,(c,w,h)=>{c.fillStyle='#e5e7da';c.font='600 58px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2)});const [x,z]=world(...center);const geo=new THREE.PlaneGeometry(width,width/8);geo.rotateX(-Math.PI/2);geo.rotateY(rotation);const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));mesh.position.set(x,.16,z);scene.add(mesh)}
function line(points,material,y=.16){const pts=points.map(p=>{const [x,z]=world(...p);return new THREE.Vector3(x,y,z)});pts.push(pts[0].clone());const object=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),material);scene.add(object);return object}
function box(x,z,sx,sy,sz,c,rot=0,y=0){let m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(c));m.position.set(x,y+sy/2,z);m.rotation.y=rot;m.receiveShadow=true;m.castShadow=true;scene.add(m);return m}
function naturalTexture(kind){
 const t=canvasTexture(512,512,(c,w,h)=>{
  const base=kind==='grass'?'#839c57':kind==='ground'?'#839468':kind==='concrete'?'#a9aca3':'#575b56';c.fillStyle=base;c.fillRect(0,0,w,h);
  for(let i=0;i<17000;i++){const x=rand()*w,y=rand()*h,sz=1+rand()*(kind==='grass'?3:2);let a=rand()*.20+.025;c.fillStyle=kind==='grass'||kind==='ground'?(rand()>.47?'rgba(47,79,32,'+a+')':'rgba(212,224,149,'+a+')'):(rand()>.5?'rgba(27,37,30,'+a*.55+')':'rgba(235,234,220,'+a*.65+')');c.fillRect(x,y,sz,kind==='grass'?sz*1.6:sz);}
  if(kind==='grass'||kind==='ground')for(let j=0;j<120;j++){let x=rand()*w,y=rand()*h,r=14+rand()*46;let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rand()>.5?'rgba(30,62,29,.13)':'rgba(207,219,140,.16)');g.addColorStop(1,'rgba(100,130,70,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 });
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.12,.12);t.anisotropy=4;return t;
}
function mesh3(name,points,faces,color){
 const vertices=[];faces.forEach(face=>{for(let k=1;k<face.length-1;k++){[face[0],face[k],face[k+1]].forEach(i=>{const [x,y,h]=points[i],[u,v]=world(x,y);vertices.push(u,h*S,v)})}});
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.8,side:THREE.DoubleSide}));m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
function roofPoints(r){const {x,y,w,d,base,peak}=r;return [[x-w/2,y-d/2,base],[x+w/2,y-d/2,base],[x+w/2,y+d/2,base],[x-w/2,y+d/2,base],[x,y-d/2,base+peak],[x,y+d/2,base+peak]]}
const roofFaces=[[0,1,4],[3,5,2],[0,4,5,3],[4,1,2,5]];
function slidePoints(r){const {x,y,w,d,base,high,low}=r;return [[x-w/2,y-d/2,base+high],[x+w/2,y-d/2,base+high],[x+w/2,y+d/2,base+low],[x-w/2,y+d/2,base+low]]}
function makeRoof(r){mesh3('Pitched roof',roofPoints(r),roofFaces,r.color)}
function gardenDetails(){
 gardenPath.slice(1).forEach((b,i)=>surface(strip(gardenPath[i],b,8.0),new THREE.MeshStandardMaterial({color:0xd1c0a0,roughness:1}),.48,.10));
 flowerBeds.forEach(p=>surface(p,mat(0x615e3c),.52,.07));
}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xbfcdb4);scene.fog=new THREE.Fog(0xbfcdb4,420,930);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;viewport.appendChild(renderer.domElement);
 const hemi=new THREE.HemisphereLight(0xeaf4ff,0x70835b,1.45);scene.add(hemi);const sun=new THREE.DirectionalLight(0xffe7b9,2.8);sun.position.set(-105,155,95);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-115,right:115,top:105,bottom:-105,near:1,far:370});sun.shadow.bias=-.0005;scene.add(sun);
 const grassTex=naturalTexture('ground');grassTex.repeat.set(55,55);
 const plotTex=naturalTexture('grass'),asphaltTex=naturalTexture('asphalt'),concreteTex=naturalTexture('concrete');
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1450,1450),new THREE.MeshStandardMaterial({map:grassTex,roughness:1,color:0xb0bca2}));ground.rotation.x=-Math.PI/2;ground.position.y=-.42;ground.receiveShadow=true;scene.add(ground);
 const footprint=[[59,470],[303,470],[338,385],[789,385],[789,93],[930,95],[937,70],[1085,102],[1023,890],[1085,897],[1130,875],[1145,845],[1184,137],[1318,166],[1264,1174],[1131,1174],[1132,1100],[1111,1052],[1066,1034],[289,960],[289,1075],[158,1072],[158,750],[59,750]];
 surface(footprint,mat(0xa09c89),-.35,.4);surface(inset(footprint,.997),new THREE.MeshStandardMaterial({map:asphaltTex,color:0xb6b8ad,roughness:1}),.06,.06);
 const ccMat=new THREE.MeshStandardMaterial({map:concreteTex,color:0xd4d2bc,roughness:.94});
 internalRoads.forEach(r=>{surface(r.points,ccMat,.125,.017);let [a,b]=r.center;let dist=Math.hypot(a[0]-b[0],a[1]-b[1]);for(let t=18;t<dist;t+=26){let f=t/dist,x=a[0]+f*(b[0]-a[0]),y=a[1]+f*(b[1]-a[1]),v=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);let p=v?[[x-r.width/2+4,y-.35],[x+r.width/2-4,y-.35],[x+r.width/2-4,y+.35],[x-r.width/2+4,y+.35]]:[[x-.35,y-15],[x+.35,y-15],[x+.35,y+15],[x-.35,y+15]];surface(p,mat(0x737b70),.145,0)}});

 const curbMat=mat(0xd6ccaf), plotMat=new THREE.MeshStandardMaterial({map:plotTex,color:0xe2efc5,roughness:1,bumpMap:plotTex,bumpScale:.045}), lines=new THREE.LineBasicMaterial({color:0xf3f0d2,transparent:true,opacity:.92});
 const greens=[[[962,97],[937,70],[1085,102],[1066,343],[962,343]],[[962,467],[1060,467],[1023,890],[962,884]]];
 greens.forEach((p,i)=>{surface(p,curbMat,.13,.19);surface(inset(p,.98),new THREE.MeshStandardMaterial({map:plotTex,color:0xb5d3a1,roughness:1,bumpMap:plotTex,bumpScale:.03}),.32,.14);label('OPEN SPACE',i===0?[1014,218]:[1002,622],{size:11,bg:'#f0f5e5e8',color:'#376544',height:1.05,road:true})});
 surface([[1040,289],[1072,289],[1068,343],[1040,343]],mat(0xc7c7aa),.32,.19);label('UTILITY',[1054,315],{size:5.1,bg:'#edf2e0',color:'#4c5b3f',height:.95,road:true});
 plots.forEach((p,i)=>{p.color=[0xd7e9bf,0xe0efcb,0xcddeae,0xdceac6][i%4];surface(p.points,curbMat,.13,.19);p.mesh=surface(inset(p.points,.969),plotMat.clone(),.32,.24);p.mesh.material.color.set(p.color);p.baseMaterial=p.mesh.material;p.mesh.userData.plot=p.n;p.mesh.castShadow=true;p.outline=line(inset(p.points,.985),lines,.57);p.baseOutlineMaterial=lines;p.label=label(String(p.n),p.center,{size:4.5,height:.83});});
 flatLabel("PROPOSED 100' WIDE ROAD",[540,899],-.1,73);flatLabel("PROPOSED 100' WIDE ROAD",[1231,635],Math.PI/2+.05,71);flatLabel("40' ROAD",[180,630],Math.PI/2,27);flatLabel("40' ROAD",[184,971],Math.PI/2,18);
 [[363,590],[533,607],[704,625],[877,625],[877,232]].forEach(p=>flatLabel("30' WIDE ROAD",p,Math.PI/2,31));flatLabel("30' ROAD",[984,364],0,19);
 const laneMat=mat(0xebdfac);
 for(let t=0;t<18;t++){let x=262+t*48,y=877+(x-262)*.105;let [u,v]=world(x,y);box(u,v,4.1,.025,.15,0xe8dfa5,-.105,.125)}
 for(let t=0;t<18;t++){let y=190+t*54,x=1252-(y-190)*.055;let [u,v]=world(x,y);box(u,v,.14,.024,4.3,0xe8dfa5,-.055,.125)}
 // Avenue trees: stylized massing along the plan perimeter and on green-space edges.
 const treePoints=[];function treesAlong(a,b,step=22){const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(length/step);for(let i=0;i<n;i++){let t=(i+.4)/n;treePoints.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}
 const boundary=[[46,467],[46,751],[143,751],[143,1083],[299,1083],[299,975],[750,1020],[1044,1048],[1080,1014]];
 for(let i=0;i<boundary.length-1;i++)treesAlong(boundary[i],boundary[i+1],24);
 [[46,456,303,456],[303,456,331,371],[331,371,776,371],[776,371,776,83],[776,83,930,83],[930,60,1098,91],[1098,91,1037,885],[978,480,978,865],[1046,477,1014,866],[971,109,971,325],[1068,112,1056,280]].forEach(p=>treesAlong(p.slice(0,2),p.slice(2,4),22));
 // Park interior trees in low-density arrangement, keeping clear the open lawns.
 [[1000,125],[1046,222],[995,286]].forEach(p=>treePoints.push(p));
 // Multi-lobed natural crowns, tree trunks and varied planting depth.
 const extraTrees=[[9,415],[15,384],[25,355],[99,404],[180,398],[250,397],[299,335],[437,330],[600,319],[734,332],[738,191],[733,136],[748,65],[822,32],[986,20],[1100,31],[1114,75],[1135,185],[1113,320],[1100,477],[1106,644],[1085,735],[1089,820],[40,805],[56,875],[75,960],[110,1110],[300,1119],[471,1067],[629,1080],[817,1102],[1017,1110]];
 extraTrees.forEach(p=>treePoints.push(p));
 const trunkGeo=new THREE.CylinderGeometry(.15,.28,2,8),leafGeo=new THREE.IcosahedronGeometry(1,2);
 const trunks=new THREE.InstancedMesh(trunkGeo,mat(0x6d5137),treePoints.length),crowns=new THREE.InstancedMesh(leafGeo,mat(0xffffff),treePoints.length*6);
 const dummy=new THREE.Object3D(),col=new THREE.Color();
 treePoints.forEach((p,i)=>{let [x,z]=world(...p);let h=2.9+rand()*2.0,sz=.85+rand()*.58;dummy.position.set(x,h*.42,z);dummy.scale.set(1,h*.45,1);dummy.rotation.set(0,rand()*6,0);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
 for(let j=0;j<6;j++){let a=j*2.399,spread=sz*(j===0?.12:.52);dummy.position.set(x+Math.cos(a)*spread,h*(.72+.07*(j%3)),z+Math.sin(a)*spread);dummy.scale.set(sz*(.67+rand()*.17),sz*(.73+rand()*.22),sz*(.7+rand()*.17));dummy.rotation.set(rand(),rand()*6,rand());dummy.updateMatrix();crowns.setMatrixAt(i*6+j,dummy.matrix);col.set([0x315d28,0x4f7938,0x416d2f,0x668b45,0x3e6837][Math.floor(rand()*5)]);crowns.setColorAt(i*6+j,col)}});
 trunks.castShadow=true;crowns.castShadow=true;crowns.receiveShadow=true;scene.add(trunks,crowns);
 gardenDetails();
 const flowers=[];flowerBeds.forEach(b=>{let xs=b.map(p=>p[0]),ys=b.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2;for(let y=Math.min(...ys)+4;y<Math.max(...ys);y+=8)flowers.push([x,y]);});
 const shrubMesh=new THREE.InstancedMesh(leafGeo,mat(0xffffff),flowers.length*4);flowers.forEach((p,i)=>{let [x,z]=world(...p);for(let j=0;j<4;j++){dummy.position.set(x+(j===0?0:Math.cos(j*2.1)*.27),j===0?.8:1.10,z+(j===0?0:Math.sin(j*2.1)*.27));dummy.scale.setScalar(j===0?.53:.17);dummy.rotation.set(0,j,0);dummy.updateMatrix();shrubMesh.setMatrixAt(i*4+j,dummy.matrix);shrubMesh.setColorAt(i*4+j,col.set(j===0?0x52813b:[0xc76d7d,0xe7b7a5,0xf2dd98][j-1]));}});shrubMesh.castShadow=true;scene.add(shrubMesh);
 pitchedRoofs.forEach(makeRoof);slides.forEach(r=>mesh3('Playground slide',slidePoints(r),[[0,1,2,3]],r.color));
 // Sign panel placed on the illustrated entrance beam.
 const signTex=canvasTexture(512,96,(c,w,h)=>{c.fillStyle='#204837';c.fillRect(0,0,w,h);c.fillStyle='#f7e7ba';c.font='800 65px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('YARVIKA',w/2,h/2)});
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(25*S,4*S),new THREE.MeshBasicMaterial({map:signTex,side:THREE.DoubleSide}));const [signX,signZ]=world(877.5,863.4);sign.position.set(signX,47*S,signZ);scene.add(sign);
 // Conceptual physical amenities, with separate schematic infrastructure overlays.
 // Open drainage has a concrete surround, dark channel, and raised concrete lips on both sides.
 drainGeometry.forEach(d=>surface(d.points,mat(d.color),d.height*S,.045));
 // Every visible utility fixture and physical amenity is batched into one instanced mesh.
 const fixtures=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(0xffffff),fixtureModels.length);
 const fixtureTransform=new THREE.Object3D(),fixtureColor=new THREE.Color();
 fixtureModels.forEach((m,i)=>{const [x,z]=world(m.x,m.y);fixtureTransform.position.set(x,(m.base+m.h/2)*S,z);fixtureTransform.rotation.set(0,0,0);fixtureTransform.scale.set(m.w*S,m.h*S,m.d*S);fixtureTransform.updateMatrix();fixtures.setMatrixAt(i,fixtureTransform.matrix);fixtures.setColorAt(i,fixtureColor.set(m.color));});
 fixtures.instanceMatrix.needsUpdate=true;if(fixtures.instanceColor)fixtures.instanceColor.needsUpdate=true;fixtures.castShadow=true;fixtures.receiveShadow=true;scene.add(fixtures);
 const waterIndicators=new THREE.InstancedMesh(new THREE.SphereGeometry(.33,8,6),new THREE.MeshBasicMaterial({color:0x168fc4}),plots.length);
 plots.forEach((p,i)=>{const [x,z]=world(...frontage(p));fixtureTransform.position.set(x,13.6*S,z);fixtureTransform.scale.set(1,1,1);fixtureTransform.rotation.set(0,0,0);fixtureTransform.updateMatrix();waterIndicators.setMatrixAt(i,fixtureTransform.matrix)});waterIndicators.instanceMatrix.needsUpdate=true;scene.add(waterIndicators);


 wallSegments.forEach(([a,b])=>{const [x,z]=world((a[0]+b[0])/2,(a[1]+b[1])/2);box(x,z,Math.hypot(b[0]-a[0],b[1]-a[1])*S,6*S,3*S,0xc4bca4,-Math.atan2(b[1]-a[1],b[0]-a[0]),.1)});
 function routeOverlay(id,paths,color){const gr=new THREE.Group();paths.forEach(path=>{const points=path.map(v=>{let [x,z]=world(...v);return new THREE.Vector3(x,.7,z)});let l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineDashedMaterial({color,dashSize:1.1,gapSize:.45}));l.computeLineDistances();gr.add(l)});gr.visible=false;scene.add(gr);overlayMeshes[id]=gr;}
 routeOverlay('drain',roadsideDrains.map(d=>[d.a,d.b]),0x66c6d5);routeOverlay('sewer',sewerPaths,0xe2a458);
 const connections=new THREE.Group();plots.forEach(p=>{const [x,z]=world(...frontage(p));const dot=new THREE.Mesh(new THREE.SphereGeometry(.38,8,6),new THREE.MeshBasicMaterial({color:0x58bfdc}));dot.position.set(x,.75,z);connections.add(dot)});connections.visible=false;scene.add(connections);overlayMeshes.water=connections;

 // Night lighting combines warm physical landmark lights with efficient streetlight halos and light pools.
 const nightGroup=new THREE.Group();
 const glowTex=canvasTexture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,235,175,0.86)');g.addColorStop(.18,'rgba(255,210,113,0.48)');g.addColorStop(.55,'rgba(255,174,69,0.16)');g.addColorStop(1,'rgba(255,172,60,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const poolTex=canvasTexture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,218,146,0.53)');g.addColorStop(.4,'rgba(255,195,110,0.24)');g.addColorStop(1,'rgba(255,167,64,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const bulbMat=new THREE.MeshBasicMaterial({color:0xffe5a0,toneMapped:false});
 const haloMat=new THREE.SpriteMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
 const poolMat=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,opacity:.76});
 const bulbGeo=new THREE.SphereGeometry(.23,8,8),poolGeo=new THREE.PlaneGeometry(7.3,7.3);poolGeo.rotateX(-Math.PI/2);
 function lightEffect(x,y,height,spread=1,physical=false){let [u,v]=world(x,y);
  const bulb=new THREE.Mesh(bulbGeo,bulbMat);bulb.position.set(u,height*S,v);bulb.scale.setScalar(spread);nightGroup.add(bulb);
  const halo=new THREE.Sprite(haloMat);halo.position.copy(bulb.position);halo.scale.set(2.7*spread,2.7*spread,1);nightGroup.add(halo);
  const pool=new THREE.Mesh(poolGeo,poolMat);pool.position.set(u,.175,v);pool.scale.set(spread,1,spread);pool.renderOrder=3;nightGroup.add(pool);
  if(physical){const l=new THREE.PointLight(0xffba6e,17*spread,11*spread,2);l.position.set(u,height*S-.12,v);nightGroup.add(l)}
 }
 lightPositions.forEach(l=>lightEffect(l.x+l.dx*8.5,l.y+l.dy*8.5,28.2,.92,false));
 [865,873,881,890].forEach(x=>lightEffect(x,856,41.8,.68,x===873||x===881));
 [[1018,255,23],[1007,171,22],[1004,527,10],[1007,649,10],[1004,736,10],[991,857,10]].forEach(([x,y,h])=>lightEffect(x,y,h,.7,true));
 scene.add(nightGroup);lightingRig={hemi,sun,nightGroup};
 selectedMaterial=new THREE.MeshStandardMaterial({color:0x39cce9,emissive:0x0b8fbc,emissiveIntensity:.73,roughness:.52,metalness:.04});
 selectedOutlineMaterial=new THREE.LineBasicMaterial({color:0xc5faff,transparent:true,opacity:1});
 soldMaterial=new THREE.MeshStandardMaterial({color:0xce3547,emissive:0xa30b1d,emissiveIntensity:.42,roughness:.82});
 soldSelectedMaterial=new THREE.MeshStandardMaterial({color:0xff5960,emissive:0xcf2634,emissiveIntensity:.8,roughness:.55});
 soldOutlineMaterial=new THREE.LineBasicMaterial({color:0xffb0ae,transparent:true,opacity:1});
 refreshPlotMaterials();setLighting(lightingMode);
 camera=new THREE.OrthographicCamera(-110,110,110,-110,.1,1200);camera.up.set(0,1,0);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.08;controls.minZoom=.65;controls.maxZoom=5;controls.maxPolarAngle=Math.PI*.485;controls.minPolarAngle=.001;controls.panSpeed=.7;controls.rotateSpeed=.6;controls.autoRotateSpeed=.9;setDragMode('move');
 ready=true;resize();setView('3d');byId('loading').remove();
 renderer.domElement.setAttribute('aria-label','3D map: drag to move or rotate, pinch to zoom, tap a plot to select');renderer.domElement.tabIndex=0;
 renderer.domElement.addEventListener('pointerdown',e=>{dragStart={x:e.clientX,y:e.clientY};stopTour()});
 renderer.domElement.addEventListener('pointerup',e=>{if(dragStart&&Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)<7){let p=hit(e);if(p)choose(p.n);}});
 renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.buttons)return;let p=hit(e);if(hovered!==p){hovered=p;refreshPlotMaterials()}renderer.domElement.style.cursor=p?'pointer':'grab';let fl=byId('float-label');fl.hidden=!p;if(p){const rect=stage.getBoundingClientRect();fl.style.left=e.clientX-rect.left+'px';fl.style.top=e.clientY-rect.top+'px';fl.textContent='Plot '+p.n+(isSold(p)?' · SOLD':'');}});
 renderer.domElement.addEventListener('pointerleave',()=>{byId('float-label').hidden=true;hovered=null;refreshPlotMaterials()});
 new ResizeObserver(resize).observe(viewport);animate();
}
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
function hit(e){if(!ready)return null;let r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,camera);let res=ray.intersectObjects(plots.map(p=>p.mesh),false);return res.length?plotMap.get(res[0].object.userData.plot):null}
function resize(){if(!ready)return;const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;let ar=w/h;let span=Math.max(115,104/ar);camera.left=-span*ar;camera.right=span*ar;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
function stopTour(){if(!controls)return;controls.autoRotate=false;touring=false;byId('tour').classList.remove('view-active');byId('tour').textContent='Tour'}
function setView(mode,fit=false){if(!ready)return;stopTour();controls.target.set(0,0,0);camera.zoom=1;
 if(mode==='top')camera.position.set(0,240,.01);else camera.position.set(94,168,184);
 camera.updateProjectionMatrix();controls.update();camera.updateMatrixWorld();
 let maxX=0,maxY=0;for(const p of VIEW_BOUNDS){let [x,z]=world(...p);const v=new THREE.Vector3(x,0,z).project(camera);maxX=Math.max(maxX,Math.abs(v.x));maxY=Math.max(maxY,Math.abs(v.y));}
 const fitted=Math.min(.93/Math.max(.01,maxX),.82/Math.max(.01,maxY));
 camera.zoom=THREE.MathUtils.clamp(fitted*(fit?1:mapMagnification(viewport.clientWidth)),controls.minZoom,controls.maxZoom);
 if(!fit){const [x,z]=world(...CLOSE_CENTER);camera.position.x+=x;camera.position.z+=z;controls.target.set(x,0,z);}
 camera.updateProjectionMatrix();controls.update();
 byId('top').classList.toggle('view-active',mode==='top');byId('orbit').classList.toggle('view-active',mode==='3d');
 byId('reset').classList.toggle('view-active',fit);setDragMode(mode==='top'||!fit?'move':dragMode);
}
function zoom(f){if(!ready)return;camera.zoom=THREE.MathUtils.clamp(camera.zoom*f,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix()}
byId('orbit').onclick=()=>setView('3d');byId('top').onclick=()=>setView('top');byId('reset').onclick=()=>setView(byId('top').classList.contains('view-active')?'top':'3d',true);byId('plus').onclick=()=>zoom(1.25);byId('minus').onclick=()=>zoom(.8);byId('tour').onclick=()=>{if(!ready)return;if(touring){stopTour();return}setView('3d');touring=true;controls.autoRotate=true;byId('tour').classList.add('view-active');byId('tour').textContent='Stop tour'};
let lastLiftFrame=0;
function animate(now=performance.now()){raf=requestAnimationFrame(animate);stepPlotLift(lastLiftFrame?now-lastLiftFrame:16);lastLiftFrame=now;controls.update();byId('north').style.transform='rotate('+(-controls.getAzimuthalAngle()*180/Math.PI)+'deg)';Object.entries(overlayMeshes).forEach(([id,g])=>{g.visible=activePanel==='amenities'&&selectedAmenity?.id===id});renderer.render(scene,camera);markerPositions((p,h)=>{let [x,z]=world(...p);const v=new THREE.Vector3(x,h*S,z).project(camera);return [(v.x+1)*viewport.clientWidth/2,(1-v.y)*viewport.clientHeight/2]},viewport.clientWidth,viewport.clientHeight)}
function initFallback(){
 const c=document.createElement('canvas');c.setAttribute('aria-label','Interactive 3D projected map: drag to move or rotate and tap to select a plot');c.tabIndex=0;viewport.append(c);const ctx=c.getContext('2d');let angle=-.32,tilt=.67,z=mapMagnification(viewport.clientWidth),target=[...CLOSE_CENTER],W=0,H=0,scale=1,mouseDown=null,activePointers=new Map(),pinch=0,tourFrame=0;
 // A textured, sunlit software renderer preserves the 3D scene on devices without WebGL.
 const makePattern=(kind)=>{const p=document.createElement('canvas');p.width=p.height=100;const pc=p.getContext('2d');pc.clearRect(0,0,100,100);let seed=43;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};for(let i=0;i<3200;i++){const x=rnd()*100,y=rnd()*100,sz=.45+rnd()*1.35;pc.fillStyle=kind==='grass'?(rnd()>.5?'rgba(35,67,25,.15)':'rgba(226,230,167,.17)'):(rnd()>.5?'rgba(19,27,22,.10)':'rgba(242,241,226,.11)');pc.fillRect(x,y,sz,kind==='grass'?sz*1.8:sz)}return ctx.createPattern(p,'repeat');};
 const grassPattern=makePattern('grass'),roadPattern=makePattern('road');
 const bounds=VIEW_BOUNDS;
 const greens=[[[962,97],[937,70],[1085,102],[1066,343],[962,343]],[[962,467],[1060,467],[1023,890],[962,884]]];
 const treePoints=[];function along(a,b,step=25){const n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/step);for(let i=0;i<n;i++){let t=(i+.4)/n;treePoints.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,18+((i*13)%11)]);}}
 const polyLines=[[[46,467],[46,751],[143,751],[143,1083],[299,1083],[299,975],[750,1020],[1044,1048]],[[46,456],[303,456],[331,371],[776,371],[776,83],[930,83],[930,60],[1098,91],[1037,885]],[[978,480],[978,865]],[[1046,477],[1014,866]],[[971,109],[971,325]],[[1068,112],[1056,280]]];polyLines.forEach(l=>l.slice(1).forEach((p,i)=>along(l[i],p)));[[9,415],[15,384],[25,355],[99,404],[180,398],[250,397],[299,335],[437,330],[600,319],[734,332],[738,191],[733,136],[748,65],[822,32],[986,20],[1100,31],[1114,75],[1135,185],[1113,320],[1100,477],[1106,644],[1085,735],[1089,820],[40,805],[56,875],[75,960],[110,1110],[300,1119],[471,1067],[629,1080],[817,1102],[1017,1110]].forEach((p,i)=>treePoints.push([...p,26+(i*11)%16]));
 const project=(p,h=0)=>{let x=p[0]-target[0],y=p[1]-target[1],cos=Math.cos(angle),sin=Math.sin(angle);return [W*.5+(x*cos-y*sin)*scale,H*.47+(x*sin+y*cos)*scale*tilt-h*scale*Math.sqrt(Math.max(0,1-tilt*tilt))];};
 const path=(points,h=0)=>{ctx.beginPath();points.forEach((p,i)=>{let [x,y]=project(p,h);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();};
 function polygon(points,fill,stroke=null,lw=1,h=0){path(points,h);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
 function textureOverlay(points,pat,h=0,alpha=.8){ctx.save();path(points,h);ctx.clip();ctx.globalAlpha=alpha;ctx.fillStyle=pat;ctx.fillRect(0,0,W,H);ctx.restore()}
 function solid(points,fill,side,h=5,stroke='#dddfc2'){if(tilt<.98){ctx.fillStyle=side;for(let i=0;i<points.length;i++){let j=(i+1)%points.length,a=project(points[i]),b=project(points[j]),v=project(points[j],h),u=project(points[i],h);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...v);ctx.lineTo(...u);ctx.closePath();ctx.fill();}}polygon(points,fill,stroke,.75,h);}
 function model(m){
  const center=project([m.x,m.y],m.base+m.h/2),pad=Math.max(14,scale*Math.max(m.w,m.d,m.h));if(center[0]<-pad||center[0]>W+pad||center[1]<-pad||center[1]>H+pad)return;
  const pts=[[m.x-m.w/2,m.y-m.d/2],[m.x+m.w/2,m.y-m.d/2],[m.x+m.w/2,m.y+m.d/2],[m.x-m.w/2,m.y+m.d/2]];
  const bot=pts.map(p=>project(p,m.base)),top=pts.map(p=>project(p,m.base+m.h));
  for(let i=0;i<4;i++){let j=(i+1)%4;ctx.beginPath();ctx.moveTo(...bot[i]);ctx.lineTo(...bot[j]);ctx.lineTo(...top[j]);ctx.lineTo(...top[i]);ctx.closePath();ctx.fillStyle=m.color;ctx.fill();ctx.fillStyle=i%2?'rgba(0,0,0,.17)':'rgba(0,0,0,.28)';ctx.fill();}
  polygon(pts,m.color,null,1,m.base+m.h);
 }
 function roadText(txt,p,vertical=false){let [x,y]=project(p,1);let ax=project([p[0]+(vertical?0:30),p[1]+(vertical?30:3)],1);let a=Math.atan2(ax[1]-y,ax[0]-x);if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle='#e8e9de';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 '+Math.max(7,scale*13)+'px Arial';ctx.fillText(txt,0,0);ctx.restore()}
 function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
 function tree(p){
  let [x,y]=project(p),[tx,ty]=project(p,p[2]);let r=Math.max(2,scale*p[2]*.53);
  ctx.save();ctx.shadowBlur=Math.max(2,r*.33);ctx.shadowColor='rgba(30,46,24,.27)';ellipse(x+r*.9,y+r*.8,r*1.7,r*.65,'rgba(30,50,28,.24)');ctx.restore();
  if(tilt<.98){ctx.strokeStyle='#635039';ctx.lineWidth=Math.max(1,r*.15);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke()}
  const hues=[['#76944b','#4c7637','#294b28'],['#87a357','#587c3a','#34532e'],['#688f44','#416d32','#284d2a']];
  for(let j=0;j<6;j++){let a=j*2.39,ox=Math.cos(a)*r*.43,oy=Math.sin(a)*r*.31-r*.07*(j%3);let rr=r*(.60+.035*(j%3)),xx=tx+ox,yy=ty+oy;let palette=hues[(j+Math.floor(p[0]))%3];const g=ctx.createRadialGradient(xx-rr*.27,yy-rr*.28,rr*.02,xx,yy,rr*1.1);g.addColorStop(0,palette[0]);g.addColorStop(.48,palette[1]);g.addColorStop(1,palette[2]);ellipse(xx,yy,rr,rr*.94,g)}
 }
 function shapeFace(pts,color){ctx.beginPath();pts.forEach((p,i)=>{let [x,y]=project(p,p[2]);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='rgba(41,43,35,.17)';ctx.lineWidth=.6;ctx.stroke();}
 function roof(r){const p=roofPoints(r);const faces=roofFaces.slice().sort((a,b)=>a.reduce((s,i)=>s+project(p[i],p[i][2])[1],0)/a.length-b.reduce((s,i)=>s+project(p[i],p[i][2])[1],0)/b.length);faces.forEach((f,i)=>{shapeFace(f.map(k=>p[k]),r.color);if(i%2){ctx.fillStyle='rgba(0,0,0,.17)';ctx.fill()}})}
 function drawSlide(r){shapeFace(slidePoints(r),r.color);}
 function updateScale(){let fitAngle=angle;let cos=Math.cos(fitAngle),sin=Math.sin(fitAngle);let pr=bounds.map(p=>[(p[0]-690)*cos-(p[1]-610)*sin,((p[0]-690)*sin+(p[1]-610)*cos)*tilt]);let maxX=Math.max(...pr.map(p=>Math.abs(p[0]))),maxY=Math.max(...pr.map(p=>Math.abs(p[1])));scale=Math.min(W*.465/maxX,H*.41/maxY)*z;}
 function warmGlow(x,y,r,ry,intensity=1){ctx.save();ctx.translate(x,y);ctx.scale(1,Math.max(.32,ry/r));ctx.globalCompositeOperation='screen';let g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba(255,226,160,'+(.70*intensity)+')');g.addColorStop(.25,'rgba(255,194,93,'+(.40*intensity)+')');g.addColorStop(.58,'rgba(243,148,55,'+(.15*intensity)+')');g.addColorStop(1,'rgba(225,156,56,0)');ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()}
  function draw(){if(!W||!H)return;updateScale();ctx.clearRect(0,0,W,H);let bg=ctx.createRadialGradient(W*.5,H*.4,30,W*.5,H*.5,Math.max(W,H)*.7);bg.addColorStop(0,'#c0c9a5');bg.addColorStop(1,'#84996f');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.save();ctx.fillStyle=grassPattern;ctx.globalAlpha=.64;ctx.fillRect(0,0,W,H);ctx.restore();
 // Soft shadow, raised foundation and graded asphalt.
 ctx.save();ctx.shadowColor='#20371d55';ctx.shadowBlur=22;ctx.shadowOffsetY=11;polygon(bounds,'#7b845e',null,1,-10);ctx.restore();
 solid(bounds,'#4c514c','#686c61',1,'#928e7e');textureOverlay(bounds,roadPattern,1,.9);
 internalRoads.forEach(r=>{polygon(r.points,'#81887e',null,1,2);textureOverlay(r.points,roadPattern,2,.8);let [a,b]=r.center,dist=Math.hypot(a[0]-b[0],a[1]-b[1]),v=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);ctx.save();ctx.lineWidth=Math.max(.45,scale*.7);ctx.strokeStyle='#656c62';for(let t=18;t<dist;t+=26){let f=t/dist,x=a[0]+f*(b[0]-a[0]),y=a[1]+f*(b[1]-a[1]);ctx.beginPath();ctx.moveTo(...project(v?[x-r.width/2+4,y]:[x,y-15],2.2));ctx.lineTo(...project(v?[x+r.width/2-4,y]:[x,y+15],2.2));ctx.stroke()}ctx.restore()});

 greens.forEach((p,i)=>{solid(p,'#84a55b','#55763b',4,'#d8cfb3');polygon(inset(p,.98),'#6b904c',null,1,4);textureOverlay(inset(p,.98),grassPattern,4,.9)});
 solid([[1040,289],[1072,289],[1068,343],[1040,343]],'#c1c4a7','#7c856b',5,'#dadac3');
 // Main road centre lines.
 ctx.save();ctx.strokeStyle='#d5c998';ctx.lineWidth=Math.max(.8,scale*1.4);ctx.setLineDash([Math.max(2,scale*22),Math.max(2,scale*18)]);[[[248,875],[1100,966]],[[1252,180],[1197,1160]]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(...project(a,2));ctx.lineTo(...project(b,2));ctx.stroke()});ctx.restore();
 let colors=['#7da154','#82a35a','#779e4e','#82a65b'];plots.forEach((p,i)=>{solid(p.points,'#ded4b8','#8a8f77',3,'#ece8d4');const sold=isSold(p);let f=sold?(p===selected?'#ff6466':'#c64650'):p===selected?'#2bc8e8':p===hovered?'#b4cf80':colors[i%4];const m=inset(p.points,.960),h=6+p.lift*LIFT_PLAN;solid(m,f,sold?'#892c39':p===selected?'#167395':'#567b40',h,sold?'#ffb0ae':p===selected?'#c5faff':'#eae4ce');if(!sold&&p!==selected)textureOverlay(m,grassPattern,h,.95);});
 roadText("PROPOSED 100' WIDE ROAD",[555,902]);roadText("PROPOSED 100' WIDE ROAD",[1232,643],true);roadText("40' ROAD",[180,632],true);roadText("40' ROAD",[184,982],true);[[363,590],[533,607],[704,625],[877,625],[877,232]].forEach(p=>roadText("30' WIDE ROAD",p,true));roadText("30' ROAD",[984,364]);
 // Garden walk, planting beds and colorful blossoms inside the landscaped grounds.
 gardenPath.slice(1).forEach((b,i)=>polygon(strip(gardenPath[i],b,8),'#d1c09c','#b7a986',.6,5));
 flowerBeds.forEach(p=>{polygon(p,'#6d6542','#b9a27d',.6,5);let xs=p.map(t=>t[0]),ys=p.map(t=>t[1]),x=(Math.min(...xs)+Math.max(...xs))/2;for(let y=Math.min(...ys)+4;y<Math.max(...ys);y+=8){let [u,v]=project([x,y],9),r=Math.max(1.6,scale*3.9);ellipse(u,v,r,r*.84,'#4d7d3e');for(let j=0;j<3;j++)ellipse(u+Math.cos(j*2.1)*r*.53,v+Math.sin(j*2.1)*r*.4,Math.max(.65,r*.27),Math.max(.65,r*.25),['#d58d9b','#efc0b3','#f1df91'][j])}});
 // Always-visible drain channels on both sides of internal roads.
 drainGeometry.forEach(d=>polygon(d.points,d.color,null,1,d.height));
 // Compound wall, vegetation, and physical amenity models.
 wallSegments.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(...project(a,6));ctx.lineTo(...project(b,6));ctx.strokeStyle='#c0bba3';ctx.lineWidth=Math.max(1,scale*3);ctx.stroke()});
 treePoints.slice().sort((a,b)=>project(a)[1]-project(b)[1]).forEach(tree);
 fixtureModels.slice().sort((a,b)=>project([a.x,a.y])[1]-project([b.x,b.y])[1]||a.base-b.base).forEach(model);
 pitchedRoofs.forEach(roof);slides.forEach(drawSlide);
 // Lettering on the architectural entrance sign.
 let [sgx,sgy]=project([877.5,864],47);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f6e5b2';ctx.font='800 '+Math.max(4.8,scale*5.5)+'px Arial';ctx.fillText('YARVIKA',sgx,sgy);

 if(lightingMode==='night'){
  ctx.fillStyle='rgba(6,18,36,.67)';ctx.fillRect(0,0,W,H);
  lightPositions.forEach(l=>{const x=l.x+l.dx*8.5,y=l.y+l.dy*8.5;const [gx,gy]=project([x,y],2);const [hx,hy]=project([x,y],28.5);const rr=Math.max(10,scale*27);warmGlow(gx,gy,rr,rr*tilt,.72);warmGlow(hx,hy,Math.max(6,scale*11),Math.max(6,scale*11),1);});
  [[865,856,42],[873,856,42],[881,856,42],[890,856,42],[1018,255,23],[1007,171,22],[1004,527,10],[1007,649,10],[1004,736,10],[991,857,10]].forEach(([x,y,h])=>{let [gx,gy]=project([x,y],3),[hx,hy]=project([x,y],h);let rr=Math.max(9,scale*25);warmGlow(gx,gy,rr,rr*tilt,.9);warmGlow(hx,hy,Math.max(6,scale*8),Math.max(6,scale*8),.9)});
  plots.filter(p=>isSold(p)&&p!==selected).forEach(p=>solid(inset(p.points,.960),'#b7444d','#772535',6+p.lift*LIFT_PLAN,'#f29693'));
  if(selected){const m=inset(selected.points,.960),h=6+selected.lift*LIFT_PLAN,sold=isSold(selected);ctx.save();ctx.shadowColor=sold?'#ff626c':'#22d9ff';ctx.shadowBlur=Math.max(5,scale*10);solid(m,sold?'#ff6466':'#33c5e7',sold?'#962536':'#0d6d99',h,sold?'#ffe1de':'#c3f9ff');ctx.restore();}
 }
 // Keep connection points and lamp heads recognisable even at an overview scale.
 plots.forEach(p=>{const [x,y]=project(frontage(p),13.6);ellipse(x,y,Math.max(1.6,scale*2.5),Math.max(1.5,scale*2.1),'#168fc4');});
 lightPositions.forEach(l=>{const [x,y]=project([l.x+l.dx*8.5,l.y+l.dy*8.5],28.5);ellipse(x,y,Math.max(1.25,scale*2),Math.max(1.15,scale*1.7),'#ffe39a')});

 if(activePanel==='amenities'&&selectedAmenity){
  const k=selectedAmenity.id;
  if(k==='water')plots.forEach(p=>{const [x,y]=project(frontage(p),7);ctx.beginPath();ctx.arc(x,y,Math.max(3,scale*6),0,Math.PI*2);ctx.lineWidth=Math.max(1,scale*1.2);ctx.strokeStyle='#44c7fa';ctx.stroke();});
  if(k==='drain'||k==='sewer'){ctx.save();ctx.strokeStyle=k==='drain'?'#72d5e9':'#edb65a';ctx.lineWidth=Math.max(2,scale*3);ctx.setLineDash([8,4]);(k==='drain'?roadsideDrains.map(d=>[d.a,d.b]):sewerPaths).forEach(path=>{ctx.beginPath();ctx.moveTo(...project(path[0],7));path.slice(1).forEach(p=>ctx.lineTo(...project(p,7)));ctx.stroke()});ctx.restore();}
 }

 ctx.textAlign='center';ctx.textBaseline='middle';plots.forEach(p=>{let [x,y]=project(p.center,7+p.lift*LIFT_PLAN);let fs=Math.max(7,Math.min(26,scale*20));ctx.font='800 '+fs+'px Arial';ctx.lineWidth=Math.max(.8,fs*.13);ctx.strokeStyle=isSold(p)?'#652232':p===selected?'#07516b':lightingMode==='night'?'#0d263d':'#31552e';ctx.strokeText(p.n,x,y);ctx.fillStyle=p===selected?'#f1ffff':'#f8f7e7';ctx.fillText(p.n,x,y);});
 [[1014,219,'OPEN SPACE'],[1001,626,'OPEN SPACE'],[1054,315,'UTILITY']].forEach(([x,y,t])=>{let p=project([x,y],6);ctx.font='700 '+Math.max(5.8,scale*12)+'px Arial';ctx.fillStyle=lightingMode==='night'?'#edf7ed':'#2c5736';ctx.strokeStyle=lightingMode==='night'?'#153b38':'#dbe7ca';ctx.lineWidth=3;ctx.strokeText(t,...p);ctx.fillText(t,...p)});
 byId('north').style.transform='rotate('+(angle*180/Math.PI)+'deg)';markerPositions(project,W,H);
 }
 function size(){W=viewport.clientWidth;H=viewport.clientHeight;let d=Math.min(devicePixelRatio,2);c.width=Math.round(W*d);c.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);draw();}
 function inPoly(x,y,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside}
 function getHit(e){let r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;return (selected&&inPoly(x,y,selected.points.map(t=>project(t,6+selected.lift*LIFT_PLAN)))?selected:null)||plots.find(p=>inPoly(x,y,p.points.map(t=>project(t,6+p.lift*LIFT_PLAN))))||null}
 function stop(){if(tourFrame){cancelAnimationFrame(tourFrame);tourFrame=0}byId('tour').textContent='Tour';byId('tour').classList.remove('view-active');}
 function view(mode,fit=false){stop();target=[...(fit?VIEW_CENTER:CLOSE_CENTER)];angle=mode==='top'?0:-.32;tilt=mode==='top'?1:.67;z=fit?1:mapMagnification(W||viewport.clientWidth);byId('orbit').classList.toggle('view-active',mode==='3d');byId('top').classList.toggle('view-active',mode==='top');byId('reset').classList.toggle('view-active',fit);if(!fit||mode==='top')setDragMode('move');draw()}
 function focus(p){stop();target=[...p.center];z=p.zoom||Math.max(z,2.5);draw()}
 let liftRAF=0,liftLast=0;
 function animateSelection(){if(liftRAF)return;liftLast=performance.now();const step=now=>{const moving=stepPlotLift(now-liftLast);liftLast=now;draw();if(moving)liftRAF=requestAnimationFrame(step);else liftRAF=0;};liftRAF=requestAnimationFrame(step)}
 fallback={draw,focus,animateSelection};let oldDist=0;
 c.addEventListener('pointerdown',e=>{stop();activePointers.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);mouseDown={x:e.clientX,y:e.clientY,angle,tilt,target:[...target],scale,moved:false,mode:e.button===2||e.shiftKey?'move':dragMode};if(activePointers.size===2){let [[ax,ay],[bx,by]]=[...activePointers.values()];oldDist=Math.hypot(ax-bx,ay-by);pinch=z}});
 c.addEventListener('pointermove',e=>{if(activePointers.has(e.pointerId)){activePointers.set(e.pointerId,[e.clientX,e.clientY]);if(activePointers.size===2){let [[ax,ay],[bx,by]]=[...activePointers.values()];z=Math.max(.55,Math.min(6,pinch*Math.hypot(ax-bx,ay-by)/Math.max(1,oldDist)));mouseDown.moved=true;draw();return}if(mouseDown){const dx=e.clientX-mouseDown.x,dy=e.clientY-mouseDown.y;if(Math.hypot(dx,dy)>5)mouseDown.moved=true;if(mouseDown.moved){if(mouseDown.mode==='move'){const a=mouseDown.angle,sc=mouseDown.scale,cos=Math.cos(a),sin=Math.sin(a),v=dy/(sc*Math.max(.30,mouseDown.tilt)),u=dx/sc;target=[Math.max(-300,Math.min(1600,mouseDown.target[0]-(u*cos+v*sin))),Math.max(-300,Math.min(1500,mouseDown.target[1]-(-u*sin+v*cos)))];}else{angle=mouseDown.angle+dx*.006;tilt=Math.max(.30,Math.min(1,mouseDown.tilt+dy*.0025));}draw()}}}else if(e.pointerType!=='touch'){let p=getHit(e);if(p!==hovered){hovered=p;draw()}c.style.cursor=p?'pointer':'grab'}});
 c.addEventListener('pointerup',e=>{activePointers.delete(e.pointerId);if(mouseDown&&!mouseDown.moved&&!activePointers.size){let p=getHit(e);if(p)choose(p.n)}mouseDown=null});c.addEventListener('pointercancel',e=>{activePointers.delete(e.pointerId);mouseDown=null});c.addEventListener('pointerleave',()=>{hovered=null;draw()});c.addEventListener('wheel',e=>{e.preventDefault();z=Math.max(.55,Math.min(6,z*Math.exp(-e.deltaY*.001)));draw()},{passive:false});
 byId('orbit').onclick=()=>view('3d');byId('top').onclick=()=>view('top');byId('reset').onclick=()=>view(byId('top').classList.contains('view-active')?'top':'3d',true);byId('plus').onclick=()=>{z=Math.min(6,z*1.26);draw()};byId('minus').onclick=()=>{z=Math.max(.55,z/1.26);draw()};byId('tour').onclick=()=>{if(tourFrame){stop();return}view('3d');byId('tour').textContent='Stop tour';byId('tour').classList.add('view-active');const step=()=>{angle+=.0045;draw();tourFrame=requestAnimationFrame(step)};tourFrame=requestAnimationFrame(step)};
 byId('loading')?.remove();new ResizeObserver(size).observe(viewport);size();setDragMode('move');
}
try{init()}catch(error){console.info('WebGL unavailable. Using interactive software projection.');try{renderer?.domElement?.remove();initFallback();}catch(fail){console.error(fail);byId('loading').textContent='Map rendering is unavailable on this device. View the original plan or select a plot from the list.';viewport.style.background='url(layout-plan.jpeg) center/contain no-repeat';}}

// Inventory is authoritative on the server. Never persist sales edits in this browser.
let inventoryFetching=false,inventorySaving=false,inventoryRequest=0;
const dialog=byId('inventory-dialog'),inventoryPlot=byId('inventory-plot'),inventoryNew=byId('inventory-new');
for(const p of plots){const opt=document.createElement('option');opt.value=p.n;opt.textContent='Plot '+p.n;inventoryPlot.append(opt)}
function applyInventory(data){
 if(!data||!Array.isArray(data.soldPlots)||data.soldPlots.some(n=>!Number.isInteger(n)||!plotMap.has(n)))throw Error('Invalid inventory response.');
 inventory.sold=new Set(data.soldPlots);inventory.loaded=true;inventory.stale=false;inventory.configured=true;inventory.canEdit=data.canEdit===true;inventory.supportsCode=data.supportsCode===true;
 paintInventory();
}
function paintInventory(){
 const admin=inventory.configured&&(inventory.canEdit||inventory.supportsCode);
 byId('inventory-admin').hidden=!admin;
 byId('sold-count').textContent=inventory.loaded?String(inventory.sold.size):'—';
 byId('inventory-status').textContent=inventory.stale?'Live status unavailable. Confirm with the sales team.':inventory.loaded?'Live sold status · other plots require availability confirmation.':'Checking plot status…';
 for(const b of list.querySelectorAll('button')){const sold=isSold(+b.dataset.plot);b.classList.toggle('sold-plot',sold);b.setAttribute('aria-label','Plot '+b.dataset.plot+' · '+plotStatus(+b.dataset.plot));b.title=plotStatus(+b.dataset.plot)}
 if(selected)renderSelectedDetails(selected);
 refreshPlotMaterials();if(fallback)fallback.draw();
}
async function refreshInventory(){
 if(inventoryFetching||inventorySaving)return;inventoryFetching=true;const request=++inventoryRequest;
 try{
  const res=await fetch('/api/plot-status',{cache:'no-store',headers:{Accept:'application/json'}});
  if(!res.ok)throw Error('Inventory not available');
  const data=await res.json();if(request===inventoryRequest&&!inventorySaving)applyInventory(data);
 }catch{if(request===inventoryRequest&&!inventorySaving){inventory.stale=true;paintInventory()}}
 finally{inventoryFetching=false}
}
function updateInventoryCurrent(){const n=+inventoryPlot.value;byId('inventory-current').textContent='Current status: '+plotStatus(n);byId('inventory-current').classList.toggle('sold-status',isSold(n));inventoryNew.value=isSold(n)?'not-sold':'sold';}
function openInventory(n){
 if(!(inventory.configured&&(inventory.canEdit||inventory.supportsCode)))return;
 inventoryPlot.value=String(n||selected?.n||1);
 byId('inventory-code-label').hidden=inventory.canEdit;byId('inventory-code').required=!inventory.canEdit;byId('inventory-code').value='';
 byId('inventory-result').textContent='';updateInventoryCurrent();dialog.showModal();
}
inventoryPlot.onchange=()=>{updateInventoryCurrent();byId('inventory-result').textContent=''};
byId('inventory-admin').onclick=()=>openInventory(selected?.n);
byId('quick-plot-manage').onclick=()=>openInventory(selected?.n);
byId('close-inventory').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{byId('inventory-code').value='';});
byId('inventory-form').onsubmit=async e=>{
 e.preventDefault();if(inventorySaving)return;
 const plot=+inventoryPlot.value,sold=inventoryNew.value==='sold',result=byId('inventory-result');
 if(!plotMap.has(plot)){result.textContent='Choose a plot from 1 to 114.';return}
 if(!window.confirm((sold?'Mark Plot '+plot+' as sold?':'Remove the sold mark from Plot '+plot+'?')+' This changes the live layout.'))return;
 const save=byId('inventory-save');inventorySaving=true;++inventoryRequest;save.disabled=true;save.textContent='Saving…';result.textContent='';
 try{
  const res=await fetch('/api/plot-status',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({plot,sold,...(!inventory.canEdit?{code:byId('inventory-code').value}:{})})});
  const data=await res.json();if(!res.ok)throw Error(data.error||'Unable to save. Try again.');
  applyInventory(data);updateInventoryCurrent();result.textContent='Plot '+plot+' saved as '+(sold?'sold':'not marked sold')+'.';byId('inventory-code').value='';
  if(!selected||selected.n!==plot)choose(plot,{focus:true});
 }catch(err){result.textContent=err.message||'Could not save. No change confirmed.'}
 finally{inventorySaving=false;save.disabled=false;save.textContent='Save status'}
};
refreshInventory();
setInterval(()=>{if(!document.hidden)refreshInventory()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshInventory()});
