import { useState } from 'react'

function ProductVisual({
  product,
  visualRef,
  parallaxRef,
  idleRef,
  haloRef,
  platformRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onPointerLeave,
}) {
  const [failedImages, setFailedImages] = useState({})
  const hasImageFailed = failedImages[product.image]

  const handleImageError = () => {
    setFailedImages((current) => ({ ...current, [product.image]: true }))
  }

  return (
    <div className="product-visual" aria-label={`${product.title} visual`}>
      <span className="product-visual__number" aria-hidden="true">
        {product.number}
      </span>
      <div
        ref={haloRef}
        className="product-visual__halo"
        aria-hidden="true"
      />
      <div
        ref={platformRef}
        className="product-visual__platform"
        aria-hidden="true"
      />

      <div
        ref={visualRef}
        className="product-visual__drag-target"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onLostPointerCapture={onLostPointerCapture}
        onPointerLeave={onPointerLeave}
      >
        <div ref={parallaxRef} className="product-visual__parallax">
          <div ref={idleRef} className="product-visual__idle">
            {!hasImageFailed && (
              <img
                key={product.image}
                className="product-visual__image"
                src={product.image}
                alt={product.title}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                draggable="false"
                onError={handleImageError}
              />
            )}

            {hasImageFailed && (
              <div
                className="tajine-placeholder"
                role="img"
                aria-label={product.title}
              >
                <span className="tajine-placeholder__handle" />
                <span className="tajine-placeholder__lid" />
                <span className="tajine-placeholder__rim" />
                <span className="tajine-placeholder__bowl" />
                <span className="tajine-placeholder__detail" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductVisual
