// Importamos nuestra clave API
import { API_KEY } from "./config.js";


// Seleccionamos los elementos del HTML
const formulario = document.getElementById("formularioBusqueda");
const campoCiudad = document.getElementById("ciudad");
const btnBuscar = document.getElementById("btnBuscar");
const btnActualizar = document.getElementById("btnActualizar");

const mensaje = document.getElementById("mensaje");
const panelClima = document.getElementById("panelClima");

const nombreCiudad = document.getElementById("nombreCiudad");
const fechaActual = document.getElementById("fechaActual");
const temperaturaActual = document.getElementById("temperaturaActual");
const condicionActual = document.getElementById("condicionActual");
const iconoActual = document.getElementById("iconoActual");

const vientoActual = document.getElementById("vientoActual");
const lluviaActual = document.getElementById("lluviaActual");

const horasAnteriores = document.getElementById("horasAnteriores");
const horasSiguientes = document.getElementById("horasSiguientes");


// Guardamos la última ciudad consultada
let ultimaUbicacion = "";


// Dirección de la API
const URL_API = "https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/";


// Evento para buscar una ciudad
formulario.addEventListener("submit", function(evento) {

    // Evitamos que el formulario recargue la página
    evento.preventDefault();

    // Obtenemos el nombre de la ciudad
    const ciudad = campoCiudad.value.trim();

    // Verificamos que no esté vacío
    if (ciudad === "") {
        mostrarMensaje("Escribe el nombre de una ciudad.", "error");
        return;
    }

    // Consultamos el clima
    consultarClima(ciudad);
});


// Evento para actualizar el pronóstico
btnActualizar.addEventListener("click", function() {

    // Volvemos a consultar la última ciudad
    if (ultimaUbicacion !== "") {
        consultarClima(ultimaUbicacion);
    }

});


// Función para consultar el clima
async function consultarClima(ciudad) {

    // Comprobamos que se haya configurado la clave
   // Comprobamos si falta configurar la clave
if (!API_KEY || API_KEY === "PEGA_AQUI_TU_NUEVA_CLAVE") {

    mostrarMensaje("Primero configura tu API Key en config.js.", "error");

    return;
}

    // Guardamos la ciudad consultada
    ultimaUbicacion = ciudad;

    // Mostramos el mensaje de carga
    mostrarMensaje("Consultando información meteorológica...", "cargando");

    // Desactivamos los botones mientras consultamos
    btnBuscar.disabled = true;
    btnActualizar.disabled = true;

    try {

        // Obtenemos la hora actual en formato Unix
        const ahora = Math.floor(Date.now() / 1000);

        // Calculamos las 24 horas anteriores
        const inicio = ahora - (24 * 60 * 60);

        // Calculamos las próximas 24 horas
        const fin = ahora + (24 * 60 * 60);

        // Codificamos el nombre de la ciudad para la URL
        const ubicacion = encodeURIComponent(ciudad);

        // Preparamos los parámetros de la consulta
        const parametros = new URLSearchParams({
            key: API_KEY,
            unitGroup: "metric",
            include: "hours,current",
            options: "useexacttimeinterval",
            lang: "es"
        });

        // Construimos la dirección completa
        const url = `${URL_API}${ubicacion}/${inicio}/${fin}?${parametros}`;

        // Realizamos la petición a Visual Crossing
        const respuesta = await fetch(url);

        // Comprobamos si la petición fue exitosa
        if (!respuesta.ok) {
            const errorServidor = await respuesta.text();
            throw new Error(errorServidor || "Error al consultar la API.");
        }

        // Convertimos la respuesta en JSON
        const datos = await respuesta.json();

        // Organizamos las horas recibidas
        const todasLasHoras = [];

        datos.days.forEach(function(dia) {

            dia.hours.forEach(function(hora) {

                // Obtenemos la fecha y hora de cada registro
                // Usamos UTC porque así solicitamos los datos.
                const fechaHora = hora.datetimeEpoch ??
                    Math.floor(Date.parse(`${dia.datetime}T${hora.datetime}Z`) / 1000);

                todasLasHoras.push({
                    ...hora,
                    datetimeEpoch: fechaHora
                });

            });

        });

        // Ordenamos las horas desde la más antigua
        todasLasHoras.sort(function(a, b) {
            return a.datetimeEpoch - b.datetimeEpoch;
        });

        // Calculamos el inicio de la hora actual
        const horaRedondeada = Math.floor(ahora / 3600) * 3600;

        // Separamos las horas anteriores
        const anteriores = todasLasHoras.filter(function(hora) {
            return hora.datetimeEpoch >= inicio &&
                   hora.datetimeEpoch < horaRedondeada;
        }).slice(-24);

        // Separamos las horas siguientes
        const siguientes = todasLasHoras.filter(function(hora) {
            return hora.datetimeEpoch >= horaRedondeada &&
                   hora.datetimeEpoch < fin;
        }).slice(0, 24);

        // Utilizamos las condiciones actuales de la API
        // Si no están disponibles, utilizamos la hora más cercana
        const climaActual = datos.currentConditions ||
            todasLasHoras.find(function(hora) {
                return hora.datetimeEpoch >= horaRedondeada;
            });

        if (!climaActual || todasLasHoras.length === 0) {
            throw new Error("No encontramos datos meteorológicos para esa ubicación.");
        }

        // Mostramos los resultados
        mostrarClima(datos, climaActual, anteriores, siguientes);

        // Mostramos el mensaje de éxito
        mostrarMensaje("Pronóstico actualizado correctamente.", "exito");

    } catch (error) {

    // Mostramos el error en la consola
    console.error("Error al consultar el clima:", error);

    // Mostramos el error en nuestra aplicación
    mostrarMensaje(
        "Error al consultar el clima: " + error.message,
        "error"
    );

} finally {

    // Activamos nuevamente los botones
    btnBuscar.disabled = false;
    btnActualizar.disabled = false;

}
}


