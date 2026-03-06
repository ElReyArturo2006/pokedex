let currentPokemon = null;
let isShiny = false;

async function buscarPokemon() {

    let nombreInput = document.getElementById('pokemonName').value.toLowerCase().trim();
    if (!nombreInput) return;

    document.getElementById("loader").classList.remove("hidden");
    document.getElementById("resultado").innerHTML = "";

    try {

        // 🔥 Extraer nombre base antes del primer "-"
        let nombreBase = nombreInput.split("-")[0];

        const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${nombreBase}`);
        if (!speciesResponse.ok) throw new Error("No encontrado");

        const speciesData = await speciesResponse.json();
        const variedades = speciesData.varieties;

        // 🔥 Buscar si existe exactamente la forma escrita
        let formaSeleccionada = variedades.find(v => 
            v.pokemon.name === nombreInput
        );

        // Si no existe, usar la forma default
        if (!formaSeleccionada) {
            formaSeleccionada = variedades.find(v => v.is_default);
        }

        const pokemonResponse = await fetch(formaSeleccionada.pokemon.url);
        const dataPokemon = await pokemonResponse.json();

        currentPokemon = dataPokemon;
        isShiny = false;

        mostrarPokemon(dataPokemon);
        reproducirCry(dataPokemon.id);

        // 📖 Descripción
        const descripcion = speciesData.flavor_text_entries.find(
            entry => entry.language.name === "es"
        );

        const textoDescripcion = descripcion
            ? descripcion.flavor_text.replace(/\f/g, " ")
            : "Descripción no disponible.";

        document.querySelector(".description").innerText = `"${textoDescripcion}"`;

        // 🔁 Evoluciones
        const responseEvolution = await fetch(speciesData.evolution_chain.url);
        const dataEvolution = await responseEvolution.json();
        const evoluciones = obtenerEvoluciones(dataEvolution.chain);
        await mostrarEvoluciones(evoluciones);

        // 🔥 Mostrar formas
        await mostrarFormas(variedades);

        cambiarFondoPorTipo(dataPokemon.types[0].type.name);

    } catch (error) {

        document.getElementById("resultado").innerHTML =
            `<p style="color:red;font-weight:bold;">Pokémon no encontrado</p>`;
    }

    document.getElementById("loader").classList.add("hidden");
}

function mostrarPokemon(data) {

    const resultado = document.getElementById("resultado");

    const imagen = isShiny
        ? data.sprites.other['official-artwork'].front_shiny
        : data.sprites.other['official-artwork'].front_default;

    resultado.innerHTML = `
        <div class="left">
            <img id="pokemonImg" src="${imagen}" alt="${data.name}">
        </div>

        <div class="right">
            <h2>${data.name.toUpperCase()}</h2>

            <div class="pokemon-data">
                <p><strong>ID:</strong> ${data.id}</p>
                <p><strong>Tipo:</strong> ${data.types.map(t => t.type.name).join(", ")}</p>
                <p><strong>Altura:</strong> ${data.height / 10} m</p>
                <p><strong>Peso:</strong> ${data.weight / 10} kg</p>
            </div>

            <div class="description">
                Cargando descripción...
            </div>

            <div class="stats">
                ${data.stats.map(stat => `
                    <div class="stat-row">
                        <span>${stat.stat.name}</span>
                        <div class="stat-bar">
                            <div style="width:${stat.base_stat / 2}%"></div>
                        </div>
                    </div>
                `).join("")}
            </div>
        </div>
    `;
}

async function mostrarFormas(variedades) {

    if (variedades.length <= 1) return;

    const contenedor = document.createElement("div");
    contenedor.classList.add("evolutions");
    contenedor.innerHTML = `<h3>Formas</h3>`;

    for (let variedad of variedades) {

        const response = await fetch(variedad.pokemon.url);
        const data = await response.json();

        const img = data.sprites.other['official-artwork'].front_default;

        let etiqueta = "";
        const nombre = data.name;

        if (nombre.includes("mega")) {
            etiqueta = `<span class="tag mega">MEGA</span>`;
        } 
        else if (
            nombre.includes("alola") ||
            nombre.includes("galar") ||
            nombre.includes("hisui") ||
            nombre.includes("paldea")
        ) {
            etiqueta = `<span class="tag regional">REGIONAL</span>`;
        } 
        else if (!variedad.is_default) {
            etiqueta = `<span class="tag forma">FORMA</span>`;
        }

        contenedor.innerHTML += `
            <div class="evo-card" onclick="buscarDesdeEvolucion('${data.name}')">
                ${etiqueta}
                <img src="${img}">
                <p>${data.name.toUpperCase()}</p>
            </div>
        `;
    }

    document.getElementById("resultado").appendChild(contenedor);
}

function toggleShiny() {
    if (!currentPokemon) return;
    isShiny = !isShiny;
    mostrarPokemon(currentPokemon);
}

function reproducirCry(id) {
    const sound = new Audio(
        `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`
    );
    sound.volume = 0.5;
    sound.play();
}

function cambiarFondoPorTipo(tipo) {

    const colores = {
        fire: "#F08030",
        water: "#6890F0",
        grass: "#78C850",
        electric: "#F8D030",
        psychic: "#F85888",
        ice: "#98D8D8",
        dragon: "#7038F8",
        dark: "#705848",
        fairy: "#EE99AC",
        normal: "#A8A878",
        fighting: "#C03028",
        flying: "#A890F0",
        poison: "#A040A0",
        ground: "#E0C068",
        rock: "#B8A038",
        bug: "#A8B820",
        ghost: "#705898",
        steel: "#B8B8D0"
    };

    document.body.style.background = colores[tipo] || "#1e1e1e";
}

function toggleMusic() {
    const music = document.getElementById("bgMusic");
    if (music.paused) music.play();
    else music.pause();
}

function obtenerEvoluciones(chain) {

    const evoluciones = [];

    function recorrer(nodo) {
        evoluciones.push(nodo.species.name);
        nodo.evolves_to.forEach(evo => recorrer(evo));
    }

    recorrer(chain);
    return evoluciones;
}

async function mostrarEvoluciones(lista) {

    const contenedor = document.createElement("div");
    contenedor.classList.add("evolutions");
    contenedor.innerHTML = `<h3>Evoluciones</h3>`;

    for (let nombre of lista) {

        const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${nombre}`);
        const data = await response.json();

        const img = data.sprites.other['official-artwork'].front_default;

        contenedor.innerHTML += `
            <div class="evo-card" onclick="buscarDesdeEvolucion('${nombre}')">
                <img src="${img}">
                <p>${nombre.toUpperCase()}</p>
            </div>
        `;
    }

    document.getElementById("resultado").appendChild(contenedor);
}

function buscarDesdeEvolucion(nombre) {
    document.getElementById("pokemonName").value = nombre;
    buscarPokemon();
}