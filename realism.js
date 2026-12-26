// Architectural detailing is schematic and does not change the surveyed plot geometry.
export const internalRoads=[
 {points:[[159,470],[212,470],[212,803],[158,799]],width:53,center:[[185,478],[185,797]]},
 {points:[[158,941],[213,939],[213,1070],[158,1072]],width:55,center:[[185,948],[185,1065]]},
 {points:[[344,386],[383,386],[383,822],[344,815]],width:39,center:[[363,395],[363,811]]},
 {points:[[513,389],[554,389],[554,839],[513,834]],width:41,center:[[533,396],[533,829]]},
 {points:[[684,389],[724,385],[724,861],[684,853]],width:40,center:[[704,396],[704,851]]},
 {points:[[857,96],[898,97],[898,877],[857,873]],width:41,center:[[878,103],[878,868]]},
 {points:[[898,343],[1066,343],[1066,384],[898,384]],width:41,center:[[905,363],[1059,363]]}
];
export const detailedBoxes=[];
const box=(x,y,w,d,h,base,color)=>detailedBoxes.push({x,y,w,d,h,base,color});
// Contemporary entrance arch inspired by the brochure's cream beam, stone piers and wood slats.
for(const x of [861.8,893.3]){
 box(x,856,7.5,13,3,1,'#777e76');
 box(x,856,6.1,10.8,39,4,'#676862');
 box(x,861.3,5.1,1.1,36,5,'#a77a43');
 for(let i=-2;i<=2;i++)box(x+i*.95,862,0.42,.75,36,5,'#69452d');
 box(x,856,7.6,13.2,1.9,43,'#ded5c3');
}
box(877.5,856,42,12.2,5.2,43,'#e9e4d6');
box(877.5,861.7,40.6,1.1,2.1,42.4,'#c9a04a');
box(877.5,856,40.6,7.5,1.2,42.4,'#926e3d');
for(let x=865;x<=890;x+=5)box(x,855,1.0,1.0,.25,42.1,'#ffde92');
box(877.5,862.6,25,1.2,4,45,'#25473a');
// Landscape and play-area furnishings: rubber surface and timber lookout tower.
box(1008,176,54,59,.9,4,'#c6aa80');
box(1008,176,49,54,.55,4.9,'#bd846e');
for(const x of [998,1016])for(const y of [162,181])box(x,y,2.8,2.8,25,5.5,'#a27449');
box(1007,171.5,21.5,22,3.2,22.3,'#bda05f');
for(const x of [998,1016])for(let j=0;j<5;j++)box(x,164+j*3.5,2,1.1,10,25.5,'#efe3c8');
box(1007,181,20.5,2,2,33,'#d4c29d');
// Steps and railings leading to tower.
for(let j=0;j<8;j++)box(995,151-j*1.6,8,2.2,1.15,6+j*2.05,'#bf9b6e');
// Swing frame and hanging seats beside the tower.
for(const x of [1024,1039])for(const y of [151,183])box(x,y,2.2,2.2,21,5.5,'#526c64');
box(1031.5,167,17,2.1,2.2,26,'#597a6a');
for(const x of [1028,1035]){box(x,167,4,6,1.1,12.5,'#d35742');box(x-1.7,167,.35,.35,13.2,13.3,'#bfc5bb');box(x+1.7,167,.35,.35,13.2,13.3,'#bfc5bb')}
// Pitched-roof shaded hut with seating.
box(1018,255,40,37,2,4,'#dcc39b');box(1018,255,36,33,.8,6,'#d4c5ac');
for(const x of [1003,1033])for(const y of [242,268]){box(x,y,4.2,4.2,1.2,7,'#a89a82');box(x,y,2.7,2.7,24,8.2,'#946c45')}
for(const x of [1006,1030]){box(x,255,5,22,2.5,10.5,'#a67b48');for(const y of [247,263])box(x,y,3,2,3.3,7.5,'#5b5547')}
box(1018,255,17,6,2.4,15.3,'#b38455');box(1018,255,2.4,2.4,8,7.3,'#6b5d4b');
// Rainwater tank above the utility area, concrete hatch and water-blue rim.
box(1051,314,18,18,1.8,4,'#b5b5a2');box(1051,314,14,14,2.7,5.8,'#6b8d8b');box(1051,314,12,12,1.1,8.5,'#8ec0be');box(1051,314,8,8,.7,9.6,'#d4d5c1');
// Detailed garden benches with slats along the long open space.
for(const y of [560,640,740,810]){
 for(let i=0;i<3;i++)box(986,y+i*2-2,14,1.5,1.25,8.1,'#ab8254');
 for(const x of [981,991]){box(x,y,1.6,6,3.7,4.5,'#525b50');box(x,y-3,1.3,1.3,4.8,8,'#525b50')}
 for(let i=0;i<3;i++)box(986,y-3,14,.9,1,10+i*1.3,'#ab8254');
}
// Roofs and slide are real pitched/slope meshes, not stacked boxes.
export const pitchedRoofs=[
 {x:1007,y:171.5,w:27,d:28,base:34,peak:10,color:'#47744d'},
 {x:1018,y:255,w:43,d:40,base:32.2,peak:11.5,color:'#aa7543'}
];
export const slides=[{x:1007,y:196,w:8.5,d:27,base:5.8,high:23,low:2.2,color:'#ecb64e'}];
// Planting islands and a curving landscaped path wholly within the open area.
export const gardenPath=[[1005,484],[1004,527],[1012,565],[1004,608],[1007,649],[1001,690],[1004,736],[997,775],[1000,815],[991,857]];
export const flowerBeds=[
 [[980,489],[990,489],[990,533],[980,533]],
 [[1017,523],[1032,523],[1031,571],[1017,571]],
 [[976,674],[990,674],[990,712],[976,712]],
 [[1010,749],[1023,749],[1020,792],[1008,792]],
 [[976,805],[984,806],[982,848],[974,847]]
];
export const cars=[
 {x:1223,y:254,w:11,d:22,color:'#e5e6df'}, {x:1250,y:676,w:11,d:22,color:'#445d66'},
 {x:1209,y:1019,w:11,d:22,color:'#c8b9a0'},
 {x:360,y:898,w:23,d:11,color:'#e5e5dc'}, {x:745,y:943,w:23,d:11,color:'#7d8e84'},
 {x:1020,y:917,w:23,d:11,color:'#64727b'}
];
cars.forEach(c=>{
 box(c.x,c.y,c.w,c.d,4.5,1.6,c.color);
 box(c.x,c.y,c.w*.77,c.d*.69,3.1,6.0,'#42544e');
 box(c.x,c.y,c.w*.60,c.d*.46,.8,9.1,c.color);
 if(c.w>c.d){for(const x of [c.x-c.w*.3,c.x+c.w*.3])for(const y of [c.y-c.d*.43,c.y+c.d*.43])box(x,y,4,1.7,2.6,.6,'#343a36')}
 else{for(const y of [c.y-c.d*.3,c.y+c.d*.3])for(const x of [c.x-c.w*.43,c.x+c.w*.43])box(x,y,1.7,4,2.6,.6,'#343a36')}
});
// Amenity close-up presets.
export const closeups=[{label:'Grand entrance',id:'entrance'},{label:'Play area & hut',id:'play'},{label:'Landscaped park',id:'landscape'},{label:'Roads & utilities',id:'drain'}];
