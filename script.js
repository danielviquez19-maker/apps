const storageKey = "paseocan-state-v1";

const seedState = {
  selectedDogId: "luna",
  selectedWalkerId: "sofia",
  mode: "owner",
  dogs: [
    {
      id: "luna",
      name: "Luna",
      breed: "Golden mix",
      age: 4,
      energy: "Activa",
      notes: "Ama parques y trota suave"
    },
    {
      id: "max",
      name: "Max",
      breed: "Frenchie",
      age: 2,
      energy: "Tranquilo",
      notes: "Paseos cortos con sombra"
    },
    {
      id: "nala",
      name: "Nala",
      breed: "Border collie",
      age: 5,
      energy: "Muy activa",
      notes: "Necesita juegos de olfato"
    }
  ],
  walkers: [
    {
      id: "sofia",
      name: "Sofia Mora",
      rating: 4.9,
      distance: "0.8 km",
      rate: 120,
      tags: ["training", "large"],
      label: "Entrenamiento, perros grandes"
    },
    {
      id: "diego",
      name: "Diego Arias",
      rating: 4.8,
      distance: "1.2 km",
      rate: 105,
      tags: ["small"],
      label: "Perros pequenos, medicacion"
    },
    {
      id: "valeria",
      name: "Valeria Solis",
      rating: 5.0,
      distance: "1.7 km",
      rate: 130,
      tags: ["large", "training"],
      label: "Rutas largas, obediencia"
    }
  ],
  walks: [
    {
      id: "walk-1",
      dogId: "luna",
      walkerId: "sofia",
      route: "Parque Francia",
      date: "",
      time: "16:30",
      duration: 45,
      status: "Confirmado",
      notes: "Correa roja"
    },
    {
      id: "walk-2",
      dogId: "max",
      walkerId: "diego",
      route: "Barrio Escalante",
      date: "",
      time: "09:10",
      duration: 30,
      status: "Pendiente",
      notes: "Evitar calor"
    },
    {
      id: "walk-3",
      dogId: "nala",
      walkerId: "valeria",
      route: "La Sabana",
      date: "",
      time: "18:00",
      duration: 60,
      status: "Confirmado",
      notes: "Llevar pelota"
    }
  ]
};

const todayISO = getLocalDateISO();

const state = loadState();
const elements = {};

document.addEventListener("DOMContentLoaded", () => {
  bindElements();
  hydrateDates();
  renderAll();
  bindEvents();
});

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.dogs) && Array.isArray(saved.walks)) {
      return saved;
    }
  } catch (error) {
    console.warn("No se pudo leer el estado guardado", error);
  }
  return clone(seedState);
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function hydrateDates() {
  state.walks = state.walks.map((walk) => ({
    ...walk,
    date: walk.date || todayISO
  }));
}

function bindElements() {
  [
    "dogSelect",
    "walkDate",
    "walkTime",
    "duration",
    "durationValue",
    "walkerSelect",
    "routeSelect",
    "notes",
    "estimateTotal",
    "bookingForm",
    "dogList",
    "walkerList",
    "scheduleList",
    "walkerFilter",
    "openDogForm",
    "dogForm",
    "newDogName",
    "newDogBreed",
    "newDogEnergy",
    "resetBooking",
    "sortSchedule",
    "requestStack",
    "availabilityToggle",
    "toast",
    "nextWalkTitle",
    "nextWalkTime",
    "totalMinutes",
    "roleMetricLabel",
    "roleMetricValue",
    "roleMetricHint",
    "jumpDogRegistration",
    "jumpBooking"
  ].forEach((id) => {
    elements[id] = document.getElementById(id);
  });

  elements.modeButtons = [...document.querySelectorAll(".mode-btn")];
}

function bindEvents() {
  elements.duration.addEventListener("input", () => {
    elements.durationValue.textContent = elements.duration.value;
    renderEstimate();
  });

  elements.walkerSelect.addEventListener("change", () => {
    state.selectedWalkerId = elements.walkerSelect.value;
    saveState();
    renderWalkers();
    renderEstimate();
  });

  elements.dogSelect.addEventListener("change", () => {
    state.selectedDogId = elements.dogSelect.value;
    saveState();
    renderDogs();
  });

  elements.bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addWalkFromForm();
  });

  elements.openDogForm.addEventListener("click", () => {
    elements.dogForm.classList.toggle("hidden");
    if (!elements.dogForm.classList.contains("hidden")) {
      elements.newDogName.focus();
    }
  });

  elements.dogForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addDogFromForm();
  });

  elements.walkerFilter.addEventListener("change", renderWalkers);
  elements.resetBooking.addEventListener("click", resetBookingForm);
  elements.sortSchedule.addEventListener("click", sortSchedule);
  elements.jumpDogRegistration.addEventListener("click", openDogRegistration);
  elements.jumpBooking.addEventListener("click", focusBooking);

  elements.availabilityToggle.addEventListener("change", () => {
    showToast(elements.availabilityToggle.checked ? "Tu turno esta disponible." : "Tu turno quedo pausado.");
    renderRequests();
  });

  elements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
  });
}

