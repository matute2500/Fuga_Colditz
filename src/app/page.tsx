"use client";
import Board from "../components/Board";
import Pawn from "../components/Pawn";
import { DiceVisual } from "../components/DiceVisual";
import { loadPositions } from "../game/positions";
import { generateAdjacents } from "../game/adjacents";
import React, { useState, useMemo } from "react";
import { ALLIED_START_CELLS, SOLO_ALLIED_START_CELLS } from "../game/specialCells";


const INICIO_ALEMANES_INTERIOR = [182, 273, 282, 37, 124];
const INICIO_ALEMANES_EXTERIOR = [865, 533, 424, 840, 1104, 953, 986];
const CUARTEL_ALEMAN = Array.from({length: 9}, (_, i) => 780 + i).concat(Array.from({length: 7}, (_, i) => 789 + i));

// Casillas donde se puede conseguir carta de alicates
const CASILLAS_ALICATES = [148, 149, 150, 151, 152, 153, 154, 155, 156, 217, 218, 219, 220];

// Posiciones iniciales de prisioneros aliados según número de aliados
const ALLIED_POSITIONS = {
  1: [474, 480, 479, 473, 469, 472, 470, 464],
  2: {
    0: [479, 478, 468, 477, 480, 476, 474],
    1: [472, 454, 455, 470, 471, 464, 463]
  },
  3: {
    0: [459, 455, 472, 470, 464, 378],
    1: [458, 456, 473, 469, 465, 379],
    2: [457, 474, 480, 479, 468, 466]
  },
  4: {
    0: [457, 475, 3, 474, 476],
    1: [467, 466, 379, 468, 465],
    2: [376, 377, 378, 463, 464],
    3: [459, 460, 461, 455, 454]
  },
  5: {
    0: [459, 476, 474, 456],
    1: [477, 480, 473, 455],
    2: [468, 469, 470, 471],
    3: [462, 465, 464, 463],
    4: [478, 479, 472, 454]
  }
};

const playerColors = [
  "#EA4335", // rojo
  "#2563eb", // azul
  "#22c55e", // verde
  "#facc15", // amarillo
  "#a21caf", // morado
  "#f97316", // naranja
];

// Función para calcular las casillas alcanzables
function getReachable(
  startIdx: number,
  steps: number,
  pawnPositions: number[],
  turn: number,
  adjacents: number[][]
): number[] {
  const visited = new Set<string>();
  let result = new Set<number>();
  function dfs(idx: number, rem: number) {
    if (rem === 0) {
      result.add(idx);
      return;
    }
    for (const adj of adjacents[idx] || []) {
      // No pasar por casillas ocupadas (excepto la propia)
      if (pawnPositions.some((p: number, i: number) => i !== turn && p === adj)) continue;
      if (!visited.has(`${adj},${rem-1}`)) {
        visited.add(`${adj},${rem-1}`);
        dfs(adj, rem - 1);
      }
    }
  }
  dfs(startIdx, steps);
  result.delete(startIdx); // No incluir la casilla actual
  return Array.from(result);
}

