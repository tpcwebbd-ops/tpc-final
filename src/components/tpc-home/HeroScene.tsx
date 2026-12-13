/*
|-----------------------------------------
| setting up HeroScene.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 13 December, 2026
|-----------------------------------------
*/

"use client";
import { useEffect, useRef, useState } from "react";

export default function HeroScene() {
 const host = useRef<HTMLDivElement>(null);
 const [failed, setFailed] = useState(false);
 useEffect(() => {
  const element = host.current;
  if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let disposed = false; let cleanup = () => {};
  void import("three").then(THREE => {
   if (disposed) return;
   try {
    const renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); element.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(38, 1, .1, 100); camera.position.set(0, 1.7, 11);
    scene.add(new THREE.AmbientLight(0xffffff, 2)); const light = new THREE.DirectionalLight(0xffffff, 3); light.position.set(4, 8, 6); scene.add(light);
    const group = new THREE.Group(); scene.add(group);
    const mat = (color:number) => new THREE.MeshStandardMaterial({color, roughness:.47, metalness:.08});
    const purple=mat(0xdc0000), blue=mat(0xe7e3db), cream=mat(0xf5e9cf), yellow=mat(0xb90000), dark=mat(0x171717);
    const box=(w:number,h:number,d:number,m:InstanceType<typeof THREE.Material>,x:number,y:number,z:number,rotation=0) => { const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); mesh.position.set(x,y,z); mesh.rotation.z=rotation; group.add(mesh); return mesh; };
    // Open book made from two gently angled volumes and contrasting covers.
    const left=box(1.9,.18,2.1,cream,-.93,-.6,0,-.13); const right=box(1.9,.18,2.1,cream,.93,-.6,0,.13); left.rotation.x=right.rotation.x=-.25;
    const cover1=box(1.95,.08,2.2,purple,-.95,-.75,0,-.13); const cover2=box(1.95,.08,2.2,purple,.95,-.75,0,.13); cover1.rotation.x=cover2.rotation.x=-.25;
    const blocks=[box(.8,.8,.8,purple,-2,1.3,0,.18),box(.67,.67,.67,blue,1.95,1.55,0,-.16),box(.55,.55,.55,yellow,2.25,.25,0,.2)];
    function label(text:string, x:number,y:number,z:number, color:string, scale=1) { const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;const ctx=canvas.getContext("2d");if(!ctx)return;ctx.fillStyle=color;ctx.font="bold 180px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,128,136);const texture=new THREE.CanvasTexture(canvas);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true}));sprite.position.set(x,y,z);sprite.scale.set(scale,scale,1);group.add(sprite); }
    label("A",-2,1.3,.48,"#ffffff",.68);label("B",1.95,1.55,.4,"#171717",.57);label("+",2.25,.25,.34,"#171717",.5);label("?",-.1,2.1,.2,"#dc0000",.7);
    box(.14,1.7,.14,yellow,-2.25,-.2,.5,-.65); box(.18,.24,.18,dark,-1.75,.48,.5,-.65); const orb=new THREE.Mesh(new THREE.SphereGeometry(.18,16,12),blue); orb.position.set(1.35,2.6,-.3);group.add(orb);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(2.55,.012,8,100),new THREE.MeshBasicMaterial({color:0xdc0000,transparent:true,opacity:.5})); ring.rotation.x=1.1;ring.rotation.z=-.2;scene.add(ring);
    let frame=0;let visible=true; const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting ?? false;},{threshold:0});observer.observe(element);
    const resize=()=>{const w=element.clientWidth,h=element.clientHeight; if(!w||!h)return; renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}; const ro=new ResizeObserver(resize);ro.observe(element);resize();
    const animate=(t:number)=>{frame=requestAnimationFrame(animate);if(!visible || document.hidden)return; group.rotation.y=Math.sin(t*.00035)*.12;group.position.y=Math.sin(t*.0008)*.12;blocks.forEach((b,i)=>b.rotation.y=Math.sin(t*.0005+i)*.22);ring.rotation.z=-.2+t*.00005;renderer.render(scene,camera);};frame=requestAnimationFrame(animate);
    const lost=(event:Event)=>{event.preventDefault();setFailed(true);};renderer.domElement.addEventListener('webglcontextlost',lost);
    cleanup=()=>{cancelAnimationFrame(frame);observer.disconnect();ro.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}if(o instanceof THREE.Sprite){o.material.map?.dispose();o.material.dispose();}});renderer.dispose();renderer.domElement.remove();};
   } catch { setFailed(true); }
  }).catch(()=>setFailed(true));
  return ()=>{disposed=true;cleanup();};
 }, []);
 return <div ref={host} className="hero-scene" aria-hidden="true"><div className="scene-fallback"><span>✦</span><strong>ABC</strong><i>＋</i><small>LEARN<br/>WITH JOY</small></div>{failed && <span className="sr-only">Illustration</span>}</div>;
}
