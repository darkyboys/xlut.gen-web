const canvas=document.getElementById("canvas");
const ctx=canvas.getContext("2d");

const ccanvas=document.getElementById("curveCanvas");
const cctx=ccanvas.getContext("2d");

const engine=new ColorEngine();

/* =========================
   STATE
========================= */
let original=null;
let imageData=null;

let activeCurve="r";

let dirty=false;
let last=0;
const FPS=80;

let dragging=false;
let dragIndex=-1;
let selectedPoint=-1;

/* =========================
   HELPERS
========================= */
function trigger(){
  dirty=true;
}

function rgbToHex(r){
  return "#"+r.map(x=>
    Math.round(x*255).toString(16).padStart(2,"0")
  ).join("");
}

function hexToRgb(hex){
  const n=parseInt(hex.slice(1),16);
  return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
}

/* =========================
   IMAGE LOAD
========================= */
document.getElementById("upload").onchange=e=>{

  const img=new Image();

  img.onload=()=>{

    let s=Math.min(800/img.width,450/img.height,1);

    canvas.width=img.width*s;
    canvas.height=img.height*s;

    ctx.drawImage(img,0,0,canvas.width,canvas.height);

    imageData=ctx.getImageData(0,0,canvas.width,canvas.height);

    original=new ImageData(
      new Uint8ClampedArray(imageData.data),
      canvas.width,
      canvas.height
    );

    trigger();
  };

  img.src=URL.createObjectURL(e.target.files[0]);
};

/* =========================
   RENDER LOOP
========================= */
function loop(t){

  requestAnimationFrame(loop);

  if(!imageData)return;
  if(!dirty)return;
  if(t-last<FPS)return;

  last=t;
  dirty=false;

  let img=new ImageData(
    new Uint8ClampedArray(original.data),
    canvas.width,
    canvas.height
  );

  ctx.putImageData(engine.applyToImageData(img),0,0);
}

requestAnimationFrame(loop);

/* =========================
   MAPPINGS UI (FULL RESTORE)
========================= */
const mappingList=document.getElementById("mappingList");
const inputColor=document.getElementById("inputColor");
const outputColor=document.getElementById("outputColor");
const range=document.getElementById("range");

document.getElementById("addMapping").onclick=()=>{

  engine.addMapping(
    inputColor.value,
    outputColor.value,
    +range.value
  );

  renderMappings();
  trigger();
};

window.renderMappings=function(){

  mappingList.innerHTML="";

  engine.mappings.forEach((m,i)=>{

    const box=document.createElement("div");

    const a=document.createElement("input");
    a.type="color";
    a.value=rgbToHex(m.input);
    a.oninput=()=>{m.input=hexToRgb(a.value);trigger();};

    const b=document.createElement("input");
    b.type="color";
    b.value=rgbToHex(m.output);
    b.oninput=()=>{m.output=hexToRgb(b.value);trigger();};

    const r=document.createElement("input");
    r.type="range";
    r.min=0;r.max=1;r.step=0.01;
    r.value=m.range;
    r.oninput=()=>{m.range=+r.value;trigger();};

    const del=document.createElement("button");
    del.innerText="X";
    del.onclick=()=>{engine.mappings.splice(i,1);renderMappings();trigger();};

    const up=document.createElement("button");
    up.innerText="↑";
    up.onclick=()=>{

      if(i<=0)return;

      [engine.mappings[i-1],engine.mappings[i]]=
      [engine.mappings[i],engine.mappings[i-1]];

      renderMappings();
      trigger();
    };

    const down=document.createElement("button");
    down.innerText="↓";
    down.onclick=()=>{

      if(i>=engine.mappings.length-1)return;

      [engine.mappings[i+1],engine.mappings[i]]=
      [engine.mappings[i],engine.mappings[i+1]];

      renderMappings();
      trigger();
    };


    const soft=document.createElement("input");
    soft.type="checkbox";
    soft.checked=m.soft;

    soft.onchange=()=>{
      m.soft=soft.checked;
      trigger();
    };




    const op=document.createElement("input");
    op.type="number";
    op.min=0;
    op.max=1;
    op.step=0.05;
    op.value=m.opacity;

    op.style.width="60px";

    op.oninput=()=>{
      m.opacity=parseFloat(op.value);
      trigger();
    };




    const mode=document.createElement("select");

    ["rgb","hue"].forEach(mv=>{
      let o=document.createElement("option");
      o.value=mv;
      o.innerText=mv.toUpperCase();
      mode.appendChild(o);
    });

    mode.value=m.mode;

    mode.onchange=()=>{
      m.mode=mode.value;
      trigger();
    };




    // const restColor=document.createElement("input");
    // restColor.type="color";
    // restColor.value="#000000";
    const restColor=document.createElement("input");
    restColor.type="color";
    restColor.value=rgbToHex(
      m.restTint || [0,0,0]
    );


    const restStrength=document.createElement("input");
    restStrength.type="range";
    restStrength.min=0;
    restStrength.max=1;
    restStrength.step=0.01;
    restStrength.value=m.restStrength;

    restColor.oninput=()=>{
      const n=parseInt(restColor.value.slice(1),16);
      m.restTint=[
        (n>>16&255)/255,
        (n>>8&255)/255,
        (n&255)/255
      ];
      trigger();
    };

    restStrength.oninput=()=>{
      m.restStrength=parseFloat(restStrength.value);
      trigger();
    };

    
    
    
    box.append(a,b,r,mode,up,down,del,soft,op,restColor,restStrength);
    mappingList.appendChild(box);
  });
};

