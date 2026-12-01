// ===== FUNCIONES QUE USAN LAS TRES PÁGINAS =====
// Aquí dejo lo que se repite para no tener que escribirlo varias veces.

// Esta función pone el signo de pesos y acomoda los números como moneda mexicana.
function formatoMoneda(cantidad) {
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(cantidad);
}

// Algunos nombres llegan en inglés desde la página de postres, así que aquí los traduzco.
const nombresEnEspanol = {
    'apple & blackberry crumble': 'Crumble de manzana y zarzamora',
    'apple frangipan tart': 'Tarta de manzana y almendra',
    'bakewell tart': 'Tarta de almendra y mermelada',
    'banoffee pie': 'Pay de plátano y caramelo',
    'bread and butter pudding': 'Budín de pan con mantequilla',
    'carrot cake': 'Pastel de zanahoria',
    'chocolate avocado mousse': 'Mousse de chocolate',
    'chocolate cake': 'Pastel de chocolate',
    'chocolate gateau': 'Pastel de chocolate',
    'chocolate souffle': 'Soufflé de chocolate',
    'christmas pudding': 'Budín navideño',
    'christmas pudding trifle': 'Postre navideño en capas',
    'creme brulee': 'Crema quemada',
    'eton mess': 'Postre de merengue con frutos rojos',
    ' honey yogurt cheesecake': 'Pastel de queso con miel',
    'key lime pie': 'Pay de limón',
    'lemon drizzle cake': 'Pastel de limón',
    'madeira cake': 'Panqué de Madeira',
    'millionaires shortbread': 'Galleta de caramelo y chocolate',
    'pancakes': 'Hot cakes',
    'peach & blueberry grunt': 'Postre de durazno y mora azul',
    'peanut butter cheesecake': 'Pastel de queso con crema de cacahuate',
    'sticky toffee pudding': 'Budín de caramelo',
    'strawberry cheesecake': 'Pastel de queso con fresa',
    'tarte tatin': 'Tarta invertida de manzana'
};
// Busca la traducción; si no encuentra el nombre, le pone uno genérico.
function traducirNombrePostre(nombre, indice = 0) {
    const clave = String(nombre).toLowerCase().trim();
    return nombresEnEspanol[clave] || `Postre especial ${indice + 1}`;
}

// Dirección de donde se obtiene la lista de postres y sus fotografías.
const API_URL = 'https://www.themealdb.com/api/json/v1/1/filter.php?c=Dessert';

// Estas son las cuentas de prueba que se crean cuando se usa el sistema por primera vez.
const usuariosIniciales = [
    { user: 'Admin', pass: '123', rol: 'administrador' },
    { user: 'Cliente', pass: '1234', rol: 'usuario' }
];
// Dependiendo del tipo de cuenta, se abre una página diferente.
const paginas = { administrador: 'admin.html', usuario: 'usuario.html' };

// ----- GUARDAR Y LEER DATOS -----
// Uso localStorage para que los productos, usuarios y ventas sigan guardados al cerrar el navegador.
function obtener(clave) {
    const datos = localStorage.getItem(clave);          // Lee el texto guardado
    return datos === null ? [] : JSON.parse(datos);     // Si no hay nada, lista vacía
}
function guardar(clave, valor) {
    localStorage.setItem(clave, JSON.stringify(valor)); // Solo se puede guardar texto
}
// Si todavía no hay cuentas guardadas, agrego las cuentas de prueba.
if (obtener('usuarios').length === 0) guardar('usuarios', usuariosIniciales);

// Limpio los textos antes de mostrarlos en pantalla para evitar que se interpreten como código.
function limpiar(texto) {
    return String(texto).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
}

// ----- CARGAR POSTRES DE INTERNET -----
async function cargarDesdeAPI() {
    const respuesta = await fetch(API_URL);             // Pide los datos y espera
    if (!respuesta.ok) throw new Error('La API no respondió');
    const datos = await respuesta.json();               // Convierte el JSON en objeto
    // Toma 12 postres; la API no trae precio, así que se asigna uno de $35 a $85
    const productos = datos.meals.slice(0, 12).map((m, i) => ({
        id: Number(m.idMeal),
        nombre: traducirNombrePostre(m.strMeal, i),
        imagen: m.strMealThumb,
        precio: 35 + (i % 6) * 10
    }));
    guardar('productos', productos);
    return productos;
}
// Si ya hay productos guardados, uso esos para no borrar los cambios del administrador.
async function obtenerProductos() {
    if (localStorage.getItem('productos') !== null) {
        const guardados = obtener('productos');
        const traducidos = guardados.map((p, i) => ({
            ...p,
            nombre: nombresEnEspanol[String(p.nombre).toLowerCase().trim()] || p.nombre
        }));
        guardar('productos', traducidos);
        return traducidos;
    }
    try {
        return await cargarDesdeAPI();
    } catch (error) {
        alert('No se pudo cargar el catálogo. Revisa tu conexión a internet y vuelve a intentarlo.');
        return [];
    }
}

// ----- INICIO Y CIERRE DE SESIÓN -----
// La sesión se guarda temporalmente y se borra al cerrar la pestaña.
// Reviso qué usuario inició sesión.
function obtenerSesion() {
    return JSON.parse(sessionStorage.getItem('usuarioAutenticado'));
}
// Compruebo el usuario y la contraseña del formulario de entrada.
function iniciarSesion(e) {
    e.preventDefault();                                 // Evita que se recargue la página
    const user = document.getElementById('inputUser').value.trim();
    const pass = document.getElementById('inputPass').value.trim();
    const encontrado = obtener('usuarios').find(u => u.user === user && u.pass === pass);

    if (encontrado) {
        // En la sesión NO se guarda la contraseña
        sessionStorage.setItem('usuarioAutenticado', JSON.stringify({ user: encontrado.user, rol: encontrado.rol }));
        window.location.href = paginas[encontrado.rol]; // Página según el rol
    } else {
        document.getElementById('errorMsg').classList.remove('d-none'); // Muestra el error
    }
}
// Si la persona ya había entrado, no necesita volver a iniciar sesión.
function saltarLoginSiAutenticado() {
    const sesion = obtenerSesion();
    if (sesion) window.location.href = paginas[sesion.rol];
}
// Reviso que cada persona entre solamente a la página que le corresponde.
// Es una validación básica porque este proyecto trabaja desde el navegador.
function protegerPagina(rol) {
    const sesion = obtenerSesion();
    // También revisa que el usuario siga existiendo con ese rol
    const valido = sesion && sesion.rol === rol &&
        obtener('usuarios').some(u => u.user === sesion.user && u.rol === rol);
    if (!valido) {
        alert('Acceso no autorizado. Inicia sesión con una cuenta válida.');
        sessionStorage.clear();
        window.location.replace('index.html');
        throw new Error('Acceso denegado');             // Detiene el resto del script
    }
    document.getElementById('infoUsuario').textContent = sesion.user;
    return sesion;
}
// Cierro la sesión y regreso a la pantalla de entrada.
function cerrarSesion() {
    if (confirm('¿Estás segura de que deseas cerrar sesión?')) {
        sessionStorage.clear();                         // Borra sesión y carrito
        window.location.href = 'index.html';
    }
}
