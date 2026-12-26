// Schematic, visible infrastructure derived from the road corridors in the supplied plan.
// Locations, sizes and spacings are illustrative, not an engineering or as-built plan.
const side=(id,a,b,inward)=>({id,a,b,inward});
// Each path runs beside an internal road, with breaks at intersections.
export const roadsideDrains=[
 side('40-west',[164,478],[164,1065],[1,0]),
 side('40-east-upper',[207,478],[207,801],[-1,0]),
 side('40-east-lower',[207,946],[207,1065],[-1,0]),
 side('30-a-west',[348,395],[348,812],[1,0]),
 side('30-a-east',[379,395],[379,821],[-1,0]),
 side('30-b-west',[517,395],[517,831],[1,0]),
 side('30-b-east',[550,395],[550,838],[-1,0]),
 side('30-c-west',[688,395],[688,851],[1,0]),
 side('30-c-east',[720,395],[720,858],[-1,0]),
 side('30-d-west',[862,103],[862,861],[1,0]),
 side('30-d-east-north',[894,103],[894,337],[-1,0]),
 side('30-d-east-south',[894,390],[894,843],[-1,0]),
 side('cross-north',[903,348],[1059,348],[0,1]),
 side('cross-south',[903,379],[1058,379],[0,-1])
];
export function strip(a,b,width,offset=0){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
 return [[a[0]+nx*(offset-width/2),a[1]+ny*(offset-width/2)],[b[0]+nx*(offset-width/2),b[1]+ny*(offset-width/2)],[b[0]+nx*(offset+width/2),b[1]+ny*(offset+width/2)],[a[0]+nx*(offset+width/2),a[1]+ny*(offset+width/2)]];
}
export const drainGeometry=roadsideDrains.flatMap(d=>[
 {points:strip(d.a,d.b,6.4),color:'#c4c8b7',height:2.8},
 {points:strip(d.a,d.b,3.5),color:'#283d3a',height:3.1},
 {points:strip(d.a,d.b,1.0,-2.5),color:'#d9d9c8',height:4.2},
 {points:strip(d.a,d.b,1.0,2.5),color:'#d9d9c8',height:4.2}
]);
export const lightPositions=[];
const fixture=(x,y,w,d,h,base,color)=>({x,y,w,d,h,base,color});
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
roadsideDrains.forEach((d,j)=>{
 const len=Math.hypot(d.a[0]-d.b[0],d.a[1]-d.b[1]),count=Math.max(1,Math.floor(len/96));
 for(let i=0;i<count;i++){
  const t=(i+.5+(j%2?.16:-.16))/count;
  let [x,y]=mix(d.a,d.b,Math.max(.12,Math.min(.88,t)));
  // Leave clearance at the illustrative entrance and at junctions.
  if(d.id==='30-d-west'&&y>810)continue;
  if(d.id==='30-d-east-south'&&y>805)continue;
  x+=d.inward[0]*6.0;y+=d.inward[1]*6.0;
  lightPositions.push({x,y,dx:d.inward[0],dy:d.inward[1]});
 }
});
export const lightModels=lightPositions.flatMap(({x,y,dx,dy})=>[
 fixture(x,y,5.4,5.4,1.7,1.1,'#c0bfaf'),
 fixture(x,y,1.8,1.8,26,2.8,'#62716a'),
 fixture(x+dx*4.4,y+dy*4.4,dx?10:1.8,dy?10:1.8,1.8,27.2,'#748175'),
 fixture(x+dx*8.5,y+dy*8.5,dx?5:3.3,dy?5:3.3,2.2,26.6,'#313f37'),
 fixture(x+dx*8.5,y+dy*8.5,dx?4.2:2.4,dy?4.2:2.4,.9,26.1,'#ffe093')
]);
// One visible blue service pedestal and tap for every plot. The anchor is its road-facing edge.
export function buildWaterModels(plots,frontage){
 return plots.flatMap(p=>{
  const [x,y]=frontage(p),dx=x-p.center[0],dy=y-p.center[1],isX=Math.abs(dx)>Math.abs(dy);
  const ox=isX?Math.sign(dx)*1.9:0,oy=isX?0:Math.sign(dy)*1.9;
  return [
   fixture(x,y,6.8,6.8,1.0,6,'#b8dcd9'),
   fixture(x,y,4.8,4.8,1.2,7.0,'#158dc7'),
   fixture(x,y,2.3,2.3,6.0,7.9,'#218fbb'),
   fixture(x+ox,y+oy,isX?5.0:2.1,isX?2.1:5.0,1.9,12.5,'#8bc9dc'),
   fixture(x+ox*1.8,y+oy*1.8,2.0,2.0,2.8,11.0,'#17679b')
  ];
 });
}
// Visible manhole covers indicate the brochure-listed sewerage network without depicting an as-built pipe route.
export const manholeCenters=[
 ...[490,645,790,980].map(y=>[185,y]),
 ...[435,570,720,810].map(y=>[363,y]),
 ...[435,570,720,825].map(y=>[533,y]),
 ...[435,570,720,840].map(y=>[703,y]),
 ...[145,270,402,540,680,813].map(y=>[877,y]),
 [1000,364]
];
export const sewerModels=manholeCenters.flatMap(([x,y])=>[
 fixture(x,y,9,9,.7,1.5,'#b3b4a7'),
 fixture(x,y,7.1,7.1,.8,2.2,'#4c5651'),
 fixture(x,y,4.8,1.0,.4,3.0,'#a7afa7')
]);
