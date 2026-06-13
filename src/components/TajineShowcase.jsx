import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import tajines from '../data/tajines'
import ProductIndicator from './ProductIndicator'
import ProductInfo from './ProductInfo'
import ProductNav from './ProductNav'
import ProductVisual from './ProductVisual'

function createImageReadinessJob(source) {
  const image = new Image()
  let isFinishing = false
  let isSettled = false
  let isCancelled = false
  let resolveJob

  const promise = new Promise((resolve) => {
    resolveJob = resolve
  })

  const cleanup = () => {
    image.removeEventListener('load', handleLoad)
    image.removeEventListener('error', handleError)
  }

  const finish = async (shouldDecode) => {
    if (isFinishing || isSettled || isCancelled) {
      return
    }

    isFinishing = true
    cleanup()

    if (shouldDecode && typeof image.decode === 'function') {
      await image.decode().catch(() => {})
    }

    if (isCancelled) {
      return
    }

    isSettled = true
    resolveJob('settled')
  }

  function handleLoad() {
    void finish(true)
  }

  function handleError() {
    void finish(false)
  }

  image.decoding = 'async'
  image.addEventListener('load', handleLoad)
  image.addEventListener('error', handleError)
  image.src = source

  if (image.complete) {
    Promise.resolve().then(() => {
      void finish(image.naturalWidth > 0)
    })
  }

  return {
    promise,
    cancel() {
      if (isSettled || isCancelled) {
        return
      }

      isCancelled = true
      cleanup()
      image.src = ''
      resolveJob('cancelled')
    },
  }
}

