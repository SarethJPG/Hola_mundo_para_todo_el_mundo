// ==========================================
// IMPORTACIONES DE FIREBASE
// ==========================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, query, where, onSnapshot, addDoc, deleteDoc, getDocs, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// ==========================================
// CONFIGURACIÓN DE FIREBASE
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyBLbMt6yoDngFAWyOVSz2sEiv_hJvEY37I",
  authDomain: "club-informatica-unam.firebaseapp.com",
  projectId: "club-informatica-unam",
  storageBucket: "club-informatica-unam.firebasestorage.app",
  messagingSenderId: "462956865508",
  appId: "1:462956865508:web:a58680bbbed309d2d849f1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Variables Globales
let nombreProfesorActual = "";
let rolUsuarioActual = ""; // Almacena si es 'alumno' o 'profesor'
let clasesGlobales = []; 

// ==========================================
// REFERENCIAS AL DOM
// ==========================================
const perfilUsuario = document.getElementById('perfilUsuario');
const badgeRol = document.getElementById('badgeRol');
const navDashboard = document.getElementById('navDashboard');
const infoTickets = document.getElementById('infoTickets');
const numTickets = document.getElementById('numTickets');
const navClasesAnteriores = document.getElementById('navClasesAnteriores');
const btnCerrarSesion = document.getElementById('btnCerrarSesion');
const kpiAlumnos = document.getElementById('kpiAlumnos');
const kpiFondos = document.getElementById('kpiFondos');
const kpiEstrellas = document.getElementById('kpiEstrellas');
const textNavCalendario = document.getElementById('textNavCalendario');
const tituloCalendario = document.getElementById('tituloCalendario');
const descCalendario = document.getElementById('descCalendario');
const btnNuevaClase = document.getElementById('btnNuevaClase');
const btnGuardarClase = document.getElementById('btnGuardarClase');
const msgErrorClase = document.getElementById('msgErrorClase');
const navGestionGrabaciones = document.getElementById('navGestionGrabaciones');
const modalLinkGrabacion = document.getElementById('modalLinkGrabacion');
const inputLinkGrabacion = document.getElementById('inputLinkGrabacion');
const linkClaseTitulo = document.getElementById('linkClaseTitulo');
const btnGuardarLink = document.getElementById('btnGuardarLink');
const msgErrorLink = document.getElementById('msgErrorLink');
let claseActualParaLink = null; // Variable para saber a qué clase le pondremos el link
const navTienda = document.getElementById('navTienda');
const navFinanzas = document.getElementById('navFinanzas');

// ==========================================
// SEGURIDAD: PROTEGER RUTA Y CARGAR DATOS
// ==========================================
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "index.html";
    } else {
        try {
            const docRef = doc(db, "usuarios", user.uid);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                configurarInterfaz(docSnap.data());
                iniciarListenerClases();
            } else {
                console.error("No se encontró el perfil.");
            }
        } catch (error) {
            console.error("Error cargando perfil:", error);
        }
    }
});

// ==========================================
// LÓGICA DE INTERFAZ
// ==========================================
function configurarInterfaz(datos) {
    rolUsuarioActual = datos.rol; 

    if (datos.rol === 'alumno') {
        perfilUsuario.innerText = `${datos.nombre.toUpperCase()} \n ${datos.plantel} - ${datos.carrera}`;
        badgeRol.innerText = "Alumno (Público)";
        badgeRol.style.backgroundColor = "#28a745";
        
        infoTickets.classList.remove('hidden');
        numTickets.innerText = datos.tickets_disponibles;

        // ACTIVAMOS LA PESTAÑA DE LA TIENDA
        navTienda.classList.remove('hidden');

        if (datos.plan_ilimitado || datos.acceso_videos) {
            navClasesAnteriores.classList.remove('hidden');
            cargarGrabaciones(); 
        }
        
        // ==========================================
        // NUEVO: ACTIVAMOS LA PESTAÑA DE EVALUACIONES
        // ==========================================
        const navEvaluaciones = document.getElementById('navEvaluaciones');
        if (navEvaluaciones) navEvaluaciones.classList.remove('hidden');
        if (typeof window.cargarEvaluacionesPendientes === 'function') {
            window.cargarEvaluacionesPendientes(); 
        }
        
        cargarMisClases(); 
        window.mostrarVista('vistaCalendario');

    } else if (datos.rol === 'profesor') {
        perfilUsuario.innerText = `${datos.nombre.toUpperCase()}`;
        nombreProfesorActual = datos.nombre; 
        badgeRol.innerText = "Profesor (Comité)";
        badgeRol.style.backgroundColor = "#002B7A";
        
        navDashboard.classList.remove('hidden');
        textNavCalendario.innerText = "📅 Calendario de cursos";
        tituloCalendario.innerText = "Calendario Comunal";
        descCalendario.innerText = "Administra y visualiza las clases programadas por el comité.";
        btnNuevaClase.classList.remove('hidden'); 
        navGestionGrabaciones.classList.remove('hidden');
        
        // ACTIVAMOS LA PESTAÑA DE FINANZAS
        navFinanzas.classList.remove('hidden');

        cargarMetricasEnTiempoReal(); 
        window.mostrarVista('vistaDashboard');
    }
}

