
// PASO 1 · orientacion a objetos en JS

// clase tarea representa una única tarea con su propio estado y comportamiento.
class Tarea {
    // El constructor recibe la descripción y una fecha límite opcional (default param, ver PASO 2)
    constructor(descripcion, fechaLimite = null) {
        this.id = crypto.randomUUID();          // id único generado por el navegador
        this.descripcion = descripcion;         // texto de la tarea
        this.estado = ESTADOS.PENDIENTE;              // estado inicial: 'pendiente' | 'completada'
        this.fechaCreacion = new Date();        // se guarda el momento de creación
        this.fechaLimite = fechaLimite;         // fecha opcional para el contador regresivo
    }
    //metodo que alterna el estado de la tarea
    alternarEstado() {
        this.estado = this.estado === ESTADOS.PENDIENTE ? ESTADOS.COMPLETADA : ESTADOS.PENDIENTE;
        return this.estado;
    }

    // indica si la tarea se encuentra vencida (tiene fecha límite y ya pasó)
    estaVencida() {
        if (!this.fechaLimite) return false;
        return new Date() > new Date(this.fechaLimite) && this.estado !== ESTADOS.COMPLETADA;
    }

    // Permite modificar la descripción de la tarea (funcionalidad de edición)
    editarDescripcion(nuevaDescripcion) {
        this.descripcion = nuevaDescripcion;
    }
}

// Clase GestorTareas: administra la colección de tareas (alta, baja, consultas).
// Aplica el principio de responsabilidad única tarea no sabe nada de listas ni de UI.
class GestorTareas {
    constructor() {
        this.tareas = []; // arreglo de instancias de Tarea
    }

    agregarTarea(descripcion, fechaLimite) {
        const nuevaTarea = new Tarea(descripcion, fechaLimite);
        this.tareas.push(nuevaTarea);
        return nuevaTarea;
    }

    eliminarTarea(id) {
        // filter crea un nuevo arreglo sin mutar el original
        this.tareas = this.tareas.filter(tarea => tarea.id !== id);
    }

    cambiarEstadoTarea(id) {
        const tarea = this.tareas.find(t => t.id === id);
        if (tarea) tarea.alternarEstado();
        return tarea;
    }

    // Busca la tarea por id y le pide que actualice su propia descripción
    editarTarea(id, nuevaDescripcion) {
        const tarea = this.tareas.find(t => t.id === id);
        if (tarea) tarea.editarDescripcion(nuevaDescripcion);
        return tarea;
    }

    obtenerTareas({ filtro = 'todas', busqueda = '' } = {}) {
        // Destructuring en los parámetros con valores por defecto
        return this.tareas
            .filter(t => filtro === 'todas' ? true : t.estado === filtro)
            .filter(t => t.descripcion.toLowerCase().includes(busqueda.toLowerCase()));
    }

    contarPendientes() {
        return this.tareas.filter(t => t.estado === ESTADOS.PENDIENTE).length;
    }

    // Reemplaza toda la colección ( al cargar desde localStorage o la API)
    cargarTareas(listaPlanas) {
        this.tareas = listaPlanas.map(obj => {
            const t = new Tarea(obj.descripcion, obj.fechaLimite);
            t.id = obj.id;
            t.estado = obj.estado;
            t.fechaCreacion = obj.fechaCreacion;
            return t;
        });
    }
}

// Instancia única del gestor que utilizará toda la aplicación
const gestor = new GestorTareas();


// paso 2 caracteristicas de javascript es6

// let / const en lugar de var
const ESTADOS = { PENDIENTE: 'pendiente', COMPLETADA: 'completada' }; // const para valores que no cambian

// Template literals: se usan para armar HTML dinámico de forma legible (ver renderizarTareas).
const formatearFecha = (fecha) => `${new Date(fecha).toLocaleDateString('es-AR')}`; // arrow function + template literal

