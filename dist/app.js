import * as THREE from "./vendor/three.mjs";
import {projects} from "./projects.mjs";

const canvas = document.querySelector("#scene");
const stage = document.querySelector(".stage");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const pause = document.querySelector("#pause");
const stageDetails = stage.querySelector(".stage-details");
const projectOpen = document.querySelector("#project-open");
const progress = document.querySelector("#progress");
if(stageDetails)stageDetails.hidden=false;
projectOpen.hidden=false;
let selectedProject = 0;
let previewProject = 0;
const opening = document.querySelector("#intro");
let paused = motion.matches;
let targetYaw = 0;
let targetPitch = 0;
let graphics;
const coordinates = document.querySelector("#coordinates");
const hint = document.querySelector("#hint");
let hoverX = 0;
let hoverY = 0;
let lastRelease = 0;
let dragVelocity = 0;

const materials = {
  alloy: new THREE.MeshStandardMaterial({color:0x908d82, metalness:.52, roughness:.3}),
  iron: new THREE.MeshStandardMaterial({color:0x4c4942, metalness:.45, roughness:.46}),
  copper: new THREE.MeshStandardMaterial({color:0xb74928, metalness:.44, roughness:.34}),
  brass: new THREE.MeshStandardMaterial({color:0xe1b74b, metalness:.38, roughness:.3}),
  pale: new THREE.MeshStandardMaterial({color:0xd5c7a5, metalness:.26, roughness:.4}),
};

function mesh(geometry, material, parent, x=0,y=0,z=0) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}

function ring(parent, outer, inner, depth, material, z) {
  const shape = new THREE.Shape();
  shape.absarc(0,0,outer,0,Math.PI*2);
  const hole = new THREE.Path();
  hole.absarc(0,0,inner,0,Math.PI*2,true);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape,{depth,bevelThickness:.025,bevelSize:.019,bevelSegments:2,curveSegments:48});
  return mesh(geometry,material,parent,0,0,z);
}

function chamferedFace(width, height, corner, x=0, y=0, path=new THREE.Shape()) {
  const left=x-width/2, right=x+width/2, top=y+height/2, bottom=y-height/2;
  path.moveTo(left+corner,bottom);
  path.lineTo(right-corner,bottom);
  path.lineTo(right,bottom+corner);
  path.lineTo(right,top-corner);
  path.lineTo(right-corner,top);
  path.lineTo(left+corner,top);
  path.lineTo(left,top-corner);
  path.lineTo(left,bottom+corner);
  path.closePath();
  return path;
}

function panelGeometry(face, thickness, bevel=.014) {
  return new THREE.ExtrudeGeometry(face,{depth:thickness,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:8});
}