// ==========================================
// CÁLCULO DE MÉTRICAS EN TIEMPO REAL
// ==========================================
function cargarMetricasEnTiempoReal() {
    const qAlumnos = query(collection(db, "usuarios"), where("rol", "==", "alumno"));
    onSnapshot(qAlumnos, (snapshot) => {
        let totalAlumnos = snapshot.size;
        let fondosTotales = 0;
        snapshot.forEach((doc) => { fondosTotales += (doc.data().total_gastado || 0); });
        kpiAlumnos.innerText = totalAlumnos;
        kpiFondos.innerText = `$${fondosTotales}`;
    });

    const qCalificaciones = collection(db, "evaluaciones");
    onSnapshot(qCalificaciones, (snapshot) => {
        if (snapshot.empty) {
            kpiEstrellas.innerText = "0 / 5 ⭐";
            return; 
        }
        let sumaEstrellas = 0;
        snapshot.forEach((doc) => { sumaEstrellas += (doc.data().estrellas || 0); });
        let promedio = (sumaEstrellas / snapshot.size).toFixed(1);
        kpiEstrellas.innerText = `${promedio} / 5 ⭐`;
    });
}

// ==========================================
// CONTROL DE VISTAS GLOBAL
// ==========================================
window.mostrarVista = function(idVista) {
    document.querySelectorAll('.vista').forEach(vista => vista.classList.add('hidden'));
    document.getElementById(idVista).classList.remove('hidden');
}

// ==========================================
// CERRAR SESIÓN Y REGRESAR AL ÍNDICE
// ==========================================
btnCerrarSesion.addEventListener('click', async () => {
    try {
        await signOut(auth);
        window.location.href = "index.html"; 
    } catch (error) {
        console.error("Error al salir:", error);
    }
});

// ==========================================
// MOTOR DEL CALENDARIO
// ==========================================
const fechaReal = new Date();
const mesReal = fechaReal.getMonth(); 
const añoReal = fechaReal.getFullYear();
const diaReal = fechaReal.getDate();

let mesSeleccionado = mesReal; 
let añoSeleccionado = añoReal;
const mesesNombres = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const mesAñoDisplay = document.getElementById('mesAñoDisplay');
const calendarioDias = document.getElementById('calendarioDias');
const btnMesAnterior = document.getElementById('btnMesAnterior');
const btnMesSiguiente = document.getElementById('btnMesSiguiente');

function generarCalendario(mes, año) {
    calendarioDias.innerHTML = ''; 
    mesAñoDisplay.innerText = `${mesesNombres[mes]} ${año}`;

    if (año === añoReal && mes === mesReal) {
        btnMesAnterior.disabled = true;
        btnMesAnterior.style.opacity = '0.3';
        btnMesAnterior.style.cursor = 'not-allowed';
    } else {
        btnMesAnterior.disabled = false;
        btnMesAnterior.style.opacity = '1';
        btnMesAnterior.style.cursor = 'pointer';
    }

    let primerDia = new Date(año, mes, 1).getDay();
    let diasEnMes = new Date(año, mes + 1, 0).getDate();

    for (let i = 0; i < primerDia; i++) {
        const celdaVacia = document.createElement('div');
        celdaVacia.classList.add('dia-celda', 'dia-vacio');
        calendarioDias.appendChild(celdaVacia);
    }

    for (let dia = 1; dia <= diasEnMes; dia++) {
        const celdaDia = document.createElement('div');
        celdaDia.classList.add('dia-celda');

        const numeroDia = document.createElement('div');
        numeroDia.classList.add('dia-numero');
        numeroDia.innerText = dia;

        if (año === añoReal && mes === mesReal && dia < diaReal) {
            celdaDia.style.backgroundColor = '#f4f4f4';
            celdaDia.style.opacity = '0.6';
        }

        const contenedorClases = document.createElement('div');
        contenedorClases.id = `clases-${año}-${mes + 1}-${dia}`; 
        
        celdaDia.appendChild(numeroDia);
        celdaDia.appendChild(contenedorClases);
        calendarioDias.appendChild(celdaDia);
    }
    pintarClases();
}

btnMesAnterior.addEventListener('click', () => {
    if (añoSeleccionado === añoReal && mesSeleccionado === mesReal) return; 
    mesSeleccionado--;
    if (mesSeleccionado < 0) { mesSeleccionado = 11; añoSeleccionado--; }
    generarCalendario(mesSeleccionado, añoSeleccionado);
});

btnMesSiguiente.addEventListener('click', () => {
    mesSeleccionado++;
    if (mesSeleccionado > 11) { mesSeleccionado = 0; añoSeleccionado++; }
    generarCalendario(mesSeleccionado, añoSeleccionado);
});

generarCalendario(mesSeleccionado, añoSeleccionado);

