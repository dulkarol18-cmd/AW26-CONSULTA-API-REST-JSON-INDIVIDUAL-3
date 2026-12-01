// ===== PARTE DE LA TIENDA QUE USA EL CLIENTE =====
// Aquí se controla el catálogo, el carrito, las compras y los recibos.
// Primero reviso que haya iniciado sesión como cliente.
const sesion = protegerPagina('usuario');               // Solo entra el usuario final
const $ = id => document.getElementById(id);
let productos = [];
// Guardo el carrito mientras la pestaña esté abierta, incluso si actualizo la página.
let carrito = JSON.parse(sessionStorage.getItem('carrito')) || [];

document.addEventListener('DOMContentLoaded', async () => {
    mostrarCarrito();
    mostrarHistorial();
    productos = await obtenerProductos();
    mostrarCatalogo();
});

// Muestro los postres en tarjetas y filtro los que coinciden con lo que escribo en el buscador.
function mostrarCatalogo() {
    const texto = $('buscar').value.toLowerCase();
    $('catalogo').innerHTML = productos
        .filter(p => p.nombre.toLowerCase().includes(texto))
        .map(p => `<div class="col-sm-6 col-md-4">
            <div class="card h-100 shadow-sm">
                ${p.imagen ? `<img src="${limpiar(p.imagen)}" class="card-img-top foto" alt="${limpiar(p.nombre)}">` : ''}
                <div class="card-body d-flex flex-column">
                    <h3 class="h6">${limpiar(p.nombre)}</h3>
                    <p class="fw-bold">${formatoMoneda(p.precio)}</p>
                    <button class="btn morado text-white mt-auto" onclick="agregar(${p.id})">Agregar al carrito</button>
                </div>
            </div>
        </div>`).join('') || '<p>No se encontraron postres.</p>';
}
$('buscar').addEventListener('input', mostrarCatalogo);

// ----- CARRITO DE COMPRAS -----
// En este bloque agrego, quito y cuento los productos que eligió el cliente.
// Agrego un postre. Si ya estaba en el carrito, aumento la cantidad.
function agregar(id) {
    const p = productos.find(p => p.id === id);
    const existente = carrito.find(c => c.id === id);
    if (existente) existente.cantidad++;                // Si ya estaba, suma uno
    else carrito.push({ id, nombre: p.nombre, precio: p.precio, cantidad: 1 });
    mostrarCarrito();
}
// Quito del carrito el producto que ya no quiero.
function quitar(id) {
    carrito = carrito.filter(c => c.id !== id);
    mostrarCarrito();
}
// Sumo el precio de cada producto por la cantidad que se pidió.
function calcularTotal() {
    return carrito.reduce((suma, c) => suma + c.precio * c.cantidad, 0);
}
// Actualizo lo que se ve en el carrito y guardo sus cambios.
function mostrarCarrito() {
    sessionStorage.setItem('carrito', JSON.stringify(carrito));
    $('carrito').innerHTML = carrito.map(c => `<li class="list-group-item d-flex justify-content-between">
        <span>${c.cantidad} x ${limpiar(c.nombre)}</span>
        <button class="btn btn-sm btn-outline-danger" onclick="quitar(${c.id})" aria-label="Quitar ${limpiar(c.nombre)}">Eliminar</button>
    </li>`).join('') || '<li class="list-group-item">Tu carrito está vacío.</li>';
    $('total').textContent = formatoMoneda(calcularTotal());
}

// ----- TERMINAR COMPRA Y MOSTRAR TICKET -----
// Cuando se presiona finalizar compra, guardo la venta y preparo el ticket.
$('btnComprar').addEventListener('click', () => {
    if (carrito.length === 0) return alert('Agrega al menos un postre, porfis');
    const ventas = obtener('ventas');
    const venta = {
        folio: ventas.length + 1,
        cliente: sesion.user,
        fecha: new Date().toLocaleString(),
        detalle: carrito,
        total: calcularTotal()
    };
    ventas.push(venta);
    guardar('ventas', ventas);                          // Queda registrada para el admin
    mostrarTicket(venta);
    carrito = [];                                       // Vacía el carrito
    mostrarCarrito();
    mostrarHistorial();
});
// Aquí armo el ticket con los productos, subtotal, IVA y total.
function mostrarTicket(v) {
    const subtotal = v.total / 1.16;
    $('ticket').innerHTML = `<div class="card card-body">
        <h3 class="h5">Ticket #${v.folio}</h3>
        <p class="mb-1">${limpiar(v.cliente)}, ${v.fecha}</p>
        <ul>${v.detalle.map(c => `<li>${c.cantidad} × ${limpiar(c.nombre)}: ${formatoMoneda(c.precio * c.cantidad)}</li>`).join('')}</ul>
        <p class="mb-1">Subtotal: ${formatoMoneda(subtotal)}</p>
        <p class="mb-1">IVA: ${formatoMoneda(v.total - subtotal)}</p>
        <p class="fw-bold">Total: ${formatoMoneda(v.total)}</p>
        <button class="btn btn-outline-dark d-print-none" onclick="window.print()">Imprimir o guardar como PDF</button>
    </div>`;
}
// Enseño solamente las compras de la cuenta que está usando la tienda.
function mostrarHistorial() {
    const mias = obtener('ventas').filter(v => v.cliente === sesion.user);
    $('historial').innerHTML = mias.map(v => `<li class="list-group-item d-flex justify-content-between">
        <span>Compra #${v.folio}: ${formatoMoneda(v.total)}</span>
        <button class="btn btn-sm btn-link" onclick="verTicket(${v.folio})">Ver recibo</button>
    </li>`).join('') || '<li class="list-group-item">Sin compras todavía.</li>';
}
// Busco una compra por su número para volver a mostrar su recibo.
function verTicket(folio) {
    mostrarTicket(obtener('ventas').find(v => v.folio === folio));
}