// ojo: esto es para que si alguien escribe HTML en la tarea (sin querer o a propósito)
// no se ejecute como código, se muestre como texto nomás
function escapeHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

// Destructuring: se extraen propiedades puntuales de un objeto Tarea.
function resumirTarea(tarea) {
    const { descripcion, estado, fechaLimite } = tarea; // destructuring de objeto
    return `${descripcion} (${estado}${fechaLimite ? `, vence ${formatearFecha(fechaLimite)}` : ''})`;
}

// combinar arreglos y aceptar argumentos variables.
function combinarTareas(...listas) {
    return [].concat(...listas.map(l => [...l]));
}


// PASO 3 eventos y manipulacion del DOM

// Referencias a los elementos del DOM que se van a manipular
const listaEl = document.getElementById('lista-tareas');
const formEl = document.getElementById('form-tarea');
const inputDescripcion = document.getElementById('input-descripcion');
const inputFechaLimite = document.getElementById('input-fecha-limite');
const buscadorEl = document.getElementById('buscador');
const filtrosEl = document.querySelectorAll('.chip');
const contadorTotalEl = document.getElementById('contador-total');
const pendientesResumenEl = document.getElementById('pendientes-resumen');
const btnAgregar = document.getElementById('btn-agregar');

let filtroActivo = 'todas'; //qué filtro está seleccionado
let terminoBusqueda = '';   // qué se escribió en el buscador
let tareaEditandoId = null; // qué tarea está actualmente en modo edición

// Renderiza la lista de tareas en el DOM según el gestor + filtros actuales.
// Solo se usan clases semánticas (.tarea, .completada, .bolita, .vencido) para que
// el estilo visual se defina aparte en styles.css.
function renderizarTareas() {
    const tareasVisibles = gestor.obtenerTareas({ filtro: filtroActivo, busqueda: terminoBusqueda });

    if (tareasVisibles.length === 0) {
        listaEl.innerHTML = `<li class="vacio">No hay tareas para mostrar. ¡Agrega la primera!</li>`;
    } else {
        // Se reconstruye el HTML de la lista usando template literals (PASO 2)
        listaEl.innerHTML = tareasVisibles.map(tarea => {
            const enEdicion = tarea.id === tareaEditandoId; // ¿esta tarea se está editando ahora mismo?

            return `
      <li class="tarea ${tarea.estado === ESTADOS.COMPLETADA ? 'completada' : ''}" data-id="${tarea.id}">
        <span class="bolita" data-accion="toggle"></span>
        ${enEdicion
                ? `<input type="text" class="input-edicion" value="${escapeHTML(tarea.descripcion)}" maxlength="200">`
                : `<div class="texto-tarea">${escapeHTML(tarea.descripcion)}</div>`
            }
        <div class="meta-tarea">
          <span>${formatearFecha(tarea.fechaCreacion)}</span>
          ${tarea.fechaLimite ? `<span class="${tarea.estaVencida() ? 'vencido' : ''}" data-cuenta-regresiva="${tarea.id}">calculando...</span>` : ''}
        </div>
        <div class="acciones-tarea">
          ${enEdicion
                ? `<button data-accion="guardar-edicion">Guardar</button><button data-accion="cancelar-edicion">Cancelar</button>`
                : `<button data-accion="editar">Editar</button><button data-accion="eliminar">Eliminar</button>`
            }
        </div>
      </li>
    `;
        }).join('');
    }

    contadorTotalEl.textContent = `${gestor.tareas.length} tarea${gestor.tareas.length === 1 ? '' : 's'} en total`;
    pendientesResumenEl.textContent = `${gestor.contarPendientes()} pendientes`;
}

// Evento "submit": se dispara al enviar el formulario (botón Agregar o tecla Enter)
formEl.addEventListener('submit', (evento) => {
    evento.preventDefault(); // evita que la página se recargue
    const descripcion = inputDescripcion.value.trim();
    if (!descripcion) return;

    agregarTareaConRetardo(descripcion, inputFechaLimite.value || null); // ver PASO 4 (asincronía)
    formEl.reset();
});

