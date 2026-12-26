# Mama Bhaigna Chess

Chess for two players where every capture is settled by a first-person 1v1 shootout. Play online from two devices, or share one laptop or one phone.

I made this game as a fusion of classic chess and a first-person shooter 1v1, so that my nephew and I can enjoy our favorite games in the same game.

**Play it:** https://mama-bhaigna-chesscom.vercel.app/

![The chess board](docs/board.png)

## How it works

The board follows normal chess rules: castling, en passant, promotion, check and checkmate. The difference is what happens when a piece attacks another piece. The two pieces fight a 1v1, and the result decides the move.

| Who wins the 1v1 | What happens on the board |
|---|---|
| The attacker | It eats the defender and takes its square |
| The defender | Nobody is eaten and both pieces stay where they were |

Either way, the other player moves next.

- Every piece starts a duel with 150 health.
- A duel lasts up to 90 seconds. When time runs out, the piece with more health wins, and a tie goes to the defender.
- A King that is attacked and loses the duel is eaten, and that player loses the game.
- If you are in check and your attack on the checking piece fails, you are still in check.

![A duel on a laptop](docs/duel.png)

## Weapons

Weapons follow the usual chess piece values.

| Piece | Value | Weapon |
|---|---|---|
| King | Priceless | RPG: one rocket, 130 damage on a direct hit, plus blast damage nearby |
| Queen | 9 | Sniper rifle: kills in one shot, accurate only when standing still |
| Rook | 5 | Minigun: 200 rounds, needs a moment to spin up |
| Bishop | 3 | AK-47: fires in bursts of 2 |
| Knight | 3 | Shotgun: 9 pellets, strongest up close |
| Pawn | 1 | Revolver: 6 shots |

Each piece also carries 1 to 3 grenades.

## Ways to play

**Online, on two devices.** Both players open the same link. One picks White, the other picks Black. If your opponent is away you can still move, and they see it when they come back. A capture waits until you are both there.

To start a separate game, add a name to the end of the link, for example `/#friday`. Everyone who opens that exact link joins the same game.

**On one device.** Open the Game menu and choose "Play on this one device instead". Duels are split-screen. On a phone, lay it flat and sideways: each player gets touch buttons on their own half.

![Two players sharing one phone](docs/shared-phone.png)

## Controls

### Laptop, online

| Action | Control |
|---|---|
| Look and aim | Mouse (click once first) |
| Shoot | Left click or F |
| Zoom | Hold right click or V |
| Move | W A S D |
| Jump | Space |
| Sprint | Shift |
| Crouch | C |
| Reload | R |
| Grenade | G |
| Show controls | Tab |

### Phone

Left thumb moves, right thumb looks around. There are buttons for fire, aim, sprint, jump, crouch, reload and grenade. Sprint, aim and crouch switch on with one tap and off with the next.

### Two players on one laptop

| Action | White (left half) | Black (right half) |
|---|---|---|
| Move | W S | I K or ↑ ↓ |
| Turn | A D, or the mouse | J L or ← → |
| Side-step | Q E | U O |
| Shoot | F or left click | H or Enter |
| Zoom | V or right click | , |
| Jump | Space | . |
| Reload | R | Y |
| Grenade | G | N |
| Crouch | C | M |
| Sprint | Left Shift | ; or Right Shift |

You can change the look speed in the Game menu, or during a duel from the controls card.

## Run it yourself

There is nothing to install or build. Serve the folder with any web server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

To put it online, upload the folder to any static host, such as Vercel, Netlify or GitHub Pages.

## Files

| File | What it does |
|---|---|
| `index.html` | The page, the chess rules, the board and the menus |
| `duel.js` | The 1v1: movement, weapons, controls, split-screen and the chess piece models |
| `arena.js` | How the arena looks: textures, sky, light, guns, smoke and explosions |
| `net.js` | The online connection between the two players |
| `three.min.js` | [three.js](https://threejs.org) r128, for 3D graphics |
| `mqtt.min.js` | [MQTT.js](https://github.com/mqttjs/MQTT.js), for online messages |

## How online play works

The game has no server or accounts of its own.

- Moves go through two free public message services, EMQX and HiveMQ, which also keep a copy of the latest position.
- During a duel the two devices connect to each other directly (WebRTC) when their networks allow it. If not, the duel uses the message services too.

## Good to know

- Anyone who has your link can join or change your game, so share it only with people you want to play with.
- Moves pass through public services, and the messages are not private. They contain only game data.
- If the message services are down, online play stops working until they are back. One-device play still works.