export default function Home() {
  const [showValidCells, setShowValidCells] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedCells, setSelectedCells] = useState<number[]>([]);
  // Mostrar overlays de casillas especiales en modo editor
  const [showAlliedStart, setShowAlliedStart] = useState(true);
  const [showSoloAlliedStart, setShowSoloAlliedStart] = useState(true);
  const [showAlicatesCells, setShowAlicatesCells] = useState(true);
  // NUEVO: Mostrar posiciones iniciales por número de aliados
  const [showAlliedPositions1, setShowAlliedPositions1] = useState(false);
  const [showAlliedPositions2, setShowAlliedPositions2] = useState(false);
  const [showAlliedPositions3, setShowAlliedPositions3] = useState(false);
  const [showAlliedPositions4, setShowAlliedPositions4] = useState(false);
  const [showAlliedPositions5, setShowAlliedPositions5] = useState(false);
  // NUEVO: modo editor - mostrar adyacentes
  const [showAdjacents, setShowAdjacents] = useState(false);
  const [adjacentSource, setAdjacentSource] = useState<number|null>(null);
  const [positions, setPositions] = useState<Array<{x:number, y:number}>>([]);
  const [adjacents, setAdjacents] = useState<number[][]>([]);
  const [loading, setLoading] = useState(true);
  // NUEVO: Separar aliados y alemanes
  const [numAllied, setNumAllied] = useState(1); // 1-5
  const [alliedSelections, setAlliedSelections] = useState([
    { color: playerColors[0], name: '' },
    { color: playerColors[1], name: '' },
    { color: playerColors[2], name: '' },
    { color: playerColors[3], name: '' },
    { color: playerColors[4], name: '' },
  ]);
  const [germanSelection, setGermanSelection] = useState({ color: playerColors[5], name: '' });
  // Posiciones alemanas (6 fichas): para partida de 1 aliado vs 1 alemán
  const [germanPositions, setGermanPositions] = useState<number[]>([]);
  // Modo de selección visual: 'none' | 'interior' | 'exterior_count' | 'exterior' | 'barracks' | 'done'
  const [germanSelectionStep, setGermanSelectionStep] = useState<'none' | 'interior' | 'exterior_count' | 'exterior' | 'barracks' | 'done'>('none');
  // Cantidad de fichas a colocar en patio exterior (2-7)
  const [germanExteriorCount, setGermanExteriorCount] = useState(2);
  // Número total de fichas alemanas según aliados
  const germanTotal = React.useMemo(() => {
    if (numAllied === 1) return 6;
    if (numAllied === 2) return 12;
    if (numAllied === 3) return 14;
    if (numAllied === 4) return 15;
    if (numAllied === 5) return 16;
    return 6;
  }, [numAllied]);
  // Número de fichas en patio interior
  const germanInteriorCount = React.useMemo(() => {
    if (numAllied === 1) return 1;
    if (numAllied === 2) return 2;
    if (numAllied === 3) return 3;
    if (numAllied === 4) return 4;
    if (numAllied === 5) return 5;
    return 1;
  }, [numAllied]);
  // Número de fichas en cuartel (resto tras interior y exterior)
  const germanBarracksCount = React.useMemo(() => {
    return germanTotal - germanInteriorCount - germanExteriorCount;
  }, [germanTotal, germanInteriorCount, germanExteriorCount]);
  const [step, setStep] = useState<'setup' | 'playing'>('setup');
  const [turn, setTurn] = useState(0);
  // El total de jugadores es aliados + 1 alemán
  const totalPlayers = numAllied + 1;
  // Dos dados y suma total
  const [dice, setDice] = useState<{d1: number, d2: number, total: number} | null>(null);
  // Movimientos restantes en el turno
  const [movesLeft, setMovesLeft] = useState<number>(0);
  // Fichas: cada una tiene bando y posición
  type Pawn = { team: "aliado" | "aleman", pos: number, owner?: number };
  const [pawns, setPawns] = useState<Pawn[]>([]);
  // Índice de la ficha seleccionada para mover
  const [selectedPawn, setSelectedPawn] = useState<number | null>(null);
  // Historial de tiradas y mensaje de tirada gratis
  const [rollHistory, setRollHistory] = useState<{d1: number, d2: number}[]>([]);
  const [freeRolls, setFreeRolls] = useState(0);
  // Modal de confirmación de carta (declarado antes de los useEffect que lo usan)
  const [cardModal, setCardModal] = useState<{show: boolean, type: string, cell: number} | null>(null);
  // Inventario de cartas para aliados
  const [alliedInventory, setAlliedInventory] = useState<{alicates: number}>({alicates: 0});

  React.useEffect(() => {
    loadPositions().then(data => {
      setPositions(data);
      // Intenta cargar el grafo personalizado
      fetch("/adjacents_custom.json")
        .then(res => res.ok ? res.json() : null)
        .then(customAdj => {
          if (customAdj && Array.isArray(customAdj)) {
            setAdjacents(customAdj);
          } else {
            setAdjacents(generateAdjacents(data));
          }
          setLoading(false);
        })
        .catch(() => {
          setAdjacents(generateAdjacents(data));
          setLoading(false);
        });
    });
  }, []);

  // Verificar automáticamente si dos aliados están en una casilla de alicates
  React.useEffect(() => {
    console.log('Verificando alicates:', { step, numAllied, pawnsLength: pawns.length, modalShow: cardModal?.show });
    if (step !== 'playing' || pawns.length === 0) return;
    if (cardModal?.show) return; // Si ya hay un modal abierto, no verificar
    // Log de todas las fichas aliadas y sus posiciones
    const aliados = pawns.filter(p => p.team === 'aliado');
    console.log('Fichas aliadas:', aliados.map((p, i) => ({ idx: i, pos: p.pos })));
    console.log('Casillas alicates:', CASILLAS_ALICATES);
    // Contar cuántas fichas aliadas hay EN TOTAL en CUALQUIER casilla de alicates
    const alliedsInAlicatesCells = pawns.filter(p => p.team === 'aliado' && CASILLAS_ALICATES.includes(p.pos));
    console.log(`Total de fichas aliadas en casillas de alicates: ${alliedsInAlicatesCells.length}`);
    if (alliedsInAlicatesCells.length >= 2) {
      console.log(`¡DETECTADAS ${alliedsInAlicatesCells.length} fichas aliadas en casillas de alicates! Mostrando modal.`);
      // Usar la primera casilla como referencia (o cualquier otra lógica)
      setCardModal({show: true, type: 'alicates', cell: alliedsInAlicatesCells[0].pos});
    }
  }, [pawns, step, numAllied]);

  // Añadir este useMemo para calcular las casillas alcanzables
  // Casillas alcanzables para la ficha seleccionada y movimientos restantes
  const reachable = useMemo(() => {
    if (step !== 'playing' || movesLeft === 0 || positions.length === 0 || selectedPawn === null) return [];
    return getReachable(
      pawns[selectedPawn]?.pos,
      movesLeft,
      pawns.map(p => p.pos),
      selectedPawn,
      adjacents
    );
  }, [step, movesLeft, pawns, selectedPawn, positions, adjacents]);


  // Cambiar número de aliados
  const handleNumAllied = (n: number) => {
    setNumAllied(n);
  };
  // Cambiar color de un aliado
  const handleAlliedColor = (idx: number, color: string) => {
    setAlliedSelections(sel =>
      sel.map((s, i) => (i === idx ? { ...s, color } : s))
    );
  };
  // Cambiar nombre de un aliado (automáticamente en mayúsculas)
  const handleAlliedName = (idx: number, name: string) => {
    setAlliedSelections(sel =>
      sel.map((s, i) => (i === idx ? { ...s, name: name.toUpperCase() } : s))
    );
  };
  // Cambiar color alemán
  const handleGermanColor = (color: string) => {
    setGermanSelection(sel => ({ ...sel, color }));
  };
  // Cambiar nombre alemán (automáticamente en mayúsculas)
  const handleGermanName = (name: string) => {
    setGermanSelection(sel => ({ ...sel, name: name.toUpperCase() }));
  };
  // Cambiar una posición alemana específica
  const handleGermanPosition = (idx: number, pos: number) => {
    setGermanPositions(prev => prev.map((p, i) => i === idx ? pos : p));
  };
  // Seleccionar posición alemana haciendo clic en el tablero
  const handleSelectGermanCell = (cellIdx: number) => {
    if (germanSelectionStep === 'interior') {
      // Seleccionar fichas para patio interior según número de aliados
      const interiorNeeded = germanInteriorCount;
      if (germanPositions.length < interiorNeeded) {
        if (!germanPositions.includes(cellIdx)) {
          setGermanPositions(prev => [...prev, cellIdx]);
        }
      } else {
        // Si ya tenemos el máximo, reemplazar la última
        setGermanPositions(prev => [...prev.slice(0, interiorNeeded - 1), cellIdx]);
      }
    } else if (germanSelectionStep === 'exterior') {
      // Seleccionar fichas para patio exterior
      const exteriorPositions = germanPositions.slice(germanInteriorCount);
      if (exteriorPositions.length < germanExteriorCount) {
        if (!exteriorPositions.includes(cellIdx)) {
          setGermanPositions(prev => [...prev, cellIdx]);
        }
      } else {
        // Si ya tenemos el máximo, reemplazar la última
        setGermanPositions(prev => [...prev.slice(0, germanInteriorCount), ...exteriorPositions.slice(0, germanExteriorCount - 1), cellIdx]);
      }
    } else if (germanSelectionStep === 'barracks') {
      // Seleccionar fichas para cuartel alemán
      const barracksPositions = germanPositions.slice(germanInteriorCount + germanExteriorCount);
      const barracksNeeded = germanBarracksCount;
      if (barracksPositions.length < barracksNeeded) {
        if (!barracksPositions.includes(cellIdx)) {
          setGermanPositions(prev => [...prev, cellIdx]);
        }
      } else {
        setGermanPositions(prev => [...prev.slice(0, germanInteriorCount + germanExteriorCount + barracksNeeded - 1), cellIdx]);
      }
    }
  };
  // Empezar de nuevo la selección de posiciones alemanas
  const handleResetGermanSelection = () => {
    setGermanSelectionStep('interior');
    setGermanPositions([]);
    setGermanExteriorCount(2);
  };
  // Terminar la selección de posiciones alemanas
  const handleFinishGermanSelection = () => {
    setGermanSelectionStep('done');
  };
  // Avanzar al paso exterior después de elegir cantidad
  const handleProceedToExterior = () => {
    setGermanSelectionStep('exterior');
  };
  // Avanzar al paso cuartel si no se llenó el exterior
  const handleProceedToBarracks = () => {
    const barracksNeeded = germanBarracksCount;
    if (barracksNeeded > 0) {
      setGermanSelectionStep('barracks');
    } else {
      setGermanSelectionStep('done');
    }
  };

  // Confirmar selección y pasar a jugar
  const handleStart = () => {
    setStep('playing');
    if (positions.length === 0) return;
    let aliados: Pawn[] = [];
    let alemanes: Pawn[] = [];
    
    // Crear fichas aliadas según el número de aliados
    if (numAllied === 1) {
      const coords = ALLIED_POSITIONS[1];
      for (let f = 0; f < coords.length; f++) {
        aliados.push({ team: "aliado", pos: coords[f], owner: 0 });
      }
    } else {
      // Para 2, 3, 4, 5 aliados
      const coords = ALLIED_POSITIONS[numAllied as 2|3|4|5];
      for (let jugador = 0; jugador < numAllied; jugador++) {
        const jugadorCoords = (coords as any)[jugador];
        for (let f = 0; f < jugadorCoords.length; f++) {
          aliados.push({ team: "aliado", pos: jugadorCoords[f], owner: jugador });
        }
      }
    }
    
    // Crear fichas alemanas en las posiciones seleccionadas
    alemanes = germanPositions.map(pos => ({ team: "aleman" as const, pos }));
    
    setPawns([...aliados, ...alemanes]);
  };

  // Aceptar carta de alicates: añadir al inventario y enviar fichas al inicio
  const acceptAlicatesCard = () => {
    if (!cardModal) return;
    setAlliedInventory(inv => ({...inv, alicates: inv.alicates + 1}));
    // Mover las dos fichas aliadas que estén en CUALQUIER casilla de alicates de vuelta al inicio
    setPawns(pArr => {
      let movedCount = 0;
      const aliadosIndices: number[] = [];
      
      // Primero encontrar las fichas aliadas en casillas de alicates
      pArr.forEach((p, i) => {
        if (p.team === 'aliado' && CASILLAS_ALICATES.includes(p.pos) && movedCount < 2) {
          aliadosIndices.push(i);
          movedCount++;
        }
      });
      
      console.log('Moviendo fichas aliadas:', aliadosIndices);
      
      // Mover esas fichas al inicio
      return pArr.map((p, i) => {
        if (aliadosIndices.includes(i)) {
          // Encontrar el índice original de esta ficha aliada (0-7)
          const alliedIndex = pArr.slice(0, i).filter(p => p.team === 'aliado').length;
          return { ...p, pos: SOLO_ALLIED_START_CELLS[alliedIndex] };
        }
        return p;
      });
    });
    setCardModal(null);
  };

  // Rechazar carta de alicates: terminar turno aunque tenga movimientos disponibles
  const rejectAlicatesCard = () => {
    setCardModal(null);
    setDice(null);
    setMovesLeft(0);
    setSelectedPawn(null);
    setTurn(t => (t + 1) % totalPlayers);
  };

  // Lanzar dado con animación visual y regla de dobles
  const [rolling, setRolling] = React.useState(false);
  const rollDice = () => {
    setRolling(true);
    let total = 0;
    let d1 = 0, d2 = 0;
    let lastD1 = 0, lastD2 = 0;
    let rolls: {d1: number, d2: number}[] = [];
    let free = 0;
    let animSteps = 15;
    let anim = 0;
    const animate = () => {
      d1 = Math.floor(Math.random() * 6) + 1;
      d2 = Math.floor(Math.random() * 6) + 1;
      setDice({ d1, d2, total: d1 + d2 });
      if (++anim < animSteps) {
        setTimeout(animate, 40);
      } else {
        // Lógica real de tirada
        do {
          d1 = Math.floor(Math.random() * 6) + 1;
          d2 = Math.floor(Math.random() * 6) + 1;
          total += d1 + d2;
          rolls.push({ d1, d2 });
          lastD1 = d1;
          lastD2 = d2;
          if (d1 === d2) free++;
        } while (d1 === d2);
        setTimeout(() => {
          setDice({ d1: lastD1, d2: lastD2, total });
          setMovesLeft(total);
          setSelectedPawn(null);
          setRollHistory(rolls);
          setFreeRolls(free > 0 ? free : 0);
          setRolling(false);
        }, 400);
      }
    };
    animate();
  };

  // Mover ficha del jugador activo
  // (movePawn no se usa, pero si se usa, debe comprobar positions.length)

  // Nuevo: mover ficha a la casilla seleccionada
  // Mover ficha seleccionada a la casilla elegida y restar movimientos usados
  const handleMoveTo = (destIdx: number) => {
    if (selectedPawn === null) return;
    
    // Verificar que la casilla destino no esté ocupada
    if (pawns.some((p, i) => i !== selectedPawn && p.pos === destIdx)) {
      console.log('Casilla ocupada, no se puede mover');
      return;
    }
    
    const from = pawns[selectedPawn].pos;
    // Calcular pasos usados (distancia mínima en el grafo)
    const queue = [[from, 0]];
    const visited = new Set([from]);
    let steps = null;
    while (queue.length) {
      const item = queue.shift();
      if (!item) break;
      const [curr, dist] = item;
      if (curr === destIdx) { steps = dist; break; }
      for (const adj of adjacents[curr] || []) {
        // No pasar por casillas ocupadas por otras fichas (excepto la propia)
        if (!visited.has(adj) && !pawns.some((p, i) => i !== selectedPawn && p.pos === adj)) {
          visited.add(adj);
          queue.push([adj, dist + 1]);
        }
      }
    }
    if (steps == null || steps > movesLeft) return;
    setPawns(pArr =>
      pArr.map((p, i) =>
        i === selectedPawn ? { ...p, pos: destIdx } : p
      )
    );
    setMovesLeft(m => m - steps);
    // Si ya no quedan movimientos, decidir si hay dobles
    if (movesLeft - steps <= 0) {
      setTimeout(() => {
        setSelectedPawn(null);
        // Si la tirada fue doble, habilitar nueva tirada en vez de pasar turno
        if (dice && dice.d1 === dice.d2) {
          setDice(null); // Se habilita el botón de tirar de nuevo
          setMovesLeft(0);
        } else {
          setDice(null);
          setMovesLeft(0);
          setTurn(t => (t + 1) % totalPlayers);
        }
      }, 500);
    } else {
      setSelectedPawn(null); // Obliga a seleccionar otra ficha o la misma
    }
  };

  // Render
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">Cargando coordenadas...</div>;
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      {step === 'setup' && (
        <div className="fixed top-4 left-4 bg-white p-3 rounded shadow-lg z-30 w-[260px] text-xs">
          <h2 className="text-base font-bold mb-1">Aliados</h2>
          <div className="flex gap-1 mb-2">
            {[1,2,3,4,5].map(n => (
              <button
                key={n}
                className={`px-3 py-1 rounded ${numAllied===n?'bg-blue-600 text-white':'bg-gray-200'}`}
                onClick={() => handleNumAllied(n)}
              >{n}</button>
            ))}
          </div>
          <div className="flex flex-col gap-1 mb-2">
            {Array(numAllied).fill(null).map((_, i) => (
              <div key={i} className="flex items-center gap-1">
                <span className="w-4">{i+1}:</span>
                <input
                  type="text"
                  placeholder={`Nombre aliado ${i+1}`}
                  value={alliedSelections[i]?.name || ''}
                  onChange={e => handleAlliedName(i, e.target.value)}
                  className="border rounded px-1 py-0.5 w-16 text-xs"
                />
                <select
                  value={alliedSelections[i]?.color}
                  onChange={e => handleAlliedColor(i, e.target.value)}
                  className="border rounded px-1 py-0.5 text-xs"
                >
                  {playerColors.slice(0,5).map(c => (
                    <option key={c} value={c} disabled={alliedSelections.some((s, idx) => s.color === c && idx !== i)}>
                      {c}
                    </option>
                  ))}
                </select>
                <span className="inline-block w-3 h-3 rounded-full border ml-1" style={{background: alliedSelections[i]?.color}} />
              </div>
            ))}
          </div>
          <h2 className="text-base font-bold mb-1 mt-2">Alemanes</h2>
          <div className="flex items-center gap-1 mb-2">
            <span className="w-4">1:</span>
            <input
              type="text"
              placeholder="Nombre alemán"
              value={germanSelection.name}
              onChange={e => handleGermanName(e.target.value)}
              className="border rounded px-1 py-0.5 w-16 text-xs"
            />
            <select
              value={germanSelection.color}
              onChange={e => handleGermanColor(e.target.value)}
              className="border rounded px-1 py-0.5 text-xs"
            >
              {playerColors.slice(5,6).map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <span className="inline-block w-3 h-3 rounded-full border ml-1" style={{background: germanSelection.color}} />
          </div>
          <button
            className="modal-btn mb-2"
            onClick={() => setGermanSelectionStep('interior')}
          >
            Seleccionar posiciones alemanas
          </button>
          <div className="mb-2">
            <h3 className="text-xs font-semibold mb-1">Posiciones alemanas ({germanTotal} fichas):</h3>
            {germanSelectionStep === 'none' ? (
              <button
                className="w-full bg-purple-600 text-white py-1 rounded hover:bg-purple-700 text-xs"
                onClick={() => setGermanSelectionStep('interior')}
              >
                Seleccionar posiciones en tablero
              </button>
            ) : germanSelectionStep === 'interior' ? (
              <div>
                <div className="text-[10px] text-gray-600 mb-1 font-semibold">Paso 1: Selecciona {germanInteriorCount} ficha(s) para patio INTERIOR</div>
                <div className="text-[10px] text-gray-600 mb-1">Casillas: 182, 273, 282, 37, 124</div>
                <div className="text-[10px] font-bold text-purple-600 mb-1">
                  Te quedan {germanInteriorCount - germanPositions.length} por ubicar
                </div>
                {germanPositions.length === germanInteriorCount && (
                  <button
                    className="w-full bg-green-600 text-white py-1 rounded hover:bg-green-700 text-xs mb-1"
                    onClick={() => setGermanSelectionStep('exterior_count')}
                  >
                    Continuar
                  </button>
                )}
                <button
                  className="w-full bg-red-400 text-white py-1 rounded hover:bg-red-500 text-xs"
                  onClick={() => setGermanSelectionStep('none')}
                >
                  Cancelar
                </button>
              </div>
            ) : germanSelectionStep === 'exterior_count' ? (
              <div>
                <div className="text-[10px] text-gray-600 mb-1 font-semibold">Paso 2: ¿Cuántas fichas en patio EXTERIOR? (2-7)</div>
                <div className="flex gap-1 mb-1 flex-wrap">
                  {[2, 3, 4, 5, 6, 7].map(n => (
                    <button
                      key={n}
                      className={`flex-1 py-1 rounded text-xs ${
                        germanExteriorCount === n
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-300 text-black hover:bg-gray-400'
                      }`}
                      onClick={() => setGermanExteriorCount(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] text-gray-600 mb-1">
                  Quedarán {germanBarracksCount} ficha(s) en cuartel
                </div>
                <button
                  className="w-full bg-green-600 text-white py-1 rounded hover:bg-green-700 text-xs mb-1"
                  onClick={handleProceedToExterior}
                >
                  Continuar
                </button>
                <button
                  className="w-full bg-red-400 text-white py-1 rounded hover:bg-red-500 text-xs"
                  onClick={handleResetGermanSelection}
                >
                  Empezar de nuevo
                </button>
              </div>
            ) : germanSelectionStep === 'exterior' ? (
              <div>
                <div className="text-[10px] text-gray-600 mb-1 font-semibold">Paso 3: Selecciona {germanExteriorCount} fichas para patio EXTERIOR</div>
                <div className="text-[10px] font-bold text-purple-600 mb-1">
                  Te quedan {germanExteriorCount - (germanPositions.length - germanInteriorCount)} por ubicar
                </div>
                {germanPositions.length === germanInteriorCount + germanExteriorCount && (
                  <button
                    className="w-full bg-green-600 text-white py-1 rounded hover:bg-green-700 text-xs mb-1"
                    onClick={handleProceedToBarracks}
                  >
                    Continuar
                  </button>
                )}
                <button
                  className="w-full bg-red-400 text-white py-1 rounded hover:bg-red-500 text-xs"
                  onClick={handleResetGermanSelection}
                >
                  Empezar de nuevo
                </button>
              </div>
            ) : germanSelectionStep === 'barracks' ? (
              <div>
                <div className="text-[10px] text-gray-600 mb-1 font-semibold">Paso 4: Selecciona {germanBarracksCount} ficha(s) para CUARTEL ALEMÁN</div>
                <div className="text-[10px] font-bold text-purple-600 mb-1">
                  Te quedan {germanBarracksCount - (germanPositions.length - germanInteriorCount - germanExteriorCount)} por ubicar
                </div>
                {germanPositions.length === germanTotal && (
                  <button
                    className="w-full bg-green-600 text-white py-1 rounded hover:bg-green-700 text-xs mb-1"
                    onClick={handleFinishGermanSelection}
                  >
                    Listo
                  </button>
                )}
                <button
                  className="w-full bg-red-400 text-white py-1 rounded hover:bg-red-500 text-xs"
                  onClick={handleResetGermanSelection}
                >
                  Empezar de nuevo
                </button>
              </div>
            ) : (
              <div>
                <div className="text-[10px] text-gray-600 mb-1">
                  Interior: {germanPositions.slice(0, germanInteriorCount).length} | Exterior: {germanPositions.slice(germanInteriorCount, germanInteriorCount + germanExteriorCount).length} | Cuartel: {germanPositions.slice(germanInteriorCount + germanExteriorCount).length}
                </div>
                <button
                  className="w-full bg-purple-600 text-white py-1 rounded hover:bg-purple-700 text-xs mb-1"
                  onClick={() => setGermanSelectionStep('interior')}
                >
                  Cambiar posiciones
                </button>
              </div>
            )}
          </div>
          <button
            className="w-full bg-green-600 text-white py-1 rounded hover:bg-green-700 text-xs mt-1"
            onClick={handleStart}
            disabled={alliedSelections.slice(0,numAllied).some(s => !s.name.trim()) || !germanSelection.name.trim()}
          >
            Iniciar partida
          </button>
        </div>
      )}
      {/* Botón para alternar modo editor y switch de casillas válidas */}
      <div className="fixed top-2 right-2 z-40 bg-white/80 rounded shadow p-2 flex flex-wrap items-center gap-2 text-xs max-w-4xl">
        <button
          className={`px-2 py-1 rounded ${editMode ? 'bg-red-600 text-white' : 'bg-gray-200'}`}
          onClick={() => setEditMode(e => !e)}
        >
          {editMode ? 'Salir modo editor' : 'Modo editor celdas'}
        </button>
        <label htmlFor="showValidCellsSwitch">Ver casillas válidas</label>
        <input
          id="showValidCellsSwitch"
          type="checkbox"
          checked={showValidCells}
          onChange={e => setShowValidCells(e.target.checked)}
          disabled={editMode}
        />
        {/* Controles extra en modo editor */}
        {editMode && (
          <>
            <label className="ml-2">
              <input type="checkbox" checked={showAlliedStart} onChange={e => setShowAlliedStart(e.target.checked)} />
              <span className="ml-1">Ver inicio aliados</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showSoloAlliedStart} onChange={e => setShowSoloAlliedStart(e.target.checked)} />
              <span className="ml-1">Ver inicio 1 jugador aliado</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showAlicatesCells} onChange={e => setShowAlicatesCells(e.target.checked)} />
              <span className="ml-1">Ver casillas alicates</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showAlliedPositions1} onChange={e => setShowAlliedPositions1(e.target.checked)} />
              <span className="ml-1">Pos. 1 aliado</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showAlliedPositions2} onChange={e => setShowAlliedPositions2(e.target.checked)} />
              <span className="ml-1">Pos. 2 aliados</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showAlliedPositions3} onChange={e => setShowAlliedPositions3(e.target.checked)} />
              <span className="ml-1">Pos. 3 aliados</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showAlliedPositions4} onChange={e => setShowAlliedPositions4(e.target.checked)} />
              <span className="ml-1">Pos. 4 aliados</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showAlliedPositions5} onChange={e => setShowAlliedPositions5(e.target.checked)} />
              <span className="ml-1">Pos. 5 aliados</span>
            </label>
            <label className="ml-2">
              <input type="checkbox" checked={showAdjacents} onChange={e => { setShowAdjacents(e.target.checked); setAdjacentSource(null); }} />
              <span className="ml-1">Casillas adyacentes</span>
            </label>
            <button
              className="ml-2 px-2 py-1 rounded bg-blue-500 text-white hover:bg-blue-700 text-xs"
              onClick={() => {
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(adjacents));
                const dlAnchor = document.createElement('a');
                dlAnchor.setAttribute("href", dataStr);
                dlAnchor.setAttribute("download", "adjacents_custom.json");
                document.body.appendChild(dlAnchor);
                dlAnchor.click();
                document.body.removeChild(dlAnchor);
              }}
            >
              Guardar adyacencias
            </button>
          </>
        )}
      </div>
      <Board>
        {/* Selección visual de posiciones alemanas en setup */}
        {step === 'setup' && germanSelectionStep !== 'none' && germanSelectionStep !== 'done' && positions.map((pos, i) => {
          const isInteriorCell = INICIO_ALEMANES_INTERIOR.includes(i);
          const isExteriorCell = INICIO_ALEMANES_EXTERIOR.includes(i);
          const isBarracksCell = CUARTEL_ALEMAN.includes(i);
          const isSelected = germanPositions.includes(i);
          
          let isSelectableArea = false;
          if (germanSelectionStep === 'interior') {
            isSelectableArea = isInteriorCell;
          } else if (germanSelectionStep === 'exterior') {
            isSelectableArea = isExteriorCell;
          } else if (germanSelectionStep === 'barracks') {
            isSelectableArea = isBarracksCell;
          }
          
          // Mostrar casillas seleccionadas de pasos anteriores
          const isFromPreviousStep = (germanSelectionStep === 'exterior' || germanSelectionStep === 'exterior_count') && germanPositions[0] === i ||
                                     (germanSelectionStep === 'barracks') && (germanPositions[0] === i || germanPositions.slice(1, 1 + germanExteriorCount).includes(i));
          
          if (!isSelectableArea && !isFromPreviousStep) return null;
          
          return (
            <div
              key={i}
              className={`absolute z-20 cursor-pointer transition-all`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: isSelectableArea ? 'auto' : 'none',
              }}
              onClick={() => isSelectableArea && handleSelectGermanCell(i)}
            >
              <div 
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-[9px] font-bold transition-all ${
                  isSelected 
                    ? 'bg-purple-500 border-purple-700 text-white' 
                    : isSelectableArea
                    ? 'bg-yellow-200 border-yellow-500 hover:bg-yellow-300'
                    : 'bg-gray-400 border-gray-600'
                }`}
                style={{
                  animation: !isSelected && isSelectableArea ? 'pulse 0.6s infinite' : 'none',
                }}
              >
                {isSelected ? '✓' : ''}
              </div>
            </div>
          );
        })}
        {/* Modo editor: seleccionar celdas y marcarlas en rojo */}
        {editMode && positions.map((pos, i) => {
          const isAlliedStart = ALLIED_START_CELLS.includes(i);
          const isSoloAlliedStart = SOLO_ALLIED_START_CELLS.includes(i);
          const isAlicatesCell = CASILLAS_ALICATES.includes(i);
          
          // NUEVO: Verificar posiciones de aliados según número de jugadores
          let isAlliedPos1 = false;
          let isAlliedPos2 = false;
          let isAlliedPos3 = false;
          let isAlliedPos4 = false;
          let isAlliedPos5 = false;
          
          if (showAlliedPositions1 && ALLIED_POSITIONS[1].includes(i)) isAlliedPos1 = true;
          if (showAlliedPositions2) {
            const pos2 = ALLIED_POSITIONS[2];
            if (pos2[0].includes(i) || pos2[1].includes(i)) isAlliedPos2 = true;
          }
          if (showAlliedPositions3) {
            const pos3 = ALLIED_POSITIONS[3];
            if (pos3[0].includes(i) || pos3[1].includes(i) || pos3[2].includes(i)) isAlliedPos3 = true;
          }
          if (showAlliedPositions4) {
            const pos4 = ALLIED_POSITIONS[4];
            if (pos4[0].includes(i) || pos4[1].includes(i) || pos4[2].includes(i) || pos4[3].includes(i)) isAlliedPos4 = true;
          }
          if (showAlliedPositions5) {
            const pos5 = ALLIED_POSITIONS[5];
            if (pos5[0].includes(i) || pos5[1].includes(i) || pos5[2].includes(i) || pos5[3].includes(i) || pos5[4].includes(i)) isAlliedPos5 = true;
          }
          
          let borderColor = undefined;
          let borderWidth = undefined;
          if (isAlliedStart && showAlliedStart) {
            borderColor = '#22c55e'; // verde
            borderWidth = 2;
          }
          if (isSoloAlliedStart && showSoloAlliedStart) {
            borderColor = '#2563eb'; // azul
            borderWidth = 2;
          }
          if (isAlicatesCell && showAlicatesCells) {
            borderColor = '#f97316'; // naranja
            borderWidth = 2;
          }
          if (isAlliedPos1) {
            borderColor = '#EA4335'; // rojo (1 aliado)
            borderWidth = 3;
          }
          if (isAlliedPos2) {
            borderColor = '#2563eb'; // azul (2 aliados)
            borderWidth = 3;
          }
          if (isAlliedPos3) {
            borderColor = '#22c55e'; // verde (3 aliados)
            borderWidth = 3;
          }
          if (isAlliedPos4) {
            borderColor = '#facc15'; // amarillo (4 aliados)
            borderWidth = 3;
          }
          if (isAlliedPos5) {
            borderColor = '#a21caf'; // morado (5 aliados)
            borderWidth = 3;
          }
          // NUEVO: modo adyacentes
          let highlight = false;
          if (showAdjacents && adjacentSource !== null && adjacents[adjacentSource]?.includes(i)) {
            highlight = true;
          }
          return (
            <div
              key={i}
              className={`absolute z-20 cursor-pointer`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'auto',
                zIndex: highlight ? 50 : 20
              }}
              onClick={() => {
                if (showAdjacents) {
                  if (adjacentSource === null) {
                    setAdjacentSource(i);
                  } else if (i === adjacentSource) {
                    setAdjacentSource(null);
                  } else {
                    // Alternar adyacencia entre adjacentSource e i
                    setAdjacents(prev => {
                      const newAdj = prev.map(arr => [...arr]);
                      // Si ya es adyacente, quitarla; si no, agregarla (bidireccional)
                      if (newAdj[adjacentSource].includes(i)) {
                        newAdj[adjacentSource] = newAdj[adjacentSource].filter(x => x !== i);
                        newAdj[i] = newAdj[i].filter(x => x !== adjacentSource);
                      } else {
                        newAdj[adjacentSource].push(i);
                        newAdj[i].push(adjacentSource);
                      }
                      return newAdj;
                    });
                  }
                } else {
                  setSelectedCells(sel => sel.includes(i) ? sel.filter(idx => idx !== i) : [...sel, i]);
                }
              }}
            >
              <div className={`w-3 h-3 rounded-full border-2 border-white flex items-center justify-center text-[7px] font-bold ${selectedCells.includes(i) ? 'text-red-600 border-red-600 bg-transparent' : 'text-black bg-transparent'} ${highlight ? 'bg-blue-400 border-blue-700' : ''}`}
                style={{background: highlight ? '#60a5fa' : 'transparent', borderColor, borderWidth}}>
                {i}
              </div>
            </div>
          );
        })}
        {/* selectedCells solo afecta al modo editor, nunca en modo normal */}
        {/* Modo normal: mostrar casillas alcanzables (azules) y válidas (verdes) */}
        {!editMode && positions.map((pos, i) => {
          const isReachable = reachable.includes(i);
          if (pawns.some(p => p.pos === i)) return null;
          if (!isReachable && !showValidCells) return null;
          return (
            <div
              key={i}
              className="absolute z-10"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: isReachable && dice != null ? 'auto' : 'none',
              }}
              onClick={isReachable && dice != null ? () => handleMoveTo(i) : undefined}
            >
              {isReachable && dice != null ? (
                <div className="w-1 h-1 rounded-full bg-red-400" style={{display: 'block', aspectRatio: '1/1'}} />
              ) : (
                <div className="w-1 h-1 rounded-full bg-green-500" style={{display: 'block', aspectRatio: '1/1'}} />
              )}
            </div>
          );
        })}
        {/* Fichas de los jugadores */}
        {step === 'playing' && (
          pawns.map((pawn, i) => {
            let color = '#e5e7eb';
            if (pawn.team === 'aliado') {
              color = alliedSelections[pawn.owner ?? 0]?.color || playerColors[0];
            } else if (pawn.team === 'aleman') {
              color = germanSelection.color || playerColors[5];
            }
            let canSelect = false;
            if (turn < numAllied && pawn.team === 'aliado' && pawn.owner === turn) canSelect = true;
            if (turn === numAllied && pawn.team === 'aleman') canSelect = true;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: `${positions[pawn.pos]?.x}%`,
                  top: `${positions[pawn.pos]?.y}%`,
                  transform: 'translate(-50%, -50%)',
                  zIndex: 2,
                  cursor: canSelect ? 'pointer' : 'not-allowed'
                }}
                onClick={() => canSelect && setSelectedPawn(i)}
              >
                <Pawn
                  color={color}
                  position={{ x: 0, y: 0 }}
                  size={selectedPawn === i ? 22 : 16}
                  blinking={selectedPawn === i}
                  style={pawn.team === 'aleman' ? { border: '2px solid #111' } : {}}
                />
              </div>
            );
          })
        )}
      </Board>
      {/* Dado y control de turnos */}
      {step === 'playing' && (
        <div className="fixed top-8 left-8 bg-white/95 p-4 rounded-2xl shadow-2xl z-30 flex flex-col items-center text-base w-[270px] border border-blue-200">
          <div className="mb-2 text-lg font-bold tracking-wide text-blue-900 flex items-center gap-2">
            <span className="text-blue-500">🎲</span>
            Turno {
              turn < numAllied
                ? (alliedSelections[turn]?.name?.trim() ? alliedSelections[turn].name : `Aliado ${turn+1}`)
                : (germanSelection.name?.trim() ? germanSelection.name : 'Alemán')
            }
          </div>
          <DiceVisual d1={dice?.d1 ?? null} d2={dice?.d2 ?? null} rolling={rolling} isDouble={!!dice && dice.d1 === dice.d2} />
          <button
            className={`mt-2 px-4 py-2 rounded-lg text-base font-bold shadow transition-all duration-200 ${rolling || dice !== null ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-gradient-to-r from-blue-500 to-blue-700 text-white hover:scale-105 hover:from-blue-600'}`}
            onClick={rollDice}
            disabled={rolling || dice !== null}
          >
            {rolling ? 'Lanzando...' : 'Lanzar dados'}
          </button>
          {dice !== null && movesLeft > 0 && (
            <button
              className="mt-2 px-4 py-2 rounded-lg text-base font-bold shadow bg-gradient-to-r from-gray-400 to-gray-600 text-white hover:scale-105 hover:from-gray-500 transition-all duration-200"
              onClick={() => {
                setDice(null);
                setMovesLeft(0);
                setSelectedPawn(null);
                setTurn(t => (t + 1) % totalPlayers);
              }}
            >
              Terminar turno
            </button>
          )}
          <div className="mt-3 text-center">
            <div className="text-lg font-bold text-gray-800">Total: <span className="text-blue-700">{dice ? dice.total : '-'}</span></div>
            <div className="text-sm text-gray-600">Movimientos restantes: <span className="font-bold text-gray-900">{movesLeft}</span></div>
            {dice && dice.d1 === dice.d2 && (
              <div className="mt-2 text-blue-600 font-bold animate-pulse flex items-center gap-1 justify-center">
                <span className="text-2xl">🎉</span> ¡DOBLE! Tira de nuevo
              </div>
            )}
          </div>
          {/* Historial de tiradas */}
          {rollHistory.length > 1 && (
            <div className="mt-3 w-full">
              <div className="font-bold text-xs mb-1 text-gray-500">Historial de tiradas:</div>
              <div className="flex flex-wrap gap-1">
                {rollHistory.map((r, idx) => (
                  <span key={idx} className="px-2 py-1 rounded bg-blue-100 border border-blue-300 text-xs font-mono text-blue-800 shadow">
                    {r.d1} + {r.d2} {r.d1 === r.d2 ? <b>🎲</b> : ''}
                  </span>
                ))}
              </div>
            </div>
          )}
          {/* Mensaje de tirada gratis */}
          {freeRolls > 0 && (
            <div className="mt-2 text-green-700 font-bold text-xs animate-bounce">¡Tirada gratis por doble!</div>
          )}
        </div>
      )}
      
      {/* Panel de inventario aliado */}
      {step === 'playing' && numAllied === 2 && (
        <div className="fixed bottom-4 left-4 bg-white p-2 rounded shadow-lg z-30 text-xs w-[180px]">
          <div className="font-bold mb-1">Inventario Aliado</div>
          <div className="flex items-center gap-1">
            <span>🔧 Alicates:</span>
            <span className="font-bold">{alliedInventory.alicates}</span>
          </div>
        </div>
      )}

      {/* Modal de confirmación de carta */}
      {cardModal && cardModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded shadow-lg text-sm max-w-sm">
            <div className="font-bold mb-2">¡Ha conseguido una carta de alicates!</div>
            <p className="mb-3">¿Desea aceptar la carta? Las dos fichas volverán a la posición de inicio.</p>
            <div className="flex gap-2 justify-end">
              <button
                className="px-3 py-1 rounded bg-red-500 text-white hover:bg-red-600"
                onClick={rejectAlicatesCard}
              >
                Rechazar
              </button>
              <button
                className="px-3 py-1 rounded bg-green-600 text-white hover:bg-green-700"
                onClick={acceptAlicatesCard}
              >
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
