# Benchmark summary

32 BFS-certified 6×6 presets (8 per tier). Runtime is the median of 3 runs after a warm-up, solver work only. Same boards, move model and limits for every configuration. "Shortest found" is the share of puzzles solved in the fewest possible moves.

## All puzzles

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 32/32 | 100% | 0.00 / 0 | 793 / 1 / 2,989 | 250 | 8.5 / 33.4 |
| A*, blocking cars | 32/32 | 100% | 0.00 / 0 | 508 / 1 / 2,860 | 202 | 7.2 / 37.8 |
| Weighted A* (w = 1.5), blocking cars | 32/32 | 100% | 0.00 / 0 | 499 / 1 / 2,830 | 209 | 7.2 / 36.8 |
| Weighted A* (w = 2), blocking cars | 32/32 | 88% | 0.16 / 2 | 427 / 1 / 2,548 | 216 | 7.3 / 52.1 |
| Weighted A* (w = 3), blocking cars | 32/32 | 81% | 0.38 / 3 | 385 / 1 / 2,711 | 222 | 6.8 / 53.9 |
| Weighted A* (w = 5), blocking cars | 32/32 | 75% | 0.66 / 4 | 314 / 1 / 1,834 | 220 | 5.7 / 39.4 |
| Greedy, blocking cars | 32/32 | 75% | 0.66 / 4 | 210 / 1 / 1,260 | 245 | 3.8 / 26.5 |
| A*, blocking chain | 32/32 | 100% | 0.00 / 0 | 357 / 1 / 1,995 | 165 | 11.1 / 77.3 |
| Weighted A* (w = 1.5), blocking chain | 32/32 | 97% | 0.03 / 1 | 317 / 1 / 1,602 | 169 | 10.3 / 64.0 |
| Weighted A* (w = 2), blocking chain | 32/32 | 75% | 0.38 / 3 | 283 / 1 / 1,512 | 167 | 9.6 / 59.7 |
| Weighted A* (w = 3), blocking chain | 32/32 | 72% | 0.56 / 3 | 241 / 1 / 1,032 | 162 | 8.2 / 41.4 |
| Weighted A* (w = 5), blocking chain | 32/32 | 72% | 0.62 / 4 | 206 / 1 / 1,012 | 174 | 7.3 / 44.2 |
| Greedy, blocking chain | 32/32 | 72% | 0.62 / 4 | 138 / 1 / 1,008 | 194 | 5.4 / 44.0 |

## Beginner

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 24 / 1 / 112 | 42 | 0.2 / 1.0 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 2), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 3), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 5), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Greedy, blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.3 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.3 |
| Weighted A* (w = 2), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.3 |
| Weighted A* (w = 3), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.3 |
| Weighted A* (w = 5), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |
| Greedy, blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |

## Intermediate

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 424 / 177 / 997 | 340 | 3.7 / 9.2 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 135 / 53 / 298 | 174 | 1.5 / 3.6 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 134 / 53 / 298 | 175 | 1.6 / 3.7 |
| Weighted A* (w = 2), blocking cars | 8/8 | 100% | 0.00 / 0 | 101 / 40 / 194 | 171 | 1.3 / 2.3 |
| Weighted A* (w = 3), blocking cars | 8/8 | 100% | 0.00 / 0 | 86 / 35 / 163 | 177 | 1.1 / 1.8 |
| Weighted A* (w = 5), blocking cars | 8/8 | 100% | 0.00 / 0 | 78 / 35 / 140 | 182 | 1.0 / 1.7 |
| Greedy, blocking cars | 8/8 | 100% | 0.00 / 0 | 78 / 35 / 140 | 182 | 1.0 / 1.5 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 50 / 8 / 149 | 96 | 1.2 / 2.5 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 100% | 0.00 / 0 | 45 / 8 / 149 | 92 | 1.1 / 2.5 |
| Weighted A* (w = 2), blocking chain | 8/8 | 100% | 0.00 / 0 | 31 / 8 / 102 | 89 | 0.9 / 2.0 |
| Weighted A* (w = 3), blocking chain | 8/8 | 100% | 0.00 / 0 | 28 / 8 / 85 | 92 | 0.8 / 1.9 |
| Weighted A* (w = 5), blocking chain | 8/8 | 100% | 0.00 / 0 | 27 / 8 / 79 | 93 | 0.8 / 1.7 |
| Greedy, blocking chain | 8/8 | 100% | 0.00 / 0 | 27 / 8 / 79 | 93 | 0.8 / 1.7 |

