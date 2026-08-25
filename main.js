// ==========================================
// IMPORTACIONES DE FIREBASE
// ==========================================
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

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

// Inicializar Firebase, Autenticación y Base de Datos
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ==========================================
// CONFIGURACIÓN INICIAL Y DATOS UNAM
// ==========================================
const CLAVE_ESTATICA = "LiderazgoUNAM2024";

// Base de datos exacta estructurada desde el documento de la UNAM
const datosUNAM = {
    "Facultad de Arquitectura": ["Arquitectura", "Arquitectura de Paisaje", "Diseño Industrial", "Urbanismo"],
    "Facultad de Artes y Diseño": ["Artes Visuales", "Diseño y Comunicación Visual", "Arte y Diseño"],
    "Facultad de Ciencias": ["Actuaría", "Biología", "Ciencias de la Computación", "Ciencias de la Tierra", "Física", "Física Biomédica", "Manejo Sustentable de Zonas Costeras", "Matemáticas", "Matemáticas Aplicadas"],
    "Facultad de Ciencias Políticas y Sociales": ["Antropología", "Ciencias de la Comunicación", "Ciencias Políticas y Administración Pública", "Relaciones Internacionales", "Sociología"],
    "Facultad de Contaduría y Administración": ["Administración", "Contaduría", "Informática", "Negocios Internacionales"],
    "Facultad de Derecho": ["Derecho"],
    "Facultad de Economía": ["Economía"],
    "Facultad de Enfermería y Obstetricia": ["Enfermería", "Enfermería y Obstetricia"],
    "Facultad de Filosofía y Letras": ["Bibliotecología y Estudios de la Información", "Desarrollo y Gestión Interculturales", "Estudios Latinoamericanos", "Filosofía", "Geografía", "Historia", "Lengua y Literaturas Hispánicas", "Lengua y Literaturas Modernas (Alemanas, Francesas, Inglesas, Italianas)", "Letras Clásicas", "Pedagogía", "Literatura Dramática y Teatro"],
    "Facultad de Ingeniería": ["Ingeniería Aeroespacial", "Ingeniería Ambiental", "Ingeniería Civil", "Ingeniería de Minas y Metalurgia", "Ingeniería Eléctrica y Electrónica", "Ingeniería en Computación", "Ingeniería en Sistemas Biomédicos", "Ingeniería en Telecomunicaciones", "Ingeniería Geofísica", "Ingeniería Geológica", "Ingeniería Geomática", "Ingeniería Industrial", "Ingeniería Mecánica", "Ingeniería Mecatrónica", "Ingeniería Petrolera"],
    "Facultad de Medicina": ["Ciencia de Datos", "Ciencia Forense", "Fisioterapia", "Investigación Biomédica Básica", "Médico Cirujano", "Neurociencias", "Nutrición Humana"],
    "Facultad de Medicina Veterinaria y Zootecnia": ["Medicina Veterinaria y Zootecnia"],
    "Facultad de Música": ["Etnomusicología", "Música - Canto", "Música - Composición", "Música - Educación Musical", "Música - Instrumentista", "Música - Piano"],
    "Facultad de Odontología": ["Cirujano Dentista"],
    "Facultad de Psicología": ["Psicología"],
    "Facultad de Química": ["Ingeniería Química", "Ingeniería Química Metalúrgica", "Química", "Química de Alimentos", "Química e Ingeniería en Materiales", "Química Farmacéutico Biológica"],
    "Facultad de Estudios Superiores Acatlán": ["Actuaría", "Arquitectura", "Ciencias Políticas y Administración Pública", "Comunicación", "Derecho", "Diseño Gráfico", "Economía", "Enseñanza de Alemán como Lengua Extranjera", "Enseñanza de Español como Lengua Extranjera", "Enseñanza de Francés como Lengua Extranjera", "Enseñanza de Inglés como Lengua Extranjera", "Enseñanza de Italiano como Lengua Extranjera", "Filosofía", "Historia", "Ingeniería Civil", "Ingeniería en Computación", "Lengua y Literatura Hispánicas", "Matemáticas Aplicadas y Computación", "Pedagogía", "Relaciones Internacionales", "Sociología"],
    "Facultad de Estudios Superiores Aragón": ["Arquitectura", "Comunicación y Periodismo", "Derecho", "Diseño Industrial", "Economía", "Ingeniería Civil", "Ingeniería en Computación", "Ingeniería Eléctrica y Electrónica", "Ingeniería Industrial", "Ingeniería Mecánica", "Pedagogía", "Planificación para el Desarrollo Agropecuario", "Relaciones Internacionales", "Sociología"],
    "Facultad de Estudios Superiores Cuautitlán": ["Administración", "Bioquímica Diagnóstica", "Contaduría", "Diseño y Comunicación Visual", "Farmacia", "Informática", "Ingeniería Agrícola", "Ingeniería en Alimentos", "Ingeniería en Telecomunicaciones, Sistemas y Electrónica", "Ingeniería Industrial", "Ingeniería Mecánica Eléctrica", "Ingeniería Química", "Licenciatura en Tecnología", "Medicina Veterinaria y Zootecnia", "Química", "Química Farmacéutica Biológica", "Química Industrial"],
    "Facultad de Estudios Superiores Iztacala": ["Biología", "Cirujano Dentista", "Ecología", "Enfermería", "Médico Cirujano", "Optometría", "Psicología"],
    "Facultad de Estudios Superiores Zaragoza": ["Biología", "Cirujano Dentista", "Desarrollo Comunitario para el Envejecimiento", "Enfermería", "Ingeniería Química", "Médico Cirujano", "Nutriología", "Psicología", "Química Farmacéutico Biológica"]
};

