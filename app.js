// Conexión con tu base de datos remota en Supabase

const SUPABASE_URL = 'https://zqufwvhjrjtxymsbpnzk.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpxdWZ3dmhqcmp0eHltc2JwbnprIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MDA0NTksImV4cCI6MjExMTk3NjQ1OX0.pyiYAR8avdIoLz4BkH8W8cwfc4NMHALzrbDtTk-6dy4';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 2. Función para dibujar la Tarjeta VIP en pantalla
function mostrarTarjetaVIP(cliente) {
    // Escondemos el formulario y mostramos la tarjeta
    document.getElementById('vistaAcceso').style.display = 'none';
    document.getElementById('vistaTarjetaVIP').style.display = 'block';

    // Llenamos los datos del cliente
    document.getElementById('vipNombre').innerText = cliente.nombre;
    document.getElementById('vipWhatsapp').innerText = cliente.whatsapp;
    document.getElementById('vipContador').innerText = cliente.cortes_actuales;
    // Dibujar las 8 casillas (4 = Bebida, 8 = Tijeras, resto = Estrella)
    const contenedor = document.getElementById('contenedorEstrellas');
    contenedor.innerHTML = '';
    for (let i = 1; i <= 8; i++) {
        const casilla = document.createElement('div');
        casilla.className = i <= cliente.cortes_actuales ? 'estrella activa' : 'estrella';
        
        if (i === 4) {
            casilla.innerText = '🥤';
            casilla.title = '4to corte: Bebida gratis';
        } else if (i === 8) {
            casilla.innerText = '✂️';
            casilla.title = '8vo corte: Corte gratis';
        } else {
            casilla.innerText = '★';
        }
        
        contenedor.appendChild(casilla);
    }


    // Si tiene premio pendiente, mostramos el aviso
    const cajaPremio = document.getElementById('cajaPremio');
    if (cliente.premio_pendiente) {
        cajaPremio.style.display = 'block';
        cajaPremio.innerText = '🎉 ¡Premio disponible: ' + cliente.premio_pendiente + '!';
    } else {
        cajaPremio.style.display = 'none';
    }
}

// 3. Acción del botón "Crear mi tarjeta"
const btnCrear = document.getElementById('btnCrearTarjeta');
if (btnCrear) {
    btnCrear.addEventListener('click', async () => {
        const nombre = document.getElementById('regNombre').value.trim();
        const whatsapp = document.getElementById('regWhatsapp').value.trim();

        if (!nombre || !whatsapp) {
            alert('Por favor escribe tu nombre y tu WhatsApp.');
            return;
        }

        const { data, error } = await db
            .from('clientes')
            .insert([{ nombre: nombre, whatsapp: whatsapp }])
            .select()
            .single();

        if (error) {
            alert('Error real de Supabase: ' + error.message);
            console.error(error);
        } else {
            mostrarTarjetaVIP(data);
        }
    });
} // <-- ¡Aquí faltaba cerrar el if (btnCrear)!

// 4. Acción del botón "Ver mi tarjeta" (Consultar estrellas existentes)
const btnVer = document.getElementById('btnVerTarjeta');
if (btnVer) {
    btnVer.addEventListener('click', async () => {
        const whatsapp = document.getElementById('loginWhatsapp').value.trim();

        if (!whatsapp) {
            alert('Escribe tu número de WhatsApp para buscar tu tarjeta.');
            return;
        }

        const { data, error } = await db
            .from('clientes')
            .select('*')
            .eq('whatsapp', whatsapp)
            .single();

        if (error || !data) {
            alert('No encontramos ninguna tarjeta con ese número. ¡Créala arriba!');
        } else {
            mostrarTarjetaVIP(data);
        }
    });
}

// 5. Botón "Salir / Cambiar número" dentro de la Tarjeta VIP
const btnCerrarCliente = document.getElementById('btnCerrarCliente');
if (btnCerrarCliente) {
    btnCerrarCliente.addEventListener('click', () => {
        document.getElementById('vistaTarjetaVIP').style.display = 'none';
        document.getElementById('vistaAcceso').style.display = 'block';
    });
}

// =========================================================
// 6. PANEL DE BARBEROS: INICIAR Y CERRAR SESIÓN
// =========================================================
const btnLoginBarbero = document.getElementById('btnLoginBarbero');
if (btnLoginBarbero) {
    btnLoginBarbero.addEventListener('click', async () => {
        const email = document.getElementById('barberoEmail').value.trim();
        const password = document.getElementById('barberoPass').value.trim();

        if (!email || !password) {
            alert('Ingresa el correo y la contraseña del equipo.');
            return;
        }

        const { data, error } = await db.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) { } else {
            document.getElementById('vistaLoginBarbero').style.display = 'none';
            document.getElementById('vistaPanelBarbero').style.display = 'block';
            cargarClientesBarbero();
            cargarResumenBarbero();
        }
    });
}

