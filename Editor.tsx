import {useEffect,useRef,useState} from 'react'
import {Design,Layer,render,text,uid} from './design'
export default function Editor({start,save}:{start:Design;save:(d:Design)=>boolean}){
 const [d,setD]=useState(start),[sel,setSel]=useState(''),[past,setPast]=useState<Design[]>([]),[future,setFuture]=useState<Design[]>([]),[msg,setMsg]=useState('')
 const cv=useRef<HTMLCanvasElement>(null),drag=useRef<{x:number;y:number}|null>(null),l=d.layers.find(x=>x.id===sel)
 useEffect(()=>{const c=document.createElement('canvas');let live=true;render(c,d,sel).then(()=>{const v=cv.current;if(!live||!v)return;v.width=d.w;v.height=d.h;v.getContext('2d')!.drawImage(c,0,0)});return()=>{live=false}},[d,sel])
 const snap=()=>{setPast(p=>[...p.slice(-40),d]);setFuture([])}
 const change=(n:Design)=>{snap();setD(n)}
 const patch=(p:Partial<Layer>)=>setD(o=>({...o,layers:o.layers.map(x=>x.id===sel?{...x,...p}:x)}))
 const add=(n:Layer)=>{change({...d,layers:[...d.layers,n]});setSel(n.id)}
 const shape=(type:'rect'|'circle')=>add({id:uid(),type,x:d.w/2,y:d.h/2,w:360,h:360,rot:0,color:'#8b5cf6'})
 const upload=(f?:File)=>{if(!f)return;const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const k=Math.min(1,1080/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d')!.drawImage(i,0,0,c.width,c.height);add({id:uid(),type:'image',x:d.w/2,y:d.h/2,w:c.width,h:c.height,rot:0,color:'#000',src:c.toDataURL('image/png')})};i.onerror=()=>setMsg('That file is not a readable image.');i.src=r.result as string};r.readAsDataURL(f)}
 const point=(e:React.PointerEvent)=>{const b=cv.current!.getBoundingClientRect();return{x:(e.clientX-b.left)*d.w/b.width,y:(e.clientY-b.top)*d.h/b.height}}
 const down=(e:React.PointerEvent)=>{const p=point(e),hit=[...d.layers].reverse().find(x=>{const a=-x.rot*Math.PI/180,dx=p.x-x.x,dy=p.y-x.y;return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<x.w/2&&Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<x.h/2});setSel(hit?.id??'');if(hit){snap();drag.current={x:p.x-hit.x,y:p.y-hit.y};e.currentTarget.setPointerCapture(e.pointerId)}}
 const order=(step:number)=>{const a=[...d.layers],i=a.findIndex(x=>x.id===sel),j=Math.max(0,Math.min(a.length-1,i+step));[a[i],a[j]]=[a[j],a[i]];change({...d,layers:a})}
 const out=async(type:'png'|'jpeg',share=false)=>{const c=document.createElement('canvas');await render(c,d);c.toBlob(async b=>{if(!b)return setMsg('Export failed.');const f=new File([b],`${d.name}.${type}`,{type:b.type});if(share){if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]}).catch(()=>{});else setMsg('Sharing is not supported here. Download the image instead.');return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click()},'image/'+type,.95)}
 const range=(label:string,v:number,min:number,max:number,f:(n:number)=>Partial<Layer>)=><label className="block">{label}<input className="w-full" type="range" min={min} max={max} value={v} onPointerDown={snap} onKeyDown={snap} onChange={e=>patch(f(+e.target.value))}/></label>
 return <div className="grid gap-4 md:grid-cols-[1fr_300px]">
  <canvas ref={cv} className="mx-auto max-w-full max-h-[65vh] touch-none rounded-lg" onPointerDown={down} onPointerUp={()=>drag.current=null} onPointerMove={e=>{if(drag.current){const p=point(e);patch({x:p.x-drag.current.x,y:p.y-drag.current.y})}}}/>
  <div className="space-y-3">
   <div className="row">
    <button onClick={()=>add({...text('متن',d.h/2),x:d.w/2})}>Add text</button><button onClick={()=>shape('rect')}>Square</button><button onClick={()=>shape('circle')}>Circle</button>
    <label className="btn">Add photo<input hidden type="file" accept="image/*" onChange={e=>upload(e.target.files?.[0])}/></label>
    <button disabled={!past.length} onClick={()=>{setFuture([d,...future]);setD(past[past.length-1]);setPast(past.slice(0,-1))}}>Undo</button>
    <button disabled={!future.length} onClick={()=>{setPast([...past,d]);setD(future[0]);setFuture(future.slice(1))}}>Redo</button></div>
   {l?<div className="space-y-2">
    {l.type==='text'&&<><textarea dir="auto" rows={3} value={l.text} onFocus={snap} onChange={e=>patch({text:e.target.value})}/>
     <select value={l.font} onChange={e=>{snap();patch({font:e.target.value})}}>{['Noto Nastaliq Urdu','Noto Naskh Arabic','Sora'].map(f=><option key={f}>{f}</option>)}</select>
     {range('Text size',l.size!,20,240,n=>({size:n,h:n*2}))}
     <div className="row"><button onClick={()=>{snap();patch({outline:!l.outline})}}>Outline</button><button onClick={()=>{snap();patch({shadow:!l.shadow})}}>Shadow</button></div></>}
    {range('Width',l.w,40,2000,n=>l.type==='image'?{w:n,h:n*l.h/l.w}:{w:n})}
    {(l.type==='rect'||l.type==='circle')&&range('Height',l.h,10,2000,n=>({h:n}))}
    {range('Rotate',l.rot,-180,180,n=>({rot:n}))}
    {l.type!=='image'&&<label className="block">Colour <input type="color" value={l.color} onPointerDown={snap} onChange={e=>patch({color:e.target.value})}/></label>}
    <div className="row"><button onClick={()=>order(1)}>Forward</button><button onClick={()=>order(-1)}>Back</button><button onClick={()=>{snap();patch({x:d.w/2})}}>Centre</button><button onClick={()=>{change({...d,layers:d.layers.filter(x=>x.id!==sel)});setSel('')}}>Delete</button></div>
   </div>:<p>Tap an item on the canvas to edit it.</p>}
   <div className="row">Background<input type="color" value={d.bg} onPointerDown={snap} onChange={e=>setD({...d,bg:e.target.value})}/><input type="color" value={d.bg2} onPointerDown={snap} onChange={e=>setD({...d,bg2:e.target.value})}/></div>
   <input aria-label="Project name" value={d.name} onChange={e=>setD({...d,name:e.target.value})}/>
   <div className="row"><button onClick={()=>setMsg(save(d)?'Saved.':'Storage is full. Delete a project or use smaller photos.')}>Save</button><button onClick={()=>out('png')}>PNG</button><button onClick={()=>out('jpeg')}>JPG</button><button onClick={()=>out('png',true)}>Share</button></div>
   <p role="status">{msg}</p></div></div>}
