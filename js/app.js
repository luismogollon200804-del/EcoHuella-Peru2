/**
 * EcoHuella-Perú - Lógica interactiva local (sin servicios externos)
 * Módulos integrados:
 * - Global: Accesibilidad sincronizada (tamaño de texto y alto contraste) en las 3 páginas
 * - Pantalla 1: Movilidad sostenible (index.html)
 * - Pantalla 2: Cálculo de huella de carbono (calculo.html)
 * - Pantalla 3: Mis metas ambientales, privacidad y accesibilidad (metas.html)
 */

(function () {
  "use strict";

  const STORAGE_KEY = "ecohuella_peru_data_v1";

  const defaultState = {
    accesibilidad: {
      escalaTexto: "normal", // "normal" | "lg" | "xl"
      altoContraste: false
    },
    movilidad: {
      origen: "Mi ubicación",
      destino: "Universidad",
      distanciaKm: 8.5,
      modoSeleccionado: "bicicleta",
      prioridadIA: "sostenibilidad",
      viajesGuardados: []
    },
    calculo: {
      transporteModo: "bus",
      transporteDias: 5,
      transporteKm: 17,
      energiaEquipos: "moderado",
      energiaHabitos: "estandar",
      energiaLuz: 4,
      alimentacionCarne: "medio",
      alimentacionTipo: "mixta",
      alimentacionEnvases: "aveces",
      presupuesto: 30,
      filtroAlternativas: "todas",
      ultimoResultado: null,
      alternativasAdoptadas: [],
      alternativasDescartadas: []
    },
    metas: {
      tituloPrincipal: "Reducir un 20% mi huella de carbono en tres meses",
      porcentajeObjetivo: 20,
      plazo: "3 meses",
      enfoqueIA: "integral",
      filtroMetas: "todas",
      recomendacionesCumplidas: ["rec-transporte-semanal"],
      recomendacionesDescartadas: [],
      metasPersonales: [
        {
          id: "meta-user-1",
          titulo: "Usar bicicleta o bus al menos 3 veces por semana para ir a clases",
          categoria: "Movilidad",
          prioridad: "alta",
          completada: false
        },
        {
          id: "meta-user-2",
          titulo: "Llevar tomatodo reutilizable y evitar botellas plásticas en el campus",
          categoria: "Plásticos y residuos",
          prioridad: "media",
          completada: false
        }
      ],
      privacidad: {
        guardarLocal: true,
        personalizarIA: true,
        compartirAnonimo: false
      }
    }
  };

  function cargarEstado() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        accesibilidad: {
          ...defaultState.accesibilidad,
          ...(parsed.accesibilidad || {})
        },
        movilidad: {
          ...defaultState.movilidad,
          ...(parsed.movilidad || {})
        },
        calculo: {
          ...defaultState.calculo,
          ...(parsed.calculo || {})
        },
        metas: {
          ...defaultState.metas,
          ...(parsed.metas || {}),
          privacidad: {
            ...defaultState.metas.privacidad,
            ...((parsed.metas && parsed.metas.privacidad) || {})
          }
        }
      };
    } catch (error) {
      return structuredClone(defaultState);
    }
  }

  function guardarEstado(estado) {
    try {
      if (estado.metas && estado.metas.privacidad && estado.metas.privacidad.guardarLocal === false) {
        const minimo = {
          accesibilidad: estado.accesibilidad,
          metas: {
            privacidad: estado.metas.privacidad
          }
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(minimo));
        return;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    } catch (error) {
      // Continuar sin interrupción si localStorage está restringido
    }
  }

  function escaparHTML(texto) {
    const div = document.createElement("div");
    div.textContent = texto;
    return div.innerHTML;
  }

  /* ========================================================================
     GLOBAL: ACCESIBILIDAD SINCRONIZADA EN LAS TRES PÁGINAS
     ======================================================================== */
  function aplicarPreferenciasAccesibilidad(accesibilidad) {
    const htmlEl = document.documentElement;
    htmlEl.classList.remove("text-scale-lg", "text-scale-xl", "high-contrast");

    if (accesibilidad.escalaTexto === "lg") {
      htmlEl.classList.add("text-scale-lg");
    } else if (accesibilidad.escalaTexto === "xl") {
      htmlEl.classList.add("text-scale-xl");
    }

    if (accesibilidad.altoContraste) {
      htmlEl.classList.add("high-contrast");
    }

    const etiquetasEscala = {
      normal: "Tamaño texto: Normal",
      lg: "Tamaño texto: Grande (+)",
      xl: "Tamaño texto: Muy grande (++)"
    };

    document.querySelectorAll("[data-global-text-scale]").forEach((btn) => {
      btn.textContent = etiquetasEscala[accesibilidad.escalaTexto] || "Tamaño texto: Normal";
    });

    const contrasteActivo = Boolean(accesibilidad.altoContraste);
    document.querySelectorAll("[data-global-contrast]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(contrasteActivo));
      btn.textContent = contrasteActivo
        ? "Alto contraste: Activado"
        : "Alto contraste: Desactivado";
    });
  }

  function initAccesibilidadGlobal(estado) {
    aplicarPreferenciasAccesibilidad(estado.accesibilidad);

    document.querySelectorAll("[data-global-text-scale]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ciclo = { normal: "lg", lg: "xl", xl: "normal" };
        estado.accesibilidad.escalaTexto = ciclo[estado.accesibilidad.escalaTexto] || "lg";
        aplicarPreferenciasAccesibilidad(estado.accesibilidad);
        guardarEstado(estado);
      });
    });

    document.querySelectorAll("[data-global-contrast]").forEach((btn) => {
      btn.addEventListener("click", () => {
        estado.accesibilidad.altoContraste = !estado.accesibilidad.altoContraste;
        aplicarPreferenciasAccesibilidad(estado.accesibilidad);
        guardarEstado(estado);
      });
    });
  }

  /* ========================================================================
     PANTALLA 1: MOVILIDAD SOSTENIBLE (index.html)
     ======================================================================== */
  function estimarDistanciaKm(origen, destino) {
    const o = origen.trim().toLowerCase();
    const d = destino.trim().toLowerCase();

    if (o === "mi ubicación" && d === "universidad") {
      return 8.5;
    }

    const textoCombinado = `${o}|${d}`;
    let hash = 0;
    for (let i = 0; i < textoCombinado.length; i++) {
      hash = (hash * 31 + textoCombinado.charCodeAt(i)) % 140;
    }
    const km = 3.5 + hash / 10;
    return Number(km.toFixed(1));
  }

  function calcularOpciones(distanciaKm) {
    return {
      bicicleta: {
        nombre: "Bicicleta",
        co2: 0.0,
        tiempoMin: Math.max(10, Math.round((distanciaKm / 19) * 60)),
        costo: 0.0
      },
      bus: {
        nombre: "Bus",
        co2: Number((distanciaKm * 0.064).toFixed(2)),
        tiempoMin: Math.max(14, Math.round((distanciaKm / 15) * 60)),
        costo: distanciaKm > 12 ? 3.5 : 2.5
      },
      auto: {
        nombre: "Auto",
        co2: Number((distanciaKm * 0.22).toFixed(2)),
        tiempoMin: Math.max(12, Math.round((distanciaKm / 18) * 60)),
        costo: Number((2.5 + distanciaKm * 1.02).toFixed(2))
      }
    };
  }

  function generarExplicacionIA(prioridad, modoActual, distanciaKm, opciones, origen, destino) {
    const ahorroBici = opciones.auto.co2.toFixed(2);
    const ahorroBus = (opciones.auto.co2 - opciones.bus.co2).toFixed(2);

    if (prioridad === "sostenibilidad") {
      return {
        titulo: "¿Por qué conviene elegir Bicicleta en este trayecto?",
        cuerpo: `Para el recorrido de ${distanciaKm} km entre ${origen} y ${destino}, la bicicleta produce 0.00 kg de CO₂ y evita ${ahorroBici} kg de CO₂ frente al auto. Además, elimina el gasto de pasajes o combustible (S/ 0.00).`
      };
    }

    if (prioridad === "equilibrio") {
      return {
        titulo: "¿Por qué evaluar Bicicleta o Bus según tu horario?",
        cuerpo: `En un tramo de ${distanciaKm} km, la bicicleta toma ${opciones.bicicleta.tiempoMin} min sin costo, mientras que el bus toma ${opciones.bus.tiempoMin} min por S/ ${opciones.bus.costo.toFixed(2)}, reduciendo ${ahorroBus} kg de CO₂ respecto al auto.`
      };
    }

    return {
      titulo: "¿Cuándo conviene elegir Bus frente al Auto particular?",
      cuerpo: `Si llevas mochila pesada, hay lluvia o prefieres viajar cubierto entre ${origen} y ${destino}, el bus reduce en ${Math.round(((opciones.auto.co2 - opciones.bus.co2) / opciones.auto.co2) * 100)}% las emisiones frente al auto y evita buscar estacionamiento en el campus.`
    };
  }

  function obtenerRutasSeguras(modo, origen, destino) {
    const rutasPorModo = {
      bicicleta: [
        {
          titulo: "Corredor Ciclovía Universitaria Principal",
          detalle: `Tramo segregado desde ${origen} con señalización horizontal, bolardos reflectantes y acceso directo al biciestacionamiento de ${destino}.`,
          etiqueta: "Ciclovía segregada · Iluminación alta"
        },
        {
          titulo: "Ruta Vecinal de Tráfico Calmado (Zona 30)",
          detalle: `Calles internas paralelas a las avenidas principales con prioridad ciclista y menor flujo de transporte pesado.`,
          etiqueta: "Velocidad máx. 30 km/h · Bajo flujo vehicular"
        }
      ],
      bus: [
        {
          titulo: "Corredor Troncal con Paradero Autorizado",
          detalle: `Abordaje en paradero formal cercano a ${origen} con carril exclusivo en hora punta hasta la puerta principal de ${destino}.`,
          etiqueta: "Carril segregado · Paraderos iluminados"
        },
        {
          titulo: "Ruta Alimentadora + Caminata Segura",
          detalle: `Conexión directa con descenso a 2 cuadras de ${destino} por veredas amplias y cruce semaforizado.`,
          etiqueta: "Cruce peatonal seguro · Frecuencia cada 8 min"
        }
      ],
      auto: [
        {
          titulo: "Vía Colectora de Flujo Moderado (Carpooling)",
          detalle: `Ruta sugerida desde ${origen} hacia ${destino} evitando cuellos de botella. Compartir el auto con 2 compañeros reduce la huella por persona en 66%.`,
          etiqueta: "Ideal para viaje compartido universitario"
        },
        {
          titulo: "Acceso Vehicular con Zona de Desembarque",
          detalle: `Ingreso ordenado por puerta lateral de ${destino} para evitar congestión en el frontis principal.`,
          etiqueta: "Menor tiempo en ralentí"
        }
      ]
    };

    return rutasPorModo[modo] || rutasPorModo.bicicleta;
  }

  function initMovilidad(estado) {
    const formRecorrido = document.getElementById("form-recorrido");
    const inputOrigen = document.getElementById("input-origen");
    const inputDestino = document.getElementById("input-destino");
    const feedbackRutaValidacion = document.getElementById("feedback-ruta-validacion");
    const distanciaTexto = document.getElementById("distancia-texto");
    const resumenRutaActual = document.getElementById("resumen-ruta-actual");

    const cards = document.querySelectorAll(".option-card");
    const selectButtons = document.querySelectorAll("[data-select-mode]");

    const btnRutasSeguras = document.getElementById("btn-rutas-seguras");
    const btnCerrarRutas = document.getElementById("btn-cerrar-rutas");
    const panelRutasSeguras = document.getElementById("panel-rutas-seguras");
    const contenidoRutasSeguras = document.getElementById("contenido-rutas-seguras");

    const btnRegistrarViaje = document.getElementById("btn-registrar-viaje");
    const feedbackRegistro = document.getElementById("feedback-registro");

    const selectPrioridadIA = document.getElementById("select-prioridad-ia");
    const iaTituloSugerencia = document.getElementById("ia-titulo-sugerencia");
    const iaExplicacion = document.getElementById("ia-explicacion");

    inputOrigen.value = estado.movilidad.origen;
    inputDestino.value = estado.movilidad.destino;
    selectPrioridadIA.value = estado.movilidad.prioridadIA;

    function renderizarTodo() {
      const { origen, destino, distanciaKm, modoSeleccionado, prioridadIA } = estado.movilidad;
      const opciones = calcularOpciones(distanciaKm);

      distanciaTexto.textContent = `${distanciaKm.toFixed(1)} km`;
      resumenRutaActual.innerHTML = `Trayecto: <strong>${escaparHTML(origen)}</strong> → <strong>${escaparHTML(destino)}</strong>`;

      ["bicicleta", "bus", "auto"].forEach((modo) => {
        const datos = opciones[modo];
        document.getElementById(`co2-${modo}`).textContent = `${datos.co2.toFixed(2)} kg CO₂`;
        document.getElementById(`tiempo-${modo}`).textContent = `${datos.tiempoMin} min`;
        document.getElementById(`costo-${modo}`).textContent = `S/ ${datos.costo.toFixed(2)}`;

        const card = document.getElementById(`card-${modo}`);
        const badge = document.getElementById(`badge-${modo}`);
        const btn = card.querySelector("[data-select-mode]");
        const esSeleccionada = modo === modoSeleccionado;

        card.classList.toggle("is-selected", esSeleccionada);
        btn.classList.toggle("is-active", esSeleccionada);
        btn.setAttribute("aria-pressed", String(esSeleccionada));

        if (esSeleccionada) {
          badge.textContent = "Seleccionada";
          btn.textContent = "Alternativa seleccionada";
        } else {
          badge.textContent = modo === "auto" ? "Referencia base" : "Disponible";
          btn.textContent = `Elegir ${datos.nombre.toLowerCase()}`;
        }
      });

      const actual = opciones[modoSeleccionado];
      const auto = opciones.auto;
      const ahorroCo2 = Math.max(0, Number((auto.co2 - actual.co2).toFixed(2)));
      const porcentaje = auto.co2 > 0 ? Math.round((ahorroCo2 / auto.co2) * 100) : 0;
      const ahorroDineroSemanal = Math.max(0, (auto.costo - actual.costo) * 5);
      const ahorroCo2Semanal = ahorroCo2 * 5;

      document.getElementById("pill-modo-impacto").textContent = `Opción actual: ${actual.nombre}`;
      document.getElementById("co2-ahorrado").textContent =
        modoSeleccionado === "auto"
          ? "0.00 kg CO₂ (Referencia)"
          : `${ahorroCo2.toFixed(2)} kg CO₂ menos`;
      document.getElementById("porcentaje-ahorro").textContent = `${porcentaje}% de reducción`;

      const impactoDesc = document.getElementById("impacto-descripcion");
      if (modoSeleccionado === "auto") {
        impactoDesc.innerHTML = `Actualmente seleccionaste <strong>Auto</strong> para ir de ${escaparHTML(origen)} a ${escaparHTML(destino)}. Esta es la línea base de emisiones (${auto.co2.toFixed(2)} kg CO₂).`;
      } else {
        impactoDesc.innerHTML = `Al elegir <strong>${actual.nombre}</strong> en lugar de Auto para ir de ${escaparHTML(origen)} a ${escaparHTML(destino)}, evitas <strong>${ahorroCo2.toFixed(2)} kg de CO₂</strong> en este recorrido.`;
      }

      const maxCo2 = Math.max(auto.co2, 0.1);
      document.getElementById("bar-val-bicicleta").textContent = `${opciones.bicicleta.co2.toFixed(2)} kg`;
      document.getElementById("bar-val-bus").textContent = `${opciones.bus.co2.toFixed(2)} kg`;
      document.getElementById("bar-val-auto").textContent = `${opciones.auto.co2.toFixed(2)} kg`;

      document.getElementById("bar-fill-bicicleta").style.width = `${Math.max(4, (opciones.bicicleta.co2 / maxCo2) * 100)}%`;
      document.getElementById("bar-fill-bus").style.width = `${Math.max(8, (opciones.bus.co2 / maxCo2) * 100)}%`;
      document.getElementById("bar-fill-auto").style.width = "100%";

      document.getElementById("ahorro-semanal-co2").textContent = `${ahorroCo2Semanal.toFixed(2)} kg CO₂`;
      document.getElementById("ahorro-semanal-soles").textContent = `S/ ${ahorroDineroSemanal.toFixed(2)}`;

      const ia = generarExplicacionIA(prioridadIA, modoSeleccionado, distanciaKm, opciones, origen, destino);
      iaTituloSugerencia.textContent = ia.titulo;
      iaExplicacion.textContent = ia.cuerpo;

      if (!panelRutasSeguras.hidden) {
        renderizarRutasSeguras();
      }
    }

    function renderizarRutasSeguras() {
      const { modoSeleccionado, origen, destino } = estado.movilidad;
      const rutas = obtenerRutasSeguras(modoSeleccionado, origen, destino);

      contenidoRutasSeguras.innerHTML = rutas
        .map(
          (ruta) => `
          <article class="route-item-card">
            <h4>${escaparHTML(ruta.titulo)}</h4>
            <p>${escaparHTML(ruta.detalle)}</p>
            <span class="route-meta-tag">${escaparHTML(ruta.etiqueta)}</span>
          </article>
        `
        )
        .join("");
    }

    function seleccionarModo(nuevoModo) {
      if (!["bicicleta", "bus", "auto"].includes(nuevoModo)) return;
      estado.movilidad.modoSeleccionado = nuevoModo;
      guardarEstado(estado);
      feedbackRegistro.textContent = "";
      renderizarTodo();
    }

    formRecorrido.addEventListener("submit", (event) => {
      event.preventDefault();
      const origenLimpio = inputOrigen.value.trim() || "Mi ubicación";
      const destinoLimpio = inputDestino.value.trim() || "Universidad";

      // Prevención de errores: evitar origen y destino idénticos
      if (origenLimpio.toLowerCase() === destinoLimpio.toLowerCase()) {
        feedbackRutaValidacion.hidden = false;
        feedbackRutaValidacion.textContent =
          "Aviso: El punto de origen y el destino no pueden ser iguales. Ingresa ubicaciones distintas para estimar el trayecto.";
        inputDestino.focus();
        return;
      }

      feedbackRutaValidacion.hidden = true;
      feedbackRutaValidacion.textContent = "";

      inputOrigen.value = origenLimpio;
      inputDestino.value = destinoLimpio;

      estado.movilidad.origen = origenLimpio;
      estado.movilidad.destino = destinoLimpio;
      estado.movilidad.distanciaKm = estimarDistanciaKm(origenLimpio, destinoLimpio);

      guardarEstado(estado);
      renderizarTodo();
    });

    selectButtons.forEach((btn) => {
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        seleccionarModo(btn.dataset.selectMode);
      });
    });

    cards.forEach((card) => {
      card.addEventListener("click", () => {
        seleccionarModo(card.dataset.mode);
      });
    });

    btnRutasSeguras.addEventListener("click", () => {
      const estaOculto = panelRutasSeguras.hidden;
      panelRutasSeguras.hidden = !estaOculto;
      btnRutasSeguras.setAttribute("aria-expanded", String(estaOculto));
      btnRutasSeguras.textContent = estaOculto ? "Ocultar rutas seguras" : "Ver rutas seguras";

      if (estaOculto) {
        renderizarRutasSeguras();
        panelRutasSeguras.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    btnCerrarRutas.addEventListener("click", () => {
      panelRutasSeguras.hidden = true;
      btnRutasSeguras.setAttribute("aria-expanded", "false");
      btnRutasSeguras.textContent = "Ver rutas seguras";
      btnRutasSeguras.focus();
    });

    selectPrioridadIA.addEventListener("change", () => {
      estado.movilidad.prioridadIA = selectPrioridadIA.value;
      guardarEstado(estado);
      renderizarTodo();
    });

    btnRegistrarViaje.addEventListener("click", () => {
      const { origen, destino, distanciaKm, modoSeleccionado } = estado.movilidad;
      const opciones = calcularOpciones(distanciaKm);
      const ahorroCo2 = Math.max(0, Number((opciones.auto.co2 - opciones[modoSeleccionado].co2).toFixed(2)));

      estado.movilidad.viajesGuardados.unshift({
        fecha: new Date().toLocaleDateString("es-PE"),
        origen,
        destino,
        modo: opciones[modoSeleccionado].nombre,
        ahorroCo2
      });

      estado.movilidad.viajesGuardados = estado.movilidad.viajesGuardados.slice(0, 15);
      guardarEstado(estado);

      feedbackRegistro.textContent = `✓ Trayecto en ${opciones[modoSeleccionado].nombre} guardado (${ahorroCo2.toFixed(2)} kg CO₂ ahorrados).`;
    });

    renderizarTodo();
  }

  /* ========================================================================
     PANTALLA 2: CÁLCULO DE HUELLA DE CARBONO (calculo.html)
     ======================================================================== */
  function calcularEmisionesPersonales(datos) {
    const factoresTransporte = {
      bicicleta: 0.0,
      bus: 0.064,
      carpooling: 0.085,
      auto: 0.22
    };
    const factorT = factoresTransporte[datos.transporteModo] ?? 0.064;
    const kmSemanales = Math.max(0, Number(datos.transporteDias)) * Math.max(0, Number(datos.transporteKm));
    const co2Transporte = Number((kmSemanales * factorT).toFixed(2));

    const baseEquipos = {
      bajo: 1.1,
      moderado: 2.3,
      intensivo: 3.9
    };
    const factorHabitos = {
      eficiente: 0.8,
      estandar: 1.0,
      alto: 1.45
    };
    const horasLuz = Math.max(0, Number(datos.energiaLuz));
    const co2Luz = horasLuz * 7 * 0.035;
    const co2Energia = Number(
      (((baseEquipos[datos.energiaEquipos] || 2.3) + co2Luz) * (factorHabitos[datos.energiaHabitos] || 1.0)).toFixed(2)
    );

    const baseCarne = {
      ninguno: 4.8,
      bajo: 8.5,
      medio: 13.8,
      alto: 20.5
    };
    const extraTipo = {
      fresca: 0.0,
      mixta: 2.4,
      procesada: 5.2
    };
    const extraEnvases = {
      siempre: 0.0,
      aveces: 1.3,
      nunca: 2.8
    };
    const co2Alimentacion = Number(
      ((baseCarne[datos.alimentacionCarne] ?? 13.8) +
        (extraTipo[datos.alimentacionTipo] ?? 2.4) +
        (extraEnvases[datos.alimentacionEnvases] ?? 1.3)).toFixed(2)
    );

    const totalSemanal = Number((co2Transporte + co2Energia + co2Alimentacion).toFixed(2));
    const totalMensual = Number((totalSemanal * 4.3).toFixed(1));

    return {
      transporte: co2Transporte,
      energia: co2Energia,
      alimentacion: co2Alimentacion,
      totalSemanal,
      totalMensual
    };
  }

  function generarAlternativasSostenibles(datos, emisiones) {
    const presupuesto = Math.max(0, Number(datos.presupuesto));
    const alternativas = [];

    if (datos.transporteModo === "auto" || datos.transporteModo === "carpooling") {
      const ahorroCo2 = Number((emisiones.transporte * 0.65).toFixed(2));
      const ahorroEconomico = Math.round(datos.transporteDias * 6);
      alternativas.push({
        id: "alt-transporte-bus-bici",
        categoria: "Transporte",
        titulo: "Combinar Bus troncal o Bicicleta 3 días/semana",
        descripcion: "Sustituye los traslados individuales en auto por transporte público o bicicleta en días sin carga pesada.",
        reduccionCo2: ahorroCo2,
        costoSemanal: 0,
        textoCosto: `Ahorro neto de ~S/ ${ahorroEconomico} / sem`,
        seAjusta: true
      });
    } else if (datos.transporteModo === "bus") {
      const ahorroCo2 = Number((emisiones.transporte * 0.4).toFixed(2));
      alternativas.push({
        id: "alt-transporte-bici-parcial",
        categoria: "Transporte",
        titulo: "Usar Bicicleta o caminata 2 días por semana",
        descripcion: "Reemplaza dos viajes de bus por movilidad activa utilizando las ciclovías universitarias.",
        reduccionCo2: ahorroCo2,
        costoSemanal: 0,
        textoCosto: "S/ 0.00 (Ahorras ~S/ 5.00 en pasajes)",
        seAjusta: true
      });
    } else {
      alternativas.push({
        id: "alt-transporte-mantener",
        categoria: "Transporte",
        titulo: "Mantener movilidad activa y sumar viajes grupales",
        descripcion: "Tu desplazamiento ya es de cero emisiones directas. Invita a compañeros de ruta a usar ciclovías.",
        reduccionCo2: 0.5,
        costoSemanal: 0,
        textoCosto: "S/ 0.00 · Sin gasto adicional",
        seAjusta: true
      });
    }

    if (datos.energiaHabitos !== "eficiente" || datos.energiaEquipos === "intensivo") {
      const ahorroEnergia = Number((emisiones.energia * 0.28).toFixed(2));
      const costoRegleta = 22;
      const seAjusta = costoRegleta <= presupuesto;
      alternativas.push({
        id: "alt-energia-regleta",
        categoria: "Energía",
        titulo: "Regleta con interruptor y modo ahorro en laptop",
        descripcion: "Elimina el consumo fantasma nocturno de cargadores, monitores y parlantes con un solo apagado.",
        reduccionCo2: ahorroEnergia,
        costoSemanal: costoRegleta,
        textoCosto: `Inversión única: S/ ${costoRegleta.toFixed(2)}`,
        seAjusta
      });
    } else {
      const ahorroEnergia = Number((emisiones.energia * 0.15).toFixed(2));
      alternativas.push({
        id: "alt-energia-luz-natural",
        categoria: "Energía",
        titulo: "Reorganizar estudio en horario de luz natural",
        descripcion: "Reduce 2 horas diarias de iluminación artificial ubicando tu escritorio cerca de una ventana.",
        reduccionCo2: ahorroEnergia,
        costoSemanal: 0,
        textoCosto: "S/ 0.00 · Reduce tu recibo eléctrico",
        seAjusta: true
      });
    }

    if (datos.alimentacionCarne === "alto" || datos.alimentacionCarne === "medio") {
      const ahorroComida = Number((emisiones.alimentacion * 0.32).toFixed(2));
      alternativas.push({
        id: "alt-comida-menestras",
        categoria: "Alimentación",
        titulo: "2 días de menú universitario basado en menestras",
        descripcion: "Cambia dos platos de carne roja por lentejas, quinua o garbanzos de producción nacional.",
        reduccionCo2: ahorroComida,
        costoSemanal: 0,
        textoCosto: "S/ 0.00 (Suele ser S/ 4 a S/ 6 más económico)",
        seAjusta: true
      });
    } else {
      const costoKit = 28;
      const seAjusta = costoKit <= presupuesto;
      const ahorroEnvases = Number(Math.max(1.2, emisiones.alimentacion * 0.18).toFixed(2));
      alternativas.push({
        id: "alt-comida-kit",
        categoria: "Alimentación",
        titulo: "Kit reutilizable: tomatodo y táper hermético",
        descripcion: "Evita botellas plásticas y envases descartables de tecnopor o cartón en cafeterías del campus.",
        reduccionCo2: ahorroEnvases,
        costoSemanal: costoKit,
        textoCosto: `Inversión única: S/ ${costoKit.toFixed(2)}`,
        seAjusta
      });
    }

    return alternativas;
  }

  function initCalculo(estado) {
    const formHuella = document.getElementById("form-huella");
    const seccionResultados = document.getElementById("seccion-resultados");
    const btnSincronizarMovilidad = document.getElementById("btn-sincronizar-movilidad");
    const btnReiniciarCalculo = document.getElementById("btn-reiniciar-calculo");
    const btnEditarRespuestas = document.getElementById("btn-editar-respuestas");
    const btnGuardarCalculo = document.getElementById("btn-guardar-calculo");
    const feedbackCalculo = document.getElementById("feedback-calculo");
    const feedbackValidacionCalculo = document.getElementById("feedback-validacion-calculo");

    const selectFiltroAlternativas = document.getElementById("select-filtro-alternativas");
    const barraRestaurarAlternativas = document.getElementById("barra-restaurar-alternativas");
    const textoAlternativasDescartadas = document.getElementById("texto-alternativas-descartadas");
    const btnRestaurarAlternativas = document.getElementById("btn-restaurar-alternativas");

    const campos = {
      transporteModo: document.getElementById("calc-transporte-modo"),
      transporteDias: document.getElementById("calc-transporte-dias"),
      transporteKm: document.getElementById("calc-transporte-km"),
      energiaEquipos: document.getElementById("calc-energia-equipos"),
      energiaHabitos: document.getElementById("calc-energia-habitos"),
      energiaLuz: document.getElementById("calc-energia-luz"),
      alimentacionCarne: document.getElementById("calc-alimentacion-carne"),
      alimentacionTipo: document.getElementById("calc-alimentacion-tipo"),
      alimentacionEnvases: document.getElementById("calc-alimentacion-envases"),
      presupuesto: document.getElementById("calc-presupuesto")
    };

    const definicionesTerminos = {
      co2e: "<strong>kg CO₂e (kilogramos de dióxido de carbono equivalente):</strong> Es la unidad estándar para medir el impacto climático de distintos gases de efecto invernadero expresados como si fueran CO₂.",
      huella: "<strong>Huella de carbono:</strong> Es la suma total de gases de efecto invernadero que generan tus actividades diarias (moverte, usar electricidad y alimentarte).",
      factor: "<strong>Factor de emisión:</strong> Es un valor referencial que indica cuánto CO₂ se libera por cada unidad de actividad (por ejemplo, por cada kilómetro recorrido en bus o en auto).",
      fantasma: "<strong>Consumo fantasma:</strong> Es la energía que siguen consumiendo los cargadores, televisores o computadoras cuando están enchufados pero apagados o en reposo."
    };

    let pasoAsistenteActual = "guia";
    let ultimasEmisiones = null;
    let ultimasAlternativas = [];

    function poblarFormularioDesdeEstado() {
      const c = estado.calculo;
      campos.transporteModo.value = c.transporteModo;
      campos.transporteDias.value = String(c.transporteDias);
      campos.transporteKm.value = String(c.transporteKm);
      campos.energiaEquipos.value = c.energiaEquipos;
      campos.energiaHabitos.value = c.energiaHabitos;
      campos.energiaLuz.value = String(c.energiaLuz);
      campos.alimentacionCarne.value = c.alimentacionCarne;
      campos.alimentacionTipo.value = c.alimentacionTipo;
      campos.alimentacionEnvases.value = c.alimentacionEnvases;
      campos.presupuesto.value = String(c.presupuesto);
      selectFiltroAlternativas.value = c.filtroAlternativas || "todas";
    }

    function leerYValidarFormulario() {
      const avisos = [];

      let km = Number(campos.transporteKm.value);
      if (Number.isNaN(km) || km < 1) {
        km = 1;
        avisos.push("La distancia diaria mínima es 1 km.");
      } else if (km > 120) {
        km = 120;
        avisos.push("La distancia diaria se ajustó al máximo referencial de 120 km.");
      }
      campos.transporteKm.value = String(km);

      let horasLuz = Number(campos.energiaLuz.value);
      if (Number.isNaN(horasLuz) || horasLuz < 0) {
        horasLuz = 0;
        avisos.push("Las horas de iluminación no pueden ser negativas.");
      } else if (horasLuz > 24) {
        horasLuz = 24;
        avisos.push("Las horas diarias de iluminación se ajustaron al máximo de 24 horas.");
      }
      campos.energiaLuz.value = String(horasLuz);

      let presupuesto = Number(campos.presupuesto.value);
      if (Number.isNaN(presupuesto) || presupuesto < 0) {
        presupuesto = 0;
        avisos.push("El presupuesto disponible se ajustó a S/ 0.");
      }
      campos.presupuesto.value = String(presupuesto);

      if (avisos.length > 0) {
        feedbackValidacionCalculo.hidden = false;
        feedbackValidacionCalculo.textContent = `Prevención de errores: ${avisos.join(" ")}`;
      } else {
        feedbackValidacionCalculo.hidden = true;
        feedbackValidacionCalculo.textContent = "";
      }

      return {
        transporteModo: campos.transporteModo.value,
        transporteDias: Math.max(1, Number(campos.transporteDias.value) || 5),
        transporteKm: km,
        energiaEquipos: campos.energiaEquipos.value,
        energiaHabitos: campos.energiaHabitos.value,
        energiaLuz: horasLuz,
        alimentacionCarne: campos.alimentacionCarne.value,
        alimentacionTipo: campos.alimentacionTipo.value,
        alimentacionEnvases: campos.alimentacionEnvases.value,
        presupuesto
      };
    }

    function actualizarAsistenteIA(paso, datos, emisiones, alternativas) {
      pasoAsistenteActual = paso;
      const tituloEl = document.getElementById("asistente-titulo");
      const cuerpoEl = document.getElementById("asistente-cuerpo");
      document.getElementById("asistente-presupuesto-ref").textContent = `S/ ${datos.presupuesto.toFixed(2)}`;

      document.querySelectorAll("[data-assistant-step]").forEach((tab) => {
        const activo = tab.dataset.assistantStep === paso;
        tab.classList.toggle("is-active", activo);
        tab.setAttribute("aria-selected", String(activo));
      });

      const rubros = [
        { nombre: "Transporte", valor: emisiones.transporte },
        { nombre: "Consumo de energía", valor: emisiones.energia },
        { nombre: "Alimentación", valor: emisiones.alimentacion }
      ].sort((a, b) => b.valor - a.valor);

      const mayor = rubros[0];
      const viables = alternativas.filter((alt) => alt.seAjusta);

      if (paso === "guia") {
        tituloEl.textContent = "Paso 1: Tu ruta de acción personalizada";
        cuerpoEl.innerHTML = `
          <p>Para reducir tu huella sin afectar tus estudios ni tu bolsillo, sigue estos 3 pasos:</p>
          <ol class="assistant-list">
            <li><strong>Prioriza ${escaparHTML(mayor.nombre)}:</strong> Es tu mayor fuente actual con <strong>${mayor.valor.toFixed(2)} kg CO₂e/sem</strong>.</li>
            <li><strong>Filtra por presupuesto:</strong> De las alternativas sugeridas abajo, <strong>${viables.length}</strong> se ajustan a tus <strong>S/ ${datos.presupuesto.toFixed(2)}</strong> disponibles.</li>
            <li><strong>Acepta o rechaza libremente:</strong> Puedes adoptar las opciones que te convengan o descartar las que no se adapten a tu rutina.</li>
          </ol>
        `;
      } else if (paso === "explicacion") {
        const diferenciaPromedio = Number((28.5 - emisiones.totalSemanal).toFixed(2));
        const textoComparativo =
          diferenciaPromedio >= 0
            ? `estás <strong>${diferenciaPromedio.toFixed(2)} kg CO₂e por debajo</strong> del promedio referencial universitario (28.5 kg CO₂e/sem).`
            : `superas en <strong>${Math.abs(diferenciaPromedio).toFixed(2)} kg CO₂e</strong> el promedio referencial universitario (28.5 kg CO₂e/sem).`;

        tituloEl.textContent = "Paso 2: Lectura clara de tus resultados";
        cuerpoEl.innerHTML = `
          <p>Tu actividad semanal suma <strong>${emisiones.totalSemanal.toFixed(2)} kg CO₂e</strong>, lo que significa que ${textoComparativo}</p>
          <ul class="assistant-list">
            <li><strong>Transporte (${emisiones.transporte.toFixed(2)} kg):</strong> Calculado sobre ${datos.transporteDias * datos.transporteKm} km semanales.</li>
            <li><strong>Energía (${emisiones.energia.toFixed(2)} kg):</strong> Refleja tus horas de estudio con pantalla e iluminación.</li>
            <li><strong>Alimentación (${emisiones.alimentacion.toFixed(2)} kg):</strong> Considera frecuencia de carnes y uso de envases.</li>
          </ul>
        `;
      } else {
        tituloEl.textContent = "Paso 3: Guía rápida de conceptos ambientales";
        cuerpoEl.innerHTML = `
          <p>En los reportes ambientales se usan unidades técnicas para comparar actividades distintas en una misma escala.</p>
          <p>Selecciona cualquiera de los botones inferiores (<strong>kg CO₂e</strong>, <strong>Huella de carbono</strong>, <strong>Factor de emisión</strong> o <strong>Consumo fantasma</strong>) para leer su significado en lenguaje sencillo.</p>
        `;
      }
    }

    function renderizarAlternativasFiltradas(datos, alternativas) {
      const descartadas = estado.calculo.alternativasDescartadas || [];
      const filtro = estado.calculo.filtroAlternativas || "todas";

      const visibles = alternativas.filter((alt) => {
        if (descartadas.includes(alt.id)) return false;
        if (filtro === "viables") return alt.seAjusta;
        if (filtro === "sin-costo") return alt.costoSemanal === 0;
        return true;
      });

      const ocultasCount = alternativas.filter((alt) => descartadas.includes(alt.id)).length;
      if (ocultasCount > 0) {
        barraRestaurarAlternativas.hidden = false;
        textoAlternativasDescartadas.textContent =
          ocultasCount === 1
            ? "Has rechazado 1 recomendación."
            : `Has rechazado ${ocultasCount} recomendaciones.`;
      } else {
        barraRestaurarAlternativas.hidden = true;
      }

      const ahorroTotalViable = visibles
        .filter((a) => a.seAjusta)
        .reduce((acc, item) => acc + item.reduccionCo2, 0);

      document.getElementById("ahorro-total-viable").textContent = `-${ahorroTotalViable.toFixed(2)} kg CO₂e / sem`;

      const gridAlternativas = document.getElementById("grid-alternativas");
      if (visibles.length === 0) {
        gridAlternativas.innerHTML = `
          <article class="option-card" style="grid-column: 1 / -1;">
            <p class="alt-description">No hay alternativas visibles con el filtro actual o todas fueron rechazadas. Cambia el filtro o restaura las sugerencias.</p>
          </article>
        `;
        return;
      }

      gridAlternativas.innerHTML = visibles
        .map((alt) => {
          const adoptada = estado.calculo.alternativasAdoptadas.includes(alt.id);
          const clasePresupuesto = alt.seAjusta ? "budget-fit-ok" : "budget-fit-over";
          const textoPresupuesto = alt.seAjusta
            ? "✓ Se ajusta a tu presupuesto"
            : "Supera tu presupuesto actual";

          return `
            <article class="option-card ${adoptada ? "is-selected" : ""}">
              <div>
                <div class="card-top">
                  <span class="status-badge">${escaparHTML(alt.categoria)}</span>
                  <span class="budget-fit-badge ${clasePresupuesto}">${textoPresupuesto}</span>
                </div>
                <h4 class="mode-title" style="margin-top: 12px;">${escaparHTML(alt.titulo)}</h4>
                <p class="alt-description" style="margin-top: 8px;">${escaparHTML(alt.descripcion)}</p>
              </div>

              <div>
                <div class="co2-highlight" style="margin-bottom: 14px;">
                  <span class="metric-label">Reducción estimada de impacto</span>
                  <strong class="co2-value">-${alt.reduccionCo2.toFixed(2)} kg CO₂e / sem</strong>
                </div>

                <dl class="metrics-list" style="margin-bottom: 14px;">
                  <div class="metric-row">
                    <dt>Impacto económico</dt>
                    <dd>${escaparHTML(alt.textoCosto)}</dd>
                  </div>
                </dl>

                <div class="card-decision-row">
                  <button
                    type="button"
                    class="btn btn-select ${adoptada ? "is-active" : ""}"
                    data-toggle-alt="${escaparHTML(alt.id)}"
                    aria-pressed="${adoptada}"
                  >
                    ${adoptada ? "✓ Aceptada en mi plan" : "Seleccionar alternativa"}
                  </button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    data-dismiss-alt="${escaparHTML(alt.id)}"
                    aria-label="Rechazar alternativa: ${escaparHTML(alt.titulo)}"
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      gridAlternativas.querySelectorAll("[data-toggle-alt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const altId = btn.dataset.toggleAlt;
          const lista = estado.calculo.alternativasAdoptadas;
          const idx = lista.indexOf(altId);
          if (idx >= 0) {
            lista.splice(idx, 1);
          } else {
            lista.push(altId);
          }
          guardarEstado(estado);
          renderizarAlternativasFiltradas(datos, alternativas);
        });
      });

      gridAlternativas.querySelectorAll("[data-dismiss-alt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const altId = btn.dataset.dismissAlt;
          if (!estado.calculo.alternativasDescartadas.includes(altId)) {
            estado.calculo.alternativasDescartadas.push(altId);
          }
          estado.calculo.alternativasAdoptadas = estado.calculo.alternativasAdoptadas.filter((id) => id !== altId);
          guardarEstado(estado);
          renderizarAlternativasFiltradas(datos, alternativas);
        });
      });
    }

    function renderizarResultados() {
      const datos = leerYValidarFormulario();
      estado.calculo = {
        ...estado.calculo,
        ...datos
      };

      const emisiones = calcularEmisionesPersonales(datos);
      const alternativas = generarAlternativasSostenibles(datos, emisiones);

      ultimasEmisiones = emisiones;
      ultimasAlternativas = alternativas;
      estado.calculo.ultimoResultado = emisiones;
      guardarEstado(estado);

      seccionResultados.hidden = false;

      document.getElementById("resultado-total-semanal").textContent = `${emisiones.totalSemanal.toFixed(2)} kg CO₂e / semana`;
      document.getElementById("resultado-proyeccion-mensual").innerHTML =
        `Equivale aproximadamente a <strong>${emisiones.totalMensual.toFixed(1)} kg CO₂e al mes</strong>.`;

      const nivelBadge = document.getElementById("badge-nivel-huella");
      const compBadge = document.getElementById("resultado-comparacion-promedio");
      const diff = Number((28.5 - emisiones.totalSemanal).toFixed(2));

      if (emisiones.totalSemanal <= 20) {
        nivelBadge.textContent = "Nivel: Bajo impacto";
      } else if (emisiones.totalSemanal <= 32) {
        nivelBadge.textContent = "Nivel: Moderado";
      } else {
        nivelBadge.textContent = "Nivel: Alto margen de mejora";
      }

      if (diff >= 0) {
        compBadge.textContent = `${diff.toFixed(1)} kg menos que el promedio`;
      } else {
        compBadge.textContent = `${Math.abs(diff).toFixed(1)} kg sobre el promedio`;
      }

      const totalSeguro = Math.max(emisiones.totalSemanal, 0.01);
      const pctT = Math.round((emisiones.transporte / totalSeguro) * 100);
      const pctE = Math.round((emisiones.energia / totalSeguro) * 100);
      const pctA = Math.max(0, 100 - pctT - pctE);

      document.getElementById("seg-transporte").style.width = `${pctT}%`;
      document.getElementById("seg-energia").style.width = `${pctE}%`;
      document.getElementById("seg-alimentacion").style.width = `${pctA}%`;

      document.getElementById("pct-transporte").textContent = `${pctT}%`;
      document.getElementById("pct-energia").textContent = `${pctE}%`;
      document.getElementById("pct-alimentacion").textContent = `${pctA}%`;

      const maxCat = Math.max(emisiones.transporte, emisiones.energia, emisiones.alimentacion, 1);
      document.getElementById("val-cat-transporte").textContent = `${emisiones.transporte.toFixed(2)} kg CO₂e`;
      document.getElementById("val-cat-energia").textContent = `${emisiones.energia.toFixed(2)} kg CO₂e`;
      document.getElementById("val-cat-alimentacion").textContent = `${emisiones.alimentacion.toFixed(2)} kg CO₂e`;

      document.getElementById("bar-cat-transporte").style.width = `${Math.max(5, (emisiones.transporte / maxCat) * 100)}%`;
      document.getElementById("bar-cat-energia").style.width = `${Math.max(5, (emisiones.energia / maxCat) * 100)}%`;
      document.getElementById("bar-cat-alimentacion").style.width = `${Math.max(5, (emisiones.alimentacion / maxCat) * 100)}%`;

      actualizarAsistenteIA(pasoAsistenteActual, datos, emisiones, alternativas);

      document.getElementById("texto-presupuesto-usuario").textContent = `S/ ${datos.presupuesto.toFixed(2)} / semana`;
      renderizarAlternativasFiltradas(datos, alternativas);
    }

    formHuella.addEventListener("submit", (event) => {
      event.preventDefault();
      feedbackCalculo.textContent = "";
      renderizarResultados();
      seccionResultados.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    btnSincronizarMovilidad.addEventListener("click", () => {
      const m = estado.movilidad;
      campos.transporteModo.value = m.modoSeleccionado;
      campos.transporteKm.value = String(Number((m.distanciaKm * 2).toFixed(1)));
      feedbackCalculo.textContent = "";

      if (!seccionResultados.hidden) {
        renderizarResultados();
      }
    });

    btnReiniciarCalculo.addEventListener("click", () => {
      estado.calculo = structuredClone(defaultState.calculo);
      guardarEstado(estado);
      poblarFormularioDesdeEstado();
      seccionResultados.hidden = true;
      feedbackCalculo.textContent = "";
      feedbackValidacionCalculo.hidden = true;
    });

    btnEditarRespuestas.addEventListener("click", () => {
      document.getElementById("seccion-formulario").scrollIntoView({ behavior: "smooth", block: "start" });
      campos.transporteModo.focus();
    });

    selectFiltroAlternativas.addEventListener("change", () => {
      estado.calculo.filtroAlternativas = selectFiltroAlternativas.value;
      guardarEstado(estado);
      if (ultimasEmisiones) {
        renderizarAlternativasFiltradas(leerYValidarFormulario(), ultimasAlternativas);
      }
    });

    btnRestaurarAlternativas.addEventListener("click", () => {
      estado.calculo.alternativasDescartadas = [];
      guardarEstado(estado);
      if (ultimasEmisiones) {
        renderizarAlternativasFiltradas(leerYValidarFormulario(), ultimasAlternativas);
      }
    });

    document.querySelectorAll("[data-assistant-step]").forEach((tab) => {
      tab.addEventListener("click", () => {
        if (!ultimasEmisiones) return;
        actualizarAsistenteIA(tab.dataset.assistantStep, leerYValidarFormulario(), ultimasEmisiones, ultimasAlternativas);
      });
    });

    document.querySelectorAll("[data-term]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const clave = chip.dataset.term;
        document.querySelectorAll("[data-term]").forEach((c) => c.classList.remove("is-active"));
        chip.classList.add("is-active");
        document.getElementById("glosario-definicion").innerHTML = definicionesTerminos[clave] || "";
      });
    });

    btnGuardarCalculo.addEventListener("click", () => {
      if (!ultimasEmisiones) return;
      estado.calculo.ultimoResultado = {
        ...ultimasEmisiones,
        fecha: new Date().toLocaleDateString("es-PE")
      };
      guardarEstado(estado);
      feedbackCalculo.textContent = `✓ Diagnóstico guardado (${ultimasEmisiones.totalSemanal.toFixed(2)} kg CO₂e/sem) para seguimiento en Mis avances.`;
    });

    poblarFormularioDesdeEstado();
  }

  /* ========================================================================
     PANTALLA 3: MIS METAS AMBIENTALES, ACCESIBILIDAD Y PRIVACIDAD (metas.html)
     ======================================================================== */
  function obtenerCatalogoRecomendacionesIA(enfoque, estado) {
    const usarDatos = estado.metas.privacidad.personalizarIA;
    const modoMov = estado.movilidad.modoSeleccionado;

    const base = [
      {
        id: "rec-transporte-semanal",
        titulo: "Utilizar transporte sostenible al menos 3 veces por semana",
        categoria: "Movilidad",
        descripcion:
          usarDatos && modoMov === "bicicleta"
            ? "Mantén tus traslados en bicicleta hacia la universidad e invita a un compañero de ruta."
            : "Alterna tus viajes en auto por bicicleta, caminata o bus troncal en tus días de clases.",
        impacto: "-4.5 kg CO₂e / sem",
        enfoques: ["integral", "campus"]
      },
      {
        id: "rec-reducir-plasticos",
        titulo: "Reducir el uso de plásticos descartables en el campus",
        categoria: "Plásticos y residuos",
        descripcion: "Lleva tomatodo reutilizable y táper propio para evitar botellas y envases de un solo uso.",
        impacto: "-1.8 kg CO₂e / sem",
        enfoques: ["integral", "campus"]
      },
      {
        id: "rec-ahorro-energia",
        titulo: "Ahorrar energía apagando regletas y equipos en reposo",
        categoria: "Energía",
        descripcion: "Desconecta cargadores, monitores y luces al terminar tus sesiones de estudio nocturno.",
        impacto: "-2.1 kg CO₂e / sem",
        enfoques: ["integral", "hogar"]
      },
      {
        id: "rec-alimentacion-local",
        titulo: "Elegir 2 menús semanales basados en menestras y productos locales",
        categoria: "Alimentación",
        descripcion: "Sustituye dos platos con carne roja por opciones vegetales nutritivas y económicas.",
        impacto: "-3.6 kg CO₂e / sem",
        enfoques: ["integral", "campus", "hogar"]
      },
      {
        id: "rec-luz-natural",
        titulo: "Aprovechar la iluminación natural durante las tardes de estudio",
        categoria: "Energía",
        descripcion: "Ubica tu escritorio cerca de una ventana para reducir 2 horas diarias de luz artificial.",
        impacto: "-0.9 kg CO₂e / sem",
        enfoques: ["hogar"]
      }
    ];

    const filtradasPorEnfoque =
      enfoque === "integral" ? base.slice(0, 4) : base.filter((item) => item.enfoques.includes(enfoque));

    const descartadas = estado.metas.recomendacionesDescartadas || [];
    return filtradasPorEnfoque.filter((item) => !descartadas.includes(item.id));
  }

  function initMetas(estado) {
    // Elementos de Meta actual
    const btnToggleEditarMeta = document.getElementById("btn-toggle-editar-meta");
    const panelEditarMeta = document.getElementById("panel-editar-meta-principal");
    const inputMetaTitulo = document.getElementById("input-meta-titulo");
    const selectMetaPorcentaje = document.getElementById("select-meta-porcentaje");
    const selectMetaPlazo = document.getElementById("select-meta-plazo");

    // Recomendaciones IA
    const selectEnfoqueMetas = document.getElementById("select-enfoque-metas");
    const listaRecomendacionesIA = document.getElementById("lista-recomendaciones-ia");
    const barraRestaurarRecs = document.getElementById("barra-restaurar-recs");
    const textoRecsDescartadas = document.getElementById("texto-recs-descartadas");
    const btnRestaurarRecs = document.getElementById("btn-restaurar-recs");

    // Metas personales
    const formNuevaMeta = document.getElementById("form-nueva-meta");
    const inputHabitoPersonal = document.getElementById("input-habito-personal");
    const selectHabitoCategoria = document.getElementById("select-habito-categoria");
    const selectHabitoPrioridad = document.getElementById("select-habito-prioridad");
    const selectFiltroMetas = document.getElementById("select-filtro-metas");
    const feedbackMetaPersonal = document.getElementById("feedback-meta-personal");
    const listaMetasPersonales = document.getElementById("lista-metas-personales");

    // Privacidad y confirmación de borrado
    const privGuardarLocal = document.getElementById("priv-guardar-local");
    const privPersonalizarIA = document.getElementById("priv-personalizar-ia");
    const privCompartirCampus = document.getElementById("priv-compartir-campus");
    const btnGuardarPrivacidad = document.getElementById("btn-guardar-privacidad");
    const btnBorrarDatosLocales = document.getElementById("btn-borrar-datos-locales");
    const confirmacionBorradoBox = document.getElementById("confirmacion-borrado-box");
    const btnConfirmarBorrado = document.getElementById("btn-confirmar-borrado");
    const btnCancelarBorrado = document.getElementById("btn-cancelar-borrado");
    const feedbackPrivacidad = document.getElementById("feedback-privacidad");

    function actualizarMetaYProgreso() {
      const m = estado.metas;
      document.getElementById("meta-plazo-badge").textContent =
        `Plazo: ${m.plazo} · Meta de reducción: ${m.porcentajeObjetivo}%`;
      document.getElementById("meta-descripcion-texto").innerHTML =
        `<strong>${escaparHTML(m.tituloPrincipal)}</strong> (objetivo: reducir un <strong>${m.porcentajeObjetivo}%</strong> en <strong>${escaparHTML(m.plazo)}</strong>).`;

      inputMetaTitulo.value = m.tituloPrincipal;
      selectMetaPorcentaje.value = String(m.porcentajeObjetivo);
      selectMetaPlazo.value = m.plazo;

      const recsVisibles = obtenerCatalogoRecomendacionesIA(m.enfoqueIA, estado);
      const recsCumplidas = recsVisibles.filter((r) => m.recomendacionesCumplidas.includes(r.id)).length;
      const metasCumplidas = m.metasPersonales.filter((item) => item.completada).length;

      const totalAcciones = recsVisibles.length + m.metasPersonales.length;
      const accionesHechas = recsCumplidas + metasCumplidas;

      const viajesCount = (estado.movilidad.viajesGuardados || []).length;
      const tieneDiagnostico = Boolean(estado.calculo.ultimoResultado);

      const porcentajeBase = totalAcciones > 0 ? Math.round((accionesHechas / totalAcciones) * 85) : 0;
      const bonoActividad = Math.min(15, viajesCount * 3 + (tieneDiagnostico ? 6 : 0));
      const porcentajeFinal = Math.min(100, porcentajeBase + bonoActividad);

      document.getElementById("meta-porcentaje-avance").textContent = `${porcentajeFinal}% completado`;
      const progressBar = document.getElementById("meta-progressbar");
      progressBar.setAttribute("aria-valuenow", String(porcentajeFinal));
      document.getElementById("meta-progress-fill").style.width = `${porcentajeFinal}%`;

      document.getElementById("stat-acciones-cumplidas").textContent = `${accionesHechas} de ${totalAcciones}`;
      document.getElementById("stat-viajes-registrados").textContent =
        viajesCount === 1 ? "1 viaje guardado" : `${viajesCount} viajes guardados`;
      document.getElementById("stat-huella-vinculada").textContent = tieneDiagnostico
        ? `${estado.calculo.ultimoResultado.totalSemanal.toFixed(2)} kg CO₂e/sem`
        : "Sin diagnóstico aún";
    }

    function renderizarRecomendacionesIA() {
      const enfoque = estado.metas.enfoqueIA;
      selectEnfoqueMetas.value = enfoque;

      const descartadas = estado.metas.recomendacionesDescartadas || [];
      if (descartadas.length > 0) {
        barraRestaurarRecs.hidden = false;
        textoRecsDescartadas.textContent =
          descartadas.length === 1
            ? "1 recomendación rechazada."
            : `${descartadas.length} recomendaciones rechazadas.`;
      } else {
        barraRestaurarRecs.hidden = true;
      }

      const recomendaciones = obtenerCatalogoRecomendacionesIA(enfoque, estado);

      if (recomendaciones.length === 0) {
        listaRecomendacionesIA.innerHTML = `
          <li class="rec-check-item">
            <p class="rec-check-desc">No quedan sugerencias visibles en este enfoque. Puedes restaurar las sugerencias rechazadas o cambiar el enfoque superior.</p>
          </li>
        `;
        return;
      }

      listaRecomendacionesIA.innerHTML = recomendaciones
        .map((rec) => {
          const marcada = estado.metas.recomendacionesCumplidas.includes(rec.id);
          return `
            <li class="rec-check-item ${marcada ? "is-done" : ""}">
              <label class="rec-check-label" for="chk-${escaparHTML(rec.id)}">
                <input
                  type="checkbox"
                  id="chk-${escaparHTML(rec.id)}"
                  data-rec-id="${escaparHTML(rec.id)}"
                  ${marcada ? "checked" : ""}
                >
                <div class="rec-check-content">
                  <div class="rec-check-top">
                    <span class="rec-check-title">${escaparHTML(rec.titulo)}</span>
                    <span class="rec-impact-tag">${escaparHTML(rec.impacto)}</span>
                  </div>
                  <p class="rec-check-desc">${escaparHTML(rec.descripcion)}</p>
                </div>
              </label>

              <div class="rec-item-actions">
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  data-adapt-rec="${escaparHTML(rec.id)}"
                >
                  Modificar en mis metas
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  data-dismiss-rec="${escaparHTML(rec.id)}"
                >
                  Rechazar
                </button>
              </div>
            </li>
          `;
        })
        .join("");

      // Marcar como cumplida (Aceptar)
      listaRecomendacionesIA.querySelectorAll("[data-rec-id]").forEach((checkbox) => {
        checkbox.addEventListener("change", () => {
          const id = checkbox.dataset.recId;
          const lista = estado.metas.recomendacionesCumplidas;
          const idx = lista.indexOf(id);

          if (checkbox.checked && idx === -1) {
            lista.push(id);
          } else if (!checkbox.checked && idx !== -1) {
            lista.splice(idx, 1);
          }

          guardarEstado(estado);
          renderizarRecomendacionesIA();
          actualizarMetaYProgreso();
        });
      });

      // Modificar recomendación IA trasladándola al editor de metas personales
      listaRecomendacionesIA.querySelectorAll("[data-adapt-rec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.adaptRec;
          const rec = recomendaciones.find((item) => item.id === id);
          if (!rec) return;

          inputHabitoPersonal.value = rec.titulo;
          selectHabitoCategoria.value = rec.categoria || "Movilidad";
          selectHabitoPrioridad.value = "alta";
          feedbackMetaPersonal.textContent =
            "Sugerencia cargada: edita el texto, categoría o prioridad a tu gusto y pulsa «Agregar meta».";
          inputHabitoPersonal.focus();
          inputHabitoPersonal.select();
        });
      });

      // Rechazar recomendación IA
      listaRecomendacionesIA.querySelectorAll("[data-dismiss-rec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.dismissRec;
          if (!estado.metas.recomendacionesDescartadas.includes(id)) {
            estado.metas.recomendacionesDescartadas.push(id);
          }
          estado.metas.recomendacionesCumplidas = estado.metas.recomendacionesCumplidas.filter((item) => item !== id);
          guardarEstado(estado);
          renderizarRecomendacionesIA();
          actualizarMetaYProgreso();
        });
      });
    }

    function renderizarMetasPersonales() {
      const ordenPrioridad = { alta: 1, media: 2, baja: 3 };
      const filtro = estado.metas.filtroMetas || "todas";
      selectFiltroMetas.value = filtro;

      const metasFiltradas = [...estado.metas.metasPersonales]
        .filter((meta) => {
          if (filtro === "alta") return meta.prioridad === "alta";
          if (filtro === "pendientes") return !meta.completada;
          if (filtro === "cumplidas") return meta.completada;
          return true;
        })
        .sort((a, b) => (ordenPrioridad[a.prioridad] || 2) - (ordenPrioridad[b.prioridad] || 2));

      if (metasFiltradas.length === 0) {
        listaMetasPersonales.innerHTML =
          `<li class="personal-goal-row"><span class="cat-pill">No hay hábitos en esta vista. Agrega una nueva meta arriba o cambia el filtro.</span></li>`;
        return;
      }

      const etiquetasPrioridad = {
        alta: "Prioridad Alta",
        media: "Prioridad Media",
        baja: "Prioridad Baja"
      };

      listaMetasPersonales.innerHTML = metasFiltradas
        .map(
          (meta) => `
          <li class="personal-goal-row ${meta.completada ? "is-done" : ""}">
            <div class="personal-goal-left">
              <input
                type="checkbox"
                id="goal-${escaparHTML(meta.id)}"
                data-toggle-goal="${escaparHTML(meta.id)}"
                ${meta.completada ? "checked" : ""}
                aria-label="Marcar como cumplida: ${escaparHTML(meta.titulo)}"
              >
              <div>
                <label for="goal-${escaparHTML(meta.id)}" class="personal-goal-title" style="cursor:pointer;">
                  ${escaparHTML(meta.titulo)}
                </label>
                <div class="personal-goal-meta">
                  <span class="priority-pill priority-${escaparHTML(meta.prioridad)}">
                    ${etiquetasPrioridad[meta.prioridad] || "Prioridad Media"}
                  </span>
                  <span class="cat-pill">${escaparHTML(meta.categoria)}</span>
                </div>
              </div>
            </div>

            <div class="personal-goal-actions">
              <button
                type="button"
                class="btn-icon-delete"
                data-delete-goal="${escaparHTML(meta.id)}"
                aria-label="Eliminar meta: ${escaparHTML(meta.titulo)}"
              >
                Eliminar
              </button>
            </div>
          </li>
        `
        )
        .join("");

      listaMetasPersonales.querySelectorAll("[data-toggle-goal]").forEach((chk) => {
        chk.addEventListener("change", () => {
          const id = chk.dataset.toggleGoal;
          const objetivo = estado.metas.metasPersonales.find((g) => g.id === id);
          if (objetivo) {
            objetivo.completada = chk.checked;
            guardarEstado(estado);
            renderizarMetasPersonales();
            actualizarMetaYProgreso();
          }
        });
      });

      listaMetasPersonales.querySelectorAll("[data-delete-goal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.deleteGoal;
          estado.metas.metasPersonales = estado.metas.metasPersonales.filter((g) => g.id !== id);
          guardarEstado(estado);
          renderizarMetasPersonales();
          actualizarMetaYProgreso();
        });
      });
    }

    function cargarControlesPrivacidad() {
      const p = estado.metas.privacidad;
      privGuardarLocal.checked = Boolean(p.guardarLocal);
      privPersonalizarIA.checked = Boolean(p.personalizarIA);
      privCompartirCampus.checked = Boolean(p.compartirAnonimo);
    }

    // Desplegar/ocultar edición de Meta principal
    btnToggleEditarMeta.addEventListener("click", () => {
      const estaOculto = panelEditarMeta.hidden;
      panelEditarMeta.hidden = !estaOculto;
      btnToggleEditarMeta.setAttribute("aria-expanded", String(estaOculto));
      btnToggleEditarMeta.textContent = estaOculto ? "Cerrar edición" : "Modificar meta principal";
      if (estaOculto) {
        inputMetaTitulo.focus();
      }
    });

    panelEditarMeta.addEventListener("submit", (event) => {
      event.preventDefault();
      const nuevoTitulo = inputMetaTitulo.value.trim();
      if (nuevoTitulo) {
        estado.metas.tituloPrincipal = nuevoTitulo;
      }
      estado.metas.porcentajeObjetivo = Number(selectMetaPorcentaje.value) || 20;
      estado.metas.plazo = selectMetaPlazo.value || "3 meses";

      guardarEstado(estado);
      actualizarMetaYProgreso();

      panelEditarMeta.hidden = true;
      btnToggleEditarMeta.setAttribute("aria-expanded", "false");
      btnToggleEditarMeta.textContent = "Modificar meta principal";
    });

    // Cambio de enfoque en Recomendaciones (IA) y restauración
    selectEnfoqueMetas.addEventListener("change", () => {
      estado.metas.enfoqueIA = selectEnfoqueMetas.value;
      guardarEstado(estado);
      renderizarRecomendacionesIA();
      actualizarMetaYProgreso();
    });

    btnRestaurarRecs.addEventListener("click", () => {
      estado.metas.recomendacionesDescartadas = [];
      guardarEstado(estado);
      renderizarRecomendacionesIA();
      actualizarMetaYProgreso();
    });

    // Agregar nueva meta personal
    formNuevaMeta.addEventListener("submit", (event) => {
      event.preventDefault();
      const texto = inputHabitoPersonal.value.trim();
      if (!texto) return;

      estado.metas.metasPersonales.unshift({
        id: `meta-user-${Date.now()}`,
        titulo: texto,
        categoria: selectHabitoCategoria.value,
        prioridad: selectHabitoPrioridad.value,
        completada: false
      });

      inputHabitoPersonal.value = "";
      feedbackMetaPersonal.textContent = "✓ Meta personal agregada a tu lista.";
      guardarEstado(estado);
      renderizarMetasPersonales();
      actualizarMetaYProgreso();
    });

    selectFiltroMetas.addEventListener("change", () => {
      estado.metas.filtroMetas = selectFiltroMetas.value;
      guardarEstado(estado);
      renderizarMetasPersonales();
    });

    // Guardar preferencias de privacidad
    btnGuardarPrivacidad.addEventListener("click", () => {
      estado.metas.privacidad = {
        guardarLocal: privGuardarLocal.checked,
        personalizarIA: privPersonalizarIA.checked,
        compartirAnonimo: privCompartirCampus.checked
      };
      guardarEstado(estado);
      renderizarRecomendacionesIA();

      feedbackPrivacidad.textContent = privGuardarLocal.checked
        ? "✓ Preferencias de privacidad guardadas localmente en tu navegador."
        : "✓ Guardado de historial desactivado. Solo se conservarán tus ajustes de accesibilidad.";
    });

    // Prevención de errores: confirmación de dos pasos antes de borrar todos los datos locales
    btnBorrarDatosLocales.addEventListener("click", () => {
      confirmacionBorradoBox.hidden = false;
      feedbackPrivacidad.textContent = "";
      btnConfirmarBorrado.focus();
    });

    btnCancelarBorrado.addEventListener("click", () => {
      confirmacionBorradoBox.hidden = true;
      btnBorrarDatosLocales.focus();
    });

    btnConfirmarBorrado.addEventListener("click", () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        // Ignorar si está restringido
      }
      const reiniciado = structuredClone(defaultState);
      Object.assign(estado, reiniciado);

      aplicarPreferenciasAccesibilidad(estado.accesibilidad);
      cargarControlesPrivacidad();
      renderizarRecomendacionesIA();
      renderizarMetasPersonales();
      actualizarMetaYProgreso();

      confirmacionBorradoBox.hidden = true;
      feedbackPrivacidad.textContent = "✓ Todos tus datos locales han sido eliminados y restablecidos a los valores iniciales.";
    });

    cargarControlesPrivacidad();
    renderizarRecomendacionesIA();
    renderizarMetasPersonales();
    actualizarMetaYProgreso();
  }

  /* ========================================================================
     ARRANQUE DE LA APLICACIÓN SEGÚN LA PÁGINA ACTIVA
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    const estado = cargarEstado();
    initAccesibilidadGlobal(estado);

    const paginaActual = document.body.dataset.page;
    if (paginaActual === "movilidad") {
      initMovilidad(estado);
    } else if (paginaActual === "calculo") {
      initCalculo(estado);
    } else if (paginaActual === "metas") {
      initMetas(estado);
    }
  });
})();   