function strata() {
  const group = new THREE.Group();
  const bronze = new THREE.MeshStandardMaterial({color:0x976645,metalness:.54,roughness:.44});
  const graphite = new THREE.MeshStandardMaterial({color:0x383330,metalness:.33,roughness:.54});
  const satin = new THREE.MeshStandardMaterial({color:0xa59a82,metalness:.43,roughness:.40});
  const ceramic = new THREE.MeshStandardMaterial({color:0x343b35,metalness:.22,roughness:.64});
  const gold = new THREE.MeshStandardMaterial({color:0xb89455,metalness:.46,roughness:.46});

  const cardFace=chamferedFace(2.62,1.62,.19);
  for(const x of [-.96,.96]){
    for(const y of [-.55,.55]){
      const hole=new THREE.Path();
      hole.absarc(x,y,.083,0,Math.PI*2,true);
      cardFace.holes.push(hole);
    }
  }
  const cardGeometry=panelGeometry(cardFace,.076);
  const seamGeometry=panelGeometry(chamferedFace(2.45,1.46,.17),.034,.01);
  const barGeometry=panelGeometry(chamferedFace(1.39,.13,.034),.041,.009);
  const fastenerGeometry=new THREE.CylinderGeometry(.062,.062,.024,6).rotateX(Math.PI/2);
  const contactGeometry=new THREE.BoxGeometry(.045,.13,.024);
  const count=11;
  const matrix=new THREE.Matrix4();

  for(let index=0;index<6;index++){
    const card=new THREE.Group();
    card.position.set((index-2.5)*.103,(index-2.5)*.064,(index-2.5)*.207);
    group.add(card);
    mesh(seamGeometry,bronze,card,0,0,-.044);
    mesh(cardGeometry,index===5 ? satin : graphite,card);
    mesh(barGeometry,index%2===0 ? satin : bronze,card,-.17,-.734,.066);
    for(const x of [-1.065,1.065])mesh(fastenerGeometry,gold,card,x,-.36,.091);
    const contacts=new THREE.InstancedMesh(contactGeometry,gold,count);
    for(let pin=0;pin<count;pin++)contacts.setMatrixAt(pin,matrix.makeTranslation(-.47+pin*.094,-.843,.052));
    card.add(contacts);
  }

  const top=group.children[5];
  const cageFace=chamferedFace(1.5,1.04,.125,0,.04);
  for(let slot=0;slot<7;slot++){
    cageFace.holes.push(chamferedFace(.082,.65,.029,(slot-3)*.159,.04,new THREE.Path()));
  }
  mesh(panelGeometry(chamferedFace(1.52,1.06,.13,0,.04),.036,.009),ceramic,top,0,0,.088);
  mesh(panelGeometry(cageFace,.055,.011),bronze,top,0,0,.143);

  const traceMaterial=new THREE.LineBasicMaterial({color:0x9f7b53});
  const tracePoints=[];
  for(const side of [-1,1]){
    for(let track=0;track<3;track++){
      const y=(track-1)*.23;
      const via=.88+track*.078;
      tracePoints.push(side*.77,y,.094,side*via,y,.094,side*via,y,.094,side*via,y+.105,.094,
        side*via,y+.105,.094,side*1.19,y+.105,.094);
    }
  }
  const traceGeometry=new THREE.BufferGeometry();
  traceGeometry.setAttribute("position",new THREE.Float32BufferAttribute(tracePoints,3));
  top.add(new THREE.LineSegments(traceGeometry,traceMaterial));
  return group;
}

function flux() {
  const group = new THREE.Group();
  const dot = new THREE.SphereGeometry(.035,8,6);
  const route = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.4,0,.14),new THREE.Vector3(-.75,.62,-.23),
    new THREE.Vector3(.1,.28,.32),new THREE.Vector3(.7,-.55,-.16),new THREE.Vector3(1.4,0,.13)
  ]);
  for(let row=0;row<9;row++){
    const line = route.clone();
    const offset = (row-4)*.164;
    line.points.forEach((point,i)=>{ point.y+=offset; point.z+=Math.sin(i+row*.5)*.2; });
    mesh(new THREE.TubeGeometry(line,48,.012,5,false), row%3===0 ? materials.brass : materials.copper,group);
    for(let i=0;i<13;i++){
      const p=line.getPoint(i/12);
      mesh(dot,i%4===0 ? materials.pale : materials.copper,group,p.x,p.y,p.z);
    }
  }
  return group;
}

function relay() {
  const group = new THREE.Group();
  const rack = new THREE.BoxGeometry(2.7,.23,.78);
  const tile = new THREE.BoxGeometry(.31,.31,.28);
  for (let row=0;row<5;row++){
    const y=(row-2)*.52;
    mesh(rack,materials.iron,group,0,y,-.19);
    for (let slot=0;slot<7;slot++){
      const x=(slot-3)*.34;
      mesh(tile,(slot+row*2)%7<3 ? materials.copper : materials.alloy,group,x,y,.22+((slot+row)%3)*.075);
    }
  }
  return group;
}
function prism() {
  const group = new THREE.Group();
  const crystal = new THREE.IcosahedronGeometry(1.08,0);
  mesh(crystal,materials.brass,group);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.43,0)),new THREE.LineBasicMaterial({color:0xffedb7}));
  frame.rotation.set(.3,.6,.18);
  group.add(frame);
  ring(group,1.65,1.61,.04,materials.copper,-.24).rotation.x=1.1;
  return group;
}
function tessera() {
  const group = new THREE.Group();
  const plate=new THREE.BoxGeometry(.55,.55,.19);
  for(let row=0;row<5;row++){
    for(let col=0;col<5;col++){
      const x=(col-2)*.60,y=(row-2)*.60;
      const tile=mesh(plate,[materials.copper,materials.iron,materials.brass][(row+col*2)%3],group,x,y,Math.cos((x+y)*2)*.38);
      tile.rotation.y=x*.16;
      tile.rotation.x=y*.16;
    }
  }
  return group;
}

