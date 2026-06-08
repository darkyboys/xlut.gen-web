
function mix(a,b,t){
  return [
    a[0]+(b[0]-a[0])*t,
    a[1]+(b[1]-a[1])*t,
    a[2]+(b[2]-a[2])*t
  ];
}





function rgbToHue(r,g,b){

  let max=Math.max(r,g,b), min=Math.min(r,g,b);
  let d=max-min;

  if(d===0) return 0;

  let h;

  if(max===r){
    h=((g-b)/d)%6;
  }else if(max===g){
    h=(b-r)/d+2;
  }else{
    h=(r-g)/d+4;
  }

  h/=6;

  if(h<0) h+=1;

  return h;
}

/* =========================
   CURVE
========================= */
class Curve{
  constructor(mode="rgb"){
    this.mode=mode;

    this.points=[
      {x:0,y:0},
      {x:1,y:1}
    ];
  }

  setMode(m){
    this.mode=m;
  }

  addPoint(x,y){
    this.points.push({x,y});
    this.points.sort((a,b)=>a.x-b.x);
  }

  /* =========================
     VALUE SAMPLE
  ========================= */
  getValue(x){

    let p=this.points;

    for(let i=0;i<p.length-1;i++){

      let a=p[i],b=p[i+1];

      if(x>=a.x && x<=b.x){

        let t=(x-a.x)/(b.x-a.x);
        return a.y+(b.y-a.y)*t;
      }
    }

    return x;
  }




  getClosest(x,y){

    let minDist=Infinity;
    let index=-1;

    for(let i=0;i<this.points.length;i++){

      let p=this.points[i];

      let dx=p.x-x;
      let dy=p.y-y;

      let d=Math.sqrt(dx*dx+dy*dy);

      if(d<minDist){
        minDist=d;
        index=i;
      }
    }

    return {
      idx:index,
      dist:minDist
    };
  }
}

/* =========================
   ENGINE
========================= */
class ColorEngine{

  constructor(){

    this.mappings=[];

    this.satNodes=[];

    this.curves={
      r:new Curve("r"),
      g:new Curve("g"),
      b:new Curve("b"),
      luma:new Curve("luma"),
      gamma:new Curve("rgb")
    };



    this.brightness=0;
    this.contrast=0;
    this.saturation=0;
    this.temperature=0;
    this.tint=0;



    this.globalOverlay = {
      enabled:false,
      color:[0,0,0],
      opacity:0
    };
  }



addSatNode(colorHex,strength,range){

  const hexToRgb=(h)=>{
    const n=parseInt(h.slice(1),16);
    return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
  };

  this.satNodes.push({
    input:hexToRgb(colorHex),
    strength:strength,
    range:range,
    soft:true
  });
}


