export const TOOLS = [
  ['hose', 'Pressão', 'LAVAR'],
  ['product', 'Produto', 'ENSABOAR'],
  ['rotary', 'Rotativa', 'ESPUMAR'],
  ['squeegee', 'Rodo', 'ESCOAR'],
  ['vacuum', 'Aspirador', 'SECAR'],
];

export function toolContext(tool,m={}){
  const state=!m.contact?'INSPEÇÃO':m.water>.32?'ENCHARCADO':m.water+m.wet>.06?'ÚMIDO':'SECO';
  const basics={hose:'Segure e arraste sobre o tapete para lavar.',product:'Ativa manchas profundas; escove e enxágue.',
    rotary:'Com produto e água, segure e circule: a espuma puxa a sujeira.',
    brush:'Detalhe e bordas: esfregue contra a trama.',squeegee:'Puxe o excesso para fora do tapete.',vacuum:'Extraia a umidade e revele as cores.'};
  let advice=basics[tool]||'';
  if(m.contact){
    if(tool==='hose')advice=m.stain>.035?'Mancha profunda: produto antes do enxágue.':m.foam>.06?'Enxágue: espuma e lama seguem o fluxo.':'Pressão solta grãos e empurra água suja.';
    if(tool==='product')advice=state==='SECO'?'Pouca ativação a seco: molhe para expandir.':state==='ENCHARCADO'?'Muito diluído: retire excesso de água.':'Produto ativo: deixe agir e esfregue.';
    if(tool==='rotary')advice=state==='SECO'?'A seco só levanta poeira: molhe e aplique produto.':(m.soap||0)<.008&&m.foam<.15?'Sem produto: só água turva, quase sem espuma.':m.foam>.6&&m.dirt>.25?'Espuma carregada: enxágue com pressão.':'Espuma subindo: circule devagar sobre a mancha.';
    if(tool==='brush')advice=state==='SECO'?'Atrito seco solta grãos; não cria espuma.':(m.soap||0)<.008?'Só água: move lama, sem criar espuma.':'Esfregue: aera e espalha espuma suja.';
    if(tool==='squeegee')advice=m.water+m.foam<.025?'Sem poça: a umidade final exige aspiração.':'Puxe a crista de água e espuma até a borda.';
    if(tool==='vacuum')advice=state==='SECO'?'Já seco. Crostas e manchas exigem lavagem.':'Extraindo líquido e umidade das fibras.';
  }
  if(m.contact&&m.blood>.03){
    if(tool==='hose')advice=m.hot?'Água quente cozinha o sangue na fibra! T: água fria.':m.bloodSet>.5?'Sangue fixado: enzima (2), espere agir, depois água fria.':'Água fria solta o sangue. Enxágue até a água sair clara.';
    if(tool==='product')advice='Enzima digere sangue fixado e vestígios. Deixe agir.';
    if(tool==='rotary')advice=m.bloodSet>.5?'Fixado: só a enzima solta. Depois esfregue.':'Esfregue molhado; a espuma fica rosa.';
  }
  if (m.horizontalGrain !== undefined && state!=='SECO') {
    if (tool==='vacuum') advice=m.horizontalGrain?'Aspire na horizontal, no sentido dos fios.':'Aspire na vertical, no sentido dos fios.';
    if (tool==='brush' && m.soap>=.008) advice=m.horizontalGrain?'Escove na vertical para cruzar a trama.':'Escove na horizontal para cruzar a trama.';
  }
  return {state,advice};
}
