import React from 'react';

interface PawnProps {
  color: string;
  position: { x: number; y: number }; // porcentaje respecto al tablero
  size?: number; // tamaño en px
  blinking?: boolean; // parpadeo visual
  style?: React.CSSProperties; // estilos extra
}

const Pawn: React.FC<PawnProps> = ({ color, position, size = 24, blinking = false, style }) => {
  // Detectar ficha alemana: gris claro y borde negro
  const isGerman = color === '#e5e7eb' && style && style.border === '2px solid #111';
  return (
    <div
      className={`rounded-full border border-black absolute${blinking ? ' animate-blink' : ''}`}
      style={{
        backgroundColor: color,
        width: size,
        height: size,
        left: `${position.x}%`,
        top: `${position.y}%`,
        transform: 'translate(-50%, -50%)',
        zIndex: 2,
        ...style,
      }}
    >
      {isGerman && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: size * 0.33,
            height: size * 0.33,
            background: '#111',
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};

export default Pawn;
