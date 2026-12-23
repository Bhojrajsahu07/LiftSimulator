# [LiftSimulator](https://bhojrajsahu07.github.io/LiftSimulator/)

A simple 11-floor (G to 10) elevator simulator built with plain HTML, CSS, and JavaScript. It uses a LOOK scheduling algorithm to handle hall calls, cabin targets, and door-hold timing.

## Features

- 11-floor shaft overview panel (Ground + Floors 1 to 10) where you can jump to any floor.
- Separate queues for outside hall calls (`upCalls`, `downCalls`) and inside cabin buttons (`cabinTargets`) using JavaScript `Set`s.
- Door-hold lock that keeps the doors open while you pick a floor on the cabin keypad.
- Stairs controls to move up or down one floor manually.
- Adjustable simulation tick speed (`1.2s`, `0.8s`, `0.45s`).
- Dark/light theme toggle saved in `localStorage`.

## How the logic works

`elevatorLogic.js` is a standalone state machine with no DOM code. Each timer tick calls `step()`, which runs in this order:

1. If the doors are open, hold them open while `doorHold` is active, or close them and re-check direction.
2. If the lift should stop at the current floor (cabin destination, matching hall call, or turnaround floor), open the doors and clear the served call.
3. Otherwise, move one floor in the current direction, or stay idle when no requests are left.

It uses LOOK instead of sweeping all the way to G or 10 every time, so the lift turns around once there are no more requests ahead of it. Because direction updates before deleting hall calls at a stop, an opposite-direction hall call can stay lit on a turnaround flip until the lift heads that way.

## Files

- `index.html` - page layout, lobby view, shaft sidebar, and cabin keypad modal
- `style.css` - dark/light themes, layout styling, door transitions, and CSS stairs
- `elevatorLogic.js` - `ElevatorLogic` class and scheduling rules
- `app.js` - simulation timer, click handlers, and DOM updates
- `ui.js` - theme toggle, header blur, scroll reveal, and hero parallax

## Running it

There are no packages or build steps. Open `index.html` in a browser to run it locally, or serve the root folder with GitHub Pages.

To try a different scheduler (like FCFS or SSTF), edit the methods in Section 4 of `elevatorLogic.js`. The UI files do not need to change.

## License

MIT
