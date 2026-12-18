/* Descripciones ejecutivas de Data Subachoque.
 * La definición original, la fórmula y la procedencia siguen en la ficha Excel.
 * Los límites no se deducen de los mínimos/máximos observados en una gráfica.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.TIDataDescriptions=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const nice=s=>String(s??'').trim().replace(/\s+/g,' ');
 const norm=s=>nice(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 // Temas de las 18 políticas FURAG presentes en los libros de la Alcaldía.
 const POL={
  POL01:'la idoneidad y la gestión del talento humano de la Alcaldía',
  POL02:'las prácticas de integridad, ética y prevención de corrupción',
  POL03:'la planificación de la gestión municipal y sus prioridades',
  POL04:'la planeación y el uso responsable del presupuesto público',
  POL05:'la planeación, publicidad y transparencia de las compras públicas',
  POL06:'la organización y la simplificación de los procesos institucionales',
  POL07:'los servicios digitales y la tecnología para la gestión pública',
  POL08:'los controles y la prevención de riesgos de seguridad digital',
  POL09:'la prevención de litigios y la defensa jurídica del municipio',
  POL11:'la calidad y facilidad de la atención a la ciudadanía',
  POL12:'la simplificación de los trámites para la ciudadanía',
  POL13:'los espacios y mecanismos de participación ciudadana',
  POL14:'el seguimiento y el uso de resultados de la gestión',
  POL15:'el acceso a información y las medidas contra la corrupción',
  POL16:'la organización y conservación de los archivos municipales',
  POL17:'la calidad de los registros y las estadísticas municipales',
  POL18:'la transferencia de conocimiento y la innovación institucional',
  POL19:'los controles internos, la gestión del riesgo y su supervisión'
 };
 function summary(r,name){
  const def=nice(r.meta?.definition);
  if(!def)return 'la ficha no consigna una definición detallada';
  let s=def.split(/(?<=[.!?])\s+/)[0].replace(/[.!?]+$/,'').trim();
  s=s.replace(/^Mide\s+/i,'mide ')
   .replace(/^Cantidad de\s+/i,'registra la cantidad de ')
   .replace(/^Número total de\s+/i,'registra el total de ')
   .replace(/^Número de\s+/i,'registra el número de ')
   .replace(/^Porcentaje de\s+/i,'registra el porcentaje de ')
   .replace(/^Valor total de\s+/i,'registra el valor total de ')
   .replace(/^Variación neta de\s+/i,'calcula la variación neta de ')
   .replace(/^Diferencia entre\s+/i,'calcula la diferencia entre ');
  const max=Math.max(48,118-Math.max(0,name.length-78));
  if(s.length>max){
   const comma=s.lastIndexOf(',',max),space=s.lastIndexOf(' ',max);
   s=s.slice(0,comma>58?comma:space>38?space:max)
    .replace(/(?:\s+)(?:del|de|la|el|los|las|para|con|y|en|que|por)$/i,'')
    .replace(/[.,;:\s]+$/,'')+'…';
  }
  return s.charAt(0).toLowerCase()+s.slice(1);
 }
 function guidance(r){
  const title=norm(r.name),unit=norm(r.meta?.unit),definition=norm(r.meta?.definition);
  if(/variacion|cambio neto|crecimiento|disminucion|aumento neto/.test(title))
   return 'Negativo: disminución; positivo: aumento frente al corte comparado.';
  if(/(?:porcentaje|%)/.test(unit)&&/(?:peso|cop|numero|personas|valor absoluto|tasa)/.test(unit))
   return 'Combina unidades distintas: cada serie tiene su propia escala.';
  const pct=/^porcentaje(?:\s*\(%\)|\s*%|\s*\.)?$/.test(unit)||unit==='%'||unit==='porcentaje %';
  if(pct){
   const rows=(r.series||[]).flatMap(s=>s.points||[]).map(p=>Number(p[1])).filter(Number.isFinite);
   // Algunas fichas incluyen porcentaje Y conteo de personas, aunque la
   // unidad general diga solo «Porcentaje (%)».
   if((r.series||[]).length>1&&rows.some(n=>n>100))
    return 'Incluye proporciones y cantidades: consulta la unidad de cada serie.';
   if(/ejecucion|cumplimiento|avance presupuestal/.test(title))
    return '0 %: sin avance registrado; 100 %: cumplimiento de lo programado.';
   if(/^(porcentaje|proporcion|participacion|concentracion)\b/.test(title)&&
      /\btotal\b|\bafiliados\b|\bpoblacion\b|\bmatriculados\b|\bregistrados\b/.test(title+' '+definition))
    return 'De 0 % a 100 %: ninguno frente a la totalidad de la base.';
   return 'En porcentaje: una proporción mayor no siempre significa mejor desempeño.';
  }
  const rate=unit.match(/(?:tasa\s*)?por\s*(?:cada\s*)?(1[.,]000|100[.,]000|1000|100000)\b/);
  if(rate)return 'Por cada '+rate[1].replace(/^100000$/,'100.000').replace(/^1000$/,'1.000')+
   ': 0 = ningún evento; valores mayores = más frecuencia.';
  if(/(?:cumplimiento|cambio favorable)\s*\(1\/0\)/.test(unit))
   return 'Dato binario: 0 = condición no registrada; 1 = registrada.';
  if(/pesos|cop|millones/.test(unit))
   return 'En '+(unit.includes('millon')?'millones de pesos':'pesos')+': un monto mayor no implica por sí solo mejor gestión.';
  if(/numero|personas|familias|atenciones|jornadas|animales|auditorias|hectareas|toneladas|usuarios|servicios|participaciones|registros|habitantes|viviendas|arboles|litros|horas|gestantes|pruebas|consultas|eps|semestres/.test(unit))
   return '0 = ningún registro; valores mayores = más unidades reportadas.';
  if(/escala\s*(?:de\s*)?0\s*a\s*100/.test(definition))
   return 'Escala 0–100: un valor bajo indica menor nivel; uno alto, mayor nivel.';
  return 'Sin rango máximo definido: interpreta el valor con la unidad original.';
 }
 function describe(r){
  const name=nice(r.name).replace(/\.$/,'');
  const policy=/^POL\d{2}$/.test(r.shortCode||'')?r.shortCode:null;
  if(policy&&POL[policy])return 'La '+name+' evalúa '+POL[policy]+
   '. Escala FURAG de 0 a 100: cerca de 0 = poca aplicación; cerca de 100 = mayor implementación.';
  if(r.graphCode==='GRA-IN-002')return 'El '+name+
   ' evalúa cuánto aplica la Alcaldía el MIPG. Escala FURAG de 0 a 100: cerca de 0 = poca aplicación de prácticas de gestión; cerca de 100 = mayor implementación.';
  const brief=summary(r,name);
  return '«'+name+'»: '+brief+(brief.endsWith('…')?' ':'. ')+guidance(r);
 }
 return Object.freeze({describe,source:'Fichas Excel; políticas FURAG 0–100 según Función Pública'});
});
