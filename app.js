import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
const $ = (id) => document.getElementById(id);
const state = { fileName: "demo-vela.stl", system: "adapted", wall: 3.5, clearance: 0.6, wick: 3, cavities: 1, size: { x: 42, y: 42, z: 78 } };
const viewport = $("viewport");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e0c0a);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 4000);
camera.position.set(140, 110, 160);
const renderer = new THREE.WebGLRenderer({ antialias: true });
viewport.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffe6c8, 0x1a120c, 1.1));
const key = new THREE.DirectionalLight(0xffffff, 1.1);
key.position.set(80, 140, 60);
scene.add(key);
scene.add(new THREE.GridHelper(240, 24, 0x3a3229, 0x241e18));
const moldGroup = new THREE.Group();
const masterGroup = new THREE.Group();
scene.add(moldGroup, masterGroup);
function resize(){const w=viewport.clientWidth||600,h=viewport.clientHeight||500;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}
window.addEventListener("resize", resize); resize();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)} animate();
function makeMasterGeometry(size){const {x,y,z}=size;const shape=new THREE.Shape();const r=Math.min(x,y)*0.42;shape.absarc(0,0,r,0,Math.PI*2,false);const geo=new THREE.ExtrudeGeometry(shape,{depth:z,bevelEnabled:true,bevelThickness:z*0.06,bevelSize:r*0.18,bevelSegments:6});geo.center();return geo}
function buildScene(){moldGroup.clear();masterGroup.clear();const s=state.size;const pad=state.wall+state.clearance;const boxW=s.x+pad*2,boxD=s.y+pad*2,boxH=s.z+pad*2+12;const master=new THREE.Mesh(makeMasterGeometry(s), new THREE.MeshStandardMaterial({color:0xf0d4a8,roughness:.45}));masterGroup.add(master);const boxMat=new THREE.MeshStandardMaterial({color:0x6ea0c8,transparent:true,opacity:.28,side:THREE.DoubleSide});const solidMat=new THREE.MeshStandardMaterial({color:0x4d7ea8});const outer=new THREE.Mesh(new THREE.BoxGeometry(boxW,boxH,boxD),boxMat);outer.position.y=boxH/2-s.z/2-pad;moldGroup.add(outer);if(state.system==="two"){const plane=new THREE.Mesh(new THREE.PlaneGeometry(boxW+8,boxH+8), new THREE.MeshStandardMaterial({color:0xe8a14a,transparent:true,opacity:.35,side:THREE.DoubleSide}));plane.rotation.y=Math.PI/2;moldGroup.add(plane)} if(state.system!=="tray"){const funnel=new THREE.Mesh(new THREE.ConeGeometry(10,16,20,1,true),solidMat);funnel.position.y=boxH/2-s.z/2-pad+boxH/2+8;moldGroup.add(funnel)} if(state.wick>0){const wick=new THREE.Mesh(new THREE.CylinderGeometry(state.wick/2,state.wick/2,s.z+pad*2+20,16), new THREE.MeshStandardMaterial({color:0xd9a05b}));wick.position.y=4;moldGroup.add(wick)} for(let i=1;i<state.cavities;i++){const clone=outer.clone();clone.position.x=(i%3)*(boxW+8);clone.position.z=Math.floor(i/3)*(boxD+8);moldGroup.add(clone)}}
function estimate(){const s=state.size;const masterVol=s.x*s.y*s.z*0.62;const boxVol=(s.x+(state.wall+state.clearance)*2)*(s.y+(state.wall+state.clearance)*2)*(s.z+state.wall*2+12);const siliconeMl=Math.max(boxVol-masterVol,8000)*state.cavities/1000;const waxMl=masterVol*state.cavities/1000;return {siliconeMl,waxMl,cost:siliconeMl*0.18+waxMl*0.045}}
function recommend(){const s=state.size;const tall=s.z/Math.max(s.x,s.y);if(tall>2.2) return {text:"Figura alta: 2 partes + mecha pasante.",system:"two"};if(s.z<18) return {text:"Pieza baja: bandeja abierta.",system:"tray"};if(s.x*s.y*s.z/1000>250) return {text:"Volumen grande: molde directo con pico.",system:"direct"};return {text:"Caja adaptada, vaciado superior.",system:"adapted"}}
function refreshUI(){$("wallVal").textContent=state.wall+" mm";$("clrVal").textContent=state.clearance+" mm";$("wickVal").textContent=state.wick===0?"off":state.wick+" mm";$("cavVal").textContent=String(state.cavities);$("system").value=state.system;$("modelName").textContent=state.fileName;$("dims").textContent=`${state.size.x.toFixed(0)} × ${state.size.y.toFixed(0)} × ${state.size.z.toFixed(0)}`;$("reco").textContent=recommend().text;const e=estimate();$("silicone").textContent=`${e.siliconeMl.toFixed(0)} ml`;$("wax").textContent=`${e.waxMl.toFixed(0)} ml`;$("cost").textContent=`S/ ${e.cost.toFixed(1)}`}
function addChat(who,text){const div=document.createElement("div");div.className=`bubble ${who}`;div.textContent=text;$("chat").appendChild(div);$("chat").scrollTop=$("chat").scrollHeight}
function applyAnalysis(push){if(push){const rec=recommend();addChat("ai",`Analicé ${state.fileName} (${state.size.x.toFixed(0)} mm alto). ${rec.text} Silicona ≈ ${estimate().siliconeMl.toFixed(0)} ml.`);state.system=rec.system} buildScene();refreshUI()}
function interpret(msg){const t=msg.toLowerCase();const u=[];if(/2 parte|dos parte/.test(t)){state.system="two";u.push("2 partes")} if(/bandeja|tray/.test(t)){state.system="tray";u.push("bandeja")} if(/direct/.test(t)){state.system="direct";u.push("directo")} if(t.includes("pared")){const m=t.match(/(\d+([.,]\d+)?)/);if(m){state.wall=Math.min(8,Math.max(2,parseFloat(m[1].replace(",","."))));u.push("pared "+state.wall)}} if(t.includes("sin mecha")){state.wick=0;u.push("sin mecha")} else if(t.includes("mecha")){state.wick=3;u.push("mecha 3mm")} const cav=t.match(/(\d+)\s*(velas|cavidad)/);if(cav){state.cavities=Math.min(6,parseInt(cav[1],10));u.push(state.cavities+" cavidades")} if(!u.length) return "Prueba: 2 partes, pared 3 mm, 4 velas.";applyAnalysis(false);return "Listo: "+u.join(", ")+`. Silicona ≈ ${estimate().siliconeMl.toFixed(0)} ml.`}
function useFile(file){const reader=new FileReader();reader.onload=()=>{try{let geom;if(file.name.toLowerCase().endsWith(".stl")) geom=new STLLoader().parse(reader.result);else {const obj=new OBJLoader().parse(new TextDecoder().decode(reader.result));obj.traverse(c=>{if(c.isMesh&&!geom) geom=c.geometry})} geom.computeBoundingBox();const size=new THREE.Vector3();geom.boundingBox.getSize(size);if(size.x<8&&size.y<8&&size.z<8) size.multiplyScalar(10);const arr=[size.x,size.y,size.z].sort((a,b)=>a-b);state.size={x:arr[1],y:arr[0],z:arr[2]};state.fileName=file.name;applyAnalysis(true)}catch(e){addChat("ai","No pude leer el archivo. Usa STL u OBJ en mm.")}};reader.readAsArrayBuffer(file)}
$("file").addEventListener("change",e=>{if(e.target.files[0]) useFile(e.target.files[0])});
$("drop").addEventListener("click",()=>$("file").click());
$("drop").addEventListener("dragover",e=>e.preventDefault());
$("drop").addEventListener("drop",e=>{e.preventDefault();if(e.dataTransfer.files[0]) useFile(e.dataTransfer.files[0])});
$("demoBtn").addEventListener("click",()=>{state.fileName="demo-angel-78mm.stl";state.size={x:38,y:36,z:78};applyAnalysis(true)});
["wall","clearance","wick","cavities","system"].forEach(id=>{$(id).addEventListener("input",()=>{state.wall=parseFloat($("wall").value);state.clearance=parseFloat($("clearance").value);state.wick=parseFloat($("wick").value);state.cavities=parseInt($("cavities").value,10);state.system=$("system").value;applyAnalysis(false)})});
$("chatForm").addEventListener("submit",e=>{e.preventDefault();const text=$("chatInput").value.trim();if(!text)return;addChat("user",text);$("chatInput").value="";setTimeout(()=>addChat("ai",interpret(text)),160)});
$("exportBtn").addEventListener("click",()=>{const stl=new STLExporter().parse(moldGroup,{binary:false});const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([stl],{type:"model/stl"}));a.download=`moldea-${state.system}.stl`;a.click()});
applyAnalysis(false);
