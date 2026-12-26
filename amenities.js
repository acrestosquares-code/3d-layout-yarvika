// Brochure page 2: all 16 amenity entries, with project-wide claims distinguished from placed features.
export const amenities=[
{id:'approval',name:'TUDA approved layout & clear title',icon:'✓',group:'Project assurances',description:'Listed in the YARVIKA brochure as a project-wide approval and title claim. Verify the approval documents and title independently.'},
{id:'avenue',name:'Avenue plantation',icon:'🌳',group:'Landscape & recreation',at:[674,367],description:'Tree-lined edges and avenue planting are represented around the layout.'},
{id:'rain',name:'Rainwater harvesting',icon:'💧',group:'Utilities & infrastructure',at:[1052,314],description:'The brochure lists rainwater harvesting. A representative harvesting feature is shown by the utility area; its actual location and design are not specified.'},
{id:'sewer',name:'Sewerage system',icon:'◉',group:'Utilities & infrastructure',at:[366,660],description:'Sewer access covers are visible on the internal roads. Select this feature to view schematic underground sewer routes; these are not engineering drawings.'},
{id:'play',name:"Children’s play area",icon:'🛝',group:'Landscape & recreation',at:[1008,176],description:'A conceptual play structure is shown in the northern open-space area. The brochure does not specify its exact placement.'},
{id:'entrance',name:'Grand entrance arch with compound wall',icon:'▥',group:'Access & security',at:[878,856],description:'The arch and perimeter wall are brochure-listed. The 3D entry location and wall treatment are illustrative.'},
{id:'roads',name:'40 & 30 feet internal CC roads',icon:'🛣',group:'Utilities & infrastructure',at:[535,585],description:'The 40-foot and 30-foot internal road corridors are traced from the supplied layout. The 100-foot roads are shown as proposed external roads.'},
{id:'landscape',name:'Landscape',icon:'🌿',group:'Landscape & recreation',at:[1003,622],description:'The two designated open-space areas are shown with landscaped lawns and representative planting.'},
{id:'vaastu',name:'100% Vaastu & 5 years maintenance',icon:'◇',group:'Project assurances',description:'The brochure lists 100% Vaastu and five years of maintenance. Confirm their scope and terms with the sales team.'},
{id:'water',name:'Water connection for each plot',icon:'🚰',group:'Utilities & infrastructure',at:[705,787],description:'A blue water pedestal and tap are now modeled at the road-facing edge of all 114 plots. Final utility positions must be confirmed from the engineering plan.'},
{id:'drain',name:'Open drainage system',icon:'≋',group:'Utilities & infrastructure',at:[875,578],description:'Open concrete drain channels are modeled beside both sides of the internal roads, with breaks at intersections. Actual channel sizes and routing are not specified in the brochure.'},
{id:'cctv',name:'CCTV surveillance',icon:'▣',group:'Access & security',at:[858,825],description:'CCTV surveillance is listed. Representative camera positions are shown near the entry and road; exact camera locations are not specified.'},
{id:'hut',name:'Hut',icon:'⌂',group:'Landscape & recreation',at:[1018,255],description:'A shaded hut is modeled in the northern open-space area as an illustrative placement.'},
{id:'lights',name:'Electricity & streetlights',icon:'💡',group:'Utilities & infrastructure',at:[535,743],description:'Streetlight poles, arms and lamp heads are modeled at regular intervals along the internal roads. Their number and spacing are illustrative.'},
{id:'security',name:'24×7 security',icon:'🛡',group:'Access & security',at:[900,869],description:'24×7 security is a brochure-listed service. A representative entry security marker is shown; staffing and operating terms should be verified.'},
{id:'connectivity',name:'Easy access to bus, railways & airways',icon:'✈',group:'Access & security',description:'The brochure lists connectivity to bus, railway and airport transport. This is a project-location benefit, not a physical amenity within the site.'},
];
export const groups=['Landscape & recreation','Access & security','Utilities & infrastructure','Project assurances'];
// Simple massing of physical amenities in original plan coordinates (x, y, width, depth, height, base, colour).
export const models=[];
const add=(x,y,w,d,h,base,color)=>models.push({x,y,w,d,h,base,color});
const arch='#d8c08b',dark='#756d54',wood='#875a39',roof='#8f5d30';
// Entrance, playground, hut, rainwater and gardens use detailed architectural models in realism.js.
// CCTV camera poles.
for(const [x,y] of [[857,825],[895,853]]){add(x,y,2,2,21,1,'#aeb4ac');add(x+2,y,6,3,4,22,'#e4e6da');add(x+5,y,2,2,2,23,'#39453b');}
// Perimeter compound wall, indicated by low wall on known peripheral land boundaries.
export const wallSegments=[[[52,470],[52,749]],[[52,753],[148,753]],[[148,753],[148,1077]],[[148,1077],[288,1077]],[[59,463],[300,463]],[[306,466],[340,380]],[[340,379],[781,379]],[[781,379],[781,89]],[[781,89],[928,89]],[[936,65],[1088,100]],[[1088,100],[1025,887]]];
export const drainPaths=[[[174,478],[174,929]],[[350,395],[350,815]],[[520,395],[520,835]],[[691,395],[691,852]],[[865,99],[865,865]]];
export const sewerPaths=[[[552,895],[888,930]],[[533,403],[533,878]],[[705,403],[705,906]],[[878,405],[878,922]]];