// ==========================================
// REFERENCIAS AL DOM
// ==========================================
const seccionLogin = document.getElementById('seccionLogin');
const seccionRegistro = document.getElementById('seccionRegistro');
const linkIrRegistro = document.getElementById('linkIrRegistro');
const linkIrLogin = document.getElementById('linkIrLogin');
const formRegistro = document.getElementById('formRegistro');
const radioProfesor = document.getElementById('radioProfesor');
const radioAlumno = document.getElementById('radioAlumno');
const camposProfesor = document.getElementById('camposProfesor');
const camposAlumno = document.getElementById('camposAlumno');
const regPlantel = document.getElementById('regPlantel');
const regCarrera = document.getElementById('regCarrera');
const regNombre = document.getElementById('regNombre');
const regUsuario = document.getElementById('regUsuario');
const regPassword = document.getElementById('regPassword');
const regConfirmPassword = document.getElementById('regConfirmPassword');
const regClave = document.getElementById('regClave');
const btnCrearCuenta = document.getElementById('btnCrearCuenta');
const msgError = document.getElementById('msgError');
const modalExito = document.getElementById('modalExito');
const btnCerrarModal = document.getElementById('btnCerrarModal');
const modalUsuarioText = document.getElementById('modalUsuarioText');
const modalPasswordText = document.getElementById('modalPasswordText');
const loginUsuario = document.getElementById('loginUsuario');
const loginPassword = document.getElementById('loginPassword');
const btnLogin = document.getElementById('btnLogin');

// Inicializar Selectores de la UNAM
Object.keys(datosUNAM).forEach(plantel => {
    const opcion = document.createElement('option');
    opcion.value = plantel;
    opcion.textContent = plantel;
    regPlantel.appendChild(opcion);
});

// Función para sanear inputs y evitar ataques
function sanearInput(texto) { return texto.replace(/</g, "&lt;").replace(/>/g, "&gt;"); }




// ==========================================
// EVENTOS DE INTERFAZ
// ==========================================
linkIrRegistro.addEventListener('click', () => {
    seccionRegistro.classList.remove('hidden');
    seccionLogin.classList.add('hidden');
    formRegistro.classList.add('hidden');
    radioProfesor.checked = false;
    radioAlumno.checked = false;
});

linkIrLogin.addEventListener('click', () => {
    seccionLogin.classList.remove('hidden');
    seccionRegistro.classList.add('hidden');
});

const mostrarFormulario = () => {
    formRegistro.classList.remove('hidden');
    const esProfesor = radioProfesor.checked;
    camposProfesor.classList.toggle('hidden', !esProfesor);
    camposAlumno.classList.toggle('hidden', esProfesor);
    validarFormulario();
};

radioProfesor.addEventListener('change', mostrarFormulario);
radioAlumno.addEventListener('change', mostrarFormulario);

regPlantel.addEventListener('change', () => {
    const plantel = regPlantel.value;
    regCarrera.innerHTML = '<option value="">Selecciona tu carrera</option>'; 
    if (plantel && datosUNAM[plantel]) {
        datosUNAM[plantel].forEach(carrera => {
            const opcion = document.createElement('option');
            opcion.value = carrera;
            opcion.textContent = carrera;
            regCarrera.appendChild(opcion);
        });
    }
    validarFormulario();
});

regNombre.addEventListener('input', (e) => {
    let nombreSaneado = sanearInput(e.target.value);
    let nombreLimpiado = nombreSaneado.split(' ').map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase()).join('_');
    regUsuario.value = nombreLimpiado.replace(/_+/g, '_').replace(/_$/, '');
    validarFormulario();
});

