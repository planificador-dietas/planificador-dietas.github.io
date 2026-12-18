# Versión 4: revisión de la v3 y fusión de las dos versiones

Base: la v3 de ChatGPT, revisada línea a línea y probada en un navegador real, porque la v3 solo tenía pruebas con un DOM simulado. Se mantienen el diseño y las fórmulas de clase: Harris-Benedict, Durnin-Womersley con Siri, peso ideal y ajustado, tabla RDA e intercambios.

## Lo que se conserva de la v3 (estaba bien)
- Restricciones obligatorias de la patología principal y de las secundarias. No se pueden desmarcar, se recalculan al cambiar de patología y no se mezclan con las manuales.
- Validaciones nuevas: proteína y grasa > 0, peso de cálculo, factor de agresión de 0,5 a 3 y minutos de ejercicio.
- Tomate cuantificado (75 g) y contado en los totales. Las cantidades que se muestran son las mismas que se suman.
- La comprobación del menú incluye la toma extra de los días de ejercicio.
- Recetas distintas si cambian las cantidades (`recipeKey`).
- Guardado con bloqueo y control de conflictos con transacción de Firestore. Límite de tamaño de la ficha.
- Sesión que se cierra al cerrar la pestaña. Limpieza de datos al cambiar de cuenta.
- Base64 por bloques, para copias grandes. Importación más estricta: ids inválidos rechazados y `__proto__` bloqueado.
- Reglas de Firestore ampliadas a los campos nuevos.
- Service worker limitado a los archivos de la app.
- Catálogo de composición opcional (BEDCA/Ciqual). Los datos que faltan no cuentan como cero.

## Errores de la v3 corregidos
1. **El PDF quedaba bloqueado para casi todos los pacientes.** Cualquier patología distinta de «sano», cualquier alergia, cualquier restricción o un embarazo bloqueaban el PDF, la copia y el guardado del plan, sin forma de desbloquearlos. Con eso la parte de dietoterapia no servía para nada.
   **Ahora:** solo bloquean los fallos objetivos: desviación > 12 %, un ingrediente incompatible o un catálogo incompleto. Lo clínico sale en una lista «Revisión antes de entregar», con una casilla «He revisado este menú…». También hace falta el nombre de la dietista. La casilla se desmarca sola si cambia el menú. El PDF pone «Plan revisado por X el día Y».
2. **El editor no respetaba los intercambios.** Al cambiar un alimento por otro se mantenían los gramos. Ejemplo: 50 g de melocotón (0,5 intercambios) pasaban a 50 g de plátano, que es 1 intercambio, el doble de hidratos.
   **Ahora** se mantiene el número de intercambios (25 g de plátano), como en clase, y después se pueden ajustar los gramos. Si el alimento actual ya no está permitido, sigue apareciendo en la lista para que el cambio no sea invisible.
3. **Se habían quitado las recetas reales.** Las 40 recetas pasaban a pasos genéricos («Prepara el alimento proteico con la técnica indicada en el nombre del plato»).
   **Ahora** se usa la receta real cuando es coherente: no nombra alimentos que no estén en el plato y sus condimentos no chocan con alergias, «no me gusta» ni dieta hiposódica. Los condimentos salen en la lista («Para dar sabor (opcional): ajo, perejil»). Si no es coherente, se usan los pasos genéricos. En la prueba, 32 de 35 platos tienen receta real.
4. **Desaparecía el consejo de cocinar sin sal.** También se decía al paciente «No añadas ingredientes ni condimentos no incluidos», lo que va en contra de la pauta hiposódica, porque las hierbas y especias sustituyen a la sal. Ahora se recomienda cocinar sin sal y dar sabor con hierbas, especias, ajo o limón si no hay alergia ni intolerancia.
5. **Se había quitado contenido de clase.** Vuelven el ácido fólico en el embarazo y la pauta de realimentación (10–20 kcal/kg, con control de potasio, fósforo, magnesio y tiamina), ahora indicando que es bajo supervisión.
6. **Autoguardados perdidos.** Si había un guardado en curso, el siguiente se descartaba sin avisar. Ahora queda en cola y se guarda al terminar.
7. Títulos en minúscula («merluza al vapor»): corregidos.
8. Unidades poco prácticas («≈ 1,7 ud.»): ahora salen en medias unidades con nombre («≈ 2,5 huevos»).
9. El panel de composición pasa a un apartado plegable «avanzado», para no cargar la hoja del menú.

## Riesgos que siguen (no resueltos)
- Las ediciones del menú se guardan por posición (día, comida, plato, ingrediente). Si cambian los datos del paciente y el menú se recalcula, una edición puede quedar sobre otra cantidad. Aparece en la comprobación, pero sería mejor guardar las ediciones por plato.
- Los planes guardan el menú con ingredientes dentro de la ficha (unos 7–8 KB por plan). El límite de 1 MiB de Firestore da para más de 100 planes por paciente; a largo plazo conviene pasarlos a una subcolección.
- La detección de recetas incoherentes usa una lista de palabras. Es prudente, pero no sustituye revisar el recetario a mano.
- Pendiente: Firebase real con el emulador, móviles, CSP/SRI, documentos del RGPD, cuatro semanas distintas, base de composición con licencia comprobada y validación clínica profesional.