// ==========================================
// CRUD: CREAR NUEVA CLASE Y GUARDARLA
// ==========================================
function sanearTexto(texto) { return texto.replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

btnGuardarClase.addEventListener('click', async () => {
    const titulo = document.getElementById('claseTitulo').value.trim();
    const descripcion = document.getElementById('claseDescripcion').value.trim();
    const fecha = document.getElementById('claseFecha').value;
    const hora = document.getElementById('claseHora').value;
    const link = document.getElementById('claseLink').value.trim();
    const checkMinAlumnos = document.getElementById('checkMinAlumnos').checked;
    const minAlumnos = document.getElementById('claseMinAlumnos').value;

    if (!titulo || !descripcion || !fecha || !hora || !link) {
        msgErrorClase.style.display = 'block';
        msgErrorClase.innerText = "Favor de llenar todos los campos obligatorios.";
        return;
    }

    if (checkMinAlumnos && (!minAlumnos || minAlumnos < 1)) {
        msgErrorClase.style.display = 'block';
        msgErrorClase.innerText = "Ingresa una cantidad válida para el mínimo de alumnos.";
        return;
    }

    msgErrorClase.style.display = 'none';
    btnGuardarClase.disabled = true;
    btnGuardarClase.innerText = "Publicando clase...";

    try {
        await addDoc(collection(db, "clases"), {
            titulo: sanearTexto(titulo),
            descripcion: sanearTexto(descripcion),
            fecha: fecha,
            hora: hora,
            link: sanearTexto(link),
            minAlumnos: checkMinAlumnos ? parseInt(minAlumnos) : null,
            portadaUrl: null,
            profesorId: auth.currentUser.uid,
            profesorNombre: nombreProfesorActual,
            alumnosInscritos: 0, 
            estado: "programada",
            fechaCreacion: new Date()
        });

        const contenidoModal = document.querySelector('#modalCrearClase .modal-content');
        contenidoModal.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <h2 style="color: #28a745; border: none; margin-bottom: 10px;">¡Clase Publicada con Éxito! 🎉</h2>
                <p style="color: #555; margin-bottom: 25px;">La clase ya está disponible en el calendario comunal para todos los alumnos.</p>
                <button type="button" class="btn-primario" onclick="location.reload()">Continuar</button>
            </div>
        `;

    } catch (error) {
        console.error("Error al publicar clase:", error);
        msgErrorClase.style.display = 'block';
        msgErrorClase.innerText = "Ocurrió un error al guardar. Inténtalo más tarde.";
        btnGuardarClase.disabled = false;
        btnGuardarClase.innerText = "Publicar Clase";
    }
});


// ==========================================
// CRUD: LEER CLASES (INYECCIÓN EN TIEMPO REAL)
// ==========================================
function iniciarListenerClases() {
    const q = collection(db, "clases");
    onSnapshot(q, (snapshot) => {
        clasesGlobales = [];
        snapshot.forEach((doc) => {
            clasesGlobales.push({ id: doc.id, ...doc.data() });
        });
        
        // 1. Siempre actualizamos el calendario en vivo
        pintarClases(); 
        
        // 2. Si el usuario es profesor, actualizamos sus tarjetas de gestión en vivo
        if (rolUsuarioActual === 'profesor') {
            if (typeof cargarGestionGrabaciones === "function") {
                cargarGestionGrabaciones();
            }
        }
        
        // 3. Si el usuario es alumno, actualizamos su repositorio de videos en vivo
        if (rolUsuarioActual === 'alumno') {
            if (typeof cargarGrabaciones === "function") {
                cargarGrabaciones();
            }
        }
    });
}

function pintarClases() {
    document.querySelectorAll('.clase-badge').forEach(badge => badge.remove());

    clasesGlobales.forEach(clase => {
        if(!clase.fecha) return;

        const [añoStr, mesStr, diaStr] = clase.fecha.split('-');
        const targetId = `clases-${parseInt(añoStr, 10)}-${parseInt(mesStr, 10)}-${parseInt(diaStr, 10)}`;
        const contenedor = document.getElementById(targetId);
        
        if (contenedor) {
            const badge = document.createElement('div');
            badge.classList.add('clase-badge');
            badge.innerText = clase.titulo;
            badge.title = clase.titulo; 
            
            badge.addEventListener('click', () => {
                abrirDetalleClase(clase);
            });
            
            contenedor.appendChild(badge);
        }
    });
}

// ==========================================
// GESTIÓN DEL MODAL DE DETALLES E INSCRIPCIÓN
// ==========================================
const modalDetalleClase = document.getElementById('modalDetalleClase');
const detalleTitulo = document.getElementById('detalleTitulo');
const detalleProfesor = document.getElementById('detalleProfesor');
const detalleFechaHora = document.getElementById('detalleFechaHora');
const detalleMinAlumnos = document.getElementById('detalleMinAlumnos');
const detalleDescripcion = document.getElementById('detalleDescripcion');
const btnAccionClase = document.getElementById('btnAccionClase');
const msgErrorDetalle = document.getElementById('msgErrorDetalle');

window.cerrarModalDetalle = function() {
    modalDetalleClase.classList.add('hidden');
    msgErrorDetalle.style.display = 'none';
}

// ==========================================
// FUNCIÓN PARA ABRIR LA VENTANA DE DETALLES
// ==========================================
window.abrirDetalleClase = function(clase) {
    detalleTitulo.innerText = clase.titulo;
    detalleProfesor.innerText = clase.profesorNombre;
    detalleFechaHora.innerText = `${clase.fecha} a las ${clase.hora}`;
    detalleMinAlumnos.innerText = clase.minAlumnos ? `${clase.minAlumnos} alumnos` : 'Sin mínimo requerido';
    detalleDescripcion.innerText = clase.descripcion; 
    
    msgErrorDetalle.style.display = 'none';
    modalDetalleClase.classList.remove('hidden');

    const nuevoBtn = btnAccionClase.cloneNode(true);
    btnAccionClase.parentNode.replaceChild(nuevoBtn, btnAccionClase);

    // Detectar si el usuario actual es profesor
    const esProfesor = badgeRol.innerText.includes("Profesor");

    if (esProfesor) {
        if (clase.profesorId === auth.currentUser.uid) {
            // NUEVO CANDADO: Comprobamos si la clase ya pasó
            if (esClaseExpirada(clase.fecha, clase.hora)) {
                nuevoBtn.innerText = "Clase concluida (No cancelable)";
                nuevoBtn.style.backgroundColor = "#6c757d"; // Gris (Desactivado)
                nuevoBtn.onclick = null;
            } else {
                nuevoBtn.innerText = "Cancelar clase";
                nuevoBtn.style.backgroundColor = "#d9534f"; // Rojo
                // ============================================================
                // NUEVA LÓGICA DE CANCELACIÓN CON DEVOLUCIÓN DE TICKETS
                // ============================================================
                nuevoBtn.onclick = async () => {
                    if (confirm("¿Estás seguro de cancelar esta clase? Se eliminará del calendario y se devolverán los tickets a los alumnos inscritos.")) {
                        try {
                            // 1. Obtener todas las inscripciones de esta clase
                            const qInscritos = query(collection(db, "inscripciones"), where("claseId", "==", clase.id));
                            const snapshotInscritos = await getDocs(qInscritos);

                            const batchPromises = [];

                            // 2. Recorrer cada inscripción
                            snapshotInscritos.forEach(async (docInscripcion) => {
                                const inscData = docInscripcion.data();
                                const alumnoRef = doc(db, "usuarios", inscData.alumnoId);
                                const alumnoSnap = await getDoc(alumnoRef);

                                if (alumnoSnap.exists()) {
                                    const alumnoData = alumnoSnap.data();
                                    // Si NO tiene plan ilimitado, devolver 1 ticket
                                    if (!alumnoData.plan_ilimitado) {
                                        batchPromises.push(
                                            updateDoc(alumnoRef, {
                                                tickets_disponibles: (alumnoData.tickets_disponibles || 0) + 1
                                            })
                                        );
                                    }
                                }
                                // Eliminar el documento de inscripción
                                batchPromises.push(deleteDoc(doc(db, "inscripciones", docInscripcion.id)));
                            });

                            // 3. Ejecutar todas las operaciones en paralelo
                            await Promise.all(batchPromises);

                            // 4. Eliminar la clase del calendario
                            await deleteDoc(doc(db, "clases", clase.id));

                            alert("Clase cancelada con éxito y tickets devueltos a los alumnos correspondientes.");
                            cerrarModalDetalle();
                        } catch (error) {
                            console.error("Error al cancelar clase y devolver tickets:", error);
                            alert("Hubo un error al procesar la cancelación.");
                        }
                    }
                };
            }
        } else {
            nuevoBtn.innerText = "Solo vista (Profesor)";
            nuevoBtn.style.backgroundColor = "#6c757d";
            nuevoBtn.onclick = null;
        }
    } else {
        // ROL ALUMNO: Validación de clase expirada
        if (esClaseExpirada(clase.fecha, clase.hora)) {
            nuevoBtn.innerText = "Clase concluida (Inscripciones cerradas)";
            nuevoBtn.style.backgroundColor = "#6c757d"; // Gris (Desactivado)
            nuevoBtn.onclick = null;
            nuevoBtn.style.cursor = "not-allowed";
        } else {
            // Si la clase es en el futuro, le permitimos inscribirse
            nuevoBtn.innerText = "Inscribirme a la clase";
            nuevoBtn.style.backgroundColor = "#28a745"; // Verde
            nuevoBtn.onclick = () => {
                inscribirseAClase(clase); 
            };
        }
    }
}

// ==========================================
// FUNCIÓN DE INSCRIPCIÓN (QUEMA DE TICKETS)
// ==========================================
window.inscribirseAClase = async function(clase) {
    try {
        const userRef = doc(db, "usuarios", auth.currentUser.uid);
        const userSnap = await getDoc(userRef);
        const userData = userSnap.data();

        if (!userData.plan_ilimitado && (userData.tickets_disponibles || 0) < 1) {
            alert("No tienes tickets disponibles ni Plan Ilimitado. Visita la Tienda del Club para adquirir accesos.");
            return;
        }

        if (confirm(`¿Deseas apartar tu lugar para la clase "${clase.titulo}"?`)) {
            if (!userData.plan_ilimitado) {
                await updateDoc(userRef, {
                    tickets_disponibles: userData.tickets_disponibles - 1
                });
            }

            await addDoc(collection(db, "inscripciones"), {
                alumnoId: auth.currentUser.uid,
                alumnoNombre: userData.nombre,
                claseId: clase.id,
                tituloClase: clase.titulo,
                profesorNombre: clase.profesorNombre,
                fechaClase: clase.fecha,
                horaClase: clase.hora,
                linkClase: clase.link
            });

            const claseRef = doc(db, "clases", clase.id);
            await updateDoc(claseRef, {
                alumnosInscritos: (clase.alumnosInscritos || 0) + 1
            });

            alert("¡Lugar reservado con éxito! Tu ticket ha sido apartado.");
            cerrarModalDetalle();
        }
    } catch (error) {
        console.error("Error al inscribirse:", error);
        alert("Ocurrió un error al procesar tu inscripción.");
    }
}

// ==========================================
// GESTIÓN DE INSCRIPCIONES Y "MIS CLASES"
// ==========================================
window.cargarMisClases = function() {
    const contenedorMisClases = document.getElementById('contenedorMisClases');
    if (!contenedorMisClases) return;

    const qInscripciones = query(collection(db, "inscripciones"), where("alumnoId", "==", auth.currentUser.uid));
    
    onSnapshot(qInscripciones, (snapshot) => {
        contenedorMisClases.innerHTML = '';

        if (snapshot.empty) {
            contenedorMisClases.innerHTML = '<p style="color: #666;">No estás inscrito en ninguna clase todavía.</p>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const inscripcion = docSnap.data();
            const tarjeta = document.createElement('div');
            tarjeta.style.cssText = "background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); border-left: 5px solid #28a745; max-width: 600px; margin-bottom: 15px;";
            
            tarjeta.innerHTML = `
                <h3 style="margin: 0 0 10px 0; color: #002B7A;">${inscripcion.tituloClase}</h3>
                <p style="margin: 5px 0;"><strong>Profesor:</strong> ${inscripcion.profesorNombre}</p>
                <p style="margin: 5px 0;"><strong>Fecha y Hora:</strong> ${inscripcion.fechaClase} a las ${inscripcion.horaClase}</p>
                <div style="margin-top: 15px; background: #e8f5e9; padding: 12px; border-radius: 5px;">
                    <p style="margin: 0 0 8px 0; color: #2e7d32; font-weight: bold;">✔ Tu lugar está asegurado</p>
                    <a href="${inscripcion.linkClase}" target="_blank" class="btn-primario" style="display: inline-block; text-decoration: none; font-size: 0.9em; padding: 8px 15px; background-color: #28a745; color: white; border-radius: 4px;">🎥 Unirse a la Videollamada</a>
                </div>
            `;
            contenedorMisClases.appendChild(tarjeta);
        });
    });
}

// ==========================================
// GESTIÓN Y VISUALIZACIÓN DE GRABACIONES
// ==========================================

// Función auxiliar para saber si una clase ya pasó
function esClaseExpirada(fecha, hora) {
    const ahora = new Date();
    // Creamos un objeto de fecha con la fecha y hora de la clase
    const fechaClase = new Date(`${fecha}T${hora}`);
    return fechaClase < ahora; // Devuelve true si la clase ya sucedió
}

// 1. VISUALIZACIÓN PARA ALUMNOS (Repositorio Premium)
window.cargarGrabaciones = async function() {
    const contenedorGrabaciones = document.getElementById('contenedorGrabaciones');
    if (!contenedorGrabaciones) return;

    try {
        const userRef = doc(db, "usuarios", auth.currentUser.uid);
        const userSnap = await getDoc(userRef);
        const userData = userSnap.data();

        // Seguridad: Validación backend de permisos
        if (!userData.plan_ilimitado && !userData.acceso_videos) {
            contenedorGrabaciones.innerHTML = `
                <div style="background: #f8d7da; color: #721c24; padding: 15px; border-radius: 5px; border-left: 5px solid #dc3545;">
                    <strong>Acceso Denegado 🔒</strong><br>
                    Adquiere el Plan Ilimitado ($70) o el Pase de Videos ($5) para desbloquear el repositorio.
                </div>`;
            return;
        }

        contenedorGrabaciones.innerHTML = '';
        
        // Filtramos de las clases globales: que ya hayan pasado Y que tengan un link asignado
        const grabacionesDisponibles = clasesGlobales.filter(c => esClaseExpirada(c.fecha, c.hora) && c.linkGrabacion);

        if (grabacionesDisponibles.length === 0) {
            contenedorGrabaciones.innerHTML = '<p style="color: #666;">Aún no hay grabaciones disponibles.</p>';
            return;
        }

        grabacionesDisponibles.forEach(clase => {
            const tarjeta = document.createElement('div');
            tarjeta.style.cssText = "background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); border-left: 5px solid #6f42c1; max-width: 600px;";
            tarjeta.innerHTML = `
                <h3 style="margin: 0 0 10px 0; color: #002B7A;">${clase.titulo}</h3>
                <p style="margin: 5px 0;"><strong>Impartida por:</strong> ${clase.profesorNombre}</p>
                <p style="margin: 5px 0; color: #666; font-size: 0.9em;">Impartida el: ${clase.fecha}</p>
                <div style="margin-top: 15px; background: #f3e5f5; padding: 12px; border-radius: 5px;">
                    <a href="${clase.linkGrabacion}" target="_blank" class="btn-primario" style="display: inline-block; text-decoration: none; font-size: 0.9em; padding: 8px 15px; background-color: #6f42c1; color: white; border-radius: 4px;">▶️ Ver Grabación</a>
                </div>
            `;
            contenedorGrabaciones.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al cargar grabaciones:", error);
    }
}

// 2. GESTIÓN PARA PROFESORES (Comunal)
window.cargarGestionGrabaciones = function() {
    const contenedor = document.getElementById('contenedorGestionGrabaciones');
    if (!contenedor) return;
    contenedor.innerHTML = '';

    // Filtramos solo clases cuya fecha y hora ya pasó (clases impartidas)
    const clasesExpiradas = clasesGlobales.filter(c => esClaseExpirada(c.fecha, c.hora));

    if (clasesExpiradas.length === 0) {
        contenedor.innerHTML = '<p style="color: #666;">No hay clases impartidas pendientes por gestionar.</p>';
        return;
    }

    clasesExpiradas.forEach(clase => {
        const tieneLink = clase.linkGrabacion ? true : false;
        const tarjeta = document.createElement('div');
        tarjeta.style.cssText = `background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); border-left: 5px solid ${tieneLink ? '#28a745' : '#E5A823'}; max-width: 600px;`;
        
        tarjeta.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <h3 style="margin: 0 0 5px 0; color: #002B7A;">${clase.titulo}</h3>
                    <p style="margin: 0; font-size: 0.9em; color: #555;">${clase.fecha} - ${clase.profesorNombre}</p>
                    <p style="margin: 5px 0 0 0; font-size: 0.85em; font-weight: bold; color: ${tieneLink ? '#28a745' : '#E5A823'};">
                        ${tieneLink ? '✔ Enlace asignado' : '⚠️ Sin enlace de grabación'}
                    </p>
                </div>
                <button class="btn-primario" onclick="abrirModalLink('${clase.id}', '${clase.titulo}', '${clase.linkGrabacion || ''}')">
                    ${tieneLink ? 'Actualizar Link' : 'Asignar Link'}
                </button>
            </div>
        `;
        contenedor.appendChild(tarjeta);
    });
}

