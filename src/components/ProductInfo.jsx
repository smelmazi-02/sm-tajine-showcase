import AddToCartButton from './AddToCartButton'

function ProductInfo({ product, isInCart, onAddToCart }) {
  return (
    <article className="product-info" key={product.id}>
      <p className="product-info__eyebrow">
        <span>{product.name}</span>
        <span className="product-info__line" aria-hidden="true" />
        <span>HANDCRAFTED IN MOROCCO</span>
      </p>
      <h1 className="product-info__title">{product.title}</h1>
      <p className="product-info__description">{product.description}</p>

      <div className="product-info__purchase">
        <p className="product-info__price">{product.price}</p>
        <AddToCartButton
          key={product.id}
          productName={product.title}
          isInCart={isInCart}
          onAdd={onAddToCart}
        />
      </div>
    </article>
  )
}

export default ProductInfo
