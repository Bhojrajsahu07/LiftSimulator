// ============================================================================
// SECTION 1: INITIALIZATION & VIEWER STATE
// ============================================================================
const elevator = new ElevatorLogic();

let viewerFloor = 0;
let isUserInsideLift = false;
let isSidebarCollapsed = false;
let simIntervalId = null;
let tickSpeedMs = 800;

// DOM References
const sidebarEl = document.getElementById('building-sidebar');
const expandTabBtn = document.getElementById('btn-expand-sidebar');
const shaftListEl = document.getElementById('building-shaft-list');
const lobbySceneEl = document.getElementById('lobby-scene');

const viewerBannerEl = document.getElementById('viewer-floor-banner');
const doorFloorNumEl = document.getElementById('door-floor-num');
const doorDirArrowEl = document.getElementById('door-dir-arrow');
const simDoorTagEl = document.getElementById('sim-door-tag');
const doorApertureEl = document.getElementById('door-aperture');
const cabinStatusTextEl = document.getElementById('cabin-status-text');

const btnCallUp = document.getElementById('btn-call-up');
const btnCallDown = document.getElementById('btn-call-down');

// Dual Stair Zones & Wood Wall Terminus Elements
const stairsDownZone = document.getElementById('stairs-down-zone');
const groundWoodWall = document.getElementById('ground-wood-wall');
const stairDownTextEl = document.getElementById('stair-down-text');

const stairsUpZone = document.getElementById('stairs-up-zone');
const topWoodWall = document.getElementById('top-wood-wall');
const stairUpTextEl = document.getElementById('stair-up-text');

const hudLiftFloorEl = document.getElementById('hud-lift-floor');
const hudLiftDirEl = document.getElementById('hud-lift-dir');

// Popup DOM References
const popupOverlayEl = document.getElementById('cabin-popup-overlay');
const popupSubtitleEl = document.getElementById('popup-subtitle');
const cabinButtonsGridEl = document.getElementById('cabin-buttons-grid');


// ============================================================================
// SECTION 2: BUILD STATIC DOM ELEMENTS
// ============================================================================
function initUI() {
  shaftListEl.innerHTML = '';
  for (let f = TOP_FLOOR; f >= GROUND_FLOOR; f--) {
    const row = document.createElement('div');
    row.className = 'shaft-row';
    row.dataset.floor = f;

    row.innerHTML = `
      <div class="shaft-floor-label">
        <span>Floor ${ElevatorLogic.formatFloor(f)}</span>
        <span class="you-tag" style="display:none;">YOU</span>
      </div>
      <div class="shaft-slot">
        <div class="mini-cabin" style="display:none;">LIFT</div>
      </div>
      <div class="shaft-indicators">
        <span class="ind-pill ind-up">▲</span>
        <span class="ind-pill ind-down">▼</span>
        <span class="ind-pill ind-cabin">●</span>
      </div>
    `;

    row.addEventListener('click', () => {
      navigateToFloor(f);
    });

    shaftListEl.appendChild(row);
  }

  cabinButtonsGridEl.innerHTML = '';
  for (let f = TOP_FLOOR; f >= GROUND_FLOOR; f--) {
    const btn = document.createElement('button');
    btn.className = 'cabin-floor-btn';
    btn.dataset.floor = f;
    btn.textContent = f === 0 ? 'G (Ground)' : `Floor ${f}`;

    btn.addEventListener('click', () => {
      elevator.pressInsideButton(f);
      isUserInsideLift = true;
      renderAll();

      // Brief visual confirmation so user sees button light up, then release
      // door hold so doors close smoothly and the lift begins moving!
      setTimeout(() => {
        closeCabinPopupAndReleaseDoors();
      }, 360);
    });

    cabinButtonsGridEl.appendChild(btn);
  }
}


// ============================================================================
// SECTION 3: FLOOR NAVIGATION & RENDER FUNCTIONS
// ============================================================================
function navigateToFloor(targetFloor) {
  if (targetFloor < GROUND_FLOOR || targetFloor > TOP_FLOOR) return;

  isUserInsideLift = false;
  viewerFloor = targetFloor;
  closeCabinPopupAndReleaseDoors();

  // Subtle flowy transition flash when changing floors via stairs/sidebar
  lobbySceneEl.classList.add('floor-transitioning');
  setTimeout(() => lobbySceneEl.classList.remove('floor-transitioning'), 260);

  renderAll();
}

