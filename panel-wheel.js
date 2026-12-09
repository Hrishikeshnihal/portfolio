// Convert a mouse-wheel notch or trackpad gesture into one card advance.
// The handler is installed on each panel, never on the page or the section wrapper.
export function makePanelWheelHandler(panel, onStep, enabled=()=>true) {
  let lastEvent=-Infinity, lastStep=-Infinity, direction=0, total=0;
  return event=>{
    if(event.ctrlKey || event.metaKey || !enabled()) return;
    const rect=panel.getBoundingClientRect();
    if(event.clientX<rect.left || event.clientX>=rect.right || event.clientY<rect.top || event.clientY>=rect.bottom) return;
    const scale=event.deltaMode===1 ? 16 : event.deltaMode===2 ? Math.max(240,rect.height) : 1;
    const raw=Math.abs(event.deltaX)>Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if(!raw) return;
    event.preventDefault();
    const now=performance.now(), sign=Math.sign(raw), delta=Math.min(160,Math.abs(raw)*scale);
    if(now-lastEvent>150 || sign!==direction){total=0;lastStep=-Infinity;}
    lastEvent=now;direction=sign;total=Math.min(180,total+delta);
    const first=lastStep===-Infinity;
    if(total>=(first?34:87) && now-lastStep>=225){
      onStep(sign);
      lastStep=now;
      total=0;
    }
  };
}