function initialize() {
  const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.22;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffe7c9,0x7d7467,1.70));
  const key = new THREE.DirectionalLight(0xffecd6,2.86);
  key.position.set(-3,5,5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe5a67b,2.12);
  rim.position.set(4,-2,-1);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xd1dae2,1.06);
  fill.position.set(4,1,5);
  scene.add(fill);
  const trackingLight = new THREE.PointLight(0xffd6a0, 8, 10, 1.7);
  trackingLight.position.set(0,1,3);
  scene.add(trackingLight);
  const camera=new THREE.PerspectiveCamera(33,1,.1,40);
  const models=new Map([[1,strata()],[3,flux()],[4,relay()],[5,prism()],[6,tessera()]]);
  const modelBounds=new Map();
  for(const [id,model] of models){
    scene.add(model);
    const bounds=new THREE.Box3().setFromObject(model);
    const corners=[];
    for(const x of [bounds.min.x,bounds.max.x]){
      for(const y of [bounds.min.y,bounds.max.y]){
        for(const z of [bounds.min.z,bounds.max.z]){
          corners.push(new THREE.Vector3(x,y,z));
        }
      }
    }
    modelBounds.set(id,corners);
  }
  const resize = new ResizeObserver(()=>{
    const {clientWidth:width,clientHeight:height}=canvas;
    renderer.setSize(width,height,false);
    camera.aspect=Math.max(.12,width/Math.max(1,height));
    camera.updateProjectionMatrix();
  });
  resize.observe(canvas);
  return {renderer,scene,camera,models,modelBounds,trackingLight};
}

try {
  graphics=initialize();
} catch (error) {
  canvas.hidden=true;
  document.querySelector("#hint").textContent="WEBGL UNAVAILABLE";
  coordinates.hidden=true;
}

const clamp = (value,low,high) => Math.min(high,Math.max(low,value));
const smooth = value => value*value*(3-2*value);
function syncMotion() {
  pause.setAttribute("aria-pressed",String(paused));
  pause.textContent=paused ? "Resume motion" : "Pause motion";
  if(paused){
    opening.classList.remove("hero-entering");
  }
}
pause.addEventListener("click",()=>{paused=!paused;syncMotion();});
motion.addEventListener("change",()=>{paused=motion.matches;syncMotion();});
syncMotion();

let pointer;
canvas.addEventListener("pointerdown",event=>{
  if(event.button!==0)return;
  canvas.setPointerCapture(event.pointerId);
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY,time:event.timeStamp};
  dragVelocity=0;
  stage.classList.add("is-grabbing");
  hint.textContent="ORBITING";
});
canvas.addEventListener("pointermove",event=>{
  if(event.pointerType==="mouse" || pointer){
    const bounds=canvas.getBoundingClientRect();
    hoverX=clamp((event.clientX-bounds.left)/bounds.width,0,1)-.5;
    hoverY=clamp((event.clientY-bounds.top)/bounds.height,0,1)-.5;
    stage.style.setProperty("--glow","1");
  }
  if(!pointer || pointer.id!==event.pointerId)return;
  const movement=(event.clientX-pointer.x)*.012;
  dragVelocity=clamp(movement/Math.max(12,event.timeStamp-pointer.time),-.013,.013);
  targetYaw+=movement;
  pointer.time=event.timeStamp;
  targetPitch=clamp(targetPitch+(event.clientY-pointer.y)*.010,-1.25,1.25);
  pointer.x=event.clientX;
  pointer.y=event.clientY;
});
canvas.addEventListener("lostpointercapture",event=>{
  if(pointer && !paused && event.timeStamp-pointer.time<90)lastRelease=performance.now();
  else dragVelocity=0;
  pointer=null;
  stage.classList.remove("is-grabbing");
  hint.textContent="DRAG TO ORBIT";
  if(event.pointerType!=="mouse")resetPointer();
});
function resetPointer(){
  hoverX=hoverY=0;
  stage.style.setProperty("--glow","0");
}
canvas.addEventListener("pointerleave",resetPointer);
canvas.addEventListener("keydown",event=>{
  const directions={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]};
  const direction=directions[event.key];
  if(!direction)return;
  event.preventDefault();
  targetYaw+=direction[0];
  targetPitch=clamp(targetPitch+direction[1],-1.25,1.25);
});