## Advanced

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 1,581 / 433 / 2,989 | 473 | 13.0 / 26.1 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 970 / 283 / 2,860 | 420 | 9.6 / 26.7 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 952 / 283 / 2,830 | 434 | 9.6 / 27.3 |
| Weighted A* (w = 2), blocking cars | 8/8 | 100% | 0.00 / 0 | 756 / 268 / 2,548 | 444 | 11.2 / 52.1 |
| Weighted A* (w = 3), blocking cars | 8/8 | 88% | 0.25 / 2 | 640 / 162 / 2,711 | 443 | 10.1 / 53.9 |
| Weighted A* (w = 5), blocking cars | 8/8 | 75% | 0.38 / 2 | 460 / 37 / 1,834 | 398 | 7.6 / 39.4 |
| Greedy, blocking cars | 8/8 | 75% | 0.38 / 2 | 385 / 30 / 1,260 | 366 | 5.8 / 26.5 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 575 / 193 / 1,995 | 353 | 16.0 / 77.3 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 100% | 0.00 / 0 | 457 / 154 / 1,602 | 356 | 13.4 / 64.0 |
| Weighted A* (w = 2), blocking chain | 8/8 | 75% | 0.25 / 1 | 362 / 70 / 1,369 | 325 | 11.3 / 56.8 |
| Weighted A* (w = 3), blocking chain | 8/8 | 62% | 0.38 / 1 | 274 / 22 / 1,032 | 283 | 8.3 / 41.1 |
| Weighted A* (w = 5), blocking chain | 8/8 | 62% | 0.38 / 1 | 266 / 19 / 1,012 | 298 | 8.6 / 44.2 |
| Greedy, blocking chain | 8/8 | 62% | 0.38 / 1 | 265 / 19 / 1,008 | 301 | 8.5 / 44.0 |

## Expert

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 1,144 / 730 / 2,085 | 146 | 17.2 / 33.4 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 923 / 604 / 1,916 | 201 | 17.4 / 37.8 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 908 / 604 / 1,825 | 213 | 17.6 / 36.8 |
| Weighted A* (w = 2), blocking cars | 8/8 | 50% | 0.62 / 2 | 848 / 549 / 1,617 | 233 | 16.6 / 33.9 |
| Weighted A* (w = 3), blocking cars | 8/8 | 38% | 1.25 / 3 | 813 / 491 / 1,500 | 253 | 16.1 / 32.6 |
| Weighted A* (w = 5), blocking cars | 8/8 | 25% | 2.25 / 4 | 714 / 491 / 973 | 285 | 14.2 / 21.7 |
| Greedy, blocking cars | 8/8 | 25% | 2.25 / 4 | 374 / 151 / 863 | 416 | 8.4 / 18.7 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 800 / 517 / 1,697 | 196 | 27.1 / 66.0 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 88% | 0.12 / 1 | 763 / 517 / 1,478 | 216 | 26.6 / 60.3 |
| Weighted A* (w = 2), blocking chain | 8/8 | 25% | 1.25 / 3 | 736 / 464 / 1,512 | 239 | 25.9 / 59.7 |
| Weighted A* (w = 3), blocking chain | 8/8 | 25% | 1.88 / 3 | 660 / 476 / 984 | 260 | 23.6 / 41.4 |
| Weighted A* (w = 5), blocking chain | 8/8 | 25% | 2.12 / 4 | 527 / 266 / 727 | 293 | 19.6 / 28.1 |
| Greedy, blocking chain | 8/8 | 25% | 2.12 / 4 | 260 / 103 / 476 | 367 | 12.2 / 23.7 |
