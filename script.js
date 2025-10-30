const startBtn = document.getElementById('startBtn');
const backBtn = document.getElementById('backBtn');
const menu = document.getElementById('menu');
const sim = document.getElementById('sim');
const infoEd = document.getElementById('info-edificio');
const infoPiso = document.getElementById('info-piso');
const infoAula = document.getElementById('info-aula');
const rutaText = document.getElementById('rutaText');
const tramosText = document.getElementById('tramosText');
const explicacionText = document.getElementById('explicacionText');
const resultBox = document.getElementById('result');
const svg = document.getElementById('map');

// Nodos (más separados visualmente)
const nodos = {
  A1:{x:100,y:120,w:120,h:60}, A2:{x:100,y:240,w:120,h:60},
  A3:{x:320,y:120,w:120,h:60}, A4:{x:320,y:240,w:120,h:60},
  A5:{x:540,y:120,w:120,h:60}, A6:{x:540,y:240,w:120,h:60},
  P1:{x:240,y:160,w:80,h:120}, P2:{x:460,y:160,w:80,h:120},
  S1:{x:700,y:160,w:60,h:120}, S2:{x:20,y:160,w:60,h:120}
};

// Grafo ajustado
const grafo = {
  A1:['P1'], A2:['P1'],
  A3:['P1','P2'], A4:['P2'],
  A5:['P2'], A6:['P2'],
  P1:['A1','A2','A3','P2','S2'],
  P2:['A3','A4','A5','A6','P1','S1'],
  S1:['P2'], S2:['P1']
};

// Dibujar mapa sin líneas sobre aulas
function dibujarPlano(ruta=[]){
  while(svg.firstChild) svg.removeChild(svg.firstChild);

  const makeRect = (id,pos,cls)=>{
    const r = document.createElementNS('http://www.w3.org/2000/svg','rect');
    r.setAttribute('x', pos.x);
    r.setAttribute('y', pos.y);
    r.setAttribute('width', pos.w);
    r.setAttribute('height', pos.h);
    r.setAttribute('rx', 8);
    r.setAttribute('class', cls);
    svg.appendChild(r);
  };

  // Crear elementos visuales
  makeRect('S2', nodos.S2, 'salida');
  makeRect('S1', nodos.S1, 'salida');
  makeRect('P1', nodos.P1, 'pasillo');
  makeRect('P2', nodos.P2, 'pasillo');
  for(let i=1;i<=6;i++) makeRect(`A${i}`, nodos[`A${i}`], 'aula');

  const center = n => ({x:n.x+n.w/2, y:n.y+n.h/2});

  // Líneas base
  for(let n in grafo){
    for(let v of grafo[n]){
      const a=center(nodos[n]);
      const b=center(nodos[v]);
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      const midX=(a.x+b.x)/2;
      path.setAttribute('d',`M${a.x},${a.y} Q${midX},${a.y} ${b.x},${b.y}`);
      path.setAttribute('stroke','#cbd5e1');
      path.setAttribute('stroke-width','2');
      path.setAttribute('fill','none');
      svg.appendChild(path);
    }
  }

  // Ruta resaltada
  if(ruta.length>1){
    const pathPoints=ruta.map(n=>{
      const c=nodos[n];
      return `${c.x+c.w/2},${c.y+c.h/2}`;
    }).join(' ');
    const poly=document.createElementNS('http://www.w3.org/2000/svg','polyline');
    poly.setAttribute('points', pathPoints);
    poly.setAttribute('class','path-line');
    svg.appendChild(poly);
  }

  // Etiquetas de nodos
  for(let n in nodos){
    const pos=center(nodos[n]);
    const text=document.createElementNS('http://www.w3.org/2000/svg','text');
    text.setAttribute('x',pos.x);
    text.setAttribute('y',pos.y+6);
    text.setAttribute('text-anchor','middle');
    text.setAttribute('class','node-label');
    text.textContent=n;
    svg.appendChild(text);
  }
}

// Algoritmo BFS
function bfs(inicio, objetivo){
  const cola=[inicio]; 
  const visitado=new Set([inicio]); 
  const pre={};

  while(cola.length){
    const u=cola.shift();
    if(u===objetivo){
      const ruta=[objetivo];
      while(pre[ruta[0]]) ruta.unshift(pre[ruta[0]]);
      return ruta;
    }
    for(const v of grafo[u]||[]){
      if(!visitado.has(v)){
        visitado.add(v);
        pre[v]=u;
        cola.push(v);
      }
    }
  }
  return [];
}

// Comparar rutas a las dos salidas
function rutaMasCercana(aula){
  const rutas = [
    {dest:'S1', camino:bfs(aula,'S1')},
    {dest:'S2', camino:bfs(aula,'S2')}
  ].filter(r=>r.camino.length>0);

  if(!rutas.length) return {camino:[], salida:null, comparacion:[]};

  rutas.sort((a,b)=>a.camino.length - b.camino.length);
  return {camino:rutas[0].camino, salida:rutas[0].dest, comparacion:rutas};
}

// Botón para iniciar simulación
startBtn.addEventListener('click', ()=>{
  const edificio=document.getElementById('edificio').value;
  const piso=document.getElementById('piso').value;
  const aula=document.getElementById('aula').value;

  infoEd.textContent=edificio;
  infoPiso.textContent=piso;
  infoAula.textContent=aula;

  menu.classList.add('hidden');
  sim.classList.remove('hidden');

  const {camino,salida,comparacion} = rutaMasCercana(aula);
  dibujarPlano(camino);

  resultBox.classList.remove('hidden'); // <-- aseguramos que siempre se vea

  if(camino.length){
    rutaText.textContent=`Ruta óptima: ${camino.join(' → ')}`;
    tramosText.textContent=`Número de tramos: ${camino.length-1}`;
    
    // Explicación textual visible
    const otra = comparacion.find(r=>r.dest!==salida);
    let exp = `La salida ${salida} fue elegida porque `;
    exp += `requiere solo ${camino.length-1} pasos desde el aula ${aula}. `;
    if(otra){
      exp += `En comparación, la salida ${otra.dest} necesitaba ${otra.camino.length-1} pasos, `;
      exp += `por lo que el algoritmo BFS seleccionó la opción más corta.`;
    } else {
      exp += `no hay otra salida disponible para comparar.`;
    }
    explicacionText.textContent = exp;
  } else {
    rutaText.textContent='No se encontró ruta hacia ninguna salida.';
    tramosText.textContent='';
    explicacionText.textContent='Verifica la conexión entre los nodos en el grafo.';
  }
});

// Botón para volver al menú
backBtn.addEventListener('click', ()=>{
  sim.classList.add('hidden');
  menu.classList.remove('hidden');
  resultBox.classList.add('hidden');
});

// Dibujar el plano inicial
window.addEventListener('load', ()=>dibujarPlano());