// Botón "Salir" del panel de barberos
const btnSalirBarbero = document.getElementById('btnSalirBarbero');
if (btnSalirBarbero) {
    btnSalirBarbero.addEventListener('click', async () => {
        await db.auth.signOut();
        document.getElementById('vistaPanelBarbero').style.display = 'none';
        document.getElementById('vistaLoginBarbero').style.display = 'block';
        
    });


}
// =========================================================
// 7. FUNCIONES DEL PANEL: CARGAR CLIENTES, SUMAR CORTE Y RESUMEN
// =========================================================
let todosLosClientes = [];

// Cargar clientes reales desde Supabase y dibujarlos
async function cargarClientesBarbero() {
    const { data, error } = await db
        .from('clientes')
        .select('*')
        .order('nombre', { ascending: true });

    if (error) {
        console.error('Error cargando clientes:', error);
        return;
    }

    todosLosClientes = data;
    dibujarListaClientes(todosLosClientes);
}

function dibujarListaClientes(lista) {
    const contenedor = document.getElementById('listaClientesBarbero');
    if (!contenedor) return;
    contenedor.innerHTML = '';

    if (lista.length === 0) {
        contenedor.innerHTML = '<p class="texto-gris">No se encontraron clientes.</p>';
        return;
    }

    lista.forEach(cliente => {
        const porcentaje = (cliente.cortes_actuales / 8) * 100;
        const textoPremio = cliente.premio_pendiente 
            ? ` ·  ${cliente.premio_pendiente}` 
            : '';

        const tarjeta = document.createElement('div');
        tarjeta.className = 'item-cliente';
        tarjeta.innerHTML = `
            <div class="info-cliente">
                <h3>${cliente.nombre} <span class="badge-progreso">${cliente.cortes_actuales}/8</span></h3>
                <p class="texto-gris">${cliente.whatsapp}${textoPremio}</p>
                <div class="barra-fondo"><div class="barra-relleno" style="width: ${porcentaje}%;"></div></div>
            </div>
           
                        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
                <button class="btn-outline" style="background: transparent; padding: 8px 10px; font-size: 0.8rem; border-color: #71717a; color: #a1a1aa;" onclick="eliminarCliente('${cliente.id}', '${cliente.nombre}')">Eliminar</button>
                <button class="btn-outline" style="background: transparent; padding: 8px 10px; font-size: 0.8rem; border-color: #ef4444; color: #ef4444;" onclick="restarCorte('${cliente.id}', ${cliente.cortes_actuales}, '${cliente.nombre}')">-1 corte</button>
                <button class="btn-amarillo btn-sumar" onclick="sumarCorte('${cliente.id}', ${cliente.cortes_actuales})">+ Sumar corte</button>
            </div>


        `;
        contenedor.appendChild(tarjeta);
    });
}

// Buscador en tiempo real por nombre o WhatsApp
const inputBuscar = document.getElementById('inputBuscarCliente');
if (inputBuscar) {
    inputBuscar.addEventListener('input', (e) => {
        const texto = e.target.value.toLowerCase().trim();
        const filtrados = todosLosClientes.filter(c => 
            c.nombre.toLowerCase().includes(texto) || c.whatsapp.includes(texto)
        );
        dibujarListaClientes(filtrados);
    });
}

// Sumar 1 corte y evaluar premios (Corte 4 y Corte 8)
async function sumarCorte(clienteId, cortesActuales) {
    let nuevosCortes = cortesActuales + 1;
    let premio = null;

    if (nuevosCortes === 4) {
        premio = 'Bebida gratis';
    } else if (nuevosCortes >= 8) {
        premio = 'Corte gratis';
        nuevosCortes = 0; // Reinicia la tarjeta tras ganar el corte gratis
    }

    // Actualizamos al cliente en Supabase
    const { error } = await db
        .from('clientes')
        .update({ cortes_actuales: nuevosCortes, premio_pendiente: premio })
        .eq('id', clienteId);

    if (error) {
        alert('Error al sumar corte: ' + error.message);
        return;
    }

    // Guardamos el registro en historial_cortes para las estadísticas
    await db.from('historial_cortes').insert([{ cliente_id: clienteId }]);

    await cargarClientesBarbero();
    await cargarResumenBarbero();
}

// Cambio entre pestañas "Tarjeta VIP" y "Resumen"
const tabSumar = document.getElementById('tabSumar');
const tabResumen = document.getElementById('tabResumen');

if (tabSumar && tabResumen) {
    tabSumar.addEventListener('click', () => {
        tabSumar.classList.add('activa');
        tabResumen.classList.remove('activa');
        document.getElementById('contenidoSumar').style.display = 'block';
        document.getElementById('contenidoResumen').style.display = 'none';
    });

    tabResumen.addEventListener('click', () => {
        tabResumen.classList.add('activa');
        tabSumar.classList.remove('activa');
        document.getElementById('contenidoResumen').style.display = 'block';
        document.getElementById('contenidoSumar').style.display = 'none';
        cargarResumenBarbero();
    });
}