  /* =========================
     APPLY PIPELINE
  ========================= */
  

apply(p){

  let c=[...p];

/* =========================
   GLOBAL ADJUSTMENTS
========================= */

  c[0]+=this.brightness;
  c[1]+=this.brightness;
  c[2]+=this.brightness;

  c[0]=((c[0]-0.5)*(1+this.contrast))+0.5;
  c[1]=((c[1]-0.5)*(1+this.contrast))+0.5;
  c[2]=((c[2]-0.5)*(1+this.contrast))+0.5;

  let l=(c[0]+c[1]+c[2])/3;
  c[0]=l+(c[0]-l)*(1+this.saturation);
  c[1]=l+(c[1]-l)*(1+this.saturation);
  c[2]=l+(c[2]-l)*(1+this.saturation);

  c[0]+=this.temperature;
  c[2]-=this.temperature;

  c[1]+=this.tint;
  c[0]-=this.tint*0.5;
  c[2]-=this.tint*0.5;

/* =========================
   CURVES (FIXED ITERATION)
========================= */

  for(let key in this.curves){

    let curve=this.curves[key];
    let m=curve.mode;

    if(m==="r"){
      c[0]=curve.getValue(c[0]);
    }

    else if(m==="g"){
      c[1]=curve.getValue(c[1]);
    }

    else if(m==="b"){
      c[2]=curve.getValue(c[2]);
    }

    else if(m==="rgb"){
      c[0]=curve.getValue(c[0]);
      c[1]=curve.getValue(c[1]);
      c[2]=curve.getValue(c[2]);
    }

    else if(m==="luma"){
      let lum=(c[0]+c[1]+c[2])/3;
      let nl=curve.getValue(lum);
      let d=nl-lum;

      c[0]+=d;
      c[1]+=d;
      c[2]+=d;
    }
  }

/* =========================
   CLAMP
========================= */

  for(let i=0;i<3;i++){
    c[i]=Math.max(0,Math.min(1,c[i]));
  }

/* =========================
   SATURATION NODES
========================= */

  for(let s of this.satNodes){

    let dr=c[0]-s.input[0];
    let dg=c[1]-s.input[1];
    let db=c[2]-s.input[2];

    let dist=Math.sqrt(dr*dr+dg*dg+db*db);

    let baseLum=(c[0]+c[1]+c[2])/3;
    let targetLum=(s.input[0]+s.input[1]+s.input[2])/3;

    let affinity=1 - Math.abs(baseLum-targetLum);

    let d=dist*(1-affinity*0.6);

    let w=Math.max(0,1-d/s.range);

    if(s.soft) w=Math.pow(w,2);

    let lum=(c[0]+c[1]+c[2])/3;
    let satStrength=s.strength*w;

    c[0]=lum+(c[0]-lum)*(1+satStrength);
    c[1]=lum+(c[1]-lum)*(1+satStrength);
    c[2]=lum+(c[2]-lum)*(1+satStrength);
  }

/* =========================
   MAPPINGS
========================= */

  let totalInfluence=0;

  for(let m of this.mappings){

    let dr=c[0]-m.input[0];
    let dg=c[1]-m.input[1];
    let db=c[2]-m.input[2];

    let rgbDist=Math.sqrt(dr*dr+dg*dg+db*db);

    let hueDist=rgbDist;

    if(m.mode==="hue"){

      let h1=rgbToHue(c[0],c[1],c[2]);
      let h2=rgbToHue(m.input[0],m.input[1],m.input[2]);

      hueDist=Math.min(
        Math.abs(h1-h2),
        1-Math.abs(h1-h2)
      );
    }

    let dist=(m.mode==="hue") ? hueDist : rgbDist;

    let w=Math.max(0,1-dist/m.range);

    w*=m.opacity;

    if(m.soft) w=Math.pow(w,2);

    totalInfluence+=w;

    c=[
      c[0]+(m.output[0]-c[0])*w,
      c[1]+(m.output[1]-c[1])*w,
      c[2]+(m.output[2]-c[2])*w
    ];
  }

/* =========================
   REST TINT
========================= */

  let restFactor=Math.max(0,1-totalInfluence);

  for(let m of this.mappings){

    if(m.restStrength<=0) continue;

    let r=m.restStrength*restFactor;

    c[0]=c[0]+(m.restTint[0]-c[0])*r;
    c[1]=c[1]+(m.restTint[1]-c[1])*r;
    c[2]=c[2]+(m.restTint[2]-c[2])*r;
  }

/* =========================
   GLOBAL OVERLAY
========================= */

  if(this.globalOverlay &&
     this.globalOverlay.enabled &&
     this.globalOverlay.opacity > 0){

    let o=this.globalOverlay.opacity * restFactor;

    c[0]=c[0]+(this.globalOverlay.color[0]-c[0])*o;
    c[1]=c[1]+(this.globalOverlay.color[1]-c[1])*o;
    c[2]=c[2]+(this.globalOverlay.color[2]-c[2])*o;
  }

/* =========================
   FINAL CLAMP
========================= */

  for(let i=0;i<3;i++){
    c[i]=Math.max(0,Math.min(1,c[i]));
  }

  return c;
}

  /* =========================
     IMAGE PROCESS
  ========================= */
  applyToImageData(img){

    let d=img.data;

    for(let i=0;i<d.length;i+=4){

      let p=[
        d[i]/255,
        d[i+1]/255,
        d[i+2]/255
      ];

      p=this.apply(p);

      d[i]=p[0]*255;
      d[i+1]=p[1]*255;
      d[i+2]=p[2]*255;
    }

    return img;
  }

  /* =========================
     ADD MAPPING
  ========================= */
  addMapping(inHex,outHex,range){

    const hexToRgb=(h)=>{
      const n=parseInt(h.slice(1),16);
      return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
    };


    
    
    
    this.mappings.push({
      input:hexToRgb(inHex),
      output:hexToRgb(outHex),
      range:range,
      soft:false,
      opacity:1,
      mode:"rgb",
      restTint:[0,0,0],   
      restStrength:0      
    });
  }

  /* =========================
     EXPORT LUT
  ========================= */
  exportCube(size=17){

    let out=[];
    out.push(`LUT_3D_SIZE ${size}`);

    for(let b=0;b<size;b++){
    for(let g=0;g<size;g++){
    for(let r=0;r<size;r++){

      let p=[
        r/(size-1),
        g/(size-1),
        b/(size-1)
      ];

      p=this.apply(p);

      out.push(`${p[0]} ${p[1]} ${p[2]}`);
    }}}

    return out.join("\n");
  }
}