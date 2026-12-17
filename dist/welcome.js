// Keep the original entrance particle budget separate from the 3D framebuffer.
const pocketDevice=matchMedia('(pointer: coarse)').matches ||
 (navigator.maxTouchPoints>0 && /Mac|iP(hone|ad|od)|Android/.test(navigator.userAgent));
function screenScale(w,h,limit=1.5){
 return Math.min(limit,window.devicePixelRatio||1,Math.sqrt(850000/Math.max(1,w*h)),1600/Math.max(1,w,h));
}
