// Kazue — authored in cm, +Y down, +Z forward. The human frame and costume
// are modelled in body space; the camera never defines the depth of a part.
export function buildKazue(){
  const {sin,cos,exp,PI,hypot,abs,max,min,sqrt}=Math,T=PI*2;
  let seed=3902592319; // Preserve the original dressed particle distribution.
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const noise=()=>random()*2-1;
  const mix=(a,b,t)=>a+(b-a)*t;
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
  const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i];
  const unit=a=>{const d=hypot(...a)||1;return a.map(n=>n/d)};
  const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  function curve(keys,t){
    const u=min(keys.length-1.000001,max(0,t*(keys.length-1))),j=u|0,f=u-j;
    const a=keys[max(0,j-1)],b=keys[j],c=keys[j+1],d=keys[min(j+2,keys.length-1)];
    return b.map((x,i)=>x+.5*f*(c[i]-a[i]+f*(2*a[i]-5*x+4*c[i]-d[i]+f*(3*(x-c[i])+d[i]-a[i]))));
  }
  const points=[],verts=[],indices=[];
  const dot=(p,l=1,r=.6,j=0)=>points.push(p[0],p[1],p[2],l,r,j,random()*T);
  function strand(fn,light=.8,steps=80,thick=.52){
    let a=fn(0);
    for(let i=1;i<=steps;i++){
      const b=fn(i/steps),n=max(1,Math.ceil(hypot(...sub(b,a))/.205));
      for(let k=0;k<n;k++)dot(lerp(a,b,k/n),light*(.81+.62*random()),thick);
      a=b;
    }
  }
  const stroke=(arr,l=1,r=.55)=>strand(t=>curve(arr,t),l,arr.length*4,r);
  function skin(fn,m,n,light=1,density=1){
    const base=verts.length/4;
    for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
      let u=i/m,v=j/n,p=fn(u,v);
      verts.push(...p,light);
      if(!i||!j)continue;
      let x=base+j*(m+1)+i;
      indices.push(x-m-2,x-1,x,x,x-m-1,x-m-2);
      const prev=k=>verts.slice(k*4,k*4+3);
      if(!density)continue;
      const a=prev(x-1),b=prev(x-m-1),c=prev(x-m-2);
      const area=hypot(...cross(sub(a,p),sub(b,p)));
      const count=Math.floor(min(54,area*2.12*density)+random());
      for(let k=0;k<count;k++){
        const s=random(),t=random(),q=lerp(lerp(p,a,s),lerp(b,c,s),t);
        dot(q,(.33+random()**4*1.97)*sqrt(light),.4+random()**3*.85);
        if(light<2 && random()<.062){
          const h=.15+random()**2*3.6;
          dot(add(q,[noise(),noise(),noise()],h),.5+random()**3*2,.55+random()*.75,.45);
        }
      }
    }
  }
  function grid(fn,m,n,l=.36){
    for(let i=0;i<m;i++)strand(t=>fn(i/m,t),l,32,.42);
    for(let j=1;j<=n;j++)strand(t=>fn(t,j/n),l*.8,64,.39);
  }

  const G=(x,w)=>exp(-((x/w)**2)),clamp=t=>min(1,max(0,t));
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const turn=([x,y,z],a)=>[cos(a)*x+sin(a)*z,y,cos(a)*z-sin(a)*x];
  const aim=(p,origin,a)=>add(origin,turn(p,a));
  // Monotone height parameter, spline sections for continuously fitted cloth seams.
  function sample(rows,y){
    let i=0;
    while(i<rows.length-2&&y>rows[i+1][0])i++;
    return curve(rows,(i+clamp((y-rows[i][0])/(rows[i+1][0]-rows[i][0])))/(rows.length-1));
  }
  const shell=(rows,warp=p=>p)=>(u,v)=>{
    const a=T*u,[y,rx,rz,x,z]=curve(rows,v);
    return warp([x+rx*sin(a),y,z+rz*cos(a)],a,v);
  };
  // Parallel rings along a centre line. A local frame keeps fingers, rope and hair
  // round even when a path bends back on itself.
  function sweep(path,guide=[1,0,0],twist=0){
    let t0=-1,p,i,j,rx,rz;
    return (u,t)=>{
      if(t!==t0){
        t0=t;
        const q=curve(path,t);p=q.slice(0,3);rx=q[3];rz=q[4]??rx;
        const d=unit(sub(curve(path,t+.001).slice(0,3),curve(path,t-.001).slice(0,3)));
        j=unit(cross(guide,d));i=cross(d,j);
      }
      const a=u*T+t*twist;
      return add(add(p,i,rx*cos(a)),j,rz*sin(a));
    };
  }
  const pipe=(path,l=.9,m=12,n=16,guide,twist=0,density=.7)=>{
    const f=sweep(path,guide,twist);
    skin(f,m,n,l,density);return f;
  };
  function wires(f,us,l=.61,n=45){
    for(const u of us)strand(t=>f(u,t),l,n,.46);
  }
  function hems(f,vs,l=1,n=80){
    for(const v of vs)strand(t=>f(t,v),l,n,.5);
  }
  function lattice(fn,m,n,l=.27){
    let last;
    for(let j=0;j<=n;j++){
      const row=[];
      for(let i=0;i<=m;i++){
        const v=j===0||j===n?j/n:(j+.22*noise())/n;
        const p=fn((i+.5*(j%2)+.17*noise())/m,v);
        row.push(p);
        if(random()<.61)dot(p,2.58,1.23);
        if(i)strand(t=>lerp(row[i-1],p,t),l,1,.42);
        if(last)for(const k of [i,i+(j%2?1:-1)])if(last[k])strand(t=>lerp(last[k],p,t),l,1,.43);
      }
      last=row;
    }
  }



  // I. A standalone drawing mannequin. All profiles below are in cm,
  // y from the crown. Do not use eye/iris or lip geometry for this design.
  const height=166,headHeight=22.35,side=[-1,1];
  const headPose=p=>aim([p[0],p[1]+.052*p[2],p[2]-.052*(p[1]-11)],[-.56,0,1.04],.34);
  const headRows=[[0,.035,.036,0,-.78],[.62,3.41,4.18,0,-.75],[2.6,5.88,7.06,0,-.69],
    [5.6,7.2,8.94,0,-.48],[8.6,7.57,9.42,0,-.37],[11.05,7.5,9.19,0,-.42],
    [13.21,7.32,8.47,0,.18],[15.28,6.93,7.83,0,1.02],[17.16,6.24,6.81,0,1.88],
    [18.75,5.59,5.11,0,3.38],[20.24,4.38,3.78,0,4.47],[21.51,2.85,2.46,0,5.48],
    [22.15,1.26,1.42,0,6.05],[headHeight,.03,.035,0,6.22]];
  const face=shell(headRows,([x,y,z],a)=>{
    const c=max(0,cos(a));
    // One continuous plane from forehead to chin. The small wedge at the
    // midline only indicates the direction of the head in profile.
    const bridge=.91*G(x,1.23)*G(y-15.19,1.24)+.43*G(x,1.06)*G(y-14.1,2.12);
    const cheeks=.39*G(abs(x)-3.53,2.57)*G(y-14.26,2.37);
    return headPose([x,y-.46*smooth((y-15)/7),z+c*(bridge+cheeks+.92*sin(a)**2*G(y-11,5.1))]);
  });
  const porcelain=2.72;
  skin(face,64,52,porcelain,0);
  for(const s of side){
    const ear=shell([[10.95,.1,.09,s*7.27,.29],[11.64,.8,1.07,s*7.42,.32],
      [13.68,.86,1.19,s*7.34,.56],[15.43,.5,.63,s*7.13,1.02],[15.89,.04,.04,s*6.92,1.13]],headPose);
    skin(ear,14,12,porcelain,0);
  }
  // Neck, shoulder slope, ribs, waist, iliac crest and pelvis share a loft.
  const trunkRows=[[15,4.55,4.64,-.56,.6],[19.81,4.33,4.47,-.54,.4],
    [23.64,4.04,4.16,-.52,.5],[25.54,4.79,4.69,-.48,.27],[27.38,8.16,5.29,-.44,-.3],
    [29.05,13.71,6.77,-.44,-.47],[31.55,15.32,8.03,-.43,-.54],[35.31,15.41,8.97,-.37,-.39],
    [39.62,14.73,9.81,-.26,.02],[44.08,14.67,10.18,-.14,.27],[47.73,14.26,9.99,-.05,.11],
    [51.54,13.19,9.18,.09,-.34],[56.62,11.88,8.42,.32,-.76],[60.35,11.13,8.03,.57,-.75],
    [63.44,11.38,8.14,.77,-.41],[67.23,13.03,9.07,.98,-.2],[71.61,15.27,10.35,1.12,-.13],
    [77,16.86,11.51,1.24,-.54],[80.83,16.85,11.45,1.28,-.83],[84,15.53,10.24,1.26,-.86],
    [87,12.68,7.68,1.14,-.46],[89.91,7.57,4.94,1.01,-.12],[91.1,.05,.06,.98,-.11]];
  function core(y,a){
    const [,rx,rz,cx,cz]=sample(trunkRows,y),s=sin(a),c=cos(a),x=rx*s;
    const contour=c>0?G(y-44.4,5.26)*(1.07+3.39*G(abs(x)-6.39,5.14))
      +.86*G(y-69.7,6.2):.92*G(y-37,7.38)+1.01*G(y-78.6,6.52);
    return [cx+x,y-.55*s*G(y-30.82,5),cz+c*(rz+contour)];
  }
  const torso=(u,v)=>core(curve(trunkRows,v)[0],T*u);
  skin(torso,52,62,porcelain,0);
  const limbs=[];
  for(const s of side){
    // Joint centres and the arm's actual surface drive the sleeve pattern.
    const armRows=[[28.94,.07,.08,13.78,0],[29.91,3.51,3.57,14.35,-.23],[32.74,4.96,5.17,15.07,-.16],
      [36.48,4.92,5.32,15.79,.26],[41.56,4.33,4.96,16.95,.29],[47.64,3.94,4.58,18.54,.31],
      [53,3.39,3.9,19.89,.08],[56.43,3.16,3.45,20.52,-.02],[60.92,3.61,4.08,21.39,.48],
      [65.65,3.43,3.84,22.06,1.12],[71,2.67,3.2,22.88,1.89],[76.68,2.03,2.55,23.81,2.82],
      [79.9,2.09,2.56,24.15,3.6],[81.08,1.97,2.41,24.19,3.98]]
      .map(([y,rx,rz,x,z])=>[y-.54*s,rx,rz,s*x-.24,z+(s>0?10.8*smooth((y-32)/51):0)]);
    const arm=shell(armRows);
    skin(arm,26,32,porcelain,0);
    const [, , ,wx,wz]=armRows.at(-2),wrist=[wx,armRows.at(-2)[0],wz];
    const hand=(x,y,z)=>add(wrist,turn([s*(x-.084*y),y,z+.135*y],s*.46));
    const palm=shell([[-1,2.01,2.41,0,0],[1.4,2.13,3.14,0,.12],[4.61,2.04,3.74,-.11,.31],
      [7.38,1.63,3.66,-.22,.14],[8.38,1.22,3.24,-.31,.28],[8.96,.04,.04,-.29,.23]],p=>hand(...p));
    skin(palm,22,13,porcelain,0);
    const fingers=[];
    for(let i=0;i<5;i++){
      const length=[5.33,6.65,7.24,6.73][i],z=(i-1.5)*1.73+.19,r=[.71,.8,.84,.8,1][i];
      const path=i===4?[[-.51,1.48,1.48,1.38],[-1.26,3.43,3.01,1.51],[-1.86,5.28,4.21,1.16],
        [-2.09,7.35,4.94,.93],[-2.64,9.44,4.92,.72],[-2.87,9.82,4.88,.04]]:
        [[-.18,6.72,z,1.14],[-.11,8.35,z,1],[-.5,8+length*.43,z*1.11,.9],[-1.43,8+length*.79,z*1.16,.73],
          [-2.38,7.76+length,z*1.2,.64],[-2.78,7.92+length,z*1.2,.056]];
      fingers.push(pipe(path.map(([x,y,d,w])=>[...hand(x,y,d),r*w]),porcelain,10,14,[0,0,1],0,0));
    }


    const legRows=[[73.13,.1,.1,8.45,-.94],[75.45,6.16,7.62,8.14,-.75],[79.93,8.02,10.84,8.58,-.91],
      [85.3,8.43,11.31,8.71,-.64],[91.21,8.18,10.63,8.84,.29],[97.54,7.69,9.45,8.59,.37],
      [104,6.73,8.21,8.31,.71],[111,5.43,6.68,8.09,1.55],[117.06,4.36,5.54,7.88,1.91],
      [120.6,4.23,5.35,7.82,2.14],[123.97,4.25,4.87,8.08,1.13],[128.77,4.93,5.73,8.59,-.48],
      [133.86,5.11,6.12,8.96,-1.26],[139.3,4.52,5.32,9.28,-1.63],[145.8,3.34,4.14,9.56,-1.7],
      [151.8,2.57,3.31,9.75,-1.07],[155.31,2.54,3.18,9.85,-.59],[158.31,2.81,3.52,9.88,-.13],
      [160.25,2.63,3.02,9.93,0]]
      .map(([y,rx,rz,x,z])=>[y,rx,rz,s*x+1.25+(s<0?-3.86:.25)*smooth((y-80)/76),
        z+(s<0?3.4:-1.54)*smooth((y-80)/43)]);
    const leg=shell(legRows);
    skin(leg,32,49,porcelain,0);
    const ankle=legRows.at(-2).slice(3);
    const footPose=p=>aim(p,[ankle[0],0,ankle[1]],s*.21);
    const footRows=[[154,2.45,2.95,0,0],[157,2.75,3.73,0,.24],[159.33,3.22,5.71,0,1.62],
      [161.25,3.54,8.09,0,3.83],[162.85,3.93,10.67,0,6.09],[164.23,4.09,11.3,0,6.6],
      [165.18,3.87,11.01,0,6.56],[165.42,.07,.07,0,6]];
    const foot=shell(footRows,([x,y,z],a)=>footPose([x*(1+.2*cos(a)),y,z]));
    skin(foot,28,18,porcelain,0);
    limbs.push({s,armRows,wrist,palm,fingers,legRows,footPose,footRows});
  }
  const bodyVertices=verts.length;

  // II. The dressed view uses the very same geometry. Give the smooth head
  // flowing mesh lines and pinlights rather than a pair of illuminated eyes.
  for(let k=0;k<32;k++)strand(t=>face(k/32,.24+.733*t),k===0?.48:.21,52,.4);
  for(let k=0;k<13;k++)strand(u=>face(u,.26+.051*k),.18,71,.39);
  for(let j=0;j<320;j++)dot(face(random(),.26+random()*.65),.25+random()*.73,.46);
  grid(torso,24,28,.26);
  for(const {armRows,wrist,palm,fingers} of limbs){
    grid(palm,10,5,.29);
    for(const finger of fingers)wires(finger,[0,.26,.51,.76],.43,14);
    grid(shell(armRows),16,18,.31);
    for(let i=0;i<bodyVertices;i+=4){
      if(verts[i+1]>wrist[1]-1 && abs(verts[i]-wrist[0])<6 && verts[i+1]<98 && random()<.61)
        dot(verts.slice(i,i+3),.63+random()*.52,.49);
    }
  }

  // Hair follows the measured cranium. Comb the strands from the high
  // binding over the crown and down into the nape, with two temple wisps.
  const comb=(u,t)=>{
    const a=T*u,c=cos(a),s=sin(a);
    const edge=11.2-5.16*c+1.13*G(s,.29)*max(c,0)+2.84*G(c-.34,.19);
    const b=Math.acos(clamp(1-edge/22.35)*2-1);
    const n=[sin(b)*s,-cos(b),sin(b)*c],root=[0,-.841,-.541];
    const angle=Math.acos(root[1]*n[1]+root[2]*n[2]);
    const [x,y,z]=add(root.map(k=>k*sin((1-t)*angle)),n,sin(angle*t)).map(k=>k/sin(angle));
    const h=11.175*(1+y),[,rx,rz,,cz]=sample(headRows,h),q=Math.atan2(x,z);
    const lift=.36+1.18*sin(PI*t)**.65+.16*cos(21*a+2*t)*sin(PI*t);
    return headPose([sin(q)*rx+x*lift,h+y*lift,cz+cos(q)*rz+z*lift+max(0,z)*.8*sin(q)**2]);
  };
  const hairStart=points.length;
  skin(comb,82,29,.74,.49);hems(comb,[.985,1],1.09,98);
  for(let j=0;j<86;j++)strand(t=>comb(j/86+.012*sin(3*t+3*T*j/86)*sin(PI*t),t),j%4?.26+random()*.3:1.12,39,.47);
  for(const s of side)for(let j=0;j<3;j++){
    const lock=pipe([[4.68,4.88,6.65,.35],[6.39,6.72,5.87,.39],[7.34+.22*j,10,4.53,.32],
      [7.13+.42*j,13.6,3.68,.23],[6.63+.51*j,16.37+j,4.43,.115],[6.59+.44*j,18.32+j*1.63,5.38,.015]]
      .map(([x,y,z,w])=>[...headPose([s*x,y,z]),w/(1+j)]),.78,7,16);
    wires(lock,[0,.5],.79-j*.16,20);
  }
  const knot=(u,v)=>headPose([2.68*sin(T*u),2.84-3.8*v,-6.11-2.41*v+2.84*cos(T*u)]);
  skin(knot,32,7,1.1);grid(knot,17,5,.72);hems(knot,[0,.14,.87,1],1.2);
  // Grouped locks: short crest, long arc, crossing flyaways, curled ends.
  const tail={hairStart,start:verts.length,first:points.length};
  for(let j=0;j<24;j++){
    const a=j*2.4,x=cos(a),z=sin(a),h=sin(j*3.19+1),f=sin(j*1.72);
    const r=j<14?1.64+.3*h:.54+.29*h;
    const guide=[[1.48*x,.65,-7.51+z,1.42],[-.52+1.46*x,-4.33+z,-10.2+z,1.18],
      [-3.54+3*x,-4.72+2*z,-14.2+2*z,1.29],[-7+4.11*x,.24+3.3*h,-17.4+2.9*z,1.17],
      [-11.04+5*x,8.2+3*h,-20.3+3.5*z,1],[-16.48+5.37*x,14.8+3*f+5*h,-22.6+6.5*z,.85],
      [-21.31+6.32*x,22+7*h+4*f,-24.6+6*z,.64],[-23.7+6.8*x,28+8*h+4*f,-25.3+7.4*z,.33],
      [-22.4+7*x+3*f,33+8*h+5*f,-24.7+7*z,.18],
      [-19.4+8.1*x+4*f,37+8.5*h+5*f,-23.9+7.7*z,.012]];
    const lock=pipe(guide.map(([x,y,z,w])=>[...headPose([x,y,z]),w*r,w*r*.56]),.73,9,34,[0,0,1],1.9*f,.35);
    wires(lock,[0,.33,.68],.41+random()*.45,66);
    // Fine strands sweep across the larger locks, then separate at the ends.
    if(j%2===0)strand(t=>{
      const point=lock(.22+.34*t,t),bow=sin(PI*t);
      return add(point,[(3.8*x-1.4)*bow,3.1*f*bow,3*z*bow]);
    },j%4?.51:.89,92,.42);
  }


  tail.end=verts.length;tail.last=points.length;

  // III. Cut the jacket around the trunk. Ease is measured along the radial
  // direction of each torso ring. Folds may indent the ease but never the form.
  function jacket(y,a){
    const p=core(y,a),s=sin(a),c=cos(a);
    const ease=.74+1.33*smooth((y-30)/17);
    const wrinkles=.42*sin(15*a+.27*y)*G(y-39,9)+.51*sin(1.44*y-6*abs(a))*G(y-53.6,5)
      +.37*sin(10*a-.36*y)*G(y-46,16);
    const d=max(.45,ease+wrinkles);
    return add(p,[s*d,0,c*(d+.47*G(y-44.8,5))]);
  }
  const jacketMesh=(u,v)=>jacket(26.94+36.6*v,T*u);
  skin(jacketMesh,70,41,.94,.52);lattice(jacketMesh,34,17,.32);
  const seam=(y,fraction,lift=.12)=>add(jacket(y,Math.asin(max(-.997,min(.997,fraction)))),[0,0,lift]);
  for(const s of side){
    const exterior=s>0;
    const lapel=(u,t)=>{
      const w=u-.5,h=mix(26.41,exterior?60.75:42.55,t);
      const y=h+w*(1.47+2.08*smooth((h-27)/12));
      const ratio=.79-1.62*smooth((h-26)/29);
      const p=seam(y,s*(ratio+w*.293),.31+.12*cos(T*u)+(exterior?.43:-.61*smooth((t-.8)/.2)));
      const basePoint=[-.48+s*(5.48+w*3.71),25.72+w*3.26,2.82-w*2.04];
      return lerp(basePoint,p,smooth((h-26.41)/7.68));
    };
    const n=exterior?52:29;
    skin(lapel,12,n,1.18,.25);
    wires(lapel,[0,.15,.25,.89,1],1.05);
    const count=exterior?11:6;
    for(let i=0;i<count;i++){
      // A chain of small lozenges woven between the two bands of piping.
      strand(t=>lapel(.575+.236*sin(T*t)**3,(i+.5+.42*cos(T*t))/count),.54,16,.4);
      dot(lapel(.575,(i+.5)/count),1.28,.81);
    }
    for(const edge of [0,1])skin((u,v)=>add(lapel(edge,v),[0,0,-1.13*u]),3,n,.78,.25);
    const rear=(u,t)=>{
      const p=lapel(u,0),a=(1-t)*PI/2;
      return [-.48+(p[0]+.48)*sin(a),p[1]+1.06*cos(a),p[2]*sin(a)-(4.13+2.56*u)*cos(a)];
    };
    skin(rear,10,16,1.13,.6);wires(rear,[0,.17,1],.87);
    for(const [y0,d] of [[47,7],[51.5,6],[55,5.1]]){
      strand(t=>seam(y0+d*sin(t*1.46),s*(.94-.69*t)),.73,28);
    }
  }
  strand(t=>jacketMesh(.5,t),1);

  // The opening of the sword-side sleeve rises behind the wrist to clear the saya.
  for(const {s,armRows} of limbs){
    const sleeve=(u,t)=>{
      const a=T*u,c=cos(a),k=s*sin(a);
      const end=s>0?67.8-6.78*k+3.31*c:70.14-6.21*k-4.16*c;
      const y=28.25-s*.54+(end-28.25+s*.54)*t;
      const [,rx,rz,x,z]=sample(armRows,y+.8);
      const drape=(.65*sin(9*a+2*t)+.35*sin(14*a-3*t)+.29*cos(4*a+16*t))*smooth(t*4);
      const fullness=1.41+6.23*t**1.49+drape,round=sqrt(smooth(t*12));
      return [x+(s>0?2.64*t*t:0)+sin(a)*(rx+fullness)*round,y,z+cos(a)*(rz+fullness*1.26)*round];
    };
    skin(sleeve,48,30,.91,.52);lattice(sleeve,23,15,.32);
    for(const u of [.04,.19,.27,.38,.48,.58,.69,.82,.95])
      strand(t=>sleeve(u+.026*sin(4*t+T*u),t),.67,46);
    // A narrow mountain-pattern border, carried around both cuffs.
    hems(sleeve,[.866,.883,.976,1],1.06);
    for(const offset of [0,.016])strand(t=>sleeve(t,.925+offset+.061*(abs(2*(t*18%1)-1)-.5)),.86,288,.48);
  }

  // Layered waist sash and knotted cord. The top of the hakama tucks inside.
  const obi=shell([[58.66,14.52,11.45,.16,-.11],[59.44,14.81,11.63,.26,-.06],
    [62.76,14.82,11.6,.68,-.13],[66,15.31,11.66,.97,-.26],[68.2,16.1,11.79,1.14,-.26]],
    ([x,y,z],a,t)=>[x,y+.75*cos(a)-.9*sin(a)+.23*sin(3*a+5*t),z]);
  skin(obi,56,16,1,.42);grid(obi,35,8,.22);hems(obi,[0,.1,.45,.53,.86,.95,1],1.1);
  for(const j of [0,1]){
    const cord=(u,v)=>{
      const a=u*T,b=v*T,p=obi(u,.57+.1*j+.042*sin(3*a));
      return add(p,[(.53+.48*cos(b))*sin(a),.49*sin(b),(.53+.48*cos(b))*cos(a)]);
    };
    skin(cord,74,8,1.25,.55);hems(cord,[0,.32],1);
  }
  for(const s of [-1,1]){
    const fold=(u,v)=>{
      const a=u*PI,b=v*T;
      return [1+s*(1.28+7.84*sin(a)+1.08*sin(b)),64+2.32*sin(a)*cos(b)-3.02*sin(a),-13.3+1.65*cos(a)];
    };
    skin(fold,22,12,.96);grid(fold,12,6,.4);hems(fold,[0,.5]);
  }
  const tieback=pipe([[1,59,-12,.08],[1,60,-12.94,2],[1,64.5,-13.81,2.49],[1,66,-13.43,.08]]);
  grid(tieback,13,6,.48);
  const fastening=pipe([[-5.81,61.5,10.37,.2],[-5.83,62.34,10.91,1.34],[-5.52,65.57,11.37,1.41],[-5.38,66.5,10.5,.2]]);
  grid(fastening,12,6,.63);

  // A continuous pleated over-panel falls from the obi. Pick up the offset
  // of the forward knee and ankle, but let most folds hang under gravity.
  const hakama=(u,t)=>{
    const a=u*T,y=66.18+89.12*t,s=sin(a),c=cos(a);
    const left=limbs[0].legRows,right=limbs[1].legRows;
    const [, , ,lx,lz]=sample(left,y),[,,,rx,rz]=sample(right,y);
    const mid=mix(1.16,(lx+rx)/2,t);
    const weight=26*a+.32*sin(5*a+3*t)+.14*sin(7*a-2*t);
    const fold=(.42+1.03*t)*(sin(weight)+.45*sin(2*weight+.18)+.16*sin(3*weight-.12));
    const width=14.89+13.8*t+3.04*smooth(t*5)+(rx-lx-17)*t*.39;
    const depth=10.68+8.11*t+2.14*smooth(t*5);
    const advance=(lz*G(s+.47,.43)+rz*G(s-.47,.43))*smooth(t*4);
    const drop=t*t*(1.29*sin(5*a)+.52*sin(weight))-(1-t)*.86*s;
    return [mid+(width+fold)*s,y+drop,-.6+(depth+fold)*c+advance*.53];
  };
  skin(hakama,162,27,.88,.53);grid(hakama,52,22,.18);
  for(let i=0;i<26;i++)for(const d of [.075,.23,.74])
    strand(t=>hakama((i+d)/26-.002*sin(3*t+5*T*i/26),t),d===.075?1.04:.36,48);
  hems(hakama,[.98,.994,1],1.18,208);
  for(const {footPose,footRows} of limbs){
    const tabi=shell(footRows,([x,y,z],a)=>footPose([x*(1.095+.208*cos(a)),y,.36+z*1.035]));
    skin(tabi,32,16,1.37,.66);grid(tabi,14,9,.34);
    const sole=shell([[164.4,4.51,11.89,0,6.47],[164.9,4.91,12.3,0,6.45],[height+.27,4.85,12.25,0,6.45],
      [height+.52,4.67,11.93,0,6.45],[height+.53,.05,.05,0,6.45]],
      (p,a)=>footPose([p[0]*(1+.14*cos(a)),p[1],p[2]]));
    skin(sole,34,11,.91,.61);hems(sole,[.05,.28,.54,.74]);
    for(const e of side){
      const strap=pipe([[4.51*e,165,4.3],[3.45*e,162.58,6.8],[1.47*e,162.43,10.6],[0,163,13.11]].map(p=>[...footPose(p),.57]),.96,9,10);
      wires(strap,[0,.5],1);
    }
  }

  // Katana rests against the left hip. The scabbard has a shallow sori.
  const guard=[11.32,64,13.12],axis=unit([.424,.56,-.79]);
  const blade=d=>add(add(guard,axis,d),[0,-.00086*max(d,0)**2,0]);
  const cylinder=(from,to,r1,r2,light,seg=18)=>{
    const f=pipe([[...blade(from),r1],[...blade(to),r2]],light,seg,4,[1,0,0],0,.73);
    hems(f,[0,1],1.04);return f;
  };
  const hilt=cylinder(-25.3,-.85,1.41,1.49,1.42,24);
  // The silk wrap sits over a stippled core.
  for(let j=0;j<8;j++)for(const u of [0,.5]){
    const v=(j+.5)/8;
    strand(t=>hilt(u+.125+.099*sin(T*t),v+.035*cos(T*t)),.74,17,.42);
    dot(hilt(u+.125,v),1.6,.72);
  }
  for(const d of [-1,1])for(const u of [0,.045,.5,.545])strand(t=>hilt(u+d*t*4,t),1.06,196,.5);
  for(const [a,b,r] of [[-26,-24.87,1.54],[-2.04,-.62,1.61],[-.41,.36,4.09],[.39,3.26,1.91],[72,73.6,1.27]]){
    const f=cylinder(a,b,r,r,1.17,26);grid(f,12,2,.47);
    for(const t of [0,1])skin((u,v)=>lerp(blade(t?b:a),f(u,t),v),26,3,.96,.5);
  }
  const ring=cylinder(-.5,-.27,3.71,3.71,1.04,40);
  for(let j=0;j<12;j++)dot(ring(j/12,0),2.2,.99);
  const sheath=pipe([3.1,15,31,51,72.3].map(d=>[...blade(d),1.83-d*.009,1.54-d*.007]),.75,18,22);
  wires(sheath,[0,.17,.46,.71,.87],.98,51);
  const sling=pipe([[10.5,61.7,9.26,1.07],[14.62,64.78,11.26,1.31],[15.51,68.05,8.67,1.12],[14.15,68.62,5.56,.97]]);
  grid(sling,9,6,.67);
  // A few loose sparks collect around the sleeves, beyond the cloth itself.
  for(let i=0;i<123;i++){
    const a=random()*T,y=28+random()*59,r=20+.31*(y-28)+noise()*6;
    const p=[r*sin(a),y,(14+noise()*5)*cos(a)];
    dot(p,2.85,i%7===0?1.61:1.08,.065);
    for(let j=0;j<2;j++){
      const end=add(p,[noise()*7,noise()*6,noise()*3]);
      dot(end,.8,.85,.42);
    }
  }
  const bodyEnd=points.length;
  for(let i=0;i<5610;i++){
    const a=T*random(),r=20+random()**1.35*70;
    dot([sin(a)*r,-19+random()*193,cos(a)*r],.12+random()**4*1.7,.39+random()**2*.96,1.2+random()*2);
  }
  return {tail,bodyEnd,verts:new Float32Array(verts),indices:new Uint32Array(indices),points:new Float32Array(points)};
}
