
// Umbral de distancia para considerar adyacencia (en porcentaje)
const THRESHOLD = 2.5; // Puedes ajustar este valor según la densidad del tablero
export function generateAdjacents(positions: Array<{x: number, y: number}>): number[][] {
  return positions.map((pos, idx) => {
    const adjs: number[] = [];
    positions.forEach((other, j) => {
      if (idx === j) return;
      const dx = pos.x - other.x;
      const dy = pos.y - other.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0 && dist < THRESHOLD) {
        adjs.push(j);
      }
    });
    return adjs;
  });
}

// Puedes exportar boardAdjacents y luego ajustarlo manualmente si hay muros o puertas especiales.
