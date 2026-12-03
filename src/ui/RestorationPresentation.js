// Capture the actual job, not a regenerated clean pattern or a full-screen shot.
export function captureRug(renderer,synchronize=false){
  const xray=renderer.xray;
  try{
    renderer.xray=false;
    if(synchronize)for(const name of renderer.fluidVisual.channels)renderer.fluidVisual[name].set(renderer.fluidVisual.source[name]);
    renderer.redraw(1/30,{full:true});return renderer.canvas.toDataURL('image/png');
  }finally{renderer.xray=xray;renderer.redraw();}
}

export function isRestoredPhoto(record){
  // Pre-v7 photos were already saved behind the 100% completion gate.
  return !!record?.image?.startsWith('data:image/png')&&!!record.definition
    &&record.restored!==false&&(record.completion===undefined||record.completion===100);
}

export function createComparison(before,after){
  const view=document.createElement('section');view.className='restoration-comparison';
  const labels=document.createElement('div');labels.className='comparison-labels';
  const arrival=document.createElement('span');arrival.textContent='CHEGADA';
  const finished=document.createElement('span');finished.textContent='RESTAURADO';labels.append(arrival,finished);
  const stage=document.createElement('div');stage.className='comparison-stage';
  const dirty=document.createElement('img');dirty.src=before||after;dirty.alt=before?'Tapete no estado em que chegou à oficina':'Tapete restaurado';
  const clean=document.createElement('img');clean.src=after;clean.alt='Tapete completamente restaurado';
  const divider=document.createElement('i');divider.className='comparison-divider';divider.setAttribute('aria-hidden','true');
  stage.append(dirty,clean,divider);view.append(labels,stage);
  if(before){
    const label=document.createElement('label');label.textContent='Deslize para comparar a transformação';
    const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.value='100';slider.setAttribute('aria-label','Comparar antes e depois');
    const update=()=>{clean.style.clipPath=`inset(0 0 0 ${100-Number(slider.value)}%)`;divider.style.left=(100-Number(slider.value))+'%';divider.hidden=slider.value==='0'||slider.value==='100';slider.setAttribute('aria-valuetext',slider.value+'% restaurado visível');};
    slider.addEventListener('input',update);update();label.append(slider);view.append(label);
  }else{arrival.textContent='FOTO DA COLEÇÃO';divider.hidden=true;}
  return view;
}