/* =========================
   CURVE UI (WITH CHANNEL ASSIGN)
========================= */
function renderCurveUI(){

  const container=document.querySelector(".curve-buttons");
  container.innerHTML="";

  Object.keys(engine.curves).forEach(name=>{

    const curve=engine.curves[name];

    const wrap=document.createElement("div");

    const btn=document.createElement("button");
    btn.innerText=name.toUpperCase();

    if(name===activeCurve)
      btn.style.border="1px solid #4af";

    btn.onclick=()=>{
      activeCurve=name;
      renderCurveUI();
      drawCurve();
    };

    const mode=document.createElement("select");

    ["r","g","b","rgb","luma"].forEach(m=>{
      const o=document.createElement("option");
      o.value=m;
      o.innerText=m.toUpperCase();
      mode.appendChild(o);
    });

    mode.value=curve.mode;

    mode.onchange=()=>{
      curve.mode=mode.value;
      trigger();
    };

    wrap.append(btn,mode);
    container.appendChild(wrap);
  });
}

/* =========================
   ADD CURVE
========================= */
window.addNewCurve=function(){

  let name=prompt("Curve name");
  if(!name)return;

  engine.curves[name]=new Curve("rgb");

  activeCurve=name;

  renderCurveUI();
  drawCurve();
  trigger();
};

/* =========================
   RESET CURVE
========================= */
window.resetCurve=function(){

  let c=engine.curves[activeCurve];

  c.points=[
    {x:0,y:0},
    {x:1,y:1}
  ];

  drawCurve();
  trigger();
};

/* =========================
   DRAW CURVE
========================= */
function drawCurve(){

  let c=engine.curves[activeCurve];

  cctx.clearRect(0,0,260,260);

  cctx.strokeStyle="#222";

  for(let i=0;i<=10;i++){
    let p=i*26;

    cctx.beginPath();
    cctx.moveTo(p,0);
    cctx.lineTo(p,260);
    cctx.stroke();

    cctx.beginPath();
    cctx.moveTo(0,p);
    cctx.lineTo(260,p);
    cctx.stroke();
  }

  cctx.strokeStyle="#4af";
  cctx.beginPath();

  for(let i=0;i<=100;i++){

    let x=i/100;
    let y=c.getValue(x);

    let px=x*260;
    let py=(1-y)*260;

    if(i===0)cctx.moveTo(px,py);
    else cctx.lineTo(px,py);
  }

  cctx.stroke();

  c.points.forEach((p,i)=>{

    cctx.beginPath();
    cctx.arc(p.x*260,(1-p.y)*260,5,0,Math.PI*2);

    cctx.fillStyle=i===selectedPoint?"#ffcc00":"white";
    cctx.fill();
  });
}

