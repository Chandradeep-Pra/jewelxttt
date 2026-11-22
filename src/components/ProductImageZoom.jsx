import { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassMinus, MagnifyingGlassPlus, X } from '@phosphor-icons/react';

export function ProductImageZoom({ product, onClose }) {
  const dialog = useRef(null);
  const [enlarged, setEnlarged] = useState(false);

  useEffect(() => {
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    const element = dialog.current;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      className="product-zoom"
      aria-label={`Image of ${product.name}`}
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="product-zoom-toolbar">
        <p>{product.name}</p>
        <button
          aria-label={enlarged ? 'Fit image to screen' : 'Enlarge image'}
          aria-pressed={enlarged}
          onClick={() => setEnlarged((value) => !value)}
        >
          {enlarged ? <MagnifyingGlassMinus /> : <MagnifyingGlassPlus />}
        </button>
        <button aria-label="Close image" onClick={onClose} autoFocus>
          <X />
        </button>
      </div>
      <div className="product-zoom-viewport" tabIndex={0} aria-label="Product photograph">
        <img
          className={enlarged ? 'is-enlarged' : ''}
          src={`/assets/${product.image}`}
          alt={product.name}
        />
      </div>
      <p className="product-zoom-hint">
        {enlarged ? 'Scroll to explore the details.' : 'Enlarge to explore the craftsmanship.'}
      </p>
    </dialog>
  );
}
