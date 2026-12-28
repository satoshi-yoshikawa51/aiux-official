import {deflateSync,crc32} from 'node:zlib';
import {buildKazue} from '../ui/kazue.mjs';
import {projector} from '../ui/particle-renderer.mjs';

// The first frame comes from exactly the same geometry as the live turntable.
// Keep the red heart independent from the blue exposure ramp in the poster.
function poster(){
  const w=840,h=560;
  const rgba=new Uint8ClampedArray(w*h*4);
  projector(buildKazue())(rgba,w,h,.28,0);
  const stride=w*4+1,rows=Buffer.alloc(stride*h);
  for(let y=0;y<h;y++)rows.set(rgba.subarray(y*w*4,(y+1)*w*4),y*stride+1);
  const int=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
  const chunk=(type,bytes)=>{
    const data=Buffer.concat([Buffer.from(type),bytes]);
    return Buffer.concat([int(bytes.length),data,int(crc32(data))]);
  };
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([int(w),int(h),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]).toString('base64');
}
export const kazuePoster=poster();
export const modelScript=[buildKazue.toString(),projector.toString(),`
function makeRenderer(){
  const render=projector(buildKazue());
  return function paint({width,height,yaw,time,full,buffer,viewport}){
    const pixels=buffer?.byteLength===width*height*4?new Uint8ClampedArray(buffer):new Uint8ClampedArray(width*height*4);
    render(pixels,width,height,yaw,time,full,viewport);
    return pixels;
  };
}
if(typeof document==='undefined'){
  const paint=makeRenderer();
  self.onmessage=({data})=>{
    const frame=paint(data);
    self.postMessage(frame,[frame.buffer]);
  };
}else{
  window.kazueRenderer=makeRenderer;
}
`].join('\n');