// Cargar métricas y premios en la pestaña "Resumen"
async function cargarResumenBarbero() {
    // 1. Premios pendientes por entregar
    const { data: conPremio } = await db
        .from('clientes')
        .select('*')
        .not('premio_pendiente', 'is', null);

    const listaPremios = document.getElementById('listaPremios');
    if (listaPremios) {
        listaPremios.innerHTML = '';
        if (!conPremio || conPremio.length === 0) {
            listaPremios.innerHTML = '<p class="texto-gris">No hay premios pendientes.</p>';
        } else {
                                  conPremio.forEach(c => {
                let tel = c.whatsapp.replace(/\D/g, '');
                if (tel.length === 8) tel = '505' + tel;

                const mensaje = encodeURIComponent(
                    `¡Hola ${c.nombre}! Te saludamos de Barbería Torrez. Te avisamos que ya tienes disponible tu *${c.premio_pendiente}* por tu fidelidad. ¡Te esperamos en tu próxima visita para reclamarlo!`
                );

                listaPremios.innerHTML += `
                    <div class="fila-premio">
                        <div>
                            <strong>${c.nombre}</strong>
                            <p class="texto-gris">${c.whatsapp} · ${c.premio_pendiente}</p>
                        </div>
                        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                            <a href="whatsapp://send?phone=${tel}&text=${mensaje}" class="btn-entregado" style="background: #22c55e; color: #000; text-decoration: none;">WhatsApp</a>
                            <button class="btn-entregado" onclick="entregarPremio('${c.id}')">Entregado</button>
                        </div>
                    </div>
                `;
            });


        }
    }

    // 2. Conteo de cortes del historial
     const { data: historial } = await db
        .from('historial_cortes')
        .select('*')
        .order('id', { ascending: false });

    if (historial) {
        document.getElementById('statHoy').innerText = historial.length;
        document.getElementById('statSemana').innerText = historial.length;
        document.getElementById('statMes').innerText = historial.length;
        document.getElementById('statNuevos').innerText = todosLosClientes.length;

        const listaUltimos = document.getElementById('listaUltimosCortes');
        listaUltimos.innerHTML = historial.slice(0, 5).map(h => {
            const cliente = todosLosClientes.find(c => c.id === h.cliente_id);
            const nombreCliente = cliente ? cliente.nombre : 'Cliente';
            return `<p class="texto-gris" style="padding: 6px 0; border-bottom: 1px solid #27272a;"> ${nombreCliente} · Corte registrado</p>`;
        }).join('') || '<p class="texto-gris">Aún no hay cortes registrados.</p>';
    }


}

async function entregarPremio(clienteId) {
    await db.from('clientes').update({ premio_pendiente: null }).eq('id', clienteId);
    cargarResumenBarbero();
    cargarClientesBarbero();
}
// Quitar 1 corte si se sumó por error
async function restarCorte(clienteId, cortesActuales, nombreCliente) {
    if (Number(cortesActuales) <= 0) {
        alert(`${nombreCliente} ya tiene 0 cortes.`);
        return;
    }

    if (!confirm(`¿Quitar 1 corte por error a ${nombreCliente}?`)) return;

    const nuevosCortes = Number(cortesActuales) - 1;
    const premio = nuevosCortes === 4 ? 'Bebida gratis' : null;

    const { error } = await db
        .from('clientes')
        .update({ cortes_actuales: nuevosCortes, premio_pendiente: premio })
        .eq('id', clienteId);

    if (error) {
        alert('Error al quitar corte: ' + error.message);
        return;
    }

    // Borramos el último registro de historial de ese cliente para cuadrar el Resumen
    const { data: ultimoCorte } = await db
        .from('historial_cortes')
        .select('id')
        .eq('cliente_id', clienteId)
        .order('id', { ascending: false })
        .limit(1)
        .single();

    if (ultimoCorte) {
        await db.from('historial_cortes').delete().eq('id', ultimoCorte.id);
    }

    await cargarClientesBarbero();
    await cargarResumenBarbero();
}
// Eliminar tarjeta completa (por número mal escrito o duplicado)
async function eliminarCliente(clienteId, nombreCliente) {
    if (!confirm(` ¿Eliminar por completo la tarjeta de ${nombreCliente}?`)) return;
    if (!confirm(`Confirmación final: Se borrará a ${nombreCliente} y todos sus cortes. ¿Continuar?`)) return;

    const { error } = await db
        .from('clientes')
        .delete()
        .eq('id', clienteId);

    if (error) {
        alert('Error al eliminar tarjeta: ' + error.message);
        return;
    }

    await cargarClientesBarbero();
    await cargarResumenBarbero();
}