// Evento "click" delegado: en vez de poner un listener por cada tarea, se escucha en el contenedor.
listaEl.addEventListener('click', (evento) => {
    const li = evento.target.closest('.tarea');
    if (!li) return;
    const id = li.dataset.id;
    const accion = evento.target.dataset.accion;

    if (accion === 'toggle') {
        gestor.cambiarEstadoTarea(id);
        renderizarTareas();
    }
    if (accion === 'eliminar') {
        // agarro la tarea antes de borrarla para poder mostrar el resumen en el toast
        const tareaAEliminar = gestor.tareas.find(t => t.id === id);
        const resumen = tareaAEliminar ? resumirTarea(tareaAEliminar) : '';
        gestor.eliminarTarea(id);
        mostrarToast(`Tarea eliminada: ${resumen}`);
        renderizarTareas();
    }
    if (accion === 'editar') {
        tareaEditandoId = id;
        renderizarTareas();
        // Enfoca el input recién creado para que se pueda escribir de inmediato
        const inputEdicion = listaEl.querySelector(`[data-id="${id}"] .input-edicion`);
        if (inputEdicion) inputEdicion.focus();
    }
    if (accion === 'cancelar-edicion') {
        tareaEditandoId = null;
        renderizarTareas();
    }
    if (accion === 'guardar-edicion') {
        const inputEdicion = li.querySelector('.input-edicion');
        const nuevaDescripcion = inputEdicion.value.trim();
        if (nuevaDescripcion) {
            gestor.editarTarea(id, nuevaDescripcion);
            mostrarToast('Tarea actualizada ✏️');
        }
        tareaEditandoId = null;
        renderizarTareas();
    }
});

// Evento "keydown" delegado: permite guardar la edición presionando Enter
listaEl.addEventListener('keydown', (evento) => {
    if (evento.target.classList.contains('input-edicion') && evento.key === 'Enter') {
        evento.preventDefault();
        const li = evento.target.closest('.tarea');
        const id = li.dataset.id;
        const nuevaDescripcion = evento.target.value.trim();
        if (nuevaDescripcion) {
            gestor.editarTarea(id, nuevaDescripcion);
            mostrarToast('Tarea actualizada ✏️');
        }
        tareaEditandoId = null;
        renderizarTareas();
    }
});

// Evento "mouseover": marca la tarea sobre la que pasa el mouse (con una clase que vos estilizás)
listaEl.addEventListener('mouseover', (evento) => {
    const li = evento.target.closest('.tarea');
    if (li) li.classList.add('resaltada');
});
listaEl.addEventListener('mouseout', (evento) => {
    const li = evento.target.closest('.tarea');
    if (li) li.classList.remove('resaltada');
});

// Evento "keyup": filtra la lista en vivo a medida que el usuario escribe en el buscador
buscadorEl.addEventListener('keyup', (evento) => {
    terminoBusqueda = evento.target.value;
    renderizarTareas();
});

// Eventos "click" en los chips de filtro (pendientes / completadas / todas)
filtrosEl.forEach(chip => {
    chip.addEventListener('click', () => {
        filtrosEl.forEach(c => c.classList.remove('activo'));
        chip.classList.add('activo');
        filtroActivo = chip.dataset.filtro;
        renderizarTareas();
    });
});


// PASO 4 javascript asincrono

// Simula un pequeño retardo de red al agregar una tarea (por ejemplo, como si se guardara en un servidor)
function agregarTareaConRetardo(descripcion, fechaLimite) {
    btnAgregar.disabled = true;
    btnAgregar.textContent = 'Guardando...';

    setTimeout(() => { // setTimeout: ejecuta el callback una sola vez tras el retardo indicado
        gestor.agregarTarea(descripcion, fechaLimite);
        renderizarTareas();
        btnAgregar.disabled = false;
        btnAgregar.textContent = 'Agregar';
        mostrarNotificacionDemorada(descripcion); // dispara la notificación del punto siguiente
    }, 600);
}

