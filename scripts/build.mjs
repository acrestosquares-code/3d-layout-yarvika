import {cpSync,copyFileSync,mkdirSync,rmSync} from 'node:fs';
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist/client',{recursive:true});
mkdirSync('dist/server',{recursive:true});
const assets=['index.html','style.css','app.js','availability.js','amenities.js','infrastructure.js','plot-boundaries.js','plot-details.js','plot-measurements.js','realism.js','logo.png','layout-plan.jpeg','brochure-layout.jpg','architectural-aerial.jpg','architectural-entrance.jpg','architectural-landscape.jpg','architectural-night.jpg','architectural-recreation.jpg'];
for(const name of assets)copyFileSync(name,'dist/client/'+name);
cpSync('vendor','dist/client/vendor',{recursive:true});
copyFileSync('worker.js','dist/server/index.js');