// 3. FUNCIONES DEL MODAL DE LINK
window.abrirModalLink = function(id, titulo, linkActual) {
    claseActualParaLink = id;
    linkClaseTitulo.innerText = titulo;
    inputLinkGrabacion.value = linkActual; // Si ya había uno, lo muestra para actualizarlo
    msgErrorLink.style.display = 'none';
    modalLinkGrabacion.classList.remove('hidden');
}

window.cerrarModalLink = function() {
    modalLinkGrabacion.classList.add('hidden');
    inputLinkGrabacion.value = '';
    claseActualParaLink = null;
}

btnGuardarLink.addEventListener('click', async () => {
    const nuevoLink = inputLinkGrabacion.value.trim();
    if (!nuevoLink) {
        msgErrorLink.style.display = 'block';
        return;
    }
    
    // Protección anti-inyecciones básica
    function sanearLink(url) { return url.replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

    btnGuardarLink.disabled = true;
    btnGuardarLink.innerText = "Guardando...";

    try {
        const claseRef = doc(db, "clases", claseActualParaLink);
        // Actualizamos el documento en la base de datos añadiendo/modificando el campo linkGrabacion
        await updateDoc(claseRef, { linkGrabacion: sanearLink(nuevoLink) });
        
        alert("Enlace guardado con éxito. Los alumnos premium ya pueden acceder a él.");
        cerrarModalLink();
        
    } catch (error) {
        console.error("Error al guardar enlace:", error);
        msgErrorLink.innerText = "Error al conectar con la base de datos.";
        msgErrorLink.style.display = 'block';
    } finally {
        btnGuardarLink.disabled = false;
        btnGuardarLink.innerText = "Guardar Enlace";
    }
});


// ==========================================
// MÓDULO DE TIENDA Y FINANZAS
// ==========================================

let solicitudPagoActual = {}; // <-- ESTA LÍNEA FALTABA Y ROMPÍA TODO

// 1. Candado del Tesorero
window.abrirFinanzas = function() {
    const clave = prompt("Ingresa la clave de acceso para Finanzas:");
    if (clave === "Tino2026") {
        window.mostrarVista('vistaFinanzas');
        cargarPagosPendientes();
    } else {
        alert("Clave incorrecta. Acceso denegado.");
    }
}

// 2. Generador de Concepto Único
function generarConcepto(nombre, uid) {
    const iniciales = nombre.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 3);
    const sufijo = uid.slice(-4).toUpperCase();
    return `${iniciales}-${sufijo}`;
}

