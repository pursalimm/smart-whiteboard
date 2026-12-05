import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { nanoid } from 'nanoid'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import { BlockMath } from 'react-katex'
import {
  MousePointer2, Pencil, Highlighter, Eraser, Type, StickyNote, Square, Circle,
  Minus, ArrowUpRight, ImagePlus, Download, FileImage, FileText, Undo2, Redo2,
  Trash2, Moon, Sun, Share2, Users, MessageCircle, Video, Calculator, GitBranch,
  Grid3X3, Hand, ZoomIn, ZoomOut, Maximize, X, Send, Save, Menu, Sparkles,
  Palette, ChevronDown, Plus, MousePointer, PanelRightClose
} from 'lucide-react'

type Tool = 'select'|'pen'|'highlighter'|'eraser'|'text'|'note'|'rect'|'ellipse'|'line'|'arrow'|'hand'
type Item = { id:string; type:'path'|'rect'|'ellipse'|'line'|'arrow'|'text'|'note'|'image'; x:number;y:number;w:number;h:number; color:string; width:number; points?:{x:number;y:number}[]; text?:string; src?:string }
type BoardState = { items:Item[]; tool:Tool; color:string; width:number; dark:boolean; zoom:number; set:(v:Partial<BoardState>)=>void; add:(i:Item)=>void; replace:(items:Item[])=>void; undo:()=>void; redo:()=>void; clear:()=>void }
const useBoard = create<BoardState>((set,get)=>({
  items:[], tool:'pen', color:'#2563eb', width:4, dark:false, zoom:1,
  set:(v)=>set(v), add:(i)=>set(s=>({items:[...s.items,i]})), replace:(items)=>set({items}),
  undo:()=>set(s=>({items:s.items.slice(0,-1)})), redo:()=>{}, clear:()=>set({items:[]})
}))
const colors=['#1f2937','#2563eb','#0d9488','#e11d48','#f59e0b','#7c3aed','#ffffff']
const tools:{id:Tool;label:string;icon:any}[]=[
  {id:'select',label:'انتخاب',icon:MousePointer2},{id:'pen',label:'قلم',icon:Pencil},
  {id:'highlighter',label:'هایلایتر',icon:Highlighter},{id:'eraser',label:'پاک‌کن',icon:Eraser},
  {id:'text',label:'متن',icon:Type},{id:'note',label:'یادداشت',icon:StickyNote},
  {id:'rect',label:'مستطیل',icon:Square},{id:'ellipse',label:'دایره',icon:Circle},
  {id:'line',label:'خط',icon:Minus},{id:'arrow',label:'فلش',icon:ArrowUpRight},
  {id:'hand',label:'جابجایی',icon:Hand}
]
function App(){
  const {items,tool,color,width,dark,zoom,set,add,replace,undo,clear}=useBoard()
  const canvasRef=useRef<HTMLCanvasElement>(null), stageRef=useRef<HTMLDivElement>(null), fileRef=useRef<HTMLInputElement>(null)
  const [drawing,setDrawing]=useState(false), [start,setStart]=useState({x:0,y:0}), [draft,setDraft]=useState<{x:number;y:number}[]>([])
  const [showChat,setShowChat]=useState(false), [showMath,setShowMath]=useState(false), [formula,setFormula]=useState('E = mc^2')
  const [messages,setMessages]=useState([{id:'1',name:'راهنما',text:'به تخته خوش آمدی! برای شروع از نوار ابزار استفاده کن.'}])
  const [message,setMessage]=useState(''), [recording,setRecording]=useState(false), [recorder,setRecorder]=useState<MediaRecorder|null>(null)
  const [notice,setNotice]=useState('ذخیره خودکار فعال است')
  const [boardName,setBoardName]=useState('تخته پژوهش و ایده‌ها')
  const [showMobileTools,setShowMobileTools]=useState(false)
  const bg=dark?'#111827':'#f8fafc', ink=dark?'#e5e7eb':'#172033'
  useEffect(()=>{const saved=localStorage.getItem('smart-whiteboard-items'); if(saved){try{replace(JSON.parse(saved))}catch{}}},[])
  useEffect(()=>{localStorage.setItem('smart-whiteboard-items',JSON.stringify(items));},[items])
  useEffect(()=>{draw()},[items,draft,dark,zoom])
  function draw(){
    const c=canvasRef.current;if(!c)return
    const ctx=c.getContext('2d');if(!ctx)return
    const dpr=window.devicePixelRatio||1, w=c.clientWidth,h=c.clientHeight
    c.width=w*dpr;c.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h)
    ctx.save();ctx.scale(zoom,zoom)
    for(const i of items) paint(ctx,i)
    if(draft.length){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();draft.forEach((p,n)=>n?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}
    ctx.restore()
  }
  function paint(ctx:CanvasRenderingContext2D,i:Item){
    ctx.save();ctx.strokeStyle=i.color;ctx.fillStyle=i.color;ctx.lineWidth=i.width;ctx.lineCap='round';ctx.lineJoin='round'
    if(i.type==='path'&&i.points){ctx.beginPath();i.points.forEach((p,n)=>n?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}
    if(i.type==='rect'){ctx.globalAlpha=.12;ctx.fillRect(i.x,i.y,i.w,i.h);ctx.globalAlpha=1;ctx.strokeRect(i.x,i.y,i.w,i.h)}
    if(i.type==='ellipse'){ctx.beginPath();ctx.ellipse(i.x+i.w/2,i.y+i.h/2,Math.abs(i.w/2),Math.abs(i.h/2),0,0,Math.PI*2);ctx.stroke()}
    if(i.type==='line'||i.type==='arrow'){ctx.beginPath();ctx.moveTo(i.x,i.y);ctx.lineTo(i.x+i.w,i.y+i.h);ctx.stroke();if(i.type==='arrow'){const a=Math.atan2(i.h,i.w);ctx.beginPath();ctx.moveTo(i.x+i.w,i.y+i.h);ctx.lineTo(i.x+i.w-13*Math.cos(a-.45),i.y+i.h-13*Math.sin(a-.45));ctx.moveTo(i.x+i.w,i.y+i.h);ctx.lineTo(i.x+i.w-13*Math.cos(a+.45),i.y+i.h-13*Math.sin(a+.45));ctx.stroke()}}
    if(i.type==='text'){ctx.font='20px Vazirmatn, sans-serif';ctx.fillText(i.text||'',i.x,i.y)}
    if(i.type==='note'){ctx.fillStyle='#fef08a';ctx.fillRect(i.x,i.y,i.w||180,i.h||120);ctx.fillStyle='#713f12';ctx.font='16px Vazirmatn, sans-serif';(i.text||'یادداشت').split('\n').forEach((t,n)=>ctx.fillText(t,i.x+12,i.y+28+n*24))}
    if(i.type==='image'&&i.src){const img=new Image();img.onload=()=>ctx.drawImage(img,i.x,i.y,i.w,i.h);img.src=i.src}
    ctx.restore()
  }
  function pos(e:React.PointerEvent){const r=canvasRef.current!.getBoundingClientRect();return {x:(e.clientX-r.left)/zoom,y:(e.clientY-r.top)/zoom}}
  function pointerDown(e:React.PointerEvent){
    if(tool==='select'||tool==='hand')return
    const p=pos(e);setStart(p);setDraft([p]);setDrawing(true);(e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId)
  }
  function pointerMove(e:React.PointerEvent){if(!drawing)return;const p=pos(e);if(tool==='pen'||tool==='highlighter'||tool==='eraser')setDraft(v=>[...v,p]);else setDraft([start,p])}
  function pointerUp(){
    if(!drawing)return;setDrawing(false)
    const p=draft[draft.length-1]||start, base={id:nanoid(),x:start.x,y:start.y,w:p.x-start.x,h:p.y-start.y,color:tool==='eraser'?(dark?'#111827':'#f8fafc'):color,width:tool==='highlighter'?width*4:width}
    if(tool==='pen'||tool==='highlighter'||tool==='eraser')add({...base,type:'path',points:draft})
    if(tool==='rect')add({...base,type:'rect'});if(tool==='ellipse')add({...base,type:'ellipse'});if(tool==='line')add({...base,type:'line'});if(tool==='arrow')add({...base,type:'arrow'})
    setDraft([])
  }
  function addText(){const t=prompt('متن موردنظر را وارد کن:');if(t)add({id:nanoid(),type:'text',x:120,y:120,w:0,h:0,color,width,text:t})}
  function addNote(){const t=prompt('متن یادداشت:','ایده جدید...');if(t)add({id:nanoid(),type:'note',x:150+Math.random()*100,y:140+Math.random()*80,w:190,h:130,color,width,text:t})}
  function addFormula(){add({id:nanoid(),type:'text',x:140,y:220,w:0,h:0,color,width,text:formula}) ;setShowMath(false)}
  function uploadImage(e:React.ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];if(!f)return;const reader=new FileReader();reader.onload=()=>add({id:nanoid(),type:'image',x:100,y:100,w:260,h:180,color,width,src:String(reader.result)});reader.readAsDataURL(f);e.target.value=''}
  async function exportPng(){if(!stageRef.current)return;const c=await html2canvas(stageRef.current,{backgroundColor:bg,scale:2});const a=document.createElement('a');a.download='whiteboard.png';a.href=c.toDataURL();a.click()}
  async function exportPdf(){if(!stageRef.current)return;const c=await html2canvas(stageRef.current,{backgroundColor:bg,scale:2});const pdf=new jsPDF('landscape','mm','a4');const img=c.toDataURL('image/png');const w=297,h=c.height*297/c.width;pdf.addImage(img,'PNG',0,0,297,Math.min(h,210));pdf.save('whiteboard.pdf')}
  function share(){const url=location.href.split('#')[0]+'#board='+btoa(unescape(encodeURIComponent(JSON.stringify(items))));navigator.clipboard?.writeText(url);setNotice('لینک وضعیت فعلی تخته کپی شد (اشتراک‌گذاری فقط از طریق داده داخل لینک است).')}
  useEffect(()=>{if(location.hash.startsWith('#board=')){try{replace(JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(7))))))}catch{}}},[])
  async function toggleRecording(){
    if(recording){recorder?.stop();setRecording(false);setRecorder(null);return}
    try{const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});const mr=new MediaRecorder(stream);const chunks:BlobPart[]=[];mr.ondataavailable=e=>chunks.push(e.data);mr.onstop=()=>{const blob=new Blob(chunks,{type:'video/webm'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='whiteboard-session.webm';a.click();stream.getTracks().forEach(t=>t.stop())};mr.start();setRecorder(mr);setRecording(true)}catch{setNotice('ضبط صفحه لغو شد یا مرورگر اجازه نداد.')}
  }
  function sendMessage(){if(!message.trim())return;setMessages(v=>[...v,{id:nanoid(),name:'شما',text:message}]);setMessage('')}
  const IconButton=({icon:Icon,label,onClick,active=false}:any)=><button className={`icon-btn ${active?'active':''}`} title={label} aria-label={label} onClick={onClick}><Icon size={18}/></button>
  return <div className={`app ${dark?'dark':'light'}`} style={{background:bg,color:ink}}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Sparkles size={20}/></div><div><b>تخته‌هوشمند</b><small>فضای کار و یادگیری مشترک</small></div></div>
      <div className="board-title"><input value={boardName} onChange={e=>setBoardName(e.target.value)} aria-label="نام تخته"/><span className="saved"><span/>ذخیره شد</span></div>
      <div className="top-actions">
        <IconButton icon={dark?Sun:Moon} label="تغییر پوسته" onClick={()=>set({dark:!dark})}/>
        <IconButton icon={MessageCircle} label="گفت‌وگو" active={showChat} onClick={()=>setShowChat(!showChat)}/>
        <button className="share-btn" onClick={share}><Share2 size={16}/> اشتراک‌گذاری</button>
      </div>
    </header>
    <main className="workspace">
      <aside className={`toolrail ${showMobileTools?'open':''}`}>
        <div className="rail-head"><span>ابزارها</span><button className="mobile-close" onClick={()=>setShowMobileTools(false)}><X size={17}/></button></div>
        <div className="tool-list">{tools.map(t=><button key={t.id} className={`tool ${tool===t.id?'chosen':''}`} title={t.label} onClick={()=>{set({tool:t.id});if(t.id==='text')addText();if(t.id==='note')addNote();setShowMobileTools(false)}}><t.icon size={19}/><span>{t.label}</span></button>)}</div>
        <div className="rail-sep"/>
        <div className="rail-head"><span>رنگ</span><Palette size={16}/></div>
        <div className="swatches">{colors.map(c=><button key={c} title={c} onClick={()=>set({color:c})} className={color===c?'selected':''} style={{background:c,border:c==='#ffffff'?'1px solid #cbd5e1':undefined}}/>)}</div>
        <label className="width-label">ضخامت <b>{width}px</b></label><input className="range" type="range" min="1" max="14" value={width} onChange={e=>set({width:+e.target.value})}/>
        <div className="rail-sep"/>
        <button className="tool" onClick={()=>fileRef.current?.click()}><ImagePlus size={19}/><span>افزودن تصویر</span></button>
        <button className="tool" onClick={()=>setShowMath(true)}><Calculator size={19}/><span>فرمول ریاضی</span></button>
        <button className="tool" onClick={()=>add({id:nanoid(),type:'text',x:120,y:320,w:0,h:0,color,width,text:'موضوع اصلی ← شاخه اول ← جزئیات'})}><GitBranch size={19}/><span>نمونه نقشه ذهنی</span></button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={uploadImage}/>
      </aside>
      <section className="board-area">
        <div className="canvas-toolbar">
          <div className="tool-group"><IconButton icon={Undo2} label="بازگشت" onClick={undo}/><IconButton icon={Redo2} label="ازنو" onClick={()=>setNotice('در نسخه بعدی تاریخچه چندمرحله‌ای اضافه می‌شود.')}/><span className="vline"/><IconButton icon={Trash2} label="پاک کردن تخته" onClick={()=>{if(confirm('تمام محتوای تخته پاک شود؟'))clear()}}/></div>
          <div className="tool-group"><IconButton icon={ZoomOut} label="کوچک‌نمایی" onClick={()=>set({zoom:Math.max(.5,zoom-.1)})}/><span className="zoom">{Math.round(zoom*100)}%</span><IconButton icon={ZoomIn} label="بزرگ‌نمایی" onClick={()=>set({zoom:Math.min(2,zoom+.1)})}/><IconButton icon={Maximize} label="نمایش کامل" onClick={()=>set({zoom:1})}/></div>
          <div className="tool-group export-group"><button className="export-btn" onClick={exportPng}><FileImage size={16}/> PNG</button><button className="export-btn" onClick={exportPdf}><FileText size={16}/> PDF</button></div>
        </div>
        <div className="canvas-wrap" ref={stageRef}>
          <div className="canvas-hint"><Grid3X3 size={14}/> فضای آزاد برای ایده‌های تو</div>
          <canvas ref={canvasRef} className="board-canvas" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} style={{touchAction:'none',cursor:tool==='hand'?'grab':tool==='select'?'default':'crosshair'}}/>
          {!items.length&&<div className="empty-state"><div className="empty-icon"><Pencil size={28}/></div><h2>ایده‌ات را اینجا ترسیم کن</h2><p>قلم را انتخاب کن، یادداشت بساز یا یک تصویر به تخته اضافه کن.</p><button onClick={()=>set({tool:'pen'})}>شروع طراحی <ArrowUpRight size={16}/></button></div>}
        </div>
        <footer className="statusbar"><span><span className="status-dot"/> {notice}</span><span>{items.length} عنصر روی تخته</span><span>ذخیره محلی در این مرورگر</span></footer>
      </section>
      {showChat&&<aside className="chat-panel"><div className="panel-title"><div><MessageCircle size={18}/><b>گفت‌وگوی تخته</b></div><button onClick={()=>setShowChat(false)}><X size={18}/></button></div><div className="chat-notice">این گفت‌وگو در حال حاضر محلی و نمایشی است. برای چت زنده باید Backend متصل شود.</div><div className="messages">{messages.map(m=><div className="message" key={m.id}><b>{m.name}</b><p>{m.text}</p></div>)}</div><div className="chat-input"><input value={message} onChange={e=>setMessage(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendMessage()} placeholder="پیامت را بنویس..."/><button onClick={sendMessage}><Send size={17}/></button></div></aside>}
    </main>
    <div className="bottom-actions"><button onClick={()=>setShowMobileTools(true)}><Menu size={18}/> ابزارها</button><button onClick={toggleRecording} className={recording?'recording':''}><Video size={18}/>{recording?'پایان ضبط':'ضبط صفحه'}</button><button onClick={()=>setShowChat(!showChat)}><MessageCircle size={18}/> چت</button></div>
    {showMath&&<div className="modal-backdrop" onClick={()=>setShowMath(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h3>افزودن فرمول ریاضی</h3><button onClick={()=>setShowMath(false)}><X size={18}/></button></div><p>فرمول را با دستورهای LaTeX وارد کن.</p><input value={formula} onChange={e=>setFormula(e.target.value)} dir="ltr"/><div className="formula-preview" dir="ltr"><BlockMath math={formula||'\\ '} /></div><button className="primary" onClick={addFormula}>افزودن به تخته</button></div></div>}
  </div>
}
export default App