const portrait=document.querySelector(".hero-portrait");
portrait.addEventListener("pointermove",event=>{
  if(paused || event.pointerType!=="mouse")return;
  const rect=portrait.getBoundingClientRect();
  portrait.style.setProperty("--photo-rx",(0.5-(event.clientY-rect.top)/rect.height)*15+"deg");
  portrait.style.setProperty("--photo-ry",((event.clientX-rect.left)/rect.width-.5)*20+"deg");
});
portrait.addEventListener("pointerleave",()=>{
  portrait.style.removeProperty("--photo-rx");
  portrait.style.removeProperty("--photo-ry");
});
if(!paused)opening.classList.add("hero-entering");

if(graphics){
  const {renderer,scene,camera,models,modelBounds,trackingLight}=graphics;
  const restAngles={
    1:[.56,-.57,-.21], 3:[.23,-.39,-.20], 4:[.27,-.49,-.09],
    5:[.27,-.49,-.15], 6:[.27,-.42,-.10],
  };
  let shownModel=projects[previewProject].model;
  const frameCorner=new THREE.Vector3();
  let reveal=1;
  let framingDistance=0;
  let changing=false;
  let travelDirection=1;
  for(const [index,model] of models.entries())model.visible=index===shownModel;
  let elapsed=0, yaw=0, pitch=0, previous=0, lightX=0, lightY=0, lastAngle;
  renderer.setAnimationLoop(time=>{
    const bounds=stage.getBoundingClientRect();
    if(bounds.bottom<=0 || bounds.top>=innerHeight){
      previous=0;
      return;
    }
    const delta=Math.min(previous ? time-previous : 16,34);
    previous=time;
    const damping=paused ? 1 : 1-Math.exp(-delta/95);
    if(!paused && !pointer && time-lastRelease<440){
      targetYaw+=dragVelocity*delta;
      dragVelocity*=Math.exp(-delta/110);
    }
    lightX+=(hoverX-lightX)*damping;
    lightY+=(hoverY-lightY)*damping;
    stage.style.setProperty("--px",((lightX+.5)*100).toFixed(2)+"%");
    stage.style.setProperty("--py",((lightY+.5)*100).toFixed(2)+"%");
    trackingLight.position.set(lightX*5,-lightY*5,3);
    yaw+=(targetYaw-yaw)*damping;
    const displayAngle=(Math.round(yaw*180/Math.PI)%360+360)%360;
    if(displayAngle!==lastAngle){
      lastAngle=displayAngle;
      coordinates.textContent="YAW "+String(displayAngle).padStart(3,"0")+"°";
    }
    pitch+=(targetPitch-pitch)*damping;
    if(!paused)elapsed+=delta;
    const requestedModel=projects[previewProject].model;
    if(paused){
      shownModel=requestedModel;
      reveal=1;
    } else if(shownModel!==requestedModel){
      if(reveal===1)travelDirection=requestedModel>shownModel ? 1 : -1;
      reveal=Math.max(0,reveal-delta/135);
      if(reveal===0)shownModel=requestedModel;
    } else {
      reveal=Math.min(1,reveal+delta/225);
    }
    if(changing!==(reveal<1)){
      changing=reveal<1;
      stage.dataset.changing=String(changing);
    }
    // Swap only at zero scale so the two objects cannot intersect.
    for(const [index,model] of models.entries())model.visible=index===shownModel && reveal>0;
    const model=models.get(shownModel);
    const weight=smooth(reveal);
    const direction=shownModel===requestedModel ? travelDirection : -travelDirection;
    const [restPitch,restYaw,restRoll]=restAngles[shownModel];
    const drift=paused ? 0 : Math.sin(elapsed*.00052);
    model.scale.setScalar(weight);
    model.position.set(direction*(1-weight)*1.25,(1-weight)*-.63,0);
    model.rotation.set(
      restPitch+pitch+(paused ? 0 : lightY*.24)+drift*.04+(1-weight)*.35,
      restYaw+yaw+(paused ? 0 : lightX*.36)+drift*.095+direction*(1-weight)*.88,
      restRoll,
    );
    // Keep each projected corner inside the canvas even when the gallery is narrow.
    // Respect the settled pose while the model shrinks out rather than chasing its scale.
    const lensHeight=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*.77;
    const lensWidth=lensHeight*camera.aspect;
    let distance=0;
    for(const corner of modelBounds.get(shownModel)){
      frameCorner.copy(corner);
      frameCorner.applyQuaternion(model.quaternion);
      distance=Math.max(distance,frameCorner.z+Math.max(Math.abs(frameCorner.x)/lensWidth,Math.abs(frameCorner.y)/lensHeight));
    }
    if(paused || reveal===0 || distance>=framingDistance)framingDistance=distance;
    else framingDistance+=(distance-framingDistance)*(1-Math.exp(-delta/170));
    camera.position.z=framingDistance;
    renderer.render(scene,camera);
  });
}

