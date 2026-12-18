// ============================================================================
// SECTION 1: CONFIGURATION & CONSTANTS
// Floors 0 (Ground) through 10 = 11 Floors total (G + Floors 1 to 10).
// ============================================================================
const TOTAL_FLOORS = 11;
const GROUND_FLOOR = 0;
const TOP_FLOOR = TOTAL_FLOORS - 1;


// ============================================================================
// SECTION 2: ELEVATOR STATE & BUTTON MEMORY
// ============================================================================
class ElevatorLogic {
  constructor() {
    this.currentFloor = GROUND_FLOOR; // Starts at Ground (0)
    this.direction = 'IDLE';          // 'UP' | 'DOWN' | 'IDLE'
    this.doorState = 'CLOSED';        // 'OPEN' | 'CLOSED'
    this.doorHold = false;            // Keeps doors open while passenger picks floor

    // Remembered button states until served
    this.upCalls = new Set();
    this.downCalls = new Set();
    this.cabinTargets = new Set();
  }

  static formatFloor(floor) {
    return floor === 0 ? 'G' : String(floor);
  }


  // ==========================================================================
  // SECTION 3: USER INPUT HANDLERS & DOOR HOLD CONTROL
  // ==========================================================================
  setDoorHold(shouldHold) {
    this.doorHold = Boolean(shouldHold);
  }

  pressOutsideButton(floor, callDirection) {
    if (callDirection === 'UP' && floor < TOP_FLOOR) {
      this.upCalls.add(floor);
    } else if (callDirection === 'DOWN' && floor > GROUND_FLOOR) {
      this.downCalls.add(floor);
    }
  }

  pressInsideButton(targetFloor) {
    if (targetFloor >= GROUND_FLOOR && targetFloor <= TOP_FLOOR) {
      if (this.currentFloor === targetFloor && this.doorState === 'OPEN') {
        return;
      }
      this.cabinTargets.add(targetFloor);
    }
  }


  // ==========================================================================
  // SECTION 4: SCHEDULING ALGORITHM (EDIT YOUR CUSTOM LOGIC HERE!)
  // ==========================================================================
  hasRequestsAbove(floor) {
    for (let f = floor + 1; f <= TOP_FLOOR; f++) {
      if (this.upCalls.has(f) || this.downCalls.has(f) || this.cabinTargets.has(f)) {
        return true;
      }
    }
    return false;
  }

  hasRequestsBelow(floor) {
    for (let f = floor - 1; f >= GROUND_FLOOR; f--) {
      if (this.upCalls.has(f) || this.downCalls.has(f) || this.cabinTargets.has(f)) {
        return true;
      }
    }
    return false;
  }

  shouldStopAtCurrentFloor() {
    const f = this.currentFloor;

    if (this.cabinTargets.has(f)) return true;

    if (this.direction === 'UP') {
      if (this.upCalls.has(f)) return true;
      if (this.downCalls.has(f) && !this.hasRequestsAbove(f)) return true;
    }

    if (this.direction === 'DOWN') {
      if (this.downCalls.has(f)) return true;
      if (this.upCalls.has(f) && !this.hasRequestsBelow(f)) return true;
    }

    if (this.direction === 'IDLE') {
      if (this.upCalls.has(f) || this.downCalls.has(f)) return true;
    }

    return false;
  }

  updateDirection() {
    const f = this.currentFloor;

    if (this.direction === 'UP') {
      if (this.hasRequestsAbove(f)) this.direction = 'UP';
      else if (this.hasRequestsBelow(f)) this.direction = 'DOWN';
      else this.direction = 'IDLE';
    } else if (this.direction === 'DOWN') {
      if (this.hasRequestsBelow(f)) this.direction = 'DOWN';
      else if (this.hasRequestsAbove(f)) this.direction = 'UP';
      else this.direction = 'IDLE';
    } else {
      if (this.hasRequestsAbove(f)) this.direction = 'UP';
      else if (this.hasRequestsBelow(f)) this.direction = 'DOWN';
    }
  }


  // ==========================================================================
  // SECTION 5: SIMULATION STEP ENGINE
  // ==========================================================================
  step() {
    // If doors are OPEN, keep them open while `doorHold` is active
    if (this.doorState === 'OPEN') {
      if (this.doorHold) {
        return { event: 'DOORS_HELD_OPEN', floor: this.currentFloor };
      }
      this.doorState = 'CLOSED';
      this.updateDirection();
      return { event: 'DOORS_CLOSED', floor: this.currentFloor };
    }

    // Check if lift should stop at the current floor
    if (this.shouldStopAtCurrentFloor()) {
      this.doorState = 'OPEN';
      this.cabinTargets.delete(this.currentFloor);
      this.updateDirection();

      if (this.direction === 'UP') {
        this.upCalls.delete(this.currentFloor);
      } else if (this.direction === 'DOWN') {
        this.downCalls.delete(this.currentFloor);
      } else {
        this.upCalls.delete(this.currentFloor);
        this.downCalls.delete(this.currentFloor);
      }

      return {
        event: 'ARRIVED_AND_OPENED',
        floor: this.currentFloor,
        direction: this.direction
      };
    }

    // Move one floor in the active direction
    this.updateDirection();

    if (this.direction === 'UP' && this.currentFloor < TOP_FLOOR) {
      this.currentFloor++;
      return { event: 'MOVED', floor: this.currentFloor };
    }

    if (this.direction === 'DOWN' && this.currentFloor > GROUND_FLOOR) {
      this.currentFloor--;
      return { event: 'MOVED', floor: this.currentFloor };
    }

    return { event: 'IDLE', floor: this.currentFloor };
  }
}