function renderAll() {
  renderTopHud();
  renderSidebar();
  renderMainLobby();
  renderPopupButtons();
}

function renderTopHud() {
  hudLiftFloorEl.textContent = ElevatorLogic.formatFloor(elevator.currentFloor);
  hudLiftDirEl.textContent = elevator.direction;
}

function renderSidebar() {
  const rows = shaftListEl.querySelectorAll('.shaft-row');

  rows.forEach((row) => {
    const f = Number(row.dataset.floor);

    row.classList.toggle('viewer-here', f === viewerFloor);
    row.querySelector('.you-tag').style.display = f === viewerFloor ? 'inline-block' : 'none';

    const miniCabin = row.querySelector('.mini-cabin');
    if (f === elevator.currentFloor) {
      miniCabin.style.display = 'flex';
      miniCabin.classList.toggle('doors-open', elevator.doorState === 'OPEN');
      miniCabin.textContent = elevator.doorState === 'OPEN' ? 'OPEN' : elevator.direction;
    } else {
      miniCabin.style.display = 'none';
    }

    row.querySelector('.ind-up').classList.toggle('active-up', elevator.upCalls.has(f));
    row.querySelector('.ind-down').classList.toggle('active-down', elevator.downCalls.has(f));
    row.querySelector('.ind-cabin').classList.toggle('active-cabin', elevator.cabinTargets.has(f));
  });
}

function renderMainLobby() {
  // 1. Centered Transom Floor Banner
  viewerBannerEl.textContent = viewerFloor === 0
    ? 'GROUND FLOOR'
    : `FLOOR ${String(viewerFloor).padStart(2, '0')}`;

  // 2. Transom Car Telemetry
  const liftLabel = ElevatorLogic.formatFloor(elevator.currentFloor);
  doorFloorNumEl.textContent = elevator.currentFloor === 0 ? 'G' : liftLabel.padStart(2, '0');

  if (elevator.direction === 'UP') doorDirArrowEl.textContent = '▲';
  else if (elevator.direction === 'DOWN') doorDirArrowEl.textContent = '▼';
  else doorDirArrowEl.textContent = '•';

  if (elevator.doorState === 'OPEN') simDoorTagEl.textContent = 'DOORS OPEN';
  else if (elevator.direction !== 'IDLE') simDoorTagEl.textContent = 'IN TRANSIT';
  else simDoorTagEl.textContent = 'STANDBY';

  // 3. Doors Open State (Only opens visually when lift is on viewer's floor)
  const isHereAndOpen = (elevator.currentFloor === viewerFloor) && (elevator.doorState === 'OPEN');
  doorApertureEl.classList.toggle('open', isHereAndOpen);
  cabinStatusTextEl.textContent = isUserInsideLift ? 'RIDING INSIDE' : 'SELECT DESTINATION';

  // 4. External Call Buttons on Vertical Black Strip
  btnCallUp.disabled = (viewerFloor === TOP_FLOOR);
  btnCallDown.disabled = (viewerFloor === GROUND_FLOOR);
  btnCallUp.classList.toggle('active', elevator.upCalls.has(viewerFloor));
  btnCallDown.classList.toggle('active', elevator.downCalls.has(viewerFloor));

  // 5. Left Wing: Show Walnut Wood Wall on Ground (0), Downstairs on Floors 1..10
  if (viewerFloor === GROUND_FLOOR) {
    stairsDownZone.classList.add('hidden');
    groundWoodWall.classList.remove('hidden');
  } else {
    stairsDownZone.classList.remove('hidden');
    groundWoodWall.classList.add('hidden');
    const nextDown = viewerFloor - 1;
    stairDownTextEl.textContent = nextDown === 0
      ? 'DESCEND TO GROUND'
      : `DESCEND TO FLOOR ${nextDown}`;
  }

  // 6. Right Wing: Show Walnut Wood Wall on Top Floor (10), Upstairs on Floors 0..9
  if (viewerFloor === TOP_FLOOR) {
    stairsUpZone.classList.add('hidden');
    topWoodWall.classList.remove('hidden');
  } else {
    stairsUpZone.classList.remove('hidden');
    topWoodWall.classList.add('hidden');
    stairUpTextEl.textContent = `ASCEND TO FLOOR ${viewerFloor + 1}`;
  }
}

