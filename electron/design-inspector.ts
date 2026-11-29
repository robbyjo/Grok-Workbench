/** Runs in a local preview's unprivileged page. No IPC, filesystem or desktop objects. */
export const localPreviewURL = (url: URL) => {
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host === '[::1]') return true;
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  const [a, b, ...rest] = host.split('.').map(Number);
  return (
    [a, b, ...rest].every((n) => n <= 255) &&
    (a === 127 ||
      a === 0 ||
      a === 10 ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31))
  );
};
export const designInspector = `(()=>{
  globalThis.__wbDesign?.stop();
  const box=document.createElement('div');box.dataset.workbenchInspector='true';
  Object.assign(box.style,{position:'fixed',pointerEvents:'none',border:'2px solid #40a9ff',zIndex:'2147483647',display:'none'});document.documentElement.appendChild(box);
  const state={selection:null,stop(){document.removeEventListener('click',click,true);document.removeEventListener('mousemove',hover,true);box.remove();delete globalThis.__wbDesign;}};
  function eligible(e){return e instanceof Element && e!==box && !e.closest('input[type=password],input[type=file],iframe,video,audio');}
  function hover(event){const e=event.target;if(!eligible(e))return;const r=e.getBoundingClientRect();Object.assign(box.style,{display:'block',left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});}
  function click(event){const e=event.target;if(!eligible(e))return;event.preventDefault();event.stopImmediatePropagation();const r=e.getBoundingClientRect(),s=getComputedStyle(e),parts=[];
    for(let p=e;p&&parts.length<8;p=p.parentElement){if(p.id){parts.unshift('#'+CSS.escape(p.id));break;}const siblings=p.parentElement?[...p.parentElement.children].filter(n=>n.tagName===p.tagName):[p];parts.unshift(p.tagName.toLowerCase()+(siblings.length>1?':nth-of-type('+(siblings.indexOf(p)+1)+')':''));}
    state.selection={url:location.href,selector:parts.join(' > ').slice(0,1500),tag:e.tagName.toLowerCase(),text:(e.innerText||e.textContent||'').slice(0,2000),rect:{x:r.x,y:r.y,width:r.width,height:r.height},styles:Object.fromEntries(['color','backgroundColor','fontSize','fontFamily','display','padding','margin','borderRadius','gap'].map(k=>[k,String(s[k]).slice(0,200)]))};}
  document.addEventListener('click',click,true);document.addEventListener('mousemove',hover,true);globalThis.__wbDesign=state;return {enabled:true};
})()`;
