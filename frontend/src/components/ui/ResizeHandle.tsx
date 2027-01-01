import { useEffect, useRef, useState } from 'react';

interface ResizeHandleProps {
  orientation: 'horizontal' | 'vertical';
  label: string;
  onDrag: (clientX: number, clientY: number) => void;
  onDoubleClick?: () => void;
}

export function ResizeHandle({ orientation, label, onDrag, onDoubleClick }: ResizeHandleProps) {
  const [dragging, setDragging] = useState(false);
  const onDragRef = useRef(onDrag);
  onDragRef.current = onDrag;

  useEffect(() => {
    if (!dragging) return;

    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = orientation === 'horizontal' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';

    const handleMove = (event: PointerEvent) => {
      onDragRef.current(event.clientX, event.clientY);
    };
    const handleUp = () => setDragging(false);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);

    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragging, orientation]);

  const isHorizontal = orientation === 'horizontal';

  return (
    <div
      role="separator"
      aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
      aria-label={label}
      title={`${label} (double-click to reset)`}
      onPointerDown={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDoubleClick={onDoubleClick}
      className={`group flex shrink-0 touch-none select-none items-center justify-center transition-colors ${
        isHorizontal ? 'w-2.5 cursor-col-resize' : 'h-2.5 cursor-row-resize'
      }`}
    >
      <div
        className={`rounded-full transition-all duration-150 ${
          isHorizontal ? 'h-10 w-1' : 'h-1 w-10'
        } ${
          dragging
            ? 'bg-cerulean-electric scale-110'
            : 'bg-edge-strong group-hover:bg-cerulean-electric'
        }`}
      />
    </div>
  );
}