// 3. Flujo de Tienda (Alumnos) - Abre el Modal
window.iniciarCompra = async function(tipo) {
    try {
        const userRef = doc(db, "usuarios", auth.currentUser.uid);
        const userSnap = await getDoc(userRef);
        const userData = userSnap.data();

        const concepto = generarConcepto(userData.nombre, auth.currentUser.uid);
        const modal = document.getElementById('modalCheckout');
        const paso1 = document.getElementById('checkoutPaso1');
        const paso2 = document.getElementById('checkoutPaso2');

        solicitudPagoActual = {
            alumnoId: auth.currentUser.uid,
            alumnoNombre: userData.nombre,
            tipo: tipo,
            concepto: concepto,
            fecha: new Date()
        };

        paso1.innerHTML = '';
        paso2.classList.add('hidden');
        modal.classList.remove('hidden');

        if (tipo === 'tickets') {
            paso1.innerHTML = `
                <label style="color: #002B7A; font-weight: bold; display: block; margin-bottom: 10px;">
                    ¿Cuántos tickets deseas comprar? (Máx 10)
                </label>
                <input type="number" id="cantTickets" min="1" max="10" value="1" style="width: 100%; padding: 10px; margin-bottom: 15px; border: 1px solid #ccc; border-radius: 5px;">

                <div style="background: #e8f5e9; padding: 12px; border-radius: 5px; margin-bottom: 20px; border-left: 4px solid #28a745;">
                    <label style="cursor: pointer; color: #2e7d32; font-weight: bold;">
                        <input type="checkbox" id="checkDlc" style="margin-right: 8px;">
                        ¿Incluir DLC de videos por $5 extra?
                    </label>
                </div>
                <button class="btn-primario" style="width: 100%;" onclick="procesarOpcionesTickets()">Generar Ficha de Pago</button>
            `;
            paso1.classList.remove('hidden');
        } else {
            solicitudPagoActual.monto = tipo === 'ilimitado' ? 70 : 5;
            solicitudPagoActual.descripcion = tipo === 'ilimitado' ? 'Plan Ilimitado (Acceso Total)' : 'DLC de Videos';
            mostrarPaso2();
        }
    } catch (error) {
        console.error("Error al abrir la tienda:", error);
        alert("Ocurrió un error al procesar tu solicitud. Intenta de nuevo.");
    }
}

