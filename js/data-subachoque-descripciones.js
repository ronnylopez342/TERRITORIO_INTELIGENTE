/* Lectura ciudadana de las fichas oficiales de Data Subachoque.
 * Dos contextos: resumen corto del carrusel y explicación completa de la ficha.
 * La definición, procedencia y cifras originales permanecen en el Excel.
 * Ningún rango o evaluación se inventa a partir de los datos observados.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.TIDataDescriptions=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const nice=s=>String(s??'').replace(/\s+/g,' ').trim();
 const norm=s=>nice(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const policyFocus={
  POL01:'cómo selecciona, forma, acompaña y evalúa a las personas que trabajan en la Alcaldía',
  POL02:'las medidas para actuar con honestidad, prevenir conflictos de interés y detectar riesgos de corrupción',
  POL03:'cómo fija prioridades, prepara sus planes institucionales y organiza las acciones para cumplirlos',
  POL04:'cómo planea, ejecuta y hace seguimiento al uso del dinero público',
  POL05:'cómo organiza las compras y los contratos, publica los procesos y favorece la participación de oferentes',
  POL06:'cómo organiza sus procedimientos y elimina pasos innecesarios dentro de la administración',
  POL07:'cómo utiliza herramientas digitales para mejorar los trámites, los servicios y el trabajo de la Alcaldía',
  POL08:'cómo identifica riesgos informáticos y protege los sistemas y la información institucional',
  POL09:'cómo previene problemas legales, atiende reclamaciones y defiende los intereses jurídicos del municipio',
  POL11:'cómo orienta y atiende a las personas que necesitan información, trámites o servicios de la Alcaldía',
  POL12:'cómo simplifica los trámites para reducir requisitos, tiempos o desplazamientos innecesarios',
  POL13:'cómo abre espacios para que la ciudadanía participe en decisiones y supervise la gestión pública',
  POL14:'cómo establece indicadores, revisa resultados y utiliza esa información para mejorar sus decisiones',
  POL15:'cómo publica información pública, responde solicitudes y establece medidas de prevención de la corrupción',
  POL16:'cómo crea, organiza, conserva y permite consultar sus documentos y archivos institucionales',
  POL17:'cómo reúne, verifica, organiza y publica datos y estadísticas confiables para las decisiones municipales',
  POL18:'cómo aprovecha lo que aprende su personal, comparte conocimientos y adopta mejoras en sus procesos',
  POL19:'cómo identifica riesgos, establece controles internos y comprueba que se cumplan las responsabilidades de la Alcaldía'
 };
 const expansions={
  MIPG:'Modelo Integrado de Planeación y Gestión',
  FURAG:'Formulario Único de Reporte de Avances de la Gestión',
  MECI:'Modelo Estándar de Control Interno',
  DAFP:'Departamento Administrativo de la Función Pública',
  EOT:'Esquema de Ordenamiento Territorial',
  PDM:'Plan de Desarrollo Municipal',
  POT:'Plan de Ordenamiento Territorial',
  PTAP:'planta de tratamiento de agua potable',
  PTAR:'planta de tratamiento de aguas residuales',
  SISBÉN:'Sistema de Identificación de Potenciales Beneficiarios de Programas Sociales',
  NNA:'niños, niñas y adolescentes',
  EPS:'entidades promotoras de salud',
  AIEPI:'Atención Integrada a las Enfermedades Prevalentes de la Infancia',
  SUIT:'Sistema Único de Información de Trámites',
  IPM:'índice de pobreza multidimensional',
  DANE:'Departamento Administrativo Nacional de Estadística',
  DNP:'Departamento Nacional de Planeación',
  PIB:'producto interno bruto',
  SGP:'Sistema General de Participaciones',
  PGIRS:'Plan de Gestión Integral de Residuos Sólidos'
 };
 function expandTerms(input){
  let s=nice(input);
  const seen=new Set();
  const tokens=Object.keys(expansions).sort((a,b)=>b.length-a.length);
  for(const key of tokens){
   const re=new RegExp('(?<![\\p{L}\\p{N}])'+key+'(?![\\p{L}\\p{N}])','giu');
   s=s.replace(re,(token,offset,whole)=>{
    const long=expansions[key];
    const before=whole.slice(0,offset);
    // Si ya venía desarrollado en la fuente, no introducir redundancias.
    if(seen.has(key)||norm(before).includes(norm(long))){seen.add(key);return token;}
    seen.add(key);
    return long+' ('+token+')';
   });
  }
  // Evitar expresiones duplicadas cuando el Excel ya escribe el concepto
  // completo junto a su abreviatura, p. ej. pobreza multidimensional (IPM).
  return s
   .replace(/pobreza multidimensional \(índice de pobreza multidimensional \(IPM\)\)/gi,'pobreza multidimensional (IPM)')
   .replace(/índice de pobreza multidimensional \(IPM\) proxy/gi,'estimación indirecta del índice de pobreza multidimensional (IPM)');
 }
 function fullSentence(s){
  const txt=nice(s);
  return txt&&/[.!?]$/.test(txt)?txt:txt+'.';
 }
 function initialDescription(r){
  const def=nice(r.meta?.definition);
  if(!def)return 'La ficha original todavía no contiene una definición suficiente de este indicador.';
  return expandTerms(def)
   .replace(/^Mide\b/i,'Este indicador mide')
   .replace(/^Número total de\b/i,'Se cuenta el número total de')
   .replace(/^Número de\b/i,'Se cuenta el número de')
   .replace(/^Cantidad de\b/i,'Se cuenta la cantidad de')
   .replace(/^Porcentaje de\b/i,'Se calcula el porcentaje de');
 }
 function shortDefinition(input){
  const s=nice(input);
  if(s.length<=255)return fullSentence(s);
  // No cortar palabras ni dejar puntos suspensivos. Preferir una oración o
  // cláusula cerrada, manteniendo la definición completa en el detalle.
  const sentences=s.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚ0-9])/);
  if(sentences[0]&&sentences[0].length>=65&&sentences[0].length<=255)return fullSentence(sentences[0]);
  const first=sentences[0]||s;
  const clauses=first.split(/[,;:]\s+/);
  let accum=clauses[0]||first;
  for(let i=1;i<clauses.length;i++){
   if((accum+', '+clauses[i]).length>230)break;
   accum+=', '+clauses[i];
  }
  if(accum.length>245){
   const cut=accum.lastIndexOf(' ',238);
   accum=accum.slice(0,cut>85?cut:238).replace(/\s+(de|la|los|las|para|con|y|en|por|que)$/i,'');
  }
  return fullSentence(accum.replace(/[,;:\s]+$/,''));
 }
 function unitGuidance(r){
  const unit=norm(r.meta?.unit),name=norm(r.name),definition=norm(r.meta?.definition);
  if(/variacion neta|diferencia|crecimiento|aumento neto|disminucion/.test(name) &&
     !/porcentaje|%/.test(unit)){
   return 'Se compara el valor de dos momentos: si la diferencia es positiva, aumentó; si es negativa, disminuyó. El signo no indica por sí solo si el resultado es bueno o malo.';
  }
  if(/(?:porcentaje|%)/.test(unit)&&/(?:pesos|cop|numero|personas|tasa|hectareas|cantidad)/.test(unit)){
   return 'Esta ficha mezcla medidas distintas (como cantidades, dinero o porcentajes). Lee la unidad de cada serie antes de compararlas; no sumes valores de escalas diferentes.';
  }
  const pct=/(^porcentaje(?:\s*\(%\)|\s*%)?$|^%$|^porcentaje\s*%$)/.test(unit);
  if(pct){
   if(/ejecucion|cumplimiento|avance/.test(name)&&/program|proyect|meta|presupuest|plan/.test(name+' '+definition))
    return 'La cifra se expresa como porcentaje de avance frente a lo programado para este indicador. Un 100 % representa el total de esa programación; no prueba por sí mismo la calidad de los resultados.';
   return 'Se expresa en porcentaje del conjunto indicado en la definición: 25 % significa 25 de cada 100 elementos de ese grupo. El significado depende de cuál sea la población o actividad de referencia.';
  }
  const rate=unit.match(/(?:cada|por)\s*(1[.,]000|100[.,]000|1000|100000)\b/)||
   definition.match(/(?:cada|por)\s*(1[.,]000|100[.,]000|1000|100000)\b/);
  if(rate){
   const d=rate[1].replace(/^100000$/,'100.000').replace(/^1000$/,'1.000');
   const base=/nacidos vivos/i.test(nice(r.meta?.definition)+' '+nice(r.meta?.unit))?'nacidos vivos':
    /\bmujeres\b/i.test(nice(r.meta?.definition)+' '+nice(r.meta?.unit))?'mujeres':'habitantes';
   return 'La cifra expresa cuántos eventos se registran por cada '+d+' '+base+
    '. No es el número total de casos; para comparar años debe conservarse el mismo grupo de referencia.';
  }
  if(/\b(?:cumplimiento|cambio favorable)\s*\(1\/0\)/.test(unit)){
   return 'Se registra mediante 0 o 1 según una condición definida en la ficha. No se trata de un porcentaje ni de una escala de calidad.';
  }
  if(/pesos|\bcop\b|millones|monetari|valor absoluto en cop/.test(unit)){
   return 'Se expresa en dinero (pesos colombianos), no en número de personas. Un monto mayor significa más recursos registrados, pero no demuestra por sí solo un mejor resultado.';
  }
  if(/hectareas/.test(unit)){
   return 'La extensión se expresa en hectáreas; si la fuente también aporta un porcentaje, ese porcentaje describe la parte correspondiente del territorio, no una cantidad adicional de hectáreas.';
  }
  if(/toneladas/.test(unit)){
   return 'La cantidad se expresa en toneladas. Para determinar si crecer o disminuir es favorable, hay que revisar qué tipo de material o actividad se está midiendo.';
  }
  if(/n[uú]mero|personas|familias|atenciones|jornadas|animales|auditorias|usuarios|servicios|registros|habitantes|viviendas|litros|horas|gestantes|pruebas|consultas|semestres|reuniones|nacimientos|estudiantes|casos|actuaciones|beneficiarios/i.test(unit)){
   return 'El resultado es una cantidad registrada, no un porcentaje de cobertura. Un valor mayor indica más unidades reportadas, pero no permite concluir por sí solo que la situación haya mejorado.';
  }
  if(/escala\s*(?:de\s*)?0\s*a\s*100/.test(definition)){
   return 'El puntaje va de 0 a 100: un valor mayor indica más avance en el aspecto definido por este indicador. No se debe interpretar como porcentaje si la fuente lo presenta en puntos.';
  }
  return 'La unidad es '+(nice(r.meta?.unit)||'no especificada')+'. Consulta qué se cuenta y el periodo de referencia antes de comparar este valor con otros indicadores.';
 }
 function policyDescription(r,mode){
  const policy=r.shortCode,focus=policyFocus[policy];
  const brief='Evalúa '+focus+'.';
  if(mode==='card')return brief+' El resultado se expresa en puntos, de 0 a 100.';
  if(policy==='POL19'){
   return 'Qué mide: Evalúa si la Alcaldía identifica riesgos en sus actividades, asigna responsables para prevenir errores y comprueba que funcionen los controles internos. Incluye la revisión de riesgos, las medidas de control, el seguimiento y la comunicación de posibles problemas.\n\nCómo se obtiene: La Función Pública utiliza las respuestas del Formulario Único de Reporte de Avances de la Gestión (FURAG) para valorar el Modelo Estándar de Control Interno (MECI), que organiza las prácticas de control de las entidades públicas.\n\nCómo leerlo: El puntaje va de 0 a 100. Un valor más alto indica mayor avance en la implementación de los controles evaluados; no significa que ya no existan riesgos ni irregularidades.';
  }
  return 'Qué mide: '+brief+' Esta evaluación se refiere a prácticas de gestión de la Alcaldía, no a una encuesta de satisfacción de los habitantes.\n\nCómo se obtiene: La Función Pública calcula este índice con la información reportada en el Formulario Único de Reporte de Avances de la Gestión (FURAG). El indicador pertenece al Modelo Integrado de Planeación y Gestión (MIPG), que orienta el trabajo de las entidades públicas.\n\nCómo leerlo: La calificación va de 0 a 100 puntos. Un puntaje mayor muestra más avance en las prácticas evaluadas dentro de esta política; no significa que todos los contratos, trámites o actividades hayan tenido resultados perfectos.';
 }
 function individualDescription(r,mode){
  switch(r.graphCode){
   case 'GRA-IN-002':
    if(mode==='card')return 'Resume qué tanto ha avanzado la Alcaldía en organizar su trabajo, planear, evaluar resultados y mejorar la atención pública. Puntaje de 0 a 100.';
    return 'Qué mide: El Índice de Desempeño Institucional (IDI) muestra qué tanto ha avanzado la Alcaldía en organizar su trabajo, planear sus actividades, usar bien sus recursos, evaluar resultados y mejorar los servicios que ofrece. Se basa en el Modelo Integrado de Planeación y Gestión (MIPG), una guía nacional para el buen funcionamiento de las entidades públicas.\n\nCómo se obtiene: La Función Pública calcula este índice con los reportes de la Alcaldía mediante el Formulario Único de Reporte de Avances de la Gestión (FURAG), un cuestionario sobre sus prácticas de gestión y control.\n\nCómo leerlo: La calificación va de 0 a 100 puntos. Entre más alto sea el puntaje, mayor es el avance en las prácticas evaluadas. No es un porcentaje de obras ejecutadas ni de ciudadanos satisfechos.';
   case 'GRA-IN-022':
    if(mode==='card')return 'Cuenta los estudiantes matriculados en sedes educativas donde hay conexión a internet activa. No mide el uso personal de internet.';
    return 'Qué mide: Cuenta los estudiantes que asisten a establecimientos educativos de Subachoque con conexión a internet activa. El dato se obtiene sumando la matrícula de las sedes cuya conexión funciona.\n\nCómo leerlo: Se expresa en número de estudiantes, no en porcentaje. No indica cuántos tienen internet en casa ni cuánto utilizan la conexión de la escuela.';
   case 'GRA-IN-023':
    if(mode==='card')return 'Cuenta los sistemas informáticos que la Alcaldía tiene funcionando para atender sus procesos y organizar información.';
    return 'Qué mide: Cuenta los sistemas de información que la Alcaldía mantiene funcionando al cierre del año. Son herramientas informáticas que ayudan, por ejemplo, con la gestión financiera, los trámites y los documentos institucionales.\n\nCómo leerlo: La cifra representa el número de sistemas activos, no su calidad, seguridad ni la cantidad de ciudadanos que los utilizan.';
   default:return null;
  }
 }
 function describe(r,mode='full'){
  const form=mode==='card'?'card':'full';
  const policy=/^POL\d{2}$/.test(r.shortCode||'')?r.shortCode:null;
  const specialized=individualDescription(r,form);
  if(specialized)return specialized;
  if(policy&&policyFocus[policy])return policyDescription(r,form);
  const definition=initialDescription(r);
  if(form==='card')return shortDefinition(definition);
  return 'Qué mide: '+fullSentence(definition)+'\n\nCómo leerlo: '+unitGuidance(r);
 }
 return Object.freeze({describe,source:'Fichas Excel municipales; MIPG y medición del desempeño institucional de Función Pública'});
});
