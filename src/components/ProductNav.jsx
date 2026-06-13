function ArrowIcon({ direction }) {
  const path = direction === 'previous' ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

function ProductNav({ onPrevious, onNext }) {
  return (
    <nav className="product-nav" aria-label="Browse tajines">
      <button
        className="product-nav__button"
        type="button"
        onClick={onPrevious}
        aria-label="Show previous tajine"
      >
        <ArrowIcon direction="previous" />
        <span>Prev</span>
      </button>
      <button
        className="product-nav__button"
        type="button"
        onClick={onNext}
        aria-label="Show next tajine"
      >
        <span>Next</span>
        <ArrowIcon direction="next" />
      </button>
    </nav>
  )
}

export default ProductNav