/* =========================
   CURVE INTERACTION
========================= */
ccanvas.onmousedown=e=>{

  let r=ccanvas.getBoundingClientRect();

  let x=(e.clientX-r.left)/260;
  let y=1-(e.clientY-r.top)/260;

  let c=engine.curves[activeCurve];

  let hit=c.getClosest(x,y);

  selectedPoint=hit.idx;

  if(hit.dist<0.05){
    dragging=true;
    dragIndex=hit.idx;
  }else{
    c.addPoint(x,y);
  }

  drawCurve();
  trigger();
};

ccanvas.onmousemove=e=>{

  if(!dragging)return;

  let r=ccanvas.getBoundingClientRect();

  let x=(e.clientX-r.left)/260;
  let y=1-(e.clientY-r.top)/260;

  let c=engine.curves[activeCurve];

  c.points[dragIndex].x=Math.max(0,Math.min(1,x));
  c.points[dragIndex].y=Math.max(0,Math.min(1,y));

  c.points.sort((a,b)=>a.x-b.x);

  drawCurve();
  trigger();
};

window.onmouseup=()=>dragging=false;

/* =========================
   EXPORT
========================= */
document.getElementById("exportBtn").onclick=()=>{

  let cube=engine.exportCube(17);

  let blob=new Blob([cube],{type:"text/plain"});
  let a=document.createElement("a");

  a.href=URL.createObjectURL(blob);
  a.download="lut.cube";
  a.click();
};

/* =========================
   INIT
========================= */
renderMappings();
renderCurveUI();
drawCurve();
trigger();





document.getElementById("brightness").oninput=e=>{
  engine.brightness=parseFloat(e.target.value);
  trigger();
};

document.getElementById("contrast").oninput=e=>{
  engine.contrast=parseFloat(e.target.value);
  trigger();
};

document.getElementById("saturation").oninput=e=>{
  engine.saturation=parseFloat(e.target.value);
  trigger();
};

document.getElementById("temperature").oninput=e=>{
  engine.temperature=parseFloat(e.target.value);
  trigger();
};

document.getElementById("tint").oninput=e=>{
  engine.tint=parseFloat(e.target.value);
  trigger();
};





function getCanvasPixelColor(e){

  const r=canvas.getBoundingClientRect();

  let x=Math.floor((e.clientX-r.left)*(canvas.width/r.width));
  let y=Math.floor((e.clientY-r.top)*(canvas.height/r.height));

  let d=ctx.getImageData(x,y,1,1).data;

  return [
    d[0]/255,
    d[1]/255,
    d[2]/255
  ];
}







document.getElementById("addSat").onclick=()=>{

  engine.addSatNode(
    document.getElementById("satColor").value,
    parseFloat(document.getElementById("satStrength").value),
    parseFloat(document.getElementById("satRange").value)
  );

  renderSatNodes();
  trigger();
};

function renderSatNodes(){

  const list=document.getElementById("satList");
  list.innerHTML="";

  engine.satNodes.forEach((s,i)=>{

    const box=document.createElement("div");

    const del=document.createElement("button");
    del.innerText="X";
    del.onclick=()=>{
      engine.satNodes.splice(i,1);
      renderSatNodes();
      trigger();
    };

    const str=document.createElement("input");
    str.type="range";
    str.min=-1;
    str.max=1;
    str.step=0.01;
    str.value=s.strength;
    str.oninput=()=>{
      s.strength=parseFloat(str.value);
      trigger();
    };

    const rng=document.createElement("input");
    rng.type="range";
    rng.min=0;
    rng.max=1;
    rng.step=0.01;
    rng.value=s.range;
    rng.oninput=()=>{
      s.range=parseFloat(rng.value);
      trigger();
    };


    const color=document.createElement("input");

    color.type="color";
    color.value=rgbToHex(s.input);

    color.oninput=()=>{
      s.input=hexToRgb(color.value);
      trigger();
    };

    box.append(del,color,str,rng);
    list.appendChild(box);
  });
}






