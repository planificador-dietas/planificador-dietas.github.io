# Planificador de dietas

**Usar la aplicación:** https://planificador-dietas.github.io/

Cada dietista crea su cuenta (Google o correo) y solo ve sus propios pacientes.

Funciona en cualquier navegador, sin Claude. Se puede usar de dos maneras:

1. **Con cuentas (recomendado):** cada dietista entra con su correo (o Google) y ve solo sus pacientes, que se guardan en Firebase.
2. **Sin cuenta:** si `config.js` está vacío, los pacientes se guardan solo en ese ordenador (localStorage). **En este modo los datos NO están cifrados**: cualquiera que use ese navegador puede verlos. Úsalo solo para pruebas.

## Poner en marcha las cuentas (Firebase, gratis)

1. Entra en https://console.firebase.google.com y crea un proyecto.
2. *Authentication → Sign-in method*: activa **Correo/contraseña** y **Google**.
3. *Firestore Database*: créala en modo producción (región europea, p. ej. `europe-west`).
4. *Firestore → Reglas*: pega el contenido de `firestore.rules` y publica.
5. *Configuración del proyecto → Tus apps → Web*: copia el objeto de configuración y pégalo en `config.js` en lugar de `null`.
6. *Authentication → Settings → Dominios autorizados*: añade el dominio donde vaya la web (p. ej. `tuusuario.github.io`).

## Publicar en GitHub Pages

Sube todos los archivos de esta carpeta a un repositorio y activa *Settings → Pages* (rama `main`, carpeta raíz).

## Seguridad que ya incluye

- Al crear una cuenta con correo se envía un correo de verificación; sin verificar no se entra.
- Las reglas de Firestore solo dejan leer y escribir a la propia dietista y con el correo verificado.
- La sesión se cierra sola tras 30 minutos sin usarla.
- Si no se puede conectar con Firebase, **no** pasa sola a modo local: pregunta antes.
- Las copias de seguridad se descargan cifradas (AES-256 con contraseña). Sin la contraseña no se pueden abrir.
- Al importar se enseña antes un resumen, se puede elegir entre reemplazar o importar solo los nuevos, y se descartan las fichas mal formadas.

## Aviso

Los datos de pacientes son datos de salud (RGPD, art. 9). Antes de usarla con pacientes reales hacen falta la información y el consentimiento del paciente y, si es un servicio para terceros, un contrato de encargado del tratamiento. Los cálculos son orientativos y no sustituyen el criterio profesional.

## Versión 4

Consulta `CAMBIOS_V4.md`, `COMPOSICION.md` y `pruebas/RESULTADOS.txt`. El modo local es solo para fichas ficticias. Para descargar el PDF hay que marcar la revisión y poner el nombre de la dietista, que sale en el PDF. No debe interpretarse la ausencia de alertas como garantía clínica. Antes de pacientes reales, verificar base jurídica y obligaciones RGPD (el consentimiento no es necesariamente la única base aplicable), contratos, seguridad, pruebas y revisión profesional.

Ejecutar pruebas unitarias desde la carpeta raíz: `node pruebas/test.cjs`.