// Procesa los tickets elegidos
window.procesarOpcionesTickets = function() {
    const cant = parseInt(document.getElementById('cantTickets').value);
    const dlc = document.getElementById('checkDlc').checked;

    if (isNaN(cant) || cant < 1 || cant > 10) {
        return alert("Ingresa una cantidad válida entre 1 y 10.");
    }

    solicitudPagoActual.monto = (cant * 10) + (dlc ? 5 : 0);
    solicitudPagoActual.tickets = cant;
    solicitudPagoActual.incluyeDlc = dlc;
    solicitudPagoActual.descripcion = `${cant} Ticket(s) ${dlc ? '+ DLC de Videos' : ''}`;

    mostrarPaso2();
}

function mostrarPaso2() {
    document.getElementById('checkoutPaso1').classList.add('hidden');
    document.getElementById('checkoutMonto').innerText = solicitudPagoActual.monto;
    document.getElementById('checkoutConcepto').innerText = solicitudPagoActual.concepto;
    document.getElementById('checkoutPaso2').classList.remove('hidden');
}

document.getElementById('btnConfirmarTransferencia').addEventListener('click', async () => {
    const btn = document.getElementById('btnConfirmarTransferencia');
    btn.disabled = true;
    btn.innerText = "Enviando reporte...";

    try {
        await addDoc(collection(db, "pagos_pendientes"), solicitudPagoActual);
        alert(`¡Reporte enviado con éxito! El tesorero validará tu transferencia bajo el concepto: ${solicitudPagoActual.concepto}`);
        document.getElementById('modalCheckout').classList.add('hidden');
    } catch (error) {
        console.error("Error al guardar el pago:", error);
        alert("No se pudo enviar el reporte. Verifica tu conexión.");
    } finally {
        btn.disabled = false;
        btn.innerText = "Ya transferí, enviar reporte";
    }
});

