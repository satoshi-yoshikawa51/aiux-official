// Depth-aware point projection. No GPU, server rendering or external modules required.
export function projector({points,verts,indices,tail,bodyEnd}){
  const {sin,cos,abs,min,max,sqrt,ceil,floor}=Math;
  const projected=new Float32Array(verts.length);
  const waves=new Float32Array(512);
  const flowX=new Float32Array(256),flowZ=new Float32Array(256);
  // Precompute the film response. Keep saturated blues in the half-tones;
  // only the hottest pinpoints reach white.
  const ramp=new Uint8ClampedArray(4096*4);
  for(let i=0;i<4096;i++){
    const e=1-Math.exp(-i/490),h=e*e*e;
    ramp[4*i]=21+58*e+177*h*h;
    ramp[4*i+1]=68+151*e+37*h;
    ramp[4*i+2]=174+82*Math.min(1,e*1.72);
    ramp[4*i+3]=255*Math.min(1,e*2.25);
  }
  // Give each sample a permanent offset in object space. Keep the original
  // surface coordinates for occlusion so the mist can cross the silhouette.
  const scatter=new Float32Array(bodyEnd/7*4);
  let seed=1457;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0,j=0;i<bodyEnd;i+=7,j+=4){
    const hair=i>=tail.hairStart&&i<tail.last,lock=i>=tail.first&&hair;
    const spread=rand(),spark=rand();
    // Mix a loose core with long, sparse wisps. Keep the point footprint
    // fixed; only vary the density and distance from the underlying mesh.
    const x=points[i],y=points[i+1],z=points[i+2];
    const eddy=sin(.28*x+.14*y)*cos(.31*z-.2*y);
    const outer=lock||abs(x)>16;
    const radius=(lock?1.94:hair?1.38:outer?1.64:1.02)*
      (.54+1.34*spread*spread+8.8*spread**6)*(1+.38*eddy);
    scatter[j]=(rand()-rand())*radius;
    scatter[j+1]=(rand()-rand())*radius;
    scatter[j+2]=(rand()-rand())*radius;
    scatter[j+3]=(.085+spark**4*2.21)*(1-.45*spread**4)*(hair?1:1.12)*(1-.38*eddy);
  }
  // A dense pulse inside the rib cage and a looser field of sparks.
  // Both are seeded in model space so they turn with the blue particles.
  const coreCount=425,heart=new Float32Array((coreCount+570)*6);
  for(let i=0;i<heart.length;i+=6){
    const a=rand()*Math.PI*2,z=rand()*2-1,ring=sqrt(1-z*z);
    const outer=i>=coreCount*6;
    const r=outer?3.1+10.7*rand()**1.16:3.15*rand()**.48;
    const dy=ring*sin(a);
    heart[i]=r*(ring*cos(a)*(1-.23*dy)+.32*dy);
    heart[i+1]=r*1.18*dy;
    heart[i+2]=r*z*(outer?.65:.85);
    heart[i+3]=outer?(.28+rand()**3*4.6)*(1-.017*r):.24+rand()**4*2.8;
    heart[i+4]=outer?r:0;
    heart[i+5]=rand()*Math.PI*2;
  }
  let red=new Float32Array(0);
  function heartbeat(W,H,cx,cy,scale,c,s,pitch,clock){
    const x=4.8,y=39.6,z=5.2,d=z*c-x*s;
    const X=cx+scale*(x*c+z*s),Y=cy+scale*(y+pitch*d);
    const phase=clock/.96;
    const pulse=delay=>{
      const thump=(at,width)=>Math.exp(-((sin(Math.PI*(phase-delay-at))/width)**2));
      return thump(.055,.24)+.56*thump(.30,.29);
    };
    const beat=pulse(0),size=scale*(.88+.26*beat);
    const radius=ceil(20*scale)+2,left=max(0,floor(X)-radius),right=min(W,ceil(X)+radius);
    const top=max(0,floor(Y)-radius),bottom=min(H,ceil(Y)+radius);
    if(left>=right||top>=bottom)return null;
    // Project before bloom borrows depth. Absorb more light through the
    // back, hair and sleeves than through the front of the jacket.
    const stride=right-left,count=stride*(bottom-top);
    if(red.length<count)red=new Float32Array(count);
    else red.fill(0,0,count);
    const transmission=gap=>1/(1+.017*max(0,gap-5)**2);
    for(let i=0;i<heart.length;i+=6){
      const r=heart[i+4],w=heart[i+5],wave=r?pulse(.017*r):beat;
      const expansion=r?1+.095*wave+.047*sin(w+clock*1.3):size/scale;
      const dx=heart[i]*expansion+(r?.42*cos(w+clock):0);
      const dy=heart[i+1]*expansion+(r?.51*sin(w+clock*.83):0);
      const dz=heart[i+2]*expansion,dd=dz*c-dx*s;
      const px=X+scale*(dx*c+dz*s),py=Y+scale*(dy+pitch*dd);
      const m=floor(px),n=floor(py);
      if(m<left||m+1>=right||n<top||n+1>=bottom)continue;
      const u=px-m,v=py-n,k=(n-top)*stride+m-left;
      const gap=depth[n*W+m]-(d+dd-pitch*(y+dy));
      const energy=r?(.72+.89*wave)*(1+.31*cos(w+clock*1.7)):.61+.96*beat;
      const l=heart[i+3]*energy*transmission(gap)*min(1.7,scale*scale/17);
      // Give only the brighter outlying sparks a soft subpixel fringe.
      const fringe=r&&heart[i+3]>1.65?.095*l:0;
      red[k]+=l*(1-u)*(1-v)+fringe;red[k+1]+=l*u*(1-v)+fringe;
      red[k+stride]+=l*(1-u)*v+fringe;red[k+stride+1]+=l*u*v+fringe;
    }
    for(let j=top,k=0;j<bottom;j++)for(let i=left;i<right;i++,k++){
      const r2=((i-X)**2+(j-Y)**2)/(size*size);
      if(r2>130)continue;
      const haze=(.115+.2*beat)*Math.exp(-r2/21);
      red[k]+=haze*transmission(depth[j*W+i]-d+pitch*y);
    }
    return {left,right,top,bottom};
  }
  function compositeHeart(pixels,W,{left,right,top,bottom}){
    // Bright blue pinpoints stay in front. In the gaps between them,
    // the scarlet core shines through the softer blue mist.
    for(let j=top,t=0;j<bottom;j++)for(let i=left;i<right;i++,t++){
      const l=red[t];
      if(l<.003)continue;
      const k=j*W+i,q=4*k;
      const alpha=(1-Math.exp(-2.35*l))/(1+4.2*light[k]**1.4);
      const under=(1-alpha)*pixels[q+3]/255,out=alpha+under;
      const hot=1-Math.exp(-.52*l);
      pixels[q]=(pixels[q]*under+255*alpha)/out;
      pixels[q+1]=(pixels[q+1]*under+(12+145*hot*hot)*alpha)/out;
      pixels[q+2]=(pixels[q+2]*under+(42+72*hot*hot)*alpha)/out;
      pixels[q+3]=255*out;
    }
  }
  const driftX=new Float32Array(512),driftY=new Float32Array(512);
  // Accumulate diffuse light on a quarter-resolution grid. Interpolate
  // the halo back onto the pinpoints instead of blurring the final image.
  let depth,light,halo,frameSize=0,cols=0;
  function bloom(width,height){
    const stride=ceil(width/4)+4,rows=ceil(height/4)+4;
    if(cols!==stride||halo?.length!==stride*rows){
      cols=stride;halo=new Float32Array(stride*rows);
    }
    halo.fill(0);
    for(let y=0,k=0;y<height;y++){
      const row=((y>>2)+2)*cols+2;
      for(let x=0;x<width;x++,k++){
        if(light[k]>.025)halo[row+(x>>2)]+=min(2,light[k]);
      }
    }
    // Depth is no longer needed here; borrow its storage for the horizontal pass.
    for(let k=cols;k<halo.length-cols;k++)
      depth[k]=(halo[k-1]+2*halo[k]+halo[k+1])/16;
    for(let k=2*cols;k<halo.length-2*cols;k++)
      halo[k]=(depth[k-cols]+2*depth[k]+depth[k+cols])*.027;
  }
  return function draw(pixels,W,H,yaw,clock,full=false,viewport=null){
    const length=W*H;
    if(length!==frameSize){
      frameSize=length;
      depth=new Float32Array(length);light=new Float32Array(length);
    }
    const dotEnd=points.length;
    depth.fill(-500);light.fill(0);
    const cover=!full&&viewport;
    const scale=full?min(H/191,W/139):cover?min(H*cover.height/105,W*cover.width/110):min(H/105,W/110);
    const cx=W*(cover?cover.x:.5),cy=H*(cover?cover.y:.5)-(full?80.5:38.5)*scale;
    yaw-=.77; // Home: the shoulders turn away while the gaze meets the viewer.
    const c=cos(yaw),s=sin(yaw),pitch=full?.014:.026;
    const a=cos(clock),b=sin(clock);
    for(let i=0;i<512;i++){
      const phase=i*.012272;
      waves[i]=1+.32*cos(phase+clock*1.35);
      driftX[i]=.26*cos(phase+clock*.71);
      driftY[i]=.32*sin(phase*2+clock*.59);
    }
    // A single displacement field moves both the depth mesh and its filaments.
    // Ease to zero at the tie. Time stops on pause and during manual rotation.
    for(let i=0;i<256;i++){
      const t=i/255;
      flowX[i]=t*t*(1.62*sin(clock*1.13-3*t)+.7*sin(clock*.76-5*t));
      flowZ[i]=t*t*1.32*sin(clock*.91-4*t);
    }
    for(let i=0;i<verts.length;i+=4){
      let x=verts[i],y=verts[i+1],z=verts[i+2];
      if(i>=tail.start&&i<tail.end){
        const k=min(255,max(0,(y+2)*5))|0;
        x+=flowX[k];z+=flowZ[k];
      }
      const d=z*c-x*s;
      projected[i]=cx+(x*c+z*s)*scale;
      projected[i+1]=cy+(y+pitch*d)*scale;
      projected[i+2]=d-pitch*y;
      projected[i+3]=verts[i+3];
    }
    // Rasterize a dim internal surface; depth rejects points on the hidden side.
    const p=projected;
    for(let i=0;i<indices.length;i+=3){
      let A=indices[i]*4,B=indices[i+1]*4,C=indices[i+2]*4,tmp;
      if(p[A+1]>p[B+1]){tmp=A;A=B;B=tmp}
      if(p[B+1]>p[C+1]){tmp=B;B=C;C=tmp}
      if(p[A+1]>p[B+1]){tmp=A;A=B;B=tmp}
      const ax=p[A],ay=p[A+1],az=p[A+2],bx=p[B],by=p[B+1],bz=p[B+2],xx=p[C],yy=p[C+1],zz=p[C+2];
      if(ay>=H||yy<0||yy===ay)continue;
      const dx=bx-ax,dy=by-ay,dz=bz-az,ex=xx-ax,ey=yy-ay,ez=zz-az;
      const area=dx*ey-ex*dy;
      if(abs(area)<.0001)continue;
      const zx=(dz*ey-dy*ez)/area,zy=(dx*ez-dz*ex)/area;
      const norm=1/sqrt(1+scale*scale*(zx*zx+zy*zy));
      const material=p[A+3],key=max(0,(.46+scale*(.41*zx+.78*zy))*norm);
      const rim=(1-norm)**2;
      // Keep the head translucent.
      const lum=material>=2?.03+.135*key+.014*rim
        :(.004+.014*key)*material;
      for(let j=max(0,ceil(ay)),end=min(H,ceil(yy));j<end;j++){
        const u=ax+(j-ay)*ex/ey,v=j<by?ax+(j-ay)*dx/dy:bx+(j-by)*(xx-bx)/(yy-by);
        const left=max(0,ceil(min(u,v))),right=min(W,ceil(max(u,v)));
        let d=az+zx*(left-ax)+zy*(j-ay);
        for(let q=j*W+left,stop=j*W+right;q<stop;q++,d+=zx)if(depth[q]<d){depth[q]=d;light[q]=lum;}
      }
    }
    const strength=min(1.34,.094*scale**1.43);
    // Extend the ambient cloud across the title using the same particle
    // samples, sparkle, exposure and bloom as the rotating field. Their
    // paths start inside the cloud and leave through the far edge.
    const extra=cover?min(points.length-bodyEnd,7*floor(W*H/128)):0;
    for(let n=0;n<dotEnd+extra;n+=7){
      const stream=n>=dotEnd;
      const i=stream?bodyEnd+n-dotEnd:n;
      let y=points[i+1],shake=points[i+5];
      if(!stream&&!full&&y>96)continue;
      let x=points[i],z=points[i+2];
      if(i>=tail.first&&i<tail.last){
        const k=min(255,max(0,(y+2)*5))|0;
        x+=flowX[k];z+=flowZ[k];
      }
      const d=z*c-x*s;
      let X=cx+(x*c+z*s)*scale,Y=cy+(y+pitch*d)*scale;
      let fade=1;
      if(stream){
        const phase=points[i+6],t=(phase/(2*Math.PI)+clock*(.012+.009*shake))%1;
        const lane=(y+19)/193;
        const drift=sin(phase+clock*.39)*.022;
        const band=(i/7)%3;
        const centre=band===1?.34+.18*sin(7*t+clock*.16):.64-.18*sin(6*t+.5+clock*.16);
        const across=band?centre+(lane-.5)*(.28+.5*t)+.13*z/90:lane;
        const start=min(1,t*6);
        if(cover.stacked){
          X=W*(.5+start*(across-.5+drift))+(X-cx)*(1-start)*.42;
          Y=H*cover.y*(1-1.12*t)+scale*z*.12;
        }else{
          X=cx*(1-1.12*t)+scale*z*.18;
          Y=H*(.5+start*(across-.5+drift))+(Y-H*cover.y)*(1-start)*.54;
        }
        fade=start*(.96-.28*t);
      }else if(shake){
        const phase=points[i+6];
        X+=scale*shake*(a*cos(phase)-b*sin(phase));Y+=scale*shake*(b*cos(phase)+a*sin(phase));
      }
      // In portrait layouts the top of the orbit is inside the hero.
      // Blend into the rising stream before the orbit runs out of samples.
      if(cover&&cover.stacked&&!stream&&i>=bodyEnd){
        const t=max(0,min(1,(y+19)/33));
        fade=t*t*(3-2*t);
      }
      if(X<2||Y<2||X>=W-3||Y>=H-3)continue;
      const gap=stream?0:depth[floor(Y)*W+floor(X)]-d+pitch*y;
      const facial=y<22&&y>5&&abs(x)<10&&abs(z)<14;
      const fall=facial?.34:.77;
      if(gap>fall)continue;
      const r=points[i+4],phase=points[i+6]*81.48|0;
      let l=points[i+3]*max(.08,min(1,1.25-gap/fall*1.25))*strength;
      if(i<bodyEnd){
        const j=i/7*4;
        const dx=scatter[j]*c+scatter[j+2]*s,dy=scatter[j+1];
        const drift=.45+.53*(abs(dx)+abs(dy));
        X+=scale*(dx+driftX[phase]*drift);
        Y+=scale*(dy+driftY[phase]*drift);
        l*=scatter[j+3]*waves[phase];
      }else if(r>.64||shake)l*=waves[phase];
      const ix=floor(X),iy=floor(Y);
      if(ix<2||iy<2||ix>=W-3||iy>=H-3)continue;
      const u=X-ix,v=Y-iy,k=iy*W+ix;
      if(shake)l*=.94*fade/max(.3,strength);
      if((r>1.5||r>1.2&&points[i+6]>5.94)&&ix>7&&iy>7&&ix<W-8&&iy<H-8){
        const sparkle=l*(.56+.4*sin(clock*1.65+points[i+6]+x));
        for(let j=1;j<7;j++){
          const glow=sparkle*(7-j)*.046;
          light[k-j]+=glow;light[k+j]+=glow;light[k-j*W]+=glow;light[k+j*W]+=glow;
        }
      }
      light[k]+=l*(1-u)*(1-v);light[k+1]+=l*u*(1-v);
      light[k+W]+=l*(1-u)*v;light[k+W+1]+=l*u*v;
      if(r>.87||l>1.85){
        const falloff=.23*l*r;
        light[k-1]+=falloff*(1-u);light[k+2]+=falloff*u;
        light[k-W]+=falloff*(1-v);light[k+2*W]+=falloff*v;
        light[k]+=falloff;light[k+1]+=falloff;light[k+W]+=falloff;light[k+W+1]+=falloff;
      }
    }
    const chest=heartbeat(W,H,cx,cy,scale,c,s,pitch,clock);
    const mist=W>=8&&H>=8;
    if(mist)bloom(W,H);
    for(let j=0,k=0;j<H;j++){
      const hy=(j+6.5)*.25,v=hy-floor(hy),row=floor(hy)*cols;
      const edge=full?1:min(1,(H-j)/(H*.168));
      for(let i=0;i<W;i++,k++){
        let z=light[k];
        if(mist){
          const hx=(i+6.5)*.25,u=hx-floor(hx),n=row+floor(hx);
          z+=((1-u)*halo[n]+u*halo[n+1])*(1-v)+((1-u)*halo[n+cols]+u*halo[n+cols+1])*v;
        }
        if(z<.003){pixels[4*k]=pixels[4*k+1]=pixels[4*k+2]=pixels[4*k+3]=0;continue;}
        const q=4*min(4095,(z*512)|0);
        pixels[4*k]=ramp[q];pixels[4*k+1]=ramp[q+1];
        pixels[4*k+2]=ramp[q+2];pixels[4*k+3]=ramp[q+3]*edge;
      }
    }
    if(chest)compositeHeart(pixels,W,chest);
  };
}