for(const control of document.querySelectorAll("button, .underlink, .hero-cta, .masthead a")){
  control.dataset.touchFeedback="";
  control.addEventListener("click", event=>{
    if(paused)return;
    const bounds=control.getBoundingClientRect();
    const x=event.detail ? (event.clientX-bounds.left)/bounds.width*100 : 50;
    const y=event.detail ? (event.clientY-bounds.top)/bounds.height*100 : 50;
    control.style.setProperty("--touch-x",clamp(x,0,100)+"%");
    control.style.setProperty("--touch-y",clamp(y,0,100)+"%");
    control.classList.remove("is-tapped");
    void control.offsetWidth;
    control.classList.add("is-tapped");
  });
}

const archive=document.querySelector("#work");
const list=document.querySelector("#project-list");
const status=document.querySelector("#project-status");
const dialog=document.querySelector("#notes");
const viewButtons=[...dialog.querySelectorAll("[data-view]")];
const pad=number=>String(number).padStart(2,"0");
const wrap=index=>(index+projects.length)%projects.length;
const positionLabel=(index,total=projects.length)=>pad(index+1)+" / "+pad(total);
const filterButtons=[...archive.querySelectorAll("[data-project-filter]")];
for(const button of filterButtons){
  const filter=button.dataset.projectFilter;
  button.hidden=filter!=="all" && !projects.some(project=>project.families.includes(filter));
}
const previewSummary=document.querySelector("#preview-summary");
const previewDomain=document.querySelector("#preview-domain");
const filters=new Set(filterButtons.map(button=>button.dataset.projectFilter));
let visibleProjects=projects.map((_,index)=>index);
let caseProject=0;
let caseView=0;

const rows=projects.map((project,index)=>{
  const row=document.createElement("button");
  row.type="button";
  row.className="project-row";
  row.setAttribute("aria-haspopup","dialog");
  row.dataset.cue="Preview "+project.name;
  row.dataset.arrow="diagonal";
  row.dataset.projectIndex=String(index);
  row.setAttribute("aria-label",project.name+", "+project.domain+", "+project.stack);
  row.style.setProperty("--project-color",project.color);
  row.innerHTML='<span class="row-number" aria-hidden="true"></span><span class="row-name"></span><span class="row-domain"></span><span class="row-arrow gesture-arrow arrow-diagonal" aria-hidden="true"></span>';
  row.querySelector(".row-number").textContent=pad(index+1);
  row.querySelector(".row-name").textContent=project.name;
  row.querySelector(".row-domain").textContent=project.domain;
  row.addEventListener("pointerenter",event=>{if(event.pointerType==="mouse")preview(index);});
  row.addEventListener("focus",()=>preview(index));
  row.addEventListener("click",()=>openCase(index));
  list.append(row);
  return row;
});

