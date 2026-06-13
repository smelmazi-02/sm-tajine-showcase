import { useEffect, useState } from 'react'

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 3v10M3 8h10" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  )
}

function AddToCartButton({ productName, isInCart, onAdd }) {
  const [isConfirming, setIsConfirming] = useState(false)

  const handleClick = () => {
    if (isInCart) {
      return
    }

    onAdd()
    setIsConfirming(true)
  }

  useEffect(() => {
    if (!isConfirming) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => setIsConfirming(false), 1200)
    return () => window.clearTimeout(timeoutId)
  }, [isConfirming])

  const buttonLabel = isConfirming
    ? 'Added'
    : isInCart
      ? 'In Cart'
      : 'Add to Cart'
  const showCheck = isConfirming || isInCart

  return (
    <button
      className={`add-to-cart ${showCheck ? 'is-added' : ''} ${
        isInCart && !isConfirming ? 'is-in-cart' : ''
      }`}
      type="button"
      onClick={handleClick}
      aria-label={
        isInCart ? `${productName} is in cart` : `Add ${productName} to cart`
      }
      aria-pressed={isInCart}
    >
      <span>{buttonLabel}</span>
      <span className="add-to-cart__icon" aria-hidden="true">
        {showCheck ? <CheckIcon /> : <PlusIcon />}
      </span>
    </button>
  )
}

export default AddToCartButton