function renderAll() {
  setInitialFormValues();
  renderMode();
  renderDogOptions();
  renderWalkerOptions();
  renderDogs();
  renderWalkers();
  renderSchedule();
  renderRequests();
  renderEstimate();
  renderSummary();
}

function setInitialFormValues() {
  elements.walkDate.value = todayISO;
  elements.walkTime.value = "16:30";
  elements.duration.value = "45";
  elements.durationValue.textContent = "45";
}

function renderMode() {
  elements.modeButtons.forEach((button) => {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });

  document.body.dataset.mode = state.mode;

  if (state.mode === "walker") {
    elements.roleMetricLabel.textContent = "Ingreso estimado";
    elements.roleMetricValue.textContent = "CRC 14.800";
    elements.roleMetricHint.textContent = "Con 3 solicitudes";
  } else {
    elements.roleMetricLabel.textContent = "Costo estimado";
    elements.roleMetricValue.textContent = elements.estimateTotal.textContent || "CRC 5.400";
    elements.roleMetricHint.textContent = "Para el proximo paseo";
  }
}

function setMode(mode) {
  state.mode = mode;
  saveState();
  renderMode();
  renderRequests();
}

function renderDogOptions() {
  elements.dogSelect.innerHTML = state.dogs
    .map((dog) => `<option value="${dog.id}">${dog.name} - ${dog.breed}</option>`)
    .join("");
  elements.dogSelect.value = state.selectedDogId;
}

function renderWalkerOptions() {
  elements.walkerSelect.innerHTML = state.walkers
    .map((walker) => `<option value="${walker.id}">${walker.name} - ${walker.distance}</option>`)
    .join("");
  elements.walkerSelect.value = state.selectedWalkerId;
}