function preview(index){
  if(index===previewProject && projectOpen.dataset.project===projects[index].id)return;
  previewProject=index;
  const project=projects[index];
  rows.forEach((row,i)=>row.classList.toggle("is-preview",i===index));
  projectOpen.style.setProperty("--project-color",project.color);
  projectOpen.dataset.project=project.id;
  if(previewSummary)previewSummary.textContent=project.summary;
  if(previewDomain)previewDomain.textContent=project.domain;
  document.querySelector("#preview-name").textContent=project.name;
  document.querySelector("#preview-stack").textContent=pad(index+1)+" / "+project.stack;
}
function setFilter(filter){
  if(filter!=="all" && !filters.has(filter))return;
  visibleProjects=projects.flatMap((project,index)=>filter==="all" || project.families.includes(filter) ? [index] : []);
  filterButtons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.projectFilter===filter)));
  rows.forEach((row,index)=>{row.hidden=!visibleProjects.includes(index);});
  selectProject(visibleProjects.includes(selectedProject) ? selectedProject : visibleProjects[0]);
}
function selectProject(index){
  selectedProject=wrap(index);
  if(!visibleProjects.includes(selectedProject))setFilter("all");
  const position=visibleProjects.indexOf(selectedProject);
  status.textContent=positionLabel(position,visibleProjects.length);
  if(progress)progress.style.transform="scaleX("+((position+1)/visibleProjects.length)+")";
  rows.forEach((row,i)=>{
    if(i===selectedProject)row.setAttribute("aria-current","true");
    else row.removeAttribute("aria-current");
  });
  preview(selectedProject);
}
function moveProject(direction){
  const focused=rows.indexOf(document.activeElement);
  const position=visibleProjects.indexOf(focused<0 ? selectedProject : focused);
  selectProject(visibleProjects[(position+direction+visibleProjects.length)%visibleProjects.length]);
  if(focused>=0)rows[selectedProject].focus({preventScroll:true});
}
filterButtons.forEach(button=>button.addEventListener("click",()=>setFilter(button.dataset.projectFilter)));
list.addEventListener("pointerleave",()=>preview(selectedProject));
list.addEventListener("focusout",event=>{if(!list.contains(event.relatedTarget))preview(selectedProject);});
document.querySelector("#project-prev").addEventListener("click",()=>moveProject(-1));
document.querySelector("#project-next").addEventListener("click",()=>moveProject(1));
for(const button of stage.querySelectorAll("[data-stage-step]")){
  const previous=["-1","prev"].includes(button.dataset.stageStep);
  button.addEventListener("click",()=>moveProject(previous ? -1 : 1));
  button.addEventListener("keydown",event=>arrowNavigation(event,moveProject));
}
projectOpen.addEventListener("click",()=>openCase(previewProject));

