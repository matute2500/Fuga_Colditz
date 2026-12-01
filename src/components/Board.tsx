"use client";
import Image from 'next/image';
import React, { useRef, useState } from 'react';

interface BoardProps {
  children?: React.ReactNode;
}

const Board: React.FC<BoardProps> = ({ children }) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [markers, setMarkers] = useState<{ x: number; y: number }[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    // Solo cuenta el área visible de la imagen
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMarkers([...markers, { x, y }]);
    // eslint-disable-next-line no-console
    console.log(`Coordenada: { x: ${x.toFixed(2)}, y: ${y.toFixed(2)} }`);
  };

  // Función para descargar las coordenadas como archivo JSON
  const downloadMarkers = () => {
    const data = JSON.stringify(markers.map(m => ({ x: Number(m.x.toFixed(2)), y: Number(m.y.toFixed(2)) })), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'coordenadas_colditz.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Solo mostrar marcadores y permitir clicks si hay listeners activos (modo edición de coordenadas)
  const isEditCoords = typeof window !== 'undefined' && window.location.search.includes('edit-coords');
  return (
    <div className="flex flex-col items-center">
      <div
        className="relative w-full max-w-4xl mx-auto" // quitar cursor-crosshair por defecto
        ref={boardRef}
        onClick={isEditCoords ? handleClick : undefined}
        title={isEditCoords ? "Haz clic para obtener coordenadas" : undefined}
        style={{ cursor: isEditCoords ? 'crosshair' : 'default' }}
      >
        {/* Imagen real, para obtener el área visible exacta */}
        <img
          ref={imgRef}
          src="/colditz_fuga_v3.jpg"
          alt="Tablero de Colditz"
          width={1024}
          height={768}
          className="rounded shadow-lg select-none object-contain w-full h-auto"
          draggable={false}
          style={{ display: 'block' }}
        />
        {/* Marcadores de coordenadas solo en modo edición de coordenadas */}
        {isEditCoords && markers.map((m, i) => (
          <div
            key={i}
            className="absolute z-10"
            style={{
              left: `${m.x}%`,
              top: `${m.y}%`,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }}
          >
            <div className="w-2 h-2 bg-red-600 rounded-full border border-white shadow" />
          </div>
        ))}
        {/* Renderizar fichas o children sobre la imagen */}
        {children}
      </div>
      {isEditCoords && (
        <button
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
          onClick={downloadMarkers}
          type="button"
        >
          Descargar coordenadas
        </button>
      )}
    </div>
  );
};

export default Board;