function renderDogs() {
  elements.dogList.innerHTML = "";

  state.dogs.forEach((dog) => {
    const card = document.createElement("article");
    card.className = `dog-card${dog.id === state.selectedDogId ? " selected" : ""}`;

    const button = document.createElement("button");
    button.className = "dog-select";
    button.type = "button";
    button.innerHTML = `
      <span class="dog-avatar">${initials(dog.name)}</span>
      <span>
        <span class="card-title">${escapeHTML(dog.name)}</span>
        <span class="card-meta">${escapeHTML(dog.breed)} · ${dog.age} años</span>
      </span>
      <span class="energy-badge">${escapeHTML(dog.energy)}</span>
    `;
    button.addEventListener("click", () => {
      state.selectedDogId = dog.id;
      elements.dogSelect.value = dog.id;
      saveState();
      renderDogs();
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "mini-btn dog-delete";
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", `Eliminar a ${dog.name}`);
    deleteButton.setAttribute("title", `Eliminar a ${dog.name}`);
    deleteButton.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l1 2h4v2H3V5h4l1-2Zm-2 6h12l-.8 12H6.8L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z"/></svg>
    `;
    deleteButton.addEventListener("click", () => deleteDog(dog.id));

    card.append(button, deleteButton);
    elements.dogList.append(card);
  });
}

function renderWalkers() {
  const filter = elements.walkerFilter.value;
  const walkers = filter === "all"
    ? state.walkers
    : state.walkers.filter((walker) => walker.tags.includes(filter));

  elements.walkerList.innerHTML = "";

  walkers.forEach((walker) => {
    const card = document.createElement("article");
    card.className = `walker-card${walker.id === state.selectedWalkerId ? " selected" : ""}`;

    const button = document.createElement("button");
    button.className = "walker-select";
    button.type = "button";
    button.innerHTML = `
      <span class="walker-avatar">${initials(walker.name)}</span>
      <span class="walker-body">
        <span class="walker-topline">
          <span class="card-title">${escapeHTML(walker.name)}</span>
          <span class="rating-badge">${walker.rating.toFixed(1)}</span>
        </span>
        <span class="card-meta">${walker.distance} · CRC ${walker.rate}/min</span>
        <span class="walker-tags">${walker.label.split(", ").map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}</span>
      </span>
    `;
    button.addEventListener("click", () => {
      state.selectedWalkerId = walker.id;
      elements.walkerSelect.value = walker.id;
      saveState();
      renderWalkers();
      renderEstimate();
    });

    card.append(button);
    elements.walkerList.append(card);
  });

  if (!walkers.length) {
    elements.walkerList.innerHTML = `<p class="card-meta">No hay paseadores con ese filtro.</p>`;
  }
}

function renderSchedule() {
  elements.scheduleList.innerHTML = "";

  state.walks.forEach((walk) => {
    const dog = findDog(walk.dogId);
    const walker = findWalker(walk.walkerId);
    const item = document.createElement("li");
    item.className = "schedule-item";
    item.innerHTML = `
      <span class="time-chip">${formatShortTime(walk.time)}</span>
      <span>
        <span class="card-title">${escapeHTML(dog.name)} con ${escapeHTML(walker.name.split(" ")[0])}</span>
        <span class="card-meta">${formatDate(walk.date)} · ${walk.duration} min · ${escapeHTML(walk.route)}</span>
      </span>
      <span class="schedule-actions">
        <button class="mini-btn" type="button" aria-label="Marcar como confirmado" title="Confirmar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 16.2-3.5-3.5L4 14.2 9 19 20.5 7.5 19 6 9 16.2Z"/></svg>
        </button>
        <button class="mini-btn" type="button" aria-label="Eliminar paseo" title="Eliminar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l1 2h4v2H3V5h4l1-2Zm-2 6h12l-.8 12H6.8L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z"/></svg>
        </button>
      </span>
    `;

    const [confirmButton, deleteButton] = item.querySelectorAll("button");
    confirmButton.addEventListener("click", () => {
      walk.status = "Confirmado";
      saveState();
      showToast("Paseo confirmado.");
      renderSchedule();
      renderSummary();
    });
    deleteButton.addEventListener("click", () => {
      state.walks = state.walks.filter((current) => current.id !== walk.id);
      saveState();
      renderSchedule();
      renderSummary();
      renderRequests();
      showToast("Paseo eliminado.");
    });

    elements.scheduleList.append(item);
  });
}

function renderRequests() {
  const openWalks = state.walks.slice(0, 3);
  elements.requestStack.innerHTML = "";

  if (!elements.availabilityToggle.checked) {
    elements.requestStack.innerHTML = `<p class="card-meta">Turno pausado.</p>`;
    return;
  }

  openWalks.forEach((walk) => {
    const dog = findDog(walk.dogId);
    const walker = findWalker(walk.walkerId);
    const card = document.createElement("article");
    card.className = "request-card";
    card.innerHTML = `
      <div>
        <span class="card-title">${escapeHTML(dog.name)} · ${walk.duration} min</span>
        <span class="card-meta">${formatDate(walk.date)} a las ${formatShortTime(walk.time)} · ${escapeHTML(walk.route)}</span>
      </div>
      <div class="request-meta">
        <span class="tag">${escapeHTML(dog.energy)}</span>
        <span class="tag">${escapeHTML(walker.distance)}</span>
        <span class="tag">CRC ${calculateEstimate(walker.rate, walk.duration).toLocaleString("es-CR")}</span>
      </div>
      <div class="request-actions">
        <button class="primary-btn" type="button">Aceptar</button>
        <button class="icon-btn" type="button" aria-label="Omitir solicitud" title="Omitir">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.4 5 12.6 12.6-1.4 1.4L5 6.4 6.4 5Zm11.2 0L19 6.4 6.4 19 5 17.6 17.6 5Z"/></svg>
        </button>
      </div>
    `;

    const [acceptButton, skipButton] = card.querySelectorAll("button");
    acceptButton.addEventListener("click", () => {
      walk.status = "Aceptado";
      saveState();
      renderSchedule();
      showToast(`Solicitud de ${dog.name} aceptada.`);
    });
    skipButton.addEventListener("click", () => {
      card.remove();
      showToast("Solicitud omitida.");
    });

    elements.requestStack.append(card);
  });
}

function renderEstimate() {
  const walker = findWalker(elements.walkerSelect.value || state.selectedWalkerId);
  const duration = Number(elements.duration.value);
  const estimate = calculateEstimate(walker.rate, duration);
  elements.estimateTotal.textContent = `CRC ${estimate.toLocaleString("es-CR")}`;
  if (state.mode === "owner") {
    elements.roleMetricValue.textContent = elements.estimateTotal.textContent;
  }
}

function renderSummary() {
  const nextWalk = [...state.walks].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  const totalMinutes = state.walks.reduce((sum, walk) => sum + Number(walk.duration), 0);

  elements.totalMinutes.textContent = `${totalMinutes} min`;

  if (!nextWalk) {
    elements.nextWalkTitle.textContent = "Sin paseos";
    elements.nextWalkTime.textContent = "Agenda tu siguiente salida";
    return;
  }

  const dog = findDog(nextWalk.dogId);
  const walker = findWalker(nextWalk.walkerId);
  elements.nextWalkTitle.textContent = `${dog.name} con ${walker.name.split(" ")[0]}`;
  elements.nextWalkTime.textContent = `${formatDate(nextWalk.date)}, ${formatShortTime(nextWalk.time)} - ${nextWalk.route}`;
}

function addWalkFromForm() {
  const walk = {
    id: `walk-${Date.now()}`,
    dogId: elements.dogSelect.value,
    walkerId: elements.walkerSelect.value,
    route: elements.routeSelect.value,
    date: elements.walkDate.value,
    time: elements.walkTime.value,
    duration: Number(elements.duration.value),
    status: "Pendiente",
    notes: elements.notes.value.trim()
  };

  state.selectedDogId = walk.dogId;
  state.selectedWalkerId = walk.walkerId;
  state.walks.unshift(walk);
  saveState();
  renderDogs();
  renderWalkers();
  renderSchedule();
  renderRequests();
  renderSummary();
  focusSchedule();
  showToast("Paseo reservado y agregado a la agenda.");
}

function addDogFromForm() {
  const name = elements.newDogName.value.trim();
  const breed = elements.newDogBreed.value.trim();
  const energy = elements.newDogEnergy.value;

  if (!name || !breed) {
    showToast("Falta nombre o raza.");
    return;
  }

  const dog = {
    id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`,
    name,
    breed,
    age: 1,
    energy,
    notes: ""
  };

  state.dogs.push(dog);
  state.selectedDogId = dog.id;
  saveState();
  elements.dogForm.reset();
  elements.dogForm.classList.add("hidden");
  renderDogOptions();
  elements.dogSelect.value = dog.id;
  renderDogs();
  focusBooking();
  showToast(`${dog.name} quedo listo para reservar.`);
}

function deleteDog(dogId) {
  const dog = findDog(dogId);

  if (state.dogs.length <= 1) {
    showToast("Necesitas dejar al menos un perro registrado.");
    return;
  }

  const dogWalks = state.walks.filter((walk) => walk.dogId === dogId);
  if (dogWalks.length) {
    const confirmed = window.confirm(`Eliminar a ${dog.name} tambien quitara ${dogWalks.length} paseo(s) de la agenda.`);
    if (!confirmed) return;
  }

  state.dogs = state.dogs.filter((currentDog) => currentDog.id !== dogId);
  state.walks = state.walks.filter((walk) => walk.dogId !== dogId);

  if (state.selectedDogId === dogId) {
    state.selectedDogId = state.dogs[0].id;
  }

  saveState();
  renderDogOptions();
  elements.dogSelect.value = state.selectedDogId;
  renderDogs();
  renderSchedule();
  renderRequests();
  renderSummary();
  showToast(`${dog.name} fue eliminado.`);
}

function resetBookingForm() {
  elements.bookingForm.reset();
  setInitialFormValues();
  elements.dogSelect.value = state.selectedDogId;
  elements.walkerSelect.value = state.selectedWalkerId;
  renderEstimate();
  showToast("Reserva limpia.");
}

function sortSchedule() {
  state.walks.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  saveState();
  renderSchedule();
  renderSummary();
  showToast("Agenda ordenada.");
}

function openDogRegistration() {
  document.getElementById("perros").scrollIntoView({ behavior: "smooth", block: "start" });
  elements.dogForm.classList.remove("hidden");
  window.setTimeout(() => elements.newDogName.focus(), 250);
}

function focusBooking() {
  document.querySelector(".booking-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  window.setTimeout(() => elements.dogSelect.focus(), 250);
}

function focusSchedule() {
  document.getElementById("agenda").scrollIntoView({ behavior: "smooth", block: "start" });
}

function calculateEstimate(rate, duration) {
  return Math.round(rate * duration + 650);
}

function getLocalDateISO() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function clone(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

function findDog(id) {
  return state.dogs.find((dog) => dog.id === id) || state.dogs[0];
}

function findWalker(id) {
  return state.walkers.find((walker) => walker.id === id) || state.walkers[0];
}

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(value) {
  const date = new Date(`${value}T12:00:00`);
  const formatter = new Intl.DateTimeFormat("es-CR", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
  return formatter.format(date);
}

function formatShortTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat("es-CR", {
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2600);
}