function TajineShowcase() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [cartProductIds, setCartProductIds] = useState([])
  const showcaseRef = useRef(null)
  const visualRef = useRef(null)
  const parallaxRef = useRef(null)
  const idleRef = useRef(null)
  const haloRef = useRef(null)
  const platformRef = useRef(null)
  const activeIndexRef = useRef(activeIndex)
  const renderedIndexRef = useRef(activeIndex)
  const directionRef = useRef(1)
  const transitionPhaseRef = useRef('idle')
  const prefersReducedMotionRef = useRef(false)
  const exitTimelineRef = useRef(null)
  const entranceTimelineRef = useRef(null)
  const idleTimelineRef = useRef(null)
  const idleRestartRef = useRef(null)
  const ambientEnabledRef = useRef(false)
  const parallaxSettersRef = useRef(null)
  const imageReadinessRef = useRef(new Map())
  const readyImagePathsRef = useRef(new Set())
  const navigationRunRef = useRef(0)
  const isMountedRef = useRef(false)
  const dragSettersRef = useRef(null)
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    target: null,
    axisLocked: false,
    horizontalIntent: false,
    feedbackStarted: false,
    moved: false,
    startX: 0,
    startY: 0,
    deltaX: 0,
    deltaY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
  })
  const activeTajine = tajines[activeIndex]
  const isActiveTajineInCart = cartProductIds.includes(activeTajine.id)

  const ensureImageReady = useCallback((source) => {
    if (readyImagePathsRef.current.has(source)) {
      return Promise.resolve()
    }

    const existingReadiness = imageReadinessRef.current.get(source)
    if (existingReadiness) {
      return existingReadiness.promise
    }

    const job = createImageReadinessJob(source)
    const readiness = {
      job,
      promise: job.promise.then((status) => {
        const currentReadiness = imageReadinessRef.current.get(source)

        if (currentReadiness !== readiness) {
          return
        }

        if (status === 'settled') {
          readyImagePathsRef.current.add(source)
          return
        }

        imageReadinessRef.current.delete(source)
      }),
    }

    imageReadinessRef.current.set(source, readiness)
    return readiness.promise
  }, [])

  const clearIdleRestart = useCallback(() => {
    idleRestartRef.current?.kill()
    idleRestartRef.current = null
  }, [])

  const resetPointerParallax = useCallback((duration = 0.3) => {
    const parallax = parallaxRef.current
    const halo = haloRef.current
    const platform = platformRef.current
    const targets = [parallax, halo, platform].filter(Boolean)

    if (targets.length === 0) {
      return
    }

    gsap.killTweensOf(targets)
    parallaxSettersRef.current = null

    if (duration === 0 || prefersReducedMotionRef.current) {
      if (parallax) {
        gsap.set(parallax, { x: 0, y: 0, rotation: 0 })
      }

      if (halo) {
        gsap.set(halo, { x: 0, y: 0 })
      }

      if (platform) {
        gsap.set(platform, { x: 0, y: 0 })
      }

      return
    }

    if (parallax) {
      gsap.to(parallax, {
        x: 0,
        y: 0,
        rotation: 0,
        duration,
        ease: 'power3.out',
        overwrite: true,
      })
    }

    if (halo) {
      gsap.to(halo, {
        x: 0,
        y: 0,
        duration,
        ease: 'power3.out',
        overwrite: true,
      })
    }

    if (platform) {
      gsap.to(platform, {
        x: 0,
        y: 0,
        duration,
        ease: 'power3.out',
        overwrite: true,
      })
    }
  }, [])

  const stopAmbientMotion = useCallback(
    (resetDuration = 0.22) => {
      clearIdleRestart()
      idleTimelineRef.current?.kill()
      idleTimelineRef.current = null

      const idle = idleRef.current
      if (idle) {
        gsap.killTweensOf(idle)

        if (resetDuration === 0 || prefersReducedMotionRef.current) {
          gsap.set(idle, { x: 0, y: 0, scale: 1, rotation: 0 })
        } else {
          gsap.to(idle, {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            duration: resetDuration,
            ease: 'power3.out',
            overwrite: true,
          })
        }
      }

      resetPointerParallax(resetDuration)
    },
    [clearIdleRestart, resetPointerParallax],
  )

  const startIdleMotion = useCallback(
    (delay = 0.35) => {
      clearIdleRestart()
      idleTimelineRef.current?.kill()
      idleTimelineRef.current = null

      if (
        !ambientEnabledRef.current ||
        prefersReducedMotionRef.current ||
        transitionPhaseRef.current !== 'idle' ||
        dragStateRef.current.active
      ) {
        return
      }

      const idle = idleRef.current
      if (!idle) {
        return
      }

      idleRestartRef.current = gsap.delayedCall(delay, () => {
        idleRestartRef.current = null

        if (
          !isMountedRef.current ||
          !ambientEnabledRef.current ||
          prefersReducedMotionRef.current ||
          transitionPhaseRef.current !== 'idle' ||
          dragStateRef.current.active
        ) {
          return
        }

        gsap.killTweensOf(idle)
        gsap.set(idle, { x: 0, y: 0, scale: 1, rotation: 0 })
        idleTimelineRef.current = gsap.timeline({
          repeat: -1,
          yoyo: true,
          defaults: { overwrite: 'auto' },
        })
        idleTimelineRef.current.to(idle, {
          y: -5,
          scale: 1.006,
          rotation: 0.32,
          duration: 2.8,
          ease: 'sine.inOut',
        })
      })
    },
    [clearIdleRestart],
  )

  const getParallaxSetters = useCallback(() => {
    if (parallaxSettersRef.current) {
      return parallaxSettersRef.current
    }

    const parallax = parallaxRef.current
    const halo = haloRef.current
    const platform = platformRef.current

    if (!parallax || !halo || !platform) {
      return null
    }

    parallaxSettersRef.current = {
      productX: gsap.quickTo(parallax, 'x', {
        duration: 0.38,
        ease: 'power3.out',
      }),
      productY: gsap.quickTo(parallax, 'y', {
        duration: 0.38,
        ease: 'power3.out',
      }),
      productRotation: gsap.quickTo(parallax, 'rotation', {
        duration: 0.42,
        ease: 'power3.out',
      }),
      haloX: gsap.quickTo(halo, 'x', {
        duration: 0.46,
        ease: 'power3.out',
      }),
      haloY: gsap.quickTo(halo, 'y', {
        duration: 0.46,
        ease: 'power3.out',
      }),
      platformX: gsap.quickTo(platform, 'x', {
        duration: 0.5,
        ease: 'power3.out',
      }),
      platformY: gsap.quickTo(platform, 'y', {
        duration: 0.5,
        ease: 'power3.out',
      }),
    }

    return parallaxSettersRef.current
  }, [])

  const handleShowcasePointerMove = useCallback(
    (event) => {
      if (
        event.pointerType !== 'mouse' ||
        !ambientEnabledRef.current ||
        transitionPhaseRef.current !== 'idle' ||
        dragStateRef.current.active
      ) {
        return
      }

      const root = showcaseRef.current
      const setters = getParallaxSetters()

      if (!root || !setters) {
        return
      }

      const bounds = root.getBoundingClientRect()
      const normalizedX = gsap.utils.clamp(
        -1,
        1,
        ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
      )
      const normalizedY = gsap.utils.clamp(
        -1,
        1,
        ((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
      )

      setters.productX(normalizedX * 8)
      setters.productY(normalizedY * 5)
      setters.productRotation(normalizedX * 0.42)
      setters.haloX(normalizedX * 5)
      setters.haloY(normalizedY * 3)
      setters.platformX(normalizedX * 4)
      setters.platformY(normalizedY * 1.5)
    },
    [getParallaxSetters],
  )

  const handleShowcasePointerLeave = useCallback(() => {
    if (
      ambientEnabledRef.current &&
      transitionPhaseRef.current === 'idle' &&
      !dragStateRef.current.active
    ) {
      resetPointerParallax()
    }
  }, [resetPointerParallax])

  const requestProduct = useCallback((nextIndex, direction, options = {}) => {
    const normalizedIndex =
      ((nextIndex % tajines.length) + tajines.length) % tajines.length
    const normalizedDirection = direction < 0 ? -1 : 1
    const fromDrag = options.fromDrag === true
    const dragDistance = Math.abs(options.dragDistance ?? 0)

    if (
      normalizedIndex === activeIndexRef.current ||
      transitionPhaseRef.current !== 'idle'
    ) {
      return false
    }

    directionRef.current = normalizedDirection
    stopAmbientMotion()

    if (prefersReducedMotionRef.current) {
      activeIndexRef.current = normalizedIndex
      renderedIndexRef.current = normalizedIndex
      transitionPhaseRef.current = 'idle'
      setActiveIndex(normalizedIndex)
      return true
    }

    const root = showcaseRef.current

    if (!root) {
      activeIndexRef.current = normalizedIndex
      transitionPhaseRef.current = 'idle'
      setActiveIndex(normalizedIndex)
      return true
    }

    transitionPhaseRef.current = 'exit'
    const runId = navigationRunRef.current + 1
    navigationRunRef.current = runId

    ensureImageReady(tajines[normalizedIndex].image).then(() => {
      if (
        !isMountedRef.current ||
        navigationRunRef.current !== runId ||
        transitionPhaseRef.current !== 'exit'
      ) {
        return
      }

      if (prefersReducedMotionRef.current) {
        stopAmbientMotion(0)
        activeIndexRef.current = normalizedIndex
        renderedIndexRef.current = normalizedIndex
        transitionPhaseRef.current = 'idle'
        setActiveIndex(normalizedIndex)
        return
      }

      const currentRoot = showcaseRef.current

      if (!currentRoot) {
        activeIndexRef.current = normalizedIndex
        transitionPhaseRef.current = 'idle'
        setActiveIndex(normalizedIndex)
        startIdleMotion()
        return
      }

      const sceneTransition = currentRoot.querySelector(
        '.showcase__scene-transition',
      )
      const text = currentRoot.querySelectorAll(
        '.product-info__eyebrow, .product-info__title, .product-info__description, .product-info__purchase',
      )
      const indicatorCount = currentRoot.querySelector(
        '.product-indicator__count',
      )
      const activeDot = currentRoot.querySelector(
        '.product-indicator__dot.is-active',
      )
      const currentTajine = tajines[activeIndexRef.current]

      entranceTimelineRef.current?.kill()
      exitTimelineRef.current?.kill()

      if (sceneTransition) {
        gsap.set(sceneTransition, {
          '--scene-background': currentTajine.palette.background,
          '--scene-accent': currentTajine.palette.accent,
          '--scene-glow': currentTajine.palette.glow,
          autoAlpha: 1,
          scale: 1,
        })
      }

      const timeline = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          if (
            !isMountedRef.current ||
            navigationRunRef.current !== runId
          ) {
            return
          }

          exitTimelineRef.current = null
          activeIndexRef.current = normalizedIndex
          transitionPhaseRef.current = 'enter'
          setActiveIndex(normalizedIndex)
        },
      })

      exitTimelineRef.current = timeline

      if (visualRef.current) {
        timeline.to(
          visualRef.current,
          {
            autoAlpha: 0,
            x: fromDrag
              ? normalizedDirection * -Math.min(210, Math.max(130, dragDistance + 54))
              : normalizedDirection * -34,
            y: -10,
            scale: 0.91,
            rotation: normalizedDirection * -0.8,
            duration: fromDrag ? 0.22 : 0.26,
            ease: 'power3.in',
          },
          0,
        )
      }

      if (haloRef.current) {
        timeline.to(
          haloRef.current,
          {
            autoAlpha: 0,
            x: normalizedDirection * -10,
            y: 0,
            scale: 0.76,
            duration: 0.26,
            ease: 'power2.in',
          },
          0.01,
        )
      }

      if (platformRef.current) {
        timeline.to(
          platformRef.current,
          {
            autoAlpha: 0,
            x: 0,
            y: 7,
            scaleX: 0.82,
            duration: 0.24,
            ease: 'power2.in',
          },
          0.02,
        )
      }

      timeline.to(
        text,
        {
          autoAlpha: 0,
          y: 10,
          duration: 0.19,
          stagger: 0.012,
          ease: 'power3.in',
        },
        0.035,
      )

      if (indicatorCount) {
        timeline.to(
          indicatorCount,
          {
            autoAlpha: 0,
            y: 4,
            duration: 0.17,
            ease: 'power2.in',
          },
          0.08,
        )
      }

      if (activeDot) {
        timeline.to(
          activeDot,
          {
            autoAlpha: 0.45,
            scaleX: 0.75,
            transformOrigin: 'center',
            duration: 0.18,
            ease: 'power2.in',
          },
          0.075,
        )
      }
    })

    return true
  }, [ensureImageReady, startIdleMotion, stopAmbientMotion])

  const showPrevious = useCallback(() => {
    const currentIndex = activeIndexRef.current
    const previousIndex =
      currentIndex === 0 ? tajines.length - 1 : currentIndex - 1
    requestProduct(previousIndex, -1)
  }, [requestProduct])

  const showNext = useCallback(() => {
    const currentIndex = activeIndexRef.current
    const nextIndex =
      currentIndex === tajines.length - 1 ? 0 : currentIndex + 1
    requestProduct(nextIndex, 1)
  }, [requestProduct])

  const selectProduct = useCallback(
    (nextIndex) => {
      const direction = nextIndex > activeIndexRef.current ? 1 : -1
      requestProduct(nextIndex, direction)
    },
    [requestProduct],
  )

  const getDragMetrics = useCallback((target) => {
    const width = target?.getBoundingClientRect().width ?? window.innerWidth

    return {
      lockDistance: Math.max(10, Math.min(width * 0.035, 20)),
      travelDistance: Math.max(150, Math.min(width * 0.58, 320)),
      switchDistance: Math.max(58, Math.min(width * 0.2, 118)),
      velocityThreshold: 0.52,
    }
  }, [])

  const resetDragVisual = useCallback((target, duration = 0.28) => {
    if (!target) {
      transitionPhaseRef.current = 'idle'
      startIdleMotion()
      return
    }

    target.classList.remove('is-dragging')
    gsap.to(target, {
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      opacity: 1,
      duration: prefersReducedMotionRef.current ? 0 : duration,
      ease: 'power3.out',
      overwrite: true,
      onComplete: () => {
        gsap.set(target, { clearProps: 'opacity,transform' })

        if (transitionPhaseRef.current === 'drag') {
          transitionPhaseRef.current = 'idle'
        }

        startIdleMotion()
      },
    })
  }, [startIdleMotion])

  const clearDragVisual = useCallback((target) => {
    if (!target) {
      transitionPhaseRef.current = 'idle'
      startIdleMotion()
      return
    }

    target.classList.remove('is-dragging')
    gsap.killTweensOf(target)
    gsap.set(target, {
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      opacity: 1,
    })
    gsap.set(target, { clearProps: 'opacity,transform' })
    transitionPhaseRef.current = 'idle'
    startIdleMotion(0.18)
  }, [startIdleMotion])

  const abandonVerticalDrag = useCallback((dragState) => {
    const target = dragState.target
    const pointerId = dragState.pointerId

    dragState.active = false
    dragState.pointerId = null
    dragState.target = null
    dragSettersRef.current = null
    transitionPhaseRef.current = 'idle'
    target?.classList.remove('is-dragging')

    if (target?.hasPointerCapture?.(pointerId)) {
      target.releasePointerCapture(pointerId)
    }

    startIdleMotion(0.22)
  }, [startIdleMotion])

  const handleProductPointerDown = useCallback((event) => {
    if (
      transitionPhaseRef.current !== 'idle' ||
      (event.pointerType === 'mouse' && event.button !== 0)
    ) {
      return
    }

    const dragState = dragStateRef.current
    const now = event.timeStamp || performance.now()

    dragState.active = true
    dragState.pointerId = event.pointerId
    dragState.target = event.currentTarget
    dragState.axisLocked = false
    dragState.horizontalIntent = false
    dragState.feedbackStarted = false
    dragState.moved = false
    dragState.startX = event.clientX
    dragState.startY = event.clientY
    dragState.deltaX = 0
    dragState.deltaY = 0
    dragState.lastX = event.clientX
    dragState.lastTime = now
    dragState.velocityX = 0

    transitionPhaseRef.current = 'drag'
    event.currentTarget.classList.remove('is-dragging')
    stopAmbientMotion()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    gsap.killTweensOf(event.currentTarget)

    if (prefersReducedMotionRef.current) {
      dragSettersRef.current = null
      return
    }

    dragSettersRef.current = {
      x: gsap.quickSetter(event.currentTarget, 'x', 'px'),
      scale: gsap.quickSetter(event.currentTarget, 'scale'),
      opacity: gsap.quickSetter(event.currentTarget, 'opacity'),
    }
  }, [stopAmbientMotion])

  const handleProductPointerMove = useCallback(
    (event) => {
      const dragState = dragStateRef.current

      if (
        !dragState.active ||
        dragState.pointerId !== event.pointerId ||
        transitionPhaseRef.current !== 'drag'
      ) {
        return
      }

      dragState.deltaX = event.clientX - dragState.startX
      dragState.deltaY = event.clientY - dragState.startY

      const metrics = getDragMetrics(dragState.target)
      const absX = Math.abs(dragState.deltaX)
      const absY = Math.abs(dragState.deltaY)

      if (!dragState.axisLocked) {
        if (absX < metrics.lockDistance && absY < metrics.lockDistance) {
          return
        }

        dragState.axisLocked = true
        dragState.horizontalIntent = absX > absY * 1.05

        if (!dragState.horizontalIntent) {
          abandonVerticalDrag(dragState)
          return
        }
      }

      if (!dragState.horizontalIntent) {
        return
      }

      if (event.cancelable) {
        event.preventDefault()
      }

      const now = event.timeStamp || performance.now()
      const elapsed = Math.max(now - dragState.lastTime, 8)
      const instantVelocity = (event.clientX - dragState.lastX) / elapsed

      dragState.velocityX =
        dragState.velocityX * 0.72 + instantVelocity * 0.28
      dragState.lastX = event.clientX
      dragState.lastTime = now
      dragState.moved = true

      if (!dragState.feedbackStarted) {
        dragState.target?.classList.add('is-dragging')
      }

      dragState.feedbackStarted = true

      if (prefersReducedMotionRef.current) {
        return
      }

      const progress = gsap.utils.clamp(
        -1,
        1,
        dragState.deltaX / metrics.travelDistance,
      )
      const intensity = Math.abs(progress)
      const setters = dragSettersRef.current

      if (!setters) {
        return
      }

      setters.x(progress * 92)
      setters.scale(1 - intensity * 0.035)
      setters.opacity(1 - intensity * 0.24)
    },
    [abandonVerticalDrag, getDragMetrics],
  )

  const finishProductDrag = useCallback(
    (event, cancelled = false) => {
      const dragState = dragStateRef.current

      if (!dragState.active || dragState.pointerId !== event.pointerId) {
        return
      }

      const target = dragState.target
      const pointerId = dragState.pointerId
      const deltaX = dragState.deltaX
      const deltaY = dragState.deltaY
      const velocityX = dragState.velocityX
      const moved = dragState.moved
      const horizontalIntent = dragState.horizontalIntent
      const feedbackStarted = dragState.feedbackStarted

      dragState.active = false
      dragState.pointerId = null
      dragState.target = null
      dragState.feedbackStarted = false
      dragSettersRef.current = null
      target?.classList.remove('is-dragging')

      if (target?.hasPointerCapture?.(pointerId)) {
        target.releasePointerCapture(pointerId)
      }

      if (!feedbackStarted || !moved || !horizontalIntent) {
        clearDragVisual(target)
        return
      }

      if (cancelled) {
        resetDragVisual(target)
        return
      }

      const metrics = getDragMetrics(target)
      const absX = Math.abs(deltaX)
      const absY = Math.abs(deltaY)
      const distancePassed =
        absX >= metrics.switchDistance && absX > absY * 1.08
      const velocityPassed =
        Math.abs(velocityX) >= metrics.velocityThreshold &&
        absX >= metrics.lockDistance * 1.5 &&
        absX > absY * 0.82

      if (!distancePassed && !velocityPassed) {
        resetDragVisual(target)
        return
      }

      transitionPhaseRef.current = 'idle'
      const direction = deltaX < 0 ? 1 : -1
      const currentIndex = activeIndexRef.current
      const nextIndex =
        (currentIndex + direction + tajines.length) % tajines.length
      const accepted = requestProduct(nextIndex, direction, {
        fromDrag: true,
        dragDistance: deltaX,
      })

      if (!accepted) {
        resetDragVisual(target)
      }
    },
    [clearDragVisual, getDragMetrics, requestProduct, resetDragVisual],
  )

  const handleProductPointerUp = useCallback(
    (event) => {
      finishProductDrag(event)
    },
    [finishProductDrag],
  )

  const handleProductPointerCancel = useCallback(
    (event) => {
      finishProductDrag(event, true)
    },
    [finishProductDrag],
  )

  const handleProductLostPointerCapture = useCallback(
    (event) => {
      finishProductDrag(event, true)
    },
    [finishProductDrag],
  )

  const handleProductPointerLeave = useCallback(
    (event) => {
      if (
        dragStateRef.current.active &&
        event.pointerType === 'mouse' &&
        event.buttons === 0
      ) {
        finishProductDrag(event, true)
      }
    },
    [finishProductDrag],
  )

  const addActiveTajineToCart = () => {
    setCartProductIds((currentIds) =>
      currentIds.includes(activeTajine.id)
        ? currentIds
        : [...currentIds, activeTajine.id],
    )
  }

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
        return
      }

      if (event.target instanceof HTMLElement) {
        const tagName = event.target.tagName

        if (
          event.target.isContentEditable ||
          tagName === 'INPUT' ||
          tagName === 'TEXTAREA' ||
          tagName === 'SELECT'
        ) {
          return
        }
      }

      event.preventDefault()

      if (event.key === 'ArrowLeft') {
        showPrevious()
        return
      }

      showNext()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showNext, showPrevious])

  useEffect(() => {
    const imageReadiness = imageReadinessRef.current
    const readyImagePaths = readyImagePathsRef.current
    const dragState = dragStateRef.current

    isMountedRef.current = true
    tajines.forEach((tajine) => {
      void ensureImageReady(tajine.image)
    })

    return () => {
      isMountedRef.current = false
      navigationRunRef.current += 1
      transitionPhaseRef.current = 'idle'

      imageReadiness.forEach(({ job }) => {
        job.cancel()
      })
      imageReadiness.clear()
      readyImagePaths.clear()
      dragSettersRef.current = null

      const dragTarget = dragState.target
      if (dragTarget) {
        dragTarget.classList.remove('is-dragging')
        gsap.killTweensOf(dragTarget)
      }

      stopAmbientMotion(0)
    }
  }, [ensureImageReady, stopAmbientMotion])

  useEffect(() => {
    const motionPreference = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )
    const desktopPointer = window.matchMedia(
      '(min-width: 1024px) and (hover: hover) and (pointer: fine)',
    )
    const updateAmbientPreference = () => {
      prefersReducedMotionRef.current = motionPreference.matches
      ambientEnabledRef.current =
        !motionPreference.matches && desktopPointer.matches

      if (ambientEnabledRef.current) {
        startIdleMotion(0.65)
        return
      }

      stopAmbientMotion(0)
    }

    updateAmbientPreference()
    motionPreference.addEventListener('change', updateAmbientPreference)
    desktopPointer.addEventListener('change', updateAmbientPreference)

    return () => {
      motionPreference.removeEventListener('change', updateAmbientPreference)
      desktopPointer.removeEventListener('change', updateAmbientPreference)
      ambientEnabledRef.current = false
      stopAmbientMotion(0)
      exitTimelineRef.current?.kill()
      entranceTimelineRef.current?.kill()
      exitTimelineRef.current = null
      entranceTimelineRef.current = null
    }
  }, [startIdleMotion, stopAmbientMotion])

  useLayoutEffect(() => {
    if (renderedIndexRef.current === activeIndex) {
      return undefined
    }

    renderedIndexRef.current = activeIndex

    if (prefersReducedMotionRef.current) {
      transitionPhaseRef.current = 'idle'
      return undefined
    }

    const root = showcaseRef.current

    if (!root) {
      transitionPhaseRef.current = 'idle'
      return undefined
    }

    transitionPhaseRef.current = 'enter'

    const context = gsap.context(() => {
      const visual = visualRef.current
      const halo = haloRef.current
      const platform = platformRef.current
      const sceneTransition = root.querySelector(
        '.showcase__scene-transition',
      )
      const text = root.querySelectorAll(
        '.product-info__eyebrow, .product-info__title, .product-info__description, .product-info__purchase',
      )
      const indicatorCount = root.querySelector('.product-indicator__count')
      const dots = root.querySelectorAll('.product-indicator__dot')
      const activeDot = root.querySelector('.product-indicator__dot.is-active')
      const animatedTargets = [
        ...(visual ? [visual] : []),
        ...(halo ? [halo] : []),
        ...(platform ? [platform] : []),
        ...(sceneTransition ? [sceneTransition] : []),
        ...text,
        ...(indicatorCount ? [indicatorCount] : []),
        ...(activeDot ? [activeDot] : []),
      ]

      gsap.set(dots, { clearProps: 'opacity,visibility,transform' })

      entranceTimelineRef.current = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          gsap.set(animatedTargets, {
            clearProps: 'opacity,visibility,transform',
          })
          entranceTimelineRef.current = null
          transitionPhaseRef.current = 'idle'
          startIdleMotion()
        },
      })

      const timeline = entranceTimelineRef.current

      if (sceneTransition) {
        timeline.to(
          sceneTransition,
          {
            autoAlpha: 0,
            scale: 1.015,
            duration: 0.58,
            ease: 'power2.inOut',
          },
          0,
        )
      }

      if (halo) {
        timeline.fromTo(
          halo,
          {
            autoAlpha: 0,
            x: directionRef.current * 12,
            scale: 0.72,
          },
          {
            autoAlpha: 1,
            x: 0,
            scale: 1,
            duration: 0.52,
            ease: 'power3.out',
          },
          0.015,
        )
      }

      if (platform) {
        timeline.fromTo(
          platform,
          {
            autoAlpha: 0,
            y: 8,
            scaleX: 0.78,
          },
          {
            autoAlpha: 1,
            y: 0,
            scaleX: 1,
            duration: 0.46,
            ease: 'power3.out',
          },
          0.045,
        )
      }

      if (visual) {
        timeline.fromTo(
          visual,
          {
            autoAlpha: 0,
            x: directionRef.current * 40,
            y: 14,
            scale: 0.9,
            rotation: directionRef.current * 1.1,
          },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            duration: 0.6,
            ease: 'expo.out',
          },
          0.04,
        )
      }

      timeline.fromTo(
        text,
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.44,
          stagger: 0.035,
          ease: 'power3.out',
        },
        0.15,
      )

      if (indicatorCount) {
        timeline.fromTo(
          indicatorCount,
          { autoAlpha: 0, y: 4 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.34,
            ease: 'power3.out',
          },
          0.2,
        )
      }

      if (activeDot) {
        timeline.fromTo(
          activeDot,
          { autoAlpha: 0.45, scaleX: 0.75, transformOrigin: 'center' },
          {
            autoAlpha: 1,
            scaleX: 1,
            duration: 0.36,
            ease: 'power3.out',
          },
          0.2,
        )
      }
    }, root)

    return () => {
      context.revert()
      entranceTimelineRef.current = null
    }
  }, [activeIndex, startIdleMotion])

  const themeStyles = {
    '--theme-background': activeTajine.palette.background,
    '--theme-surface': activeTajine.palette.surface,
    '--theme-accent': activeTajine.palette.accent,
    '--theme-glow': activeTajine.palette.glow,
  }

  return (
    <main
      ref={showcaseRef}
      className={`showcase showcase--${activeTajine.theme}`}
      style={themeStyles}
      onPointerMove={handleShowcasePointerMove}
      onPointerLeave={handleShowcasePointerLeave}
    >
      <div className="showcase__scene-transition" aria-hidden="true" />
      <div className="showcase__grain" aria-hidden="true" />
      <div className="showcase__geometry" aria-hidden="true" />

      <header className="showcase__header">
        <a className="brand" href="/" aria-label="SM Tajine home">
          <img
            className="brand__logo"
            src="/images/logo/sm-logo.png"
            alt="SM Tajine logo"
          />
        </a>
        <p className="showcase__edition showcase__edition--mobile">
          Crafted in Morocco / Collection 01
        </p>
        <div
          className="showcase__cart"
          aria-label={`Cart with ${cartProductIds.length} ${
            cartProductIds.length === 1 ? 'item' : 'items'
          }`}
        >
          <svg
            className="showcase__cart-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M5 8h14l-1 11H6L5 8Z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          <span className="showcase__cart-label">Cart</span>
          <span className="showcase__cart-count" key={cartProductIds.length}>
            {cartProductIds.length}
          </span>
        </div>
      </header>

      <section className="showcase__stage" aria-live="polite">
        <ProductInfo
          product={activeTajine}
          isInCart={isActiveTajineInCart}
          onAddToCart={addActiveTajineToCart}
        />
        <ProductVisual
          product={activeTajine}
          visualRef={visualRef}
          parallaxRef={parallaxRef}
          idleRef={idleRef}
          haloRef={haloRef}
          platformRef={platformRef}
          onPointerDown={handleProductPointerDown}
          onPointerMove={handleProductPointerMove}
          onPointerUp={handleProductPointerUp}
          onPointerCancel={handleProductPointerCancel}
          onLostPointerCapture={handleProductLostPointerCapture}
          onPointerLeave={handleProductPointerLeave}
        />
        <ProductNav onPrevious={showPrevious} onNext={showNext} />
      </section>

      <footer className="showcase__footer">
        <p className="showcase__origin">Earth. Fire. Patience.</p>
        <ProductIndicator
          activeIndex={activeIndex}
          products={tajines}
          onSelect={selectProduct}
        />
        <p className="showcase__edition showcase__edition--desktop">
          Crafted in Morocco / Collection 01
        </p>
      </footer>
    </main>
  )
}

export default TajineShowcase
