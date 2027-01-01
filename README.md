# Guiñote

Juego de guiñote aragonés para el navegador, con la baraja Fournier de 1878. Juegas contra la máquina, mano a mano o por parejas.

![Una partida de cuatro jugadores](docs/partida.png)

## Qué hace

- **2 o 4 jugadores**: mano a mano o por parejas, con la máquina en los demás asientos.
- **Tres niveles**: fácil, normal y difícil. En normal y difícil, la máquina simula manos posibles con las cartas que no ha visto y elige la jugada que mejor resultado da.
- **Reglas completas**: cantes (las veinte y las cuarenta), cambio del 7 de triunfo, arrastre, diez de últimas y partidas de vueltas.
- **Cuenta automática o manual**: de vueltas, el marcador puede sumar solo, o puedes llevar tú la cuenta y declarar «¡Partida!». Si la dices sin tenerla, pierdes.
- **Ayudas**: marca las cartas que puedes jugar, da pistas y enseña la última baza.

![Menú del juego](docs/menu.png)

## Cómo jugar

No hay que instalar ni compilar nada. Descarga el repositorio y abre `index.html` en el navegador:

```bash
git clone https://github.com/VicSen34/guinote.git
```

El **modo online** con amigos (salas con código de 4 letras) usa las salas de los artefactos de Claude, así que no funciona al abrir el archivo en local.

## Reglas en breve

- Baraja española de 40 cartas. De mayor a menor: As, 3, Rey, Sota, Caballo, 7, 6, 5, 4, 2.
- Valores: As 11, Tres 10, Rey 4, Sota 3, Caballo 2. La última baza suma 10.
- Rey y Sota del mismo palo cantan 20; si son de triunfo, 40.
- Mientras queda monte se juega libre. En el arrastre hay que asistir, montar y fallar.
- Gana quien llega a 101, siempre con al menos 30 tantos de cartas. Si nadie llega, se va de vueltas.

Las reglas siguen el reglamento de guiñote.org. La versión completa está en el menú del juego.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `index.html` | Interfaz y modo online |
| `engine.js` | Reglas e inteligencia de la máquina |
| `cards/` | Imágenes de las 40 cartas |
| `tools/` | Pruebas, simulador y conversión de las cartas |

Para pasar las pruebas, con Node:

```bash
node tools/test-rules.js
node tools/smoke-ui.js
node tools/sim.js
```

## Créditos

Cartas: baraja Heraclio Fournier de 1878 (Ignacio Díaz Olano y Emilio Soubrier), Museo Fournier de Naipes de Álava, de dominio público, vía [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Heraclio_Fournier%E2%80%99s_1878_card_deck).
