import React from "react";

export function DiceVisual({ d1, d2, rolling, isDouble }: { d1: number|null, d2: number|null, rolling: boolean, isDouble: boolean }) {
  // Animación simple de dados (puedes mejorarla con SVG o imágenes)
  return (
    <div className="flex gap-4 items-center justify-center my-2">
      <div className={`dice-face ${rolling ? 'animate-bounce' : ''} relative w-12 h-12 bg-white rounded-lg shadow-lg border-2 border-gray-300 flex items-center justify-center text-3xl font-extrabold transition-all duration-300 ${isDouble ? 'ring-4 ring-blue-400' : ''}`}
        style={{ boxShadow: isDouble ? '0 0 16px 4px #60a5fa' : undefined }}>
        {d1 !== null ? d1 : <span className="opacity-30">?</span>}
        {isDouble && <span className="absolute -top-2 -right-2 text-blue-500 text-lg animate-pulse">🎲</span>}
      </div>
      <span className="text-2xl font-bold text-gray-500">+</span>
      <div className={`dice-face ${rolling ? 'animate-bounce' : ''} relative w-12 h-12 bg-white rounded-lg shadow-lg border-2 border-gray-300 flex items-center justify-center text-3xl font-extrabold transition-all duration-300 ${isDouble ? 'ring-4 ring-blue-400' : ''}`}
        style={{ boxShadow: isDouble ? '0 0 16px 4px #60a5fa' : undefined }}>
        {d2 !== null ? d2 : <span className="opacity-30">?</span>}
        {isDouble && <span className="absolute -top-2 -right-2 text-blue-500 text-lg animate-pulse">🎲</span>}
      </div>
    </div>
  );
}