// Muestra una notificación (toast) 2 segundos después de agregar la tarea
function mostrarNotificacionDemorada(descripcion) {
    setTimeout(() => {
        mostrarToast(`Recordatorio: no olvides "${descripcion}"`);
    }, 2000);
}

// Reloj en vivo + contadores regresivos: setInterval ejecuta el callback repetidamente cada segundo
setInterval(() => {
    // Reloj de la cabecera
    document.getElementById('reloj').textContent = new Date().toLocaleTimeString('es-AR', { hour12: false });
    // Contador regresivo para cada tarea que tenga fecha límite
    document.querySelectorAll('[data-cuenta-regresiva]').forEach(span => {
        const tarea = gestor.tareas.find(t => t.id === span.dataset.cuentaRegresiva);
        if (!tarea || !tarea.fechaLimite) return;

        const msRestantes = new Date(tarea.fechaLimite) - new Date();
        if (msRestantes <= 0) {
            span.textContent = 'Vencida';
            span.classList.add('vencido');
        } else {
            const dias = Math.floor(msRestantes / (1000 * 60 * 60 * 24));
            span.textContent = dias > 0 ? `Vence en ${dias} día(s)` : 'Vence hoy';
        }
    });
}, 1000);

// Función utilitaria para mostrar un toast temporal (se auto-elimina con setTimeout)
function mostrarToast(mensaje) {
    const contenedor = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = mensaje;
    contenedor.appendChild(toast);
    setTimeout(() => toast.remove(), 3500); // se elimina automáticamente después de 3.5s
}


// PASO 5 consumo de apis

const CLAVE_LOCALSTORAGE = 'taskflow_tareas';