document.getElementById("overlayEnable").onchange=e=>{
  engine.globalOverlay.enabled=e.target.checked;
  trigger();
};

document.getElementById("overlayOpacity").oninput=e=>{
  engine.globalOverlay.opacity=parseFloat(e.target.value);
  trigger();
};

document.getElementById("overlayColor").oninput=e=>{
  const n=parseInt(e.target.value.slice(1),16);

  engine.globalOverlay.color=[
    (n>>16&255)/255,
    (n>>8&255)/255,
    (n&255)/255
  ];

  trigger();
};








function saveProject(engine){

  const data={
    brightness:engine.brightness,
    contrast:engine.contrast,
    saturation:engine.saturation,
    temperature:engine.temperature,
    tint:engine.tint,

    curves:Object.keys(engine.curves).reduce((acc,k)=>{
      acc[k]={
        mode:engine.curves[k].mode,
        points:engine.curves[k].points
      };
      return acc;
    },{}),

    mappings:engine.mappings,

    satNodes:engine.satNodes,

    globalOverlay:engine.globalOverlay
  };

  const blob=new Blob([JSON.stringify(data,null,2)],{
    type:"application/json"
  });

  const url=URL.createObjectURL(blob);

  const a=document.createElement("a");
  a.href=url;
  a.download="xlut_project.json";
  a.click();

  URL.revokeObjectURL(url);
}
















function loadProject(engine,file){

  const reader=new FileReader();

  reader.onload=(e)=>{

    const data=JSON.parse(e.target.result);

/* =========================
   GLOBAL SETTINGS
========================= */

    engine.brightness=data.brightness;
    engine.contrast=data.contrast;
    engine.saturation=data.saturation;
    engine.temperature=data.temperature;
    engine.tint=data.tint;

    document.getElementById("brightness").value=engine.brightness;
    document.getElementById("contrast").value=engine.contrast;
    document.getElementById("saturation").value=engine.saturation;
    document.getElementById("temperature").value=engine.temperature;
    document.getElementById("tint").value=engine.tint;

/* =========================
   CURVES
========================= */

    for(let k in data.curves){

      if(!engine.curves[k]) continue;

      engine.curves[k].mode=data.curves[k].mode;
      engine.curves[k].points=data.curves[k].points;
    }

/* =========================
   MAPPINGS
========================= */

    engine.mappings=data.mappings || [];

/* =========================
   SAT NODES
========================= */

    engine.satNodes=data.satNodes || [];

/* =========================
   OVERLAY
========================= */

    engine.globalOverlay=data.globalOverlay || {
          enabled:false,
          color:[0,0,0],
          opacity:0
        };

    /* refresh UI if you have render functions */
    if(typeof renderMappings==="function") renderMappings();
    if(typeof renderSatNodes==="function") renderSatNodes();

    document.getElementById("brightness").value=engine.brightness;
    document.getElementById("contrast").value=engine.contrast;
    document.getElementById("saturation").value=engine.saturation;
    document.getElementById("temperature").value=engine.temperature;
    document.getElementById("tint").value=engine.tint;

    document.getElementById("overlayEnable").checked=
    engine.globalOverlay.enabled;

    document.getElementById("overlayOpacity").value=
    engine.globalOverlay.opacity;

    document.getElementById("overlayColor").value=
    rgbToHex(engine.globalOverlay.color);

    renderCurveUI();
    drawCurve();
    trigger();
    console.log(data.mappings[0].restTint);
    console.log(rgbToHex([0,0.23921568627450981,0.27450980392156865]));
  };

  reader.readAsText(file);
}








document.getElementById("saveProject").onclick=()=>{
  saveProject(engine);
};








document.getElementById("loadProject").onchange=(e)=>{
  loadProject(engine,e.target.files[0]);
};
