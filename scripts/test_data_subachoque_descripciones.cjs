'use strict';
// Validación de lectura pública frente a las 341 fichas de origen.
const assert=require('node:assert/strict');
const {describe}=require('../js/data-subachoque-descripciones.js');
const {records}=require('../data/fichas-2026-validadas.json');
assert.equal(records.length,341);
assert.equal(records.filter(r=>r.available).length,319);
const find=code=>records.find(r=>r.graphCode===code);
for(const r of records){
 const card=describe(r,'card'),full=describe(r,'full');
 assert.equal(typeof card,'string',r.graphCode);
 assert.equal(typeof full,'string',r.graphCode);
 assert(card.trim().length>15&&card.length<=310,r.graphCode+' card length '+card.length);
 assert(full.trim().length>=card.trim().length/2,r.graphCode+' unexpectedly empty detail');
 assert(!/undefined|null|…|Escala FURAG de 0 a 100|cerca de 0 =/i.test(card+' '+full),r.graphCode+' generic or invalid language');
 assert(!/\bMIPG\b|\bFURAG\b/i.test(full)||/Modelo Integrado de Planeación y Gestión|Formulario Único de Reporte de Avances de la Gestión/i.test(full),
   r.graphCode+' acronym without explanation');
}
for(const r of records.filter(r=>/^POL\d{2}$/.test(r.shortCode||''))){
 assert.match(describe(r,'full'),/Qué mide:.*Cómo se obtiene:.*Cómo leerlo:/s,r.graphCode);
 assert.match(describe(r,'full'),/0 a 100/);
 assert.doesNotMatch(describe(r,'card'),/FURAG|MIPG/);
}
assert.equal(records.filter(r=>/^POL\d{2}$/.test(r.shortCode||'')).length,18);
const idi=describe(find('GRA-IN-002'));
assert.match(idi,/Modelo Integrado de Planeación y Gestión \(MIPG\)/);
assert.match(idi,/Formulario Único de Reporte de Avances de la Gestión \(FURAG\)/);
assert.match(idi,/No es un porcentaje de obras ejecutadas/);
assert.match(describe(find('GRA-IN-004')),/Modelo Estándar de Control Interno \(MECI\)/);
assert.match(describe(find('GRA-SO-109')),/por cada 1.000 nacidos vivos/);
assert.match(describe(find('GRA-AM-045')),/Esquema de Ordenamiento Territorial/);
assert.match(describe(find('GRA-EC-052')),/pesos colombianos/);
assert.match(describe(find('GRA-IN-023')),/número de sistemas activos/);
assert.doesNotMatch(describe(find('GRA-EC-010')),/Escala FURAG|0 a 100 puntos/);
console.log('DESCRIPCIONES_PASS 341 fichas, 319 publicables, 18 políticas, lectura específica por indicador.');
