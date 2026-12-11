# Mejora visual de Así cumplimos — 11 de diciembre de 2026

**Revisión posterior de datos:** la [integración de 2026 3T](INTEGRACION_ASI32_2026_3T_20261211.md) añade el Excel independiente al consolidado y documenta los cambios autorizados de valores y procedencia. El inventario de esta mejora visual se conserva como referencia de componentes.

Se enriqueció la presentación existente con iconos vectoriales coherentes, seis acentos de color para los indicadores principales, tarjetas y tablas con mayor jerarquía, controles que aprovechan su ancho y nueve pestañas distribuidas sobre todo el espacio disponible. La navegación conserva orden y dimensiones al cambiar de vista. En móvil y tableta se distribuye en filas completas sin eliminar pestañas.

Los valores de las barras del comparativo por dependencia se sitúan junto a sus barras. Sus alturas, escalas, series, colores semánticos y resultados se conservan. Se mantienen también todas las aclaraciones, fuentes, evidencias, descargas, enlaces y estados sin información. No se incorporaron cifras ni fotografías del boceto del Word.

## Inventario y conservación

El inventario previo corresponde al commit `bbf07617cb76cd420de5523264ff2625af634580` y está registrado en `ASI32_INVENTARIO_VISUAL_20261211.json`. Cubre nueve pestañas y ocho fichas de dependencias. Para cada vista se conservan huellas del texto completo —incluidos los desplegables—, encabezados, filas y cabeceras de tablas, controles con sus destinos y atributos funcionales, número de desplegables y valores originales de los estilos de gráficos.

La comparación posterior coincidió en las **17 vistas**. Esta prueba se añade a la validación automática y no debe regenerarse desde una interfaz modificada para hacer desaparecer un fallo: cualquier cambio futuro de contenido requiere cotejar nuevamente la fuente y registrar una nueva referencia autorizada.

## Verificación

- `node scripts/test_asi_cumplimos32.cjs`: datos cuatrienales e integridad de fuentes.
- `node scripts/verify_critical_assets.cjs`: archivos críticos conservados.
- `node scripts/smoke_asi_cumplimos32.cjs`: filtros, tablas, enlaces documentales, descargas, detalles, estados sin reporte y móvil.
- `node scripts/smoke_asi32_visual_preservation.cjs`: inventario de las 17 vistas y geometría de las nueve pestañas en 1920, 1440, 1280, 1024, 768, 390 y 320 píxeles.

Los cambios se limitan a la hoja visual adicional, los iconos y su integración en la sección. Ningún conjunto de datos Excel ni cálculo de avance fue modificado.
