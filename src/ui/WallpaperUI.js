import { WALLPAPER_SIZES, renderWallpaper, encodeWallpaper } from '../rug/WallpaperExport.js';
import { PATTERN_NAMES } from '../rug/RugDefinition.js';

export class WallpaperUI {
  constructor(scene,root){
    this.scene=scene;this.url=null;this.busy=false;
    this.button=document.createElement('button');this.button.className='wallpaper-open';
    this.button.textContent='Exportar tapete · E';this.button.onclick=()=>this.open(scene.job);root.append(this.button);
    this.dialog=document.createElement('dialog');this.dialog.className='wallpaper-dialog';
    this.dialog.innerHTML='<header><div><small>COLEÇÃO / ARTE PROCEDURAL</small><h2>Seu tapete, em alta resolução</h2></div><button class="wallpaper-close" aria-label="Fechar exportação">Fechar</button></header><p class="wallpaper-identity"></p><div class="wallpaper-preview"></div><div class="wallpaper-settings"><label>Resolução<select class="wallpaper-size" aria-label="Resolução do wallpaper"></select></label><label>Composição<select class="wallpaper-mode" aria-label="Composição do wallpaper"><option value="pattern">Estampa em tela cheia · recorta as bordas</option><option value="rug">Tapete inteiro · preserva formato e bordas</option></select></label></div><p class="wallpaper-note">Sua peça restaurada em PNG 16:9, sem HUD ou marca d’água. O desenho é refeito na resolução escolhida, não ampliado de uma captura.</p><footer><button class="wallpaper-generate">Gerar PNG</button><a class="wallpaper-download" hidden>Baixar PNG</a><span class="wallpaper-status" role="status"></span></footer>';
    root.append(this.dialog);
    this.size=this.dialog.querySelector('.wallpaper-size');this.mode=this.dialog.querySelector('.wallpaper-mode');
    this.preview=this.dialog.querySelector('.wallpaper-preview');this.status=this.dialog.querySelector('.wallpaper-status');
    this.generate=this.dialog.querySelector('.wallpaper-generate');this.download=this.dialog.querySelector('.wallpaper-download');
    for(const [key,value] of Object.entries(WALLPAPER_SIZES)){
      const option=document.createElement('option');option.value=key;option.textContent=value.label;this.size.append(option);
    }
    this.dialog.querySelector('.wallpaper-close').onclick=()=>this.dialog.close();
    this.dialog.addEventListener('close',()=>{
      scene.restorationUI?.resumeControls();
      this.clearDownload();
    });
    this.mode.onchange=()=>{this.clearDownload();this.drawPreview();};
    this.size.onchange=()=>this.clearDownload();
    this.generate.onclick=()=>this.export();
    scene.events.once('shutdown',()=>{this.destroyed=true;this.clearDownload();});
  }
  clearDownload(){
    if(this.url)URL.revokeObjectURL(this.url);this.url=null;this.download.hidden=true;this.download.removeAttribute('href');this.status.textContent='';
  }
  open(job,restored=false){
    if(this.busy||this.dialog.open)return;
    if(!restored&&!(this.scene.restorationUI?.complete&&job===this.scene.job)){
      this.scene.restorationUI?.careerUI.notify('Restaure 100% da peça para revelar o wallpaper.');return;
    }
    this.job=structuredClone(job);this.clearDownload();
    this.dialog.querySelector('.wallpaper-identity').textContent=(PATTERN_NAMES[job.patternType]||'Tapete')+' / SEED '+job.seed;
    this.scene.controller.stop();this.scene.controller.enabled=false;this.scene.input.keyboard.enabled=false;
    this.dialog.showModal();this.drawPreview();
  }
  drawPreview(){
    try{
      const canvas=renderWallpaper(this.job,{width:640,height:360,mode:this.mode.value});
      canvas.setAttribute('aria-label','Prévia do desenho limpo, sem alterar a partida');
      this.preview.replaceChildren(canvas);
    }catch{this.status.textContent='Prévia indisponível. Tente outro tapete.';}
  }
  async export(){
    if(this.busy)return;
    this.busy=true;this.clearDownload();this.generate.disabled=true;this.size.disabled=true;this.mode.disabled=true;
    this.status.textContent='Renderizando o desenho na resolução nativa…';
    const job=this.job,size=this.size.value,mode=this.mode.value;
    try{
      await new Promise(resolve=>setTimeout(resolve,30));
      const blob=await encodeWallpaper(job,size,mode);
      if(this.destroyed||!this.dialog.open)return;
      this.url=URL.createObjectURL(blob);this.download.href=this.url;
      const {width,height}=WALLPAPER_SIZES[size];
      this.download.download=`rug-lab-${job.seed}-${width}x${height}-${mode}.png`;
      this.download.textContent=`Baixar PNG · ${width} × ${height}`;this.download.hidden=false;
      this.status.textContent='Pronto · '+(blob.size/1048576).toFixed(1)+' MB';
    }catch{this.status.textContent='Não foi possível exportar. Tente 1080p ou feche outras abas.';}
    finally{this.busy=false;this.generate.disabled=false;this.size.disabled=false;this.mode.disabled=false;}
  }
}