// ==========================================
// MOTOR DE VALIDACIÓN (Reglas de negocio y seguridad)
// ==========================================
function validarFormulario() {
    const nombre = regNombre.value.trim();
    const pass = regPassword.value;
    const confPass = regConfirmPassword.value;
    const esProfesor = radioProfesor.checked;
    const esAlumno = radioAlumno.checked;
    
    btnCrearCuenta.disabled = true;
    msgError.style.display = 'block';

    // Regla: No se deben permitir espacios en las contraseñas
    if (pass.includes(' ') || confPass.includes(' ')) {
        msgError.innerText = "La contraseña no debe contener espacios";
        return;
    }

    // NUEVA REGLA: Al menos 8 caracteres y mínimo 1 número
    const tieneNumero = /\d/.test(pass);
    if (pass && (pass.length < 8 || !tieneNumero)) {
        msgError.innerText = "La contraseña debe tener al menos 8 caracteres y contener 1 número";
        return;
    }

    // Regla: Las contraseñas deben coincidir
    if (pass && confPass && pass !== confPass) {
        msgError.innerText = "Las contraseñas ingresadas no coinciden";
        return;
    }

    // Regla: Llenar datos solicitados obligatorios
    if (!nombre || !pass || !confPass) {
        msgError.innerText = "Favor de llenar los datos solicitados";
        return;
    }

    // Reglas específicas según el tipo de usuario
    if (esProfesor) {
        if (!regClave.value) { msgError.innerText = "Favor de llenar los datos solicitados"; return; }
        if (regClave.value !== CLAVE_ESTATICA) { msgError.innerText = "Clave de creación incorrecta"; return; }
    } else if (esAlumno) {
        if (!regPlantel.value || !regCarrera.value) { msgError.innerText = "Favor de llenar los datos solicitados"; return; }
    } else { return; }

    // Si todo es válido, oculta el error y activa el botón
    msgError.style.display = 'none';
    btnCrearCuenta.disabled = false;
}

[regPassword, regConfirmPassword, regClave, regCarrera].forEach(input => {
    input.addEventListener('input', validarFormulario);
    input.addEventListener('change', validarFormulario);
});

// ==========================================
// CONEXIÓN CON FIREBASE: CREAR CUENTA
// ==========================================
btnCrearCuenta.addEventListener('click', async () => {
    btnCrearCuenta.disabled = true;
    btnCrearCuenta.innerText = "Creando cuenta...";
    msgError.style.display = 'none';

    const usuarioGenerado = regUsuario.value;
    const password = regPassword.value;
    const emailParaFirebase = `${usuarioGenerado.toLowerCase()}@club.unam.mx`;

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, emailParaFirebase, password);
        const user = userCredential.user;
        
        // ---> AQUÍ ESTÁ LA CORRECCIÓN <---
        const esProfesor = radioProfesor.checked;
        const esAlumno = radioAlumno.checked; // ¡Faltaba esta línea para que no diera error!
        
        await setDoc(doc(db, "usuarios", user.uid), {
            rol: esProfesor ? 'profesor' : 'alumno',
            nombre: regNombre.value.trim(),
            usuario: usuarioGenerado,
            plantel: esAlumno ? regPlantel.value : null,
            carrera: esAlumno ? regCarrera.value : null,
            tickets_disponibles: 0,
            plan_ilimitado: false,
            acceso_videos: false,
            fecha_creacion: new Date()
        });

        modalUsuarioText.innerText = usuarioGenerado;
        modalPasswordText.innerText = password;
        modalExito.style.display = 'flex';

    } catch (error) {
        // Manejo de errores seguro que no expone el código interno
        msgError.style.display = 'block';
        if (error.code === 'auth/email-already-in-use') {
            msgError.innerText = "Este usuario ya existe. Intenta agregar un apellido o iniciar sesión.";
        } else {
            msgError.innerText = "Hubo un error de conexión. Inténtalo más tarde.";
            console.error("Error de creación:", error); // Sólo visible localmente
        }
    } finally {
        btnCrearCuenta.disabled = false;
        btnCrearCuenta.innerText = "Crear cuenta";
    }
});

btnCerrarModal.addEventListener('click', () => {
    modalExito.style.display = 'none';
    formRegistro.reset();
    regUsuario.value = "";
    regCarrera.innerHTML = '<option value="">Selecciona tu carrera</option>';
    linkIrLogin.click();
});

// ==========================================
// CONEXIÓN CON FIREBASE: INICIAR SESIÓN
// ==========================================
btnLogin.addEventListener('click', async () => {
    // 1. Validar que no estén vacíos los campos
    const usuarioStr = loginUsuario.value.trim();
    const passwordStr = loginPassword.value;

    if (!usuarioStr || !passwordStr) {
        alert("Por favor, ingresa tu usuario y contraseña.");
        return;
    }

    // 2. Bloquear el botón para evitar doble clic
    btnLogin.disabled = true;
    btnLogin.innerText = "Entrando...";

    // 3. Reconstruir el correo falso que usamos para el registro
    const emailParaFirebase = `${usuarioStr.toLowerCase()}@club.unam.mx`;

    try {
        // 4. Intentar iniciar sesión en Firebase
        await signInWithEmailAndPassword(auth, emailParaFirebase, passwordStr);
        
        // 5. Si tiene éxito, lo mandamos al panel principal
        window.location.href = "panel.html";

    } catch (error) {
        // Manejo de errores seguro y en español
        console.error("Error de login:", error); // Oculto al usuario final
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
            alert("Usuario o contraseña incorrectos. Verifica tus datos.");
        } else {
            alert("Hubo un problema de conexión. Inténtalo de nuevo más tarde.");
        }
    } finally {
        // Restaurar el botón si hubo error
        btnLogin.disabled = false;
        btnLogin.innerText = "Entrar";
    }
});