function renderCase(){
  const project=projects[caseProject];
  const headings=["Project brief","How it fits together","Design decisions","How to validate it"];
  dialog.style.setProperty("--project-color",project.color);
  document.querySelector("#case-index").textContent=positionLabel(caseProject)+" · CASE STUDY";
  document.querySelector("#case-stack").textContent=project.stack+" / "+project.domain;
  document.querySelector("#note-title").textContent=project.name;
  document.querySelector("#case-lede").textContent=project.summary;
  document.querySelector("#case-status").textContent=project.status;
  document.querySelector("#case-heading").textContent=headings[caseView];
  document.querySelector("#note-body").textContent=[project.overview,project.architecture,project.tradeoff,project.validation][caseView];
  const evidence=document.querySelector("#case-evidence");
  if(evidence){
    evidence.hidden=caseView!==0;
    document.querySelector("#case-scope").textContent=project.scope;
    document.querySelector("#case-proof").textContent=project.proof;
  }
  const figure=document.querySelector("#case-project-image");
  figure.hidden=caseView!==0 || !project.image;
  const image=figure.querySelector("img");
  if(project.image){
    image.src=project.image;
    image.alt=project.imageAlt;
    figure.querySelector("figcaption").textContent=project.imageCaption;
  }else{
    image.removeAttribute("src");
    image.alt="";
  }
  const code=document.querySelector("#note-code");
  const pipeline=document.querySelector("#case-pipeline");
  code.textContent=project.code || "";
  code.hidden=caseView!==1 || !project.code;
  pipeline.hidden=caseView!==1;
  const codeLink=document.querySelector("#case-code-link");
  codeLink.hidden=code.hidden || !project.codeUrl;
  if(project.codeUrl)codeLink.href=project.codeUrl;
  else codeLink.removeAttribute("href");
  pipeline.replaceChildren(...project.pipeline.map(step=>{
    const item=document.createElement("li");
    item.textContent=step;
    return item;
  }));
  const artifacts=document.querySelector("#case-artifacts");
  artifacts.hidden=!project.sourceUrl && !project.demoUrl && !project.walkthroughUrl;
  for(const [id,url] of [["#case-source",project.sourceUrl],["#case-live",project.demoUrl],["#case-walkthrough",project.walkthroughUrl]]){
    const link=document.querySelector(id);
    if(!link)continue;
    link.hidden=!url;
    if(url)link.href=url;
    else link.removeAttribute("href");
  }
  document.querySelector("#case-prev span").textContent=projects[wrap(caseProject-1)].name;
  document.querySelector("#case-next span").textContent=projects[wrap(caseProject+1)].name;
  viewButtons.forEach((button,index)=>button.setAttribute("aria-pressed",String(index===caseView)));
  if(!paused)document.querySelector(".case-content").animate([{opacity:.35,transform:"translateY(7px)"},{opacity:1,transform:"translateY(0)"}],{duration:290,easing:"ease-out"});
}
function caseUrl(){
  return window.location ? new URL(window.location.href) : null;
}
function updateCaseUrl(index){
  const url=caseUrl();
  if(!url || !window.history)return;
  if(index===undefined){
    if(!url.searchParams.has("project"))return;
    url.searchParams.delete("project");
  } else {
    url.searchParams.set("project",projects[index].id);
  }
  window.history.replaceState(window.history.state,"",url);
}
function openCase(index,{updateUrl=true}={}){
  selectProject(index);
  caseProject=selectedProject;
  caseView=0;
  renderCase();
  if(!dialog.open)dialog.showModal();
  if(updateUrl)updateCaseUrl(caseProject);
  const shareStatus=document.querySelector("#case-share-status");
  if(shareStatus)shareStatus.textContent="";
  dialog.scrollTop=0;
}
function moveCase(direction){
  openCase(caseProject+direction);
  document.querySelector("#close").focus({preventScroll:true});
}
function arrowNavigation(event,move){
  if(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)return;
  if(event.key!=="ArrowLeft" && event.key!=="ArrowRight")return;
  event.preventDefault();
  move(event.key==="ArrowLeft" ? -1 : 1);
}
archive.addEventListener("keydown",event=>arrowNavigation(event,moveProject));
projectOpen.addEventListener("keydown",event=>arrowNavigation(event,moveProject));
dialog.addEventListener("keydown",event=>arrowNavigation(event,moveCase));
dialog.addEventListener("close",()=>updateCaseUrl());
document.querySelector("#case-share")?.addEventListener("click",async()=>{
  const url=caseUrl();
  if(!url)return;
  url.searchParams.set("project",projects[caseProject].id);
  url.hash="work";
  const shareStatus=document.querySelector("#case-share-status");
  try {
    await navigator.clipboard.writeText(url.href);
    shareStatus.textContent="Link copied.";
  } catch {
    shareStatus.textContent="Copy the current address from your browser.";
  }
});
document.querySelector("#close").addEventListener("click",()=>dialog.close());
document.querySelector("#case-walkthrough")?.addEventListener("click",event=>{
  if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.open)return;
  dialog.close();
});
document.querySelector("#case-prev").addEventListener("click",()=>moveCase(-1));
document.querySelector("#case-next").addEventListener("click",()=>moveCase(1));
viewButtons.forEach((button,index)=>button.addEventListener("click",()=>{
  caseView=index;
  renderCase();
}));
document.querySelector("#archive-total").textContent=pad(projects.length);
selectProject(0);
function readCaseLink(){
  const url=caseUrl();
  if(!url)return;
  const index=projects.findIndex(project=>project.id===url.searchParams.get("project"));
  if(index>=0 && (!dialog.open || index!==caseProject))openCase(index,{updateUrl:false});
  if(index<0 && dialog.open)dialog.close();
}
readCaseLink();
window.addEventListener("popstate",readCaseLink);
document.addEventListener("click",event=>{
  const link=event.target.closest("[data-project-link]");
  if(!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
  const url=caseUrl();
  if(!url)return;
  const id=new URL(link.getAttribute("href"),url).searchParams.get("project");
  const index=projects.findIndex(project=>project.id===id);
  if(index<0)return;
  event.preventDefault();
  openCase(index);
});
