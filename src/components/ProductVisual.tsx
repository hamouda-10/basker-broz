import React, { useEffect, useRef, useState } from 'react';
import { ProductItem } from '../data/products';
import { renderFallbackGlassCanvas } from '../lib/webglHero';

interface ProductVisualProps {
  product: ProductItem;
  className?: string;
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const showCanvas = !product.image || imgFailed;

  useEffect(() => {
    if (!showCanvas) return;
    const c = canvasRef.current;
    if (!c) return;
    const draw = () => {
      renderFallbackGlassCanvas(c, product.tint, product.glassLine1, product.glassLine2, product.labelColor);
    };
    if (document.fonts) {
      document.fonts.ready.then(draw);
    } else {
      draw();
    }
  }, [product.glassLine1, product.glassLine2, product.labelColor, product.tint, showCanvas]);

  return (
    <div
      className={`relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundColor: product.backdrop }}
    >
      {!showCanvas && product.image ? (
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center relative">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(60,20,0,0.08), rgba(255,255,255,0) 48%, rgba(255,255,255,0.22))',
            }}
          />
          <canvas
            ref={canvasRef}
            aria-label={product.name}
            className="h-[80%] w-auto object-contain drop-shadow-[0_14px_22px_rgba(50,16,10,0.18)] transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:-translate-y-1"
          />
        </div>
      )}
    </div>
  );
}
