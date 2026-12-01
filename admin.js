// ===== FUNCIONES DEL PANEL DE ADMINISTRACIÓN =====
// Desde aquí se manejan los postres, las cuentas y el registro de ventas.
// Compruebo que la cuenta que entró tenga permiso de administrador.
const sesion = protegerPagina('administrador');         // Solo entra el administrador
const $ = id => document.getElementById(id);            // Atajo para getElementById
let productos = [];

// Cuando abro el panel, cargo la lista de productos, usuarios y ventas.
document.addEventListener('DOMContentLoaded', async () => {
    mostrarUsuarios();
    mostrarVentas();
    productos = await obtenerProductos();
    mostrarProductos();
});

// ----- MOSTRAR Y BUSCAR POSTRES -----
// Esta parte sirve para consultar los productos que ya están guardados.
function mostrarProductos() {
    const texto = $('buscar').value.toLowerCase();
    $('tablaProductos').innerHTML = productos
        .filter(p => p.nombre.toLowerCase().includes(texto))
        .map(p => `<tr>
            <td>${p.imagen ? `<img class="mini" src="${limpiar(p.imagen)}" alt="${limpiar(p.nombre)}">` : 'Sin fotografía'}</td>
            <td>${limpiar(p.nombre)}</td>
            <td>${formatoMoneda(p.precio)}</td>
            <td>
                <button class="btn btn-warning btn-sm" onclick="editarProducto(${p.id})">Modificar</button>
                <button class="btn btn-danger btn-sm" onclick="eliminarProducto(${p.id})">Eliminar</button>
            </td></tr>`).join('') || '<tr><td colspan="4">Todavía no hay postres registrados.</td></tr>';
}
$('buscar').addEventListener('input', mostrarProductos);

// ----- AGREGAR O MODIFICAR UN POSTRE -----
// Uso el mismo formulario para registrar uno nuevo o editar uno que ya existe.
$('formProducto').addEventListener('submit', e => {
    e.preventDefault();
    const id = Number($('idProducto').value);           // 0 si es nuevo
    const producto = {
        id: id || Date.now(),                           // Date.now() sirve como id único
        nombre: $('nombre').value.trim(),
        precio: Number($('precio').value),
        imagen: $('imagen').value.trim()
    };
    if (!producto.nombre) return alert('Escribe el nombre del postre.');

    if (id) productos = productos.map(p => p.id === id ? producto : p); // Reemplaza el editado
    else productos.unshift(producto);                   // Agrega al inicio

    guardar('productos', productos);
    e.target.reset();
    $('idProducto').value = '';                         // Regresa al modo "nuevo"
    mostrarProductos();
});
// Pongo los datos del postre seleccionado en el formulario para poder cambiarlos.
function editarProducto(id) {
    const p = productos.find(p => p.id === id);
    $('idProducto').value = p.id;
    $('nombre').value = p.nombre;
    $('precio').value = p.precio;
    $('imagen').value = p.imagen;
    $('nombre').focus();                                // Lleva el cursor al formulario
}
// ----- ELIMINAR POSTRES -----
function eliminarProducto(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    productos = productos.filter(p => p.id !== id);     // Conserva todos menos ese
    guardar('productos', productos);
    $('formProducto').reset();
    $('idProducto').value = '';
    mostrarProductos();
}
// Este botón vuelve a cargar los postres de internet. Antes aviso porque reemplaza el catálogo actual.
$('btnApi').addEventListener('click', async () => {
    if (!confirm('Se perderán tus cambios al catálogo. ¿Continuar?')) return;
    try {
        productos = await cargarDesdeAPI();
        mostrarProductos();
    } catch (error) {
        alert('No se pudo conectar con la API');
    }
});

// ----- ADMINISTRAR CUENTAS -----
// Aquí puedo crear cuentas, verlas y eliminar las que ya no se necesiten.
function mostrarUsuarios() {
    $('tablaUsuarios').innerHTML = obtener('usuarios').map((u, i) => `<tr>
        <td>${limpiar(u.user)}</td>
        <td>${(u.rol === 'administrador' ? 'Administrador' : 'Cliente')}</td>
        <td>${u.user === sesion.user ? 'Cuenta actual'
            : `<button class="btn btn-danger btn-sm" onclick="eliminarUsuario(${i})">Eliminar</button>`}</td>
    </tr>`).join('');                                   // No puedes borrar tu propia cuenta
}
$('formUsuario').addEventListener('submit', e => {
    e.preventDefault();
    const user = $('nuevoUser').value.trim();
    const pass = $('nuevoPass').value.trim();
    const usuarios = obtener('usuarios');
    if (!user || !pass) return alert('Completa todos los campos.');
    if (usuarios.some(u => u.user.toLowerCase() === user.toLowerCase())) return alert('Ese nombre de usuario ya está registrado.');
    usuarios.push({ user, pass, rol: $('nuevoRol').value });
    guardar('usuarios', usuarios);
    e.target.reset();
    mostrarUsuarios();
});
function eliminarUsuario(i) {
    if (!confirm('¿Eliminar este usuario?')) return;
    const usuarios = obtener('usuarios');
    usuarios.splice(i, 1);                              // Quita 1 elemento en la posición i
    guardar('usuarios', usuarios);
    mostrarUsuarios();
}

// ----- CONSULTAR VENTAS -----
// Esta tabla muestra las compras que han hecho los clientes.
function mostrarVentas() {
    $('tablaVentas').innerHTML = obtener('ventas').map(v => `<tr>
        <td>${v.folio}</td><td>${limpiar(v.cliente)}</td><td>${v.fecha}</td><td>${formatoMoneda(v.total)}</td>
    </tr>`).join('') || '<tr><td colspan="4">Aún no hay ventas.</td></tr>';
}
