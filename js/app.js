(() => {
  "use strict";

  const FALLBACK_IMG =
    "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22900%22 height=%22600%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%23342566%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 font-size=%2290%22 text-anchor=%22middle%22 dominant-baseline=%22middle%22%3E%F0%9F%9A%97%3C/text%3E%3C/svg%3E";

  const deckEl = document.getElementById("deck");
  const emptyStateEl = document.getElementById("empty-state");
  const emptySummaryEl = document.getElementById("empty-summary");
  const garageCountEl = document.getElementById("garage-count");
  const garageModal = document.getElementById("garage-modal");
  const garageListEl = document.getElementById("garage-list");
  const toastEl = document.getElementById("toast");

  const btnLike = document.getElementById("btn-like");
  const btnNope = document.getElementById("btn-nope");
  const btnSuper = document.getElementById("btn-super");
  const btnRewind = document.getElementById("btn-rewind");
  const btnGarage = document.getElementById("btn-garage");
  const btnCloseGarage = document.getElementById("btn-close-garage");
  const btnRestart = document.getElementById("btn-restart");

  const VISIBLE_COUNT = 4;

  let deck = [];       // cars remaining to decide, deck[deck.length-1] is on top
  let history = [];    // {car, decision}
  let liked = [];
  let dragState = null;
  let toastTimer = null;

  function shuffledCars() {
    const arr = CARS.map((c, i) => ({ ...c, id: i }));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function fmtPrice(p) {
    return p.toLocaleString("fr-FR") + " €";
  }
  function fmtKm(k) {
    return k.toLocaleString("fr-FR") + " km";
  }

  function buildCardEl(car) {
    const el = document.createElement("div");
    el.className = "card";
    el.dataset.id = car.id;
    el.innerHTML = `
      <div class="card-tag">${car.tag}</div>
      <div class="card-img" style="background-image:url('${car.img}')">
        <div class="stamp like">J'aime</div>
        <div class="stamp nope">Non merci</div>
        <div class="stamp super">Coup de cœur</div>
        <div class="card-gradient">
          <div class="card-title">${car.brand} ${car.model} <span class="year">${car.year}</span></div>
          <div class="card-price">${fmtPrice(car.price)}</div>
          <div class="card-sub">
            <span class="chip">${fmtKm(car.km)}</span>
            <span class="chip">${car.fuel}</span>
            <span class="chip">${car.gearbox}</span>
            <span class="chip">📍 ${car.city}</span>
          </div>
          <div class="card-desc">${car.desc}</div>
        </div>
      </div>
    `;
    // fallback if the image fails to load
    const img = new Image();
    img.onerror = () => {
      el.querySelector(".card-img").style.backgroundImage = `url('${FALLBACK_IMG}')`;
    };
    img.src = car.img;

    attachDragHandlers(el);
    return el;
  }

  function render() {
    deckEl.innerHTML = "";
    if (deck.length === 0) {
      emptyStateEl.hidden = false;
      emptySummaryEl.innerHTML = `Vous avez matché avec <strong>${liked.length}</strong> voiture${liked.length > 1 ? "s" : ""}.`;
      return;
    }
    emptyStateEl.hidden = true;

    const start = Math.max(0, deck.length - VISIBLE_COUNT);
    const visible = deck.slice(start); // last item = top card
    visible.forEach((car, idxFromBottom) => {
      const stackPos = visible.length - 1 - idxFromBottom; // 0 = top
      const el = buildCardEl(car);
      positionCard(el, stackPos);
      el.style.zIndex = String(100 - stackPos);
      deckEl.appendChild(el);
    });
  }

  function positionCard(el, stackPos) {
    const scale = 1 - stackPos * 0.045;
    const translateY = stackPos * 14;
    const opacity = stackPos > 2 ? 0 : 1 - stackPos * 0.12;
    el.style.transform = `translateY(${translateY}px) scale(${scale})`;
    el.style.opacity = String(opacity);
  }

  function topCardEl() {
    return deckEl.querySelector(`.card[data-id="${deck[deck.length - 1]?.id}"]`);
  }

  function decide(decision) {
    if (deck.length === 0) return;
    const car = deck.pop();
    history.push({ car, decision });
    if (decision === "like" || decision === "super") {
      liked.push(car);
    }
    updateGarageCount();
    animateOut(decision, () => render());
  }

  function animateOut(decision, done) {
    const el = topCardEl();
    if (!el) { done(); return; }
    el.classList.add("dragging");
    let x = 0, rot = 0;
    if (decision === "like") { x = window.innerWidth; rot = 25; }
    else if (decision === "nope") { x = -window.innerWidth; rot = -25; }
    else { x = 0; rot = 0; }

    requestAnimationFrame(() => {
      el.classList.remove("dragging");
      if (decision === "super") {
        el.style.transform = `translateY(-${window.innerHeight}px) scale(0.9)`;
      } else {
        el.style.transform = `translate(${x}px, -40px) rotate(${rot}deg)`;
      }
      el.style.opacity = "0";
    });

    let called = false;
    const finish = () => {
      if (called) return;
      called = true;
      el.removeEventListener("transitionend", finish);
      done();
    };
    el.addEventListener("transitionend", finish);
    setTimeout(finish, 400); // safety net
  }

  function rewind() {
    if (history.length === 0) {
      showToast("Rien à annuler");
      return;
    }
    const last = history.pop();
    if (last.decision === "like" || last.decision === "super") {
      liked = liked.filter((c) => c.id !== last.car.id);
    }
    deck.push(last.car);
    updateGarageCount();
    render();

    const el = topCardEl();
    if (el) {
      el.classList.add("dragging");
      el.style.transform = "translate(0, -60px) scale(1.05)";
      el.style.opacity = "0";
      requestAnimationFrame(() => {
        el.classList.remove("dragging");
        el.style.transform = "";
        el.style.opacity = "1";
      });
    }
    showToast("Choix annulé");
  }

  function updateGarageCount() {
    garageCountEl.textContent = String(liked.length);
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1400);
  }

  function openGarage() {
    garageListEl.innerHTML = "";
    if (liked.length === 0) {
      garageListEl.innerHTML = `<div class="garage-empty">Aucune voiture likée pour le moment.<br>Swipez à droite pour en ajouter !</div>`;
    } else {
      [...liked].reverse().forEach((car) => {
        const item = document.createElement("div");
        item.className = "garage-item";
        item.innerHTML = `
          <img alt="${car.brand} ${car.model}">
          <div class="info">
            <div class="name">${car.brand} ${car.model}</div>
            <div class="meta">${car.year} · ${fmtKm(car.km)} · ${car.city}</div>
          </div>
          <div class="price">${fmtPrice(car.price)}</div>
        `;
        const thumb = item.querySelector("img");
        thumb.onerror = () => { thumb.onerror = null; thumb.src = FALLBACK_IMG; };
        thumb.src = car.img;
        garageListEl.appendChild(item);
      });
    }
    garageModal.hidden = false;
  }
  function closeGarage() {
    garageModal.hidden = true;
  }

  function restart() {
    deck = shuffledCars();
    history = [];
    liked = [];
    updateGarageCount();
    render();
  }

  // ---------- Drag / swipe ----------
  function attachDragHandlers(el) {
    el.addEventListener("pointerdown", onPointerDown);
  }

  function onPointerDown(e) {
    const el = topCardEl();
    if (!el || el !== e.currentTarget) return;
    el.setPointerCapture(e.pointerId);
    dragState = {
      el,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      pointerId: e.pointerId,
    };
    el.classList.add("dragging");
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
  }

  function onPointerMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    dragState.dx = e.clientX - dragState.startX;
    dragState.dy = e.clientY - dragState.startY;
    const { el, dx, dy } = dragState;
    const rot = dx / 18;
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;

    const likeStamp = el.querySelector(".stamp.like");
    const nopeStamp = el.querySelector(".stamp.nope");
    const superStamp = el.querySelector(".stamp.super");
    const progress = Math.min(Math.abs(dx) / 100, 1);
    if (dx > 10) {
      likeStamp.style.opacity = String(progress);
      nopeStamp.style.opacity = "0";
    } else if (dx < -10) {
      nopeStamp.style.opacity = String(progress);
      likeStamp.style.opacity = "0";
    } else {
      likeStamp.style.opacity = "0";
      nopeStamp.style.opacity = "0";
    }
    if (dy < -60 && Math.abs(dx) < 60) {
      superStamp.style.opacity = String(Math.min(Math.abs(dy) / 120, 1));
    } else {
      superStamp.style.opacity = "0";
    }
  }

  function onPointerUp(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const { el, dx, dy } = dragState;
    el.classList.remove("dragging");
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerUp);

    const SWIPE_THRESHOLD = 110;
    const SUPER_THRESHOLD = -100;

    if (dy < SUPER_THRESHOLD && Math.abs(dx) < 80) {
      dragState = null;
      decide("super");
      return;
    }
    if (dx > SWIPE_THRESHOLD) {
      dragState = null;
      decide("like");
      return;
    }
    if (dx < -SWIPE_THRESHOLD) {
      dragState = null;
      decide("nope");
      return;
    }
    // snap back
    el.style.transform = "";
    el.querySelectorAll(".stamp").forEach((s) => (s.style.opacity = "0"));
    dragState = null;
  }

  // ---------- Buttons & keyboard ----------
  btnLike.addEventListener("click", () => decide("like"));
  btnNope.addEventListener("click", () => decide("nope"));
  btnSuper.addEventListener("click", () => decide("super"));
  btnRewind.addEventListener("click", rewind);
  btnGarage.addEventListener("click", openGarage);
  btnCloseGarage.addEventListener("click", closeGarage);
  garageModal.addEventListener("click", (e) => {
    if (e.target === garageModal) closeGarage();
  });
  btnRestart.addEventListener("click", restart);

  document.addEventListener("keydown", (e) => {
    if (garageModal.hidden === false) return;
    if (e.key === "ArrowRight") decide("like");
    else if (e.key === "ArrowLeft") decide("nope");
    else if (e.key === "ArrowUp") decide("super");
    else if (e.key === "z" || e.key === "Backspace") rewind();
  });

  // ---------- init ----------
  restart();
})();