function renderPopupButtons() {
  popupSubtitleEl.textContent = `Car Open at Floor ${ElevatorLogic.formatFloor(elevator.currentFloor)} — Pick Destination`;

  const btns = cabinButtonsGridEl.querySelectorAll('.cabin-floor-btn');
  btns.forEach((btn) => {
    const f = Number(btn.dataset.floor);
    btn.classList.toggle('active', elevator.cabinTargets.has(f));
  });
}


// ============================================================================
// SECTION 4: SIDEBAR TOGGLE, POPUP DOOR-HOLD & STAIR CLICK HANDLERS
// ============================================================================
function setSidebarCollapsed(collapsed) {
  isSidebarCollapsed = collapsed;
  sidebarEl.classList.toggle('collapsed', collapsed);
  expandTabBtn.classList.toggle('hidden', !collapsed);
}

document.getElementById('btn-collapse-sidebar').addEventListener('click', () => setSidebarCollapsed(true));
document.getElementById('btn-expand-sidebar').addEventListener('click', () => setSidebarCollapsed(false));
document.getElementById('btn-toggle-sidebar-top').addEventListener('click', () => {
  setSidebarCollapsed(!isSidebarCollapsed);
});

function openCabinPopupWithHold() {
  // Hold the elevator doors open while the person decides where to go!
  if (elevator.currentFloor === viewerFloor && elevator.doorState === 'OPEN') {
    elevator.setDoorHold(true);
  }
  renderPopupButtons();
  popupOverlayEl.classList.remove('hidden');
}

function closeCabinPopupAndReleaseDoors() {
  popupOverlayEl.classList.add('hidden');
  elevator.setDoorHold(false);
}

// External Call Buttons
btnCallUp.addEventListener('click', () => {
  elevator.pressOutsideButton(viewerFloor, 'UP');
  renderAll();
});

btnCallDown.addEventListener('click', () => {
  elevator.pressOutsideButton(viewerFloor, 'DOWN');
  renderAll();
});

// Interactive Left Downstairs Click & Keyboard Enter
stairsDownZone.addEventListener('click', () => {
  if (viewerFloor > GROUND_FLOOR) navigateToFloor(viewerFloor - 1);
});
stairsDownZone.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && viewerFloor > GROUND_FLOOR) {
    navigateToFloor(viewerFloor - 1);
  }
});

// Interactive Right Upstairs Click & Keyboard Enter
stairsUpZone.addEventListener('click', () => {
  if (viewerFloor < TOP_FLOOR) navigateToFloor(viewerFloor + 1);
});
stairsUpZone.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && viewerFloor < TOP_FLOOR) {
    navigateToFloor(viewerFloor + 1);
  }
});

// Popup Controls
document.getElementById('btn-manual-panel').addEventListener('click', openCabinPopupWithHold);

document.getElementById('btn-close-popup').addEventListener('click', () => {
  isUserInsideLift = false;
  closeCabinPopupAndReleaseDoors();
  renderAll();
});

document.getElementById('btn-step-out').addEventListener('click', () => {
  isUserInsideLift = false;
  closeCabinPopupAndReleaseDoors();
  renderAll();
});


// ============================================================================
// SECTION 5: SIMULATION CLOCK LOOP
// ============================================================================
function runSimulationTick() {
  const result = elevator.step();

  // Move user's floor view along with the lift if they boarded
  if (isUserInsideLift) {
    viewerFloor = elevator.currentFloor;
  }

  // Lift arrived at viewer's floor and opened its doors
  if (result.event === 'ARRIVED_AND_OPENED' && result.floor === viewerFloor) {
    if (isUserInsideLift) {
      // User just arrived at their chosen destination floor -> let them exit
      isUserInsideLift = false;
    } else {
      // Lift arrived to pick up the waiting user -> pop up panel & hold doors!
      openCabinPopupWithHold();
    }
  }

  renderAll();
}

function startClock() {
  if (simIntervalId) clearInterval(simIntervalId);
  simIntervalId = setInterval(runSimulationTick, tickSpeedMs);
}

document.getElementById('speed-select').addEventListener('change', (e) => {
  tickSpeedMs = Number(e.target.value);
  startClock();
});

// Boot Simulator
initUI();
renderAll();
startClock();