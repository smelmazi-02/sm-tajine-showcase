function ProductIndicator({ activeIndex, products, onSelect }) {
  const currentCount = String(activeIndex + 1).padStart(2, '0')
  const totalCount = String(products.length).padStart(2, '0')

  return (
    <div className="product-indicator" aria-label="Select a tajine">
      <span className="product-indicator__count">
        {currentCount} / {totalCount}
      </span>
      <div className="product-indicator__track">
        {products.map((product, index) => (
          <button
            className={`product-indicator__dot ${
              index === activeIndex ? 'is-active' : ''
            }`}
            type="button"
            key={product.id}
            onClick={() => onSelect(index)}
            aria-label={`Show ${product.title}`}
            aria-current={index === activeIndex ? 'true' : undefined}
          />
        ))}
      </div>
    </div>
  )
}

export default ProductIndicator
