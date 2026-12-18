'use strict';
/* Auditoría de descripción ejecutiva: no sustituye la fuente de cada ficha Excel. */
const assert=require('node:assert/strict');
const {describe}=require('../js/data-subachoque-descripciones.js');
const data=require('../data/fichas-2026-validadas.json');
const tidy=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').toLowerCase();
assert.equal(data.records.length,341,'universo original de fichas');
assert.equal(data.records.filter(r=>r.available).length,319,'indicadores publicables');
let count=0;
for(const r of data.records){
 const summary=describe(r);
 assert.equal(typeof summary,'string');
 assert(tidy(summary).includes(tidy(r.name.replace(/\.$/,''))),r.graphCode+' debe mencionar su nombre');
 assert(summary.length<=310,r.graphCode+' texto demasiado largo ('+summary.length+')');
 assert(!/undefined|null/.test(summary),r.graphCode+' contiene campo indefinido');
 assert(!/\.\s*\.\.\.|…\./.test(summary),r.graphCode+' tiene puntuación redundante');
 count++;
}
const find=code=>data.records.find(r=>r.graphCode===code);
for(const code of ['GRA-IN-003','GRA-IN-004','GRA-IN-002']){
 const s=describe(find(code));
 assert.match(s,/Escala FURAG de 0 a 100/);
 assert.match(s,/cerca de 0/);
 assert.match(s,/cerca de 100/);
}
assert.match(describe(find('GRA-IN-003')),/compras públicas/);
assert.match(describe(find('GRA-IN-004')),/riesgo y su supervisión/);
assert.match(describe(find('GRA-SO-109')),/Por cada 1\.000/);
assert.match(describe(find('GRA-SO-145')),/De 0 % a 100 %/);
assert.match(describe(find('GRA-SO-101')),/proporciones y cantidades/);
assert.doesNotMatch(describe(find('GRA-EC-010')),/Escala FURAG|escala de 0 a 100/i);
assert.doesNotMatch(describe(find('GRA-AM-010')),/Escala FURAG/i);
const policies=data.records.filter(r=>/^POL\d{2}$/.test(r.shortCode||''));
assert.equal(policies.length,18);
for(const r of policies)assert.match(describe(r),/Escala FURAG de 0 a 100/,'política '+r.shortCode);
console.log('DESCRIPCIONES_PASS:',count,'fichas (319 publicables), 18 políticas FURAG y escalas por unidad.');
