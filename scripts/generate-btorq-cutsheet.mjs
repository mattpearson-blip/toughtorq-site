import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const family = JSON.parse(readFileSync(path.join(root, "data/catalog/products/battery-torque-guns.json"), "utf8"));

function pdfText(value) {
  return String(value).replace(/[^\x20-\x7E]/g, "-").replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}
function fmt(n) { return Number(n).toLocaleString("en-US"); }
const lines = [];
const setColor = (r,g,b) => lines.push(`${r} ${g} ${b} rg`);
const text = (x,y,size,value,bold=false) => lines.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${x} ${y} Td (${pdfText(value)}) Tj ET`.replace(/^BT /,"BT "));
function show(x,y,size,value,bold=false) {
  lines.push(`BT /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${pdfText(value)}) Tj ET`);
}
setColor(.18,.2,.24);
show(38,745,21,"TOUGHTORQ",true);
setColor(.83,.1,.14);
show(38,717,15,"BTORQ SERIES  |  DIGITAL BATTERY TORQUE GUNS",true);
setColor(.23,.26,.3);
show(38,689,9,"Technical data  -  verified performance ranges; model names are commercial identifiers.");
show(38,672,9,"Choose tools by their documented torque range and square drive, not by model number.");
setColor(.16,.18,.21);
lines.push("38 645 536 28 re f");
setColor(1,1,1);
show(48,655,9,"MODEL",true);
show(172,655,9,"TORQUE RANGE (ft-lb)",true);
show(365,655,9,"SQUARE DRIVE",true);
show(490,655,9,"MAX RPM",true);
family.models.forEach((m,i)=>{
  const y=621-i*40;
  if(i%2===0){setColor(.95,.96,.97);lines.push(`38 ${y-12} 536 36 re f`);}
  setColor(.18,.2,.24);
  show(48,y,10,m.model,true);
  show(172,y,10,`${fmt(m.specifications.torqueMinFtLb)} - ${fmt(m.specifications.torqueMaxFtLb)}`);
  show(365,y,10,`${m.specifications.squareDriveIn} in`);
  show(490,y,10,String(m.specifications.maxSpeedRpm));
});
setColor(.83,.1,.14);
lines.push("38 238 536 1.5 re f");
setColor(.25,.27,.3);
show(38,220,9,"Digital torque and angle settings  |  Brushless motor  |  Quick charging");
show(38,199,9,"Torque tracking capability  |  Industrial maintenance and controlled bolting");
show(38,153,9,"Always confirm the actual application and equipment requirements before use.");
show(38,133,9,"Specifications retained from the product source table; model names do not extend rated torque.");
setColor(.55,.58,.61);
show(38,50,8,"TOUGHTORQ  |  BTORQ SERIES  |  CURRENT PRODUCT RANGE");
const stream=lines.join("\n")+"\n";
const streamLength=Buffer.byteLength(stream,"utf8");
const objects=[
 "<< /Type /Catalog /Pages 2 0 R >>",
 "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
 "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
 "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
 "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
 `<< /Length ${streamLength} >>\nstream\n${stream}endstream`,
 "<< /Title (BTORQ Series Cut Sheet) /Author (ToughTorq) /Creator (ToughTorq Product Catalog) >>"
];
let bytes=Buffer.from("%PDF-1.4\n","utf8");
const offsets=[0];
objects.forEach((o,i)=>{offsets.push(bytes.length);bytes=Buffer.concat([bytes,Buffer.from(`${i+1} 0 obj\n${o}\nendobj\n`,"utf8")]);});
const xrefOffset=bytes.length;
let footer=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
offsets.slice(1).forEach(n=>footer+=`${String(n).padStart(10,"0")} 00000 n \n`);
footer+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
bytes=Buffer.concat([bytes,Buffer.from(footer,"utf8")]);
writeFileSync(path.join(root,"public/BTORQ-Series-Cut-Sheet.pdf"),bytes);
console.log(`Generated BTORQ cutsheet for ${family.models.length} models.`);
