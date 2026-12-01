// Coordenadas válidas del tablero (actualizadas)
// Este módulo ahora solo exporta una función para cargar las coordenadas desde el archivo JSON
export async function loadPositions(): Promise<Array<{x: number, y: number}>> {
  const res = await fetch("/coordenadas_colditz_ultimo.json");
  if (!res.ok) throw new Error("No se pudo cargar el archivo de coordenadas");
  return res.json();
}