// Función para mostrar los datos del clima
function mostrarClima(datos, actual, anteriores, siguientes) {

    // Mostramos el nombre de la ubicación
    nombreCiudad.textContent = datos.resolvedAddress;

    // Mostramos la fecha y hora de la ubicación consultada
    fechaActual.textContent = new Intl.DateTimeFormat("es-CO", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: datos.timezone
    }).format(new Date());

    // Mostramos la temperatura actual
    temperaturaActual.textContent =
        actual.temp !== undefined ? `${Math.round(actual.temp)} °C` : "-- °C";

    // Mostramos la condición meteorológica
    condicionActual.textContent = actual.conditions || "Sin información";

    // Mostramos el icono correspondiente
    iconoActual.textContent = obtenerIcono(actual.icon);

    // Mostramos la velocidad del viento
    vientoActual.textContent =
        actual.windspeed !== undefined
            ? `${actual.windspeed} km/h`
            : "No disponible";

    // Mostramos la probabilidad de lluvia
    lluviaActual.textContent =
        actual.precipprob !== undefined
            ? `${actual.precipprob}%`
            : "No disponible";

    // Mostramos las horas anteriores
    mostrarHoras(anteriores, horasAnteriores, datos.timezone);

    // Mostramos las horas futuras
    mostrarHoras(siguientes, horasSiguientes, datos.timezone);

    // Hacemos visible el panel del clima
    panelClima.hidden = false;

}


// Función para obtener un emoji según el clima
function obtenerIcono(icono) {

    const iconos = {
        "clear-day": "☀️",
        "clear-night": "🌙",
        "partly-cloudy-day": "🌤️",
        "partly-cloudy-night": "☁️",
        "cloudy": "☁️",
        "rain": "🌧️",
        "showers-day": "🌦️",
        "showers-night": "🌧️",
        "snow": "❄️",
        "sleet": "🌨️",
        "fog": "🌫️",
        "wind": "💨",
        "thunder-rain": "⛈️",
        "thunder-showers-day": "⛈️",
        "thunder-showers-night": "⛈️"
    };

    // Si no encontramos el icono, mostramos uno general
    return iconos[icono] || "🌤️";

}


// Función para mostrar las tarjetas por hora
function mostrarHoras(lista, contenedor, zonaHoraria) {

    // Limpiamos el contenido anterior
    contenedor.innerHTML = "";

    // Comprobamos si hay información
    if (lista.length === 0) {
        contenedor.innerHTML = "<p>No hay información disponible.</p>";
        return;
    }

    // Recorremos cada registro meteorológico
    lista.forEach(function(hora) {

        // Convertimos la hora a la zona horaria de la ciudad
        const horaTexto = new Intl.DateTimeFormat("es-CO", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: zonaHoraria
        }).format(new Date(hora.datetimeEpoch * 1000));

        // Obtenemos los datos
        const temperatura = hora.temp !== undefined
            ? `${Math.round(hora.temp)}°C`
            : "--";

        const lluvia = hora.precipprob !== undefined
            ? `${hora.precipprob}%`
            : "--";

        const viento = hora.windspeed !== undefined
            ? `${hora.windspeed} km/h`
            : "--";

        const condicion = hora.conditions || "Sin información";

        // Creamos la tarjeta de cada hora
        const tarjeta = document.createElement("article");
        tarjeta.classList.add("tarjeta-hora");

        tarjeta.innerHTML = `
            <p class="hora">${horaTexto}</p>

            <p class="icono-hora">
                ${obtenerIcono(hora.icon)}
            </p>

            <p class="temperatura-hora">
                ${temperatura}
            </p>

            <p class="detalle-hora">
                ${condicion}
            </p>

            <p class="detalle-hora">
                🌧️ Lluvia: ${lluvia}
            </p>

            <p class="detalle-hora">
                💨 Viento: ${viento}
            </p>
        `;

        // Agregamos la tarjeta al contenedor
        contenedor.appendChild(tarjeta);

    });

}


// Función para mostrar mensajes al usuario
function mostrarMensaje(texto, tipo) {

    mensaje.textContent = texto;

    // Cambiamos la clase según el tipo de mensaje
    mensaje.className = `mensaje ${tipo}`;

}