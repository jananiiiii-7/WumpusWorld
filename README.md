# Wumpus World Simulation (AI Seminar Project)

An interactive **Wumpus World game simulation** built using **HTML, CSS, and JavaScript** to demonstrate concepts of **Artificial Intelligence**, including **knowledge-based agents, logical reasoning, and PEAS task environment description**.

This project was created as part of an **AI seminar presentation**.

---

## Overview

Wumpus World is a classic problem in Artificial Intelligence used to illustrate how an intelligent agent can make decisions in a **partially observable environment**.

The agent must explore a cave, avoid deadly pits and the Wumpus monster, locate the gold, and safely exit the cave.

Players (or an audience during a presentation) decide the next move of the agent based on percept clues.

---

## Environment

The cave consists of a **4×4 grid (16 rooms)**.

The world contains:

- 🤖 Agent (starting at position **(1,1)**)
- 👹 Wumpus (a monster)
- 🕳 Bottomless pits
- 🪙 Gold

The goal is to **grab the gold and climb out of the cave safely**.

---

## PEAS Description

### Performance Measure
- +1000 points → Exit the cave with the gold
- -1000 points → Fall into a pit
- -1000 points → Get eaten by the Wumpus
- -1 point → Each action
- -10 points → Shooting the arrow

### Environment
- 4×4 grid cave
- One Wumpus
- One gold
- Multiple pits
- Agent starts at (1,1)

Environment type:
- Partially observable
- Deterministic
- Sequential
- Static
- Discrete

### Actions
The agent can perform the following actions:

- Move Forward
- Turn Left
- Turn Right
- Grab Gold
- Shoot Arrow
- Climb out of the cave

### Sensors (Percepts)

| Stench | Wumpus is nearby |
| Breeze | Pit is nearby |
| Glitter | Gold is in the current cell |
| Bump | Agent hit a wall |
| Scream | Wumpus has been killed |

---

## Features

- Interactive **4×4 Wumpus cave grid**
- Hidden map that reveals as the agent explores
- Real-time **percept messages**
- Score tracking system
- Movement controls
- Arrow shooting mechanic
- Map reveal option to show the full world
- Reset game functionality

---

## Example Gameplay

1. The agent starts at **(1,1)**.
2. Players observe percept clues such as **Breeze** or **Stench**.
3. Based on the clues, the next move is decided.
4. The agent explores the cave to find the gold.
5. The game ends when:
   - The agent dies
   - The agent escapes with the gold

## Project Structure
Wumpus-World/
│
├── index.html
├── style.css
├── script.js
└── README.md

---

## Technologies Used

- HTML
- CSS
- JavaScript

No external frameworks were used.

---

## How to Run

1. Download or clone the repository
https://github.com/jananiiiii-7/WumpusWorld.git

2. Open `index.html` in a browser.

The game will run locally.

---

## Educational Purpose

This simulation helps demonstrate:

- Knowledge-based agents
- Logical inference
- Reasoning under uncertainty
- Artificial Intelligence task environments

It is commonly used in **AI textbooks and courses**.

---

## Future Improvements

Possible enhancements:

- Autonomous AI agent solving the cave
- Knowledge base visualization
- Logical inference engine
- Larger cave environments
- Pathfinding algorithms

---

## Author

Created as part of an **Artificial Intelligence seminar project**.

## Project Structure
