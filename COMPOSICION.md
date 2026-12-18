# Catálogo de composición de alimentos — formato de importación

La versión 3 permite descargar una plantilla con los nombres y unidades exactos que usa el planificador, completarla con datos contrastados e importarla en la hoja Menú. El catálogo permanece en memoria durante la sesión. No incluye datos reales precargados ni envía datos de pacientes a proveedores externos.

Formato: objeto JSON con `version: 1` y `alimentos`, un array de registros. Por registro:
- `nombre`: coincidencia exacta con el nombre de la plantilla.
- `unidad`: `g` o `ml`, según la plantilla; valores por 100 g o por 100 ml, respectivamente. No convertir 100 g a 100 ml sin densidad comprobada.
- `fuente`, `codigo`, `estado`: obligatorios. Indicar fuente bibliográfica/URL, identificador del alimento y estado de preparación/composición exacto.
- `kcal`: kcal; `hc`, `p`, `g`, `fibra`: gramos; `sodio`, `potasio`, `fosforo`, `calcio`, `hierro`: miligramos. Todos por 100 unidades indicadas. Usar `null` si se desconoce un valor (no usar 0 para un valor ausente). No introducir valores de alimentos aproximados como si fueran exactos.

Para mezclas de verduras, debe definirse una composición y proporciones reproducibles antes de asignarles un dato. La plantilla no resuelve esa correspondencia automáticamente. El software valida la estructura, no la veracidad clínica de la fuente.

Fuentes candidatas:
- BEDCA: https://www.bedca.net/bdpub/ — comprobar condiciones de reutilización antes de distribuir sus datos.
- Anses. 2025. Ciqual French food composition table 2025. https://doi.org/10.5281/zenodo.17550133 — publicada bajo licencia abierta; comprobar atribución y correspondencia con los alimentos de España. No descargada ni incluida en esta entrega.

No se debe afirmar que un menú cumple límites de sodio/potasio/fósforo o alergias con una cobertura incompleta. Las cifras de composición no sustituyen la valoración profesional.
