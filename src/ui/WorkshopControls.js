// Lightweight functional HUD icons; no image downloads or per-frame DOM rebuilds.
const ICONS={
  orders:'M8 4h8v3H8z M7 5H5v16h14V5h-2 M8 12h8 M8 16h6',
  workshop:'M14 5a5 5 0 0 0-6 6L3 16l5 5 5-5a5 5 0 0 0 6-6l-4 3-4-4 3-4z',
  gallery:'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M16 8h.01',
  xray:'M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M7 12h10 M12 7v10',
  wallpaper:'M3 4h18v13H3z M8 21h8 M12 17v4 M4 14l5-5 4 4 3-3 4 4',
  sound:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14',
  fullscreen:'M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5',
};
export function controlButton(button,type,label,key){
  if(!button.querySelector('.control-label')){
    button.replaceChildren();
    const icon=document.createElement('span');icon.className='control-icon';icon.setAttribute('aria-hidden','true');
    icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+ICONS[type]+'"/></svg>';
    const name=document.createElement('span');name.className='control-label';
    const shortcut=document.createElement('kbd');shortcut.textContent=key;
    button.append(icon,name,shortcut);
  }
  button.dataset.control=type;button.querySelector('.control-label').textContent=label;
  button.title=label+(key?' · '+key:'');button.setAttribute('aria-label',button.title);
}