// Traduce un texto de inglés a español usando la API gratuita MyMemory
async function traducirTexto(texto) {
    try {
        const respuesta = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(texto)}&langpair=en|es`);
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

        const datos = await respuesta.json();
        return datos?.responseData?.translatedText || texto;
    } catch (error) {
        console.error('Fallo al traducir texto:', error);
        return texto;
    }
}

async function importarTareasDesdeAPI() {
    const boton = document.getElementById('btn-importar');
    boton.disabled = true;
    boton.textContent = 'Importando...';

    try {
        const peticiones = Array.from({ length: 5 }, () => fetch('https://dummyjson.com/todos/random'));
        const respuestas = await Promise.all(peticiones); // se lanzan las 5 peticiones a la vez

        respuestas.forEach(respuesta => {
            if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
        });

        const datos = await Promise.all(respuestas.map(r => r.json()));
        const actividadesTraducidas = await Promise.all(
            datos.map(({ todo }) => traducirTexto(todo))
        );

        // creo las tareas nuevas y las junto con las que ya tenía usando combinarTareas
        const tareasNuevas = actividadesTraducidas.map(descripcion => new Tarea(descripcion));
        gestor.tareas = combinarTareas(gestor.tareas, tareasNuevas);
        renderizarTareas();
        guardarEnLocalStorage();
        mostrarToast('Actividades importadas desde la API ✅');
    } catch (error) {
        // Manejo de errores en peticiones asíncronas con try/catch
        console.error('Fallo al importar actividades:', error);
        mostrarToast('No se pudieron importar las actividades (revisa tu conexión)');
    } finally {
        boton.disabled = false;
        boton.textContent = '↓ Importar actividades de ejemplo (API)';
    }
}

// Guarda el estado actual de las tareas en localStorage (persistencia en el navegador)
function guardarEnLocalStorage() {
    try {
        localStorage.setItem(CLAVE_LOCALSTORAGE, JSON.stringify(gestor.tareas));
        document.getElementById('ultima-sync').textContent = `guardado ${new Date().toLocaleTimeString('es-AR', { hour12: false })}`;
        mostrarToast('Tareas guardadas localmente 💾');
    } catch (error) {
        console.error('Fallo al guardar en localStorage:', error);
        mostrarToast('No se pudo guardar (localStorage no disponible)');
    }
}

// Recupera las tareas guardadas en localStorage al iniciar la aplicación
function cargarDesdeLocalStorage() {
    try {
        const datosGuardados = localStorage.getItem(CLAVE_LOCALSTORAGE);
        if (datosGuardados) {
            gestor.cargarTareas(JSON.parse(datosGuardados));
            document.getElementById('ultima-sync').textContent = 'cargado desde localStorage';
        }
    } catch (error) {
        console.error('Fallo al leer localStorage:', error);
    }
}

document.getElementById('btn-importar').addEventListener('click', importarTareasDesdeAPI);
document.getElementById('btn-guardar').addEventListener('click', guardarEnLocalStorage);


// PASO 5 (cont.)  guardar y recuperar tareas desde una API real

// Envía la lista actual de tareas a una API mediante POST (simulando un backend real)
async function guardarTareasEnAPI() {
    const boton = document.getElementById('btn-sincronizar');
    boton.disabled = true;
    boton.textContent = 'Sincronizando...';

    try {
        const respuesta = await fetch('https://jsonplaceholder.typicode.com/posts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(gestor.tareas)
        });
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

        const datos = await respuesta.json();
        console.log('Respuesta simulada del servidor (POST):', datos);
        mostrarToast('Tareas sincronizadas con la API ✅');
    } catch (error) {
        console.error('Fallo al guardar tareas en la API:', error);
        mostrarToast('No se pudo sincronizar con la API');
    } finally {
        boton.disabled = false;
        boton.textContent = '🔄 Sincronizar con API';
    }
}

// Recupera datos de tareas desde la API mediante GET
async function recuperarTareasDesdeAPI() {
    try {
        const respuesta = await fetch('https://dummyjson.com/todos/1');
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

        const datos = await respuesta.json();
        console.log('Datos recuperados de la API (GET):', datos);
        mostrarToast('Datos recuperados desde la API 🔄');
    } catch (error) {
        console.error('Fallo al recuperar tareas desde la API:', error);
        mostrarToast('No se pudo recuperar desde la API');
    }
}

document.getElementById('btn-sincronizar').addEventListener('click', guardarTareasEnAPI);


//  PASO 6  frase del dia consumo de API externa

const CLAVE_FRASE_DIA = 'taskflow_frase_dia';

async function obtenerFraseDelDia() {
    const fraseEl = document.getElementById('frase-dia');
    const hoy = new Date().toLocaleDateString('es-CL'); // ej: "21-07-2026"

    // Revisa si ya guardamos una frase para el día de hoy
    const guardado = localStorage.getItem(CLAVE_FRASE_DIA);
    if (guardado) {
        const { fecha, frase } = JSON.parse(guardado);
        if (fecha === hoy) {
            fraseEl.textContent = `"${frase}"`;
            return; // ya teníamos la frase de hoy, no hace falta pedir otra
        }
    }

    // Si no hay frase guardada para hoy, se pide una nueva a la API (endpoint en español)
    try {
        const respuesta = await fetch('https://www.positive-api.online/phrase/esp');
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

        const datos = await respuesta.json();
        fraseEl.textContent = `"${datos.text}"`;

        // Se guarda junto a la fecha de hoy para reutilizarla el resto del día
        localStorage.setItem(CLAVE_FRASE_DIA, JSON.stringify({
            fecha: hoy,
            frase: datos.text
        }));
    } catch (error) {
        console.error('Fallo al obtener la frase del día:', error);
        fraseEl.textContent = '"Cada día es una nueva oportunidad para empezar de nuevo."';
    }
}


// INICIALIZACIÓN Se cargan tareas previas (si existen) y se hace el primer render.

cargarDesdeLocalStorage();
renderizarTareas();
obtenerFraseDelDia();
recuperarTareasDesdeAPI();