// ==========================================
// 4. DASHBOARD DEL TESORERO (Validación)
// ==========================================
window.cargarPagosPendientes = function() {
    const contenedor = document.getElementById('contenedorPagos');
    if (!contenedor) return;

    const q = collection(db, "pagos_pendientes");

    onSnapshot(q, (snapshot) => {
        contenedor.innerHTML = '';
        if (snapshot.empty) {
            contenedor.innerHTML = '<p style="color: #666; text-align: center; margin-top: 20px;">No hay pagos pendientes de validación en este momento.</p>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const pago = docSnap.data();
            const tarjeta = document.createElement('div');
            tarjeta.style.cssText = "background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); border-left: 5px solid #E5A823; display: flex; justify-content: space-between; align-items: center;";

            tarjeta.innerHTML = `
                <div>
                    <h3 style="margin: 0 0 5px 0; color: #002B7A;">${pago.alumnoNombre}</h3>
                    <p style="margin: 0 0 5px 0; color: #555;"><strong>Solicita:</strong> ${pago.descripcion}</p>
                    <p style="margin: 5px 0 0 0; font-size: 1.1em;">
                        <strong>Monto:</strong> <span style="color: #28a745;">$${pago.monto} MXN</span> |
                        <strong>Concepto en Banco:</strong> <code style="background: #f4f4f4; padding: 3px 6px; border-radius: 4px; font-weight: bold; border: 1px solid #ddd;">${pago.concepto}</code>
                    </p>
                </div>
                <div style="display: flex; gap: 10px; flex-direction: column;">
                    <button class="btn-primario" style="background: #28a745;" onclick="resolverPago('${docSnap.id}', true, '${pago.alumnoId}', '${pago.tipo}', ${pago.tickets || 0}, ${pago.incluyeDlc || false})">✔ Autorizar</button>
                    <button class="btn-secundario" style="color: #d9534f; border: 1px solid #d9534f;" onclick="resolverPago('${docSnap.id}', false)">❌ Rechazar</button>
                </div>
            `;
            contenedor.appendChild(tarjeta);
        });
    });
}

window.resolverPago = async function(pagoId, aprobado, alumnoId, tipo, cantTickets, incluyeDlc, montoPago) {
    if (!confirm(`¿Estás 100% seguro de ${aprobado ? 'AUTORIZAR' : 'RECHAZAR'} este pago?`)) return;
    
    try {
        if (aprobado) {
            const userRef = doc(db, "usuarios", alumnoId);
            const uSnap = await getDoc(userRef);
            const userData = uSnap.data();

            const updates = {};
            
            // 1. Otorgar beneficios según el plan
            if (tipo === 'ilimitado') updates.plan_ilimitado = true;
            if (tipo === 'videos' || incluyeDlc) updates.acceso_videos = true;
            
            if (cantTickets > 0) {
                updates.tickets_disponibles = (userData.tickets_disponibles || 0) + cantTickets;
            }

            // 2. Sumar el dinero recaudado al total gastado del alumno (para las métricas del profesor)
            // Buscamos cuánto costó este pago en específico de la solicitud
            const pagoSnap = await getDoc(doc(db, "pagos_pendientes", pagoId));
            const montoNeto = pagoSnap.exists() ? (pagoSnap.data().monto || 0) : 0;
            
            updates.total_gastado = (userData.total_gastado || 0) + montoNeto;

            // Actualizamos al alumno en Firebase con sus beneficios y su gasto sumado
            await updateDoc(userRef, updates);
        }
        
        // Limpiamos la solicitud de la bandeja del tesorero
        await deleteDoc(doc(db, "pagos_pendientes", pagoId)); 
        alert(`Trámite completado: Pago ${aprobado ? 'AUTORIZADO (Fondos y beneficios aplicados)' : 'RECHAZADO'}.`);
    } catch (e) {
        console.error("Error al procesar el pago:", e);
        alert("Ocurrió un error en la base de datos.");
    }
}

// ==========================================
// SISTEMA DE EVALUACIÓN Y ESTRELLAS
// ==========================================
window.cargarEvaluacionesPendientes = async function() {
    const contenedor = document.getElementById('contenedorEvaluaciones');
    if (!contenedor) return;

    try {
        // 1. Obtener inscripciones del alumno
        const qInscripciones = query(collection(db, "inscripciones"), where("alumnoId", "==", auth.currentUser.uid));
        const snapInscripciones = await getDocs(qInscripciones);
        
        // 2. Obtener evaluaciones que ya hizo el alumno para no repetirlas
        const qEvaluaciones = query(collection(db, "evaluaciones"), where("alumnoId", "==", auth.currentUser.uid));
        const snapEvaluaciones = await getDocs(qEvaluaciones);
        
        const evaluadasIds = [];
        snapEvaluaciones.forEach(doc => evaluadasIds.push(doc.data().claseId));

        contenedor.innerHTML = '';
        let pendientes = 0;

        snapInscripciones.forEach(docSnap => {
            const insc = docSnap.data();
            
            // Si la clase ya concluyó Y no ha sido evaluada aún
            if (esClaseExpirada(insc.fechaClase, insc.horaClase) && !evaluadasIds.includes(insc.claseId)) {
                pendientes++;
                const tarjeta = document.createElement('div');
                tarjeta.className = 'tarjeta-evaluacion';
                
                tarjeta.innerHTML = `
                    <h3>${insc.tituloClase}</h3>
                    <p>Profesor: ${insc.profesorNombre}</p>
                    <div class="estrellas-container">
                        <span class="estrella" onclick="enviarEvaluacion('${insc.claseId}', '${insc.tituloClase}', 1)">★</span>
                        <span class="estrella" onclick="enviarEvaluacion('${insc.claseId}', '${insc.tituloClase}', 2)">★</span>
                        <span class="estrella" onclick="enviarEvaluacion('${insc.claseId}', '${insc.tituloClase}', 3)">★</span>
                        <span class="estrella" onclick="enviarEvaluacion('${insc.claseId}', '${insc.tituloClase}', 4)">★</span>
                        <span class="estrella" onclick="enviarEvaluacion('${insc.claseId}', '${insc.tituloClase}', 5)">★</span>
                    </div>
                    <small style="color: #999;">Haz clic en una estrella para calificar</small>
                `;
                contenedor.appendChild(tarjeta);
            }
        });

        if (pendientes === 0) {
            contenedor.innerHTML = '<p style="color: #666; text-align: center; grid-column: 1 / -1; font-size: 1.1em;">No tienes clases pendientes por evaluar. ¡Gracias por participar!</p>';
        }

    } catch(e) {
        console.error("Error cargando evaluaciones:", e);
    }
}

window.enviarEvaluacion = async function(claseId, titulo, estrellas) {
    if(!confirm(`¿Deseas enviar una calificación de ${estrellas} estrellas para "${titulo}"?`)) return;
    
    try {
        await addDoc(collection(db, "evaluaciones"), {
            claseId: claseId,
            tituloClase: titulo,
            alumnoId: auth.currentUser.uid,
            estrellas: estrellas,
            fechaEvaluacion: new Date()
        });
        
        alert("¡Muchas gracias por tu evaluación!");
        cargarEvaluacionesPendientes(); // Recargamos para que desaparezca la tarjeta
    } catch (e) {
        console.error("Error al guardar evaluación:", e);
        alert("Hubo un error al enviar tu calificación.");
    }
}