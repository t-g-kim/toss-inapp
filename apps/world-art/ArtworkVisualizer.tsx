import React, { useState, useRef, useEffect, useCallback } from "react";
import { MasterpieceItem, SecretHotspot } from "./catalog";

interface ArtworkVisualizerProps {
  artwork: MasterpieceItem;
  interactive?: boolean;
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspot: SecretHotspot | null) => void;
  showHotspots?: boolean;
  height?: number;
  framed?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

/**
 * 실제 고해상도 명화 원화 이미지 + 인터랙티브 4.0x 멀티터치 돋보기 렌더러
 * - '비율 액자(fill)': 그림의 실제 가로/세로 비율(naturalWidth/naturalHeight)에 맞춰 골드 액자 높이를 자동 조절하여
 *   왜곡·잘림·검은 여백 없이 100% 원화 비율 그대로 액자를 꽉 채웁니다.
 * - '고정 액자(fit)': 일정 높이 안에서 원화 전체를 감상할 수 있습니다.
 * - 두 손가락 핀치 줌, 더블탭 확대, 배율 슬라이더, 1:1 손가락 드래그 패닝을 모두 지원합니다.
 */
export const ArtworkVisualizer: React.FC<ArtworkVisualizerProps> = ({
  artwork,
  interactive = false,
  activeHotspotId = null,
  onSelectHotspot,
  height = 330,
  framed = true,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [imgError, setImgError] = useState(false);
  // interactive 모드 기본값은 원화 비율에 맞춰 액자를 자동 채우는 "fill" 모드
  const [fitMode, setFitMode] = useState<"fill" | "fixed">(interactive ? "fill" : "fixed");
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(340);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgWrapperRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    startPan: { x: number; y: number };
    startMid: { x: number; y: number };
  } | null>(null);
  const movedDistRef = useRef<number>(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  // 컨테이너 가로폭 추적 (비율 맞춤 액자 높이 정확 계산용)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setViewportWidth(el.clientWidth);
    };
    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, []);

  // 다른 작품 선택 시 상태 초기화
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setImgError(false);
    setNaturalSize(null);
    setFitMode(interactive ? "fill" : "fixed");
  }, [artwork.id, interactive]);

  // 현재 프레임 높이 계산:
  // - interactive + "fill" 모드: 그림 실제 비율(naturalWidth/naturalHeight)에 100% 맞춰 액자 높이를 동적 조정 (210~440px)
  // - 그 외("fixed" 또는 카드 썸네일): 지정된 height 사용
  const framePadding = framed ? 18 : 0;
  const computedFrameHeight = (() => {
    if (!interactive || fitMode === "fixed" || !naturalSize) return height;
    const innerW = Math.max(240, viewportWidth);
    const idealInnerH = Math.round((innerW * naturalSize.h) / naturalSize.w);
    const clampedInnerH = Math.max(200, Math.min(430, idealInnerH));
    return clampedInnerH + framePadding;
  })();

  const innerHeight = framed ? computedFrameHeight - 18 : computedFrameHeight;

  // 현재 줌 배율에서 그림이 액자 밖으로 벗어나지 않도록 정확한 경계 계산
  const clampPan = useCallback((x: number, y: number, targetZoom: number) => {
    if (targetZoom <= 1.01) return { x: 0, y: 0 };
    const vp = viewportRef.current;
    const wrap = imgWrapperRef.current;
    if (!vp || !wrap) {
      const fallback = (targetZoom - 1) * 140;
      return {
        x: Math.max(-fallback, Math.min(fallback, x)),
        y: Math.max(-fallback, Math.min(fallback, y)),
      };
    }
    const scaledW = wrap.offsetWidth * targetZoom;
    const scaledH = wrap.offsetHeight * targetZoom;
    const maxX = Math.max(0, (scaledW - vp.clientWidth) / 2 + 12);
    const maxY = Math.max(0, (scaledH - vp.clientHeight) / 2 + 12);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  // 비밀 포인트 선택 시 실제 그림 렌더링 영역을 기준으로 해당 좌표를 정확히 화면 중앙으로 클로즈업
  useEffect(() => {
    if (!interactive) return;
    if (!activeHotspotId) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const spot = artwork.secretPoints.find((s) => s.id === activeHotspotId);
    if (!spot) return;

    const targetZoom = 2.3;
    setZoom(targetZoom);

    // 프레임 높이 변경 직후 레이아웃이 반영된 다음 pan 계산
    requestAnimationFrame(() => {
      const w = imgWrapperRef.current?.offsetWidth || viewportWidth;
      const h = imgWrapperRef.current?.offsetHeight || innerHeight;
      const rawX = ((50 - spot.x) / 100) * w * targetZoom;
      const rawY = ((50 - spot.y) / 100) * h * targetZoom;
      setPan(clampPan(rawX, rawY, targetZoom));
    });
  }, [activeHotspotId, interactive, artwork.secretPoints, clampPan, viewportWidth, innerHeight]);

  const handleZoomChange = (nextZoom: number, nextPan?: { x: number; y: number }) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (clamped <= 1.01) {
      setPan({ x: 0, y: 0 });
    } else {
      const basePan = nextPan || {
        x: pan.x * (clamped / Math.max(1, zoom)),
        y: pan.y * (clamped / Math.max(1, zoom)),
      };
      setPan(clampPan(basePan.x, basePan.y, clamped));
    }
  };

  const handleToggleFitMode = () => {
    setFitMode((prev) => (prev === "fill" ? "fixed" : "fill"));
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onSelectHotspot?.(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.25 : 0.8;
    handleZoomChange(zoom * factor);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if ((e.target as HTMLElement).closest("[data-hotspot='true']")) return;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    movedDistRef.current = 0;

    if (pointersRef.current.size === 1) {
      if (zoom > 1) {
        setIsInteracting(true);
        dragStartRef.current = {
          x: e.clientX,
          y: e.clientY,
          panX: pan.x,
          panY: pan.y,
        };
      }
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      setIsInteracting(true);
      dragStartRef.current = null;
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      pinchRef.current = {
        startDist: Math.max(10, dist),
        startZoom: zoom,
        startPan: { ...pan },
        startMid: mid,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 두 손가락 핀치 줌
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const ratio = dist / pinchRef.current.startDist;
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Number((pinchRef.current.startZoom * ratio).toFixed(2)))
      );
      const dx = mid.x - pinchRef.current.startMid.x;
      const dy = mid.y - pinchRef.current.startMid.y;
      movedDistRef.current = 99;
      setZoom(nextZoom);
      setPan(clampPan(pinchRef.current.startPan.x + dx, pinchRef.current.startPan.y + dy, nextZoom));
      return;
    }

    // 1손가락 패닝 (확대된 상태에서만)
    if (pointersRef.current.size === 1 && dragStartRef.current && zoom > 1) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      movedDistRef.current = Math.max(movedDistRef.current, Math.hypot(dx, dy));
      setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const wasSingleTap =
      pointersRef.current.size === 1 && movedDistRef.current < 8 && !pinchRef.current;

    pointersRef.current.delete(e.pointerId);

    if (pointersRef.current.size === 1 && zoom > 1) {
      const remaining = Array.from(pointersRef.current.values())[0];
      pinchRef.current = null;
      dragStartRef.current = {
        x: remaining.x,
        y: remaining.y,
        panX: pan.x,
        panY: pan.y,
      };
      return;
    }

    if (pointersRef.current.size === 0) {
      setIsInteracting(false);
      dragStartRef.current = null;
      pinchRef.current = null;

      // 모바일/웹 더블탭으로 탭한 위치 중심으로 즉시 2.2배 확대 / 원본 복귀
      if (wasSingleTap && !(e.target as HTMLElement).closest("[data-hotspot='true']")) {
        const now = Date.now();
        const prev = lastTapRef.current;
        if (prev && now - prev.time < 300 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 36) {
          lastTapRef.current = null;
          if (zoom > 1.2) {
            handleZoomChange(1);
            onSelectHotspot?.(null);
          } else {
            const rect = viewportRef.current?.getBoundingClientRect();
            const targetZoom = 2.4;
            if (rect) {
              const offsetX = rect.left + rect.width / 2 - e.clientX;
              const offsetY = rect.top + rect.height / 2 - e.clientY;
              handleZoomChange(targetZoom, { x: offsetX * (targetZoom - 1), y: offsetY * (targetZoom - 1) });
            } else {
              handleZoomChange(targetZoom);
            }
          }
        } else {
          lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
        }
      }
    }
  };

  const zoomSliderPct = ((zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100;

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* 클래식 미술관 골드 액자 프레임 */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: `${computedFrameHeight}px`,
          borderRadius: framed ? "18px" : "12px",
          padding: framed ? "9px" : "0px",
          background: framed
            ? "linear-gradient(135deg, #6B4E23 0%, #D4AF37 28%, #8B6914 55%, #F3E5AB 78%, #5C4018 100%)"
            : "transparent",
          boxShadow: framed
            ? "0 12px 28px rgba(15, 23, 42, 0.22), inset 0 2px 4px rgba(255,255,255,0.45)"
            : "none",
          overflow: "hidden",
          boxSizing: "border-box",
          transition: "height 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          onPointerLeave={handlePointerUpOrCancel}
          onWheel={handleWheel}
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: framed ? "11px" : "12px",
            overflow: "hidden",
            background: "#0B0F19",
            cursor: interactive ? (zoom > 1 ? (isInteracting ? "grabbing" : "grab") : "zoom-in") : "pointer",
            boxShadow: framed ? "inset 0 0 18px rgba(0,0,0,0.65)" : "none",
            // 인터랙티브 모드에서는 두 손가락 핀치 줌을 브라우저가 가로채지 않도록 touchAction: "none"
            touchAction: interactive ? "none" : "auto",
          }}
        >
          {/* 1. 여백을 우아하게 채우는 앰비언트 블러 배경 */}
          {!imgError && (
            <img
              src={artwork.imageUrl}
              alt=""
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: "-16px",
                width: "calc(100% + 32px)",
                height: "calc(100% + 32px)",
                objectFit: "cover",
                filter: "blur(20px) brightness(0.38)",
                pointerEvents: "none",
              }}
            />
          )}

          {/* 2. 줌 & 패닝 플렉스 센터 컨테이너 */}
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "center center",
              transition: isInteracting ? "none" : "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {!imgError ? (
              /* 원화 실제 비율에 100% 밀착되는 래퍼 (왜곡·잘림 제로, 핫스팟 좌표 100% 일치) */
              <div
                ref={imgWrapperRef}
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  lineHeight: 0,
                  width: !interactive ? "100%" : "auto",
                  height: !interactive ? "100%" : "auto",
                  maxWidth: "100%",
                  maxHeight: `${innerHeight}px`,
                }}
              >
                <img
                  src={artwork.imageUrl}
                  alt={artwork.title}
                  onLoad={(e) => {
                    const el = e.currentTarget;
                    if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                      setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                    }
                  }}
                  onError={() => setImgError(true)}
                  style={{
                    width: !interactive ? "100%" : "auto",
                    height: !interactive ? `${innerHeight}px` : "auto",
                    maxWidth: "100%",
                    maxHeight: `${innerHeight}px`,
                    objectFit: !interactive ? "cover" : "contain",
                    display: "block",
                    pointerEvents: "none",
                    borderRadius: "4px",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.45)",
                  }}
                />

                {/* 3. 비밀 포인트 활성화 시 원화 정확한 비율 좌표 위에 번호 마커 표시 */}
                {interactive &&
                  activeHotspotId &&
                  artwork.secretPoints.map((spot, idx) => {
                    const isSelected = spot.id === activeHotspotId;
                    return (
                      <div
                        key={spot.id}
                        data-hotspot="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectHotspot?.(isSelected ? null : spot);
                        }}
                        style={{
                          position: "absolute",
                          left: `${spot.x}%`,
                          top: `${spot.y}%`,
                          transform: `translate(-50%, -50%) scale(${1 / Math.sqrt(zoom)})`,
                          zIndex: isSelected ? 20 : 12,
                          display: "flex",
                          flexDirection: spot.y > 72 ? "column-reverse" : "column",
                          alignItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        <div
                          style={{
                            width: isSelected ? "30px" : "22px",
                            height: isSelected ? "30px" : "22px",
                            borderRadius: "50%",
                            border: isSelected ? "2.5px solid #FFFFFF" : "1.5px solid rgba(255,255,255,0.85)",
                            background: isSelected
                              ? "linear-gradient(135deg, #FF3B30, #FF9500)"
                              : "rgba(15, 23, 42, 0.78)",
                            color: "#FFFFFF",
                            fontSize: isSelected ? "13px" : "11px",
                            fontWeight: 900,
                            lineHeight: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow: isSelected
                              ? "0 0 0 6px rgba(255, 149, 0, 0.42), 0 4px 14px rgba(0,0,0,0.7)"
                              : "0 2px 6px rgba(0,0,0,0.5)",
                            transition: "all 0.2s ease",
                          }}
                        >
                          {idx + 1}
                        </div>

                        {isSelected && (
                          <div
                            style={{
                              marginTop: spot.y > 72 ? "0px" : "4px",
                              marginBottom: spot.y > 72 ? "4px" : "0px",
                              transform:
                                spot.x < 24
                                  ? "translateX(28%)"
                                  : spot.x > 76
                                  ? "translateX(-28%)"
                                  : "none",
                              background: "rgba(15, 23, 42, 0.94)",
                              color: "#FDE68A",
                              border: "1px solid rgba(250, 204, 21, 0.65)",
                              borderRadius: "999px",
                              padding: "4px 9px",
                              fontSize: "10px",
                              lineHeight: 1.2,
                              fontWeight: 800,
                              whiteSpace: "nowrap",
                              boxShadow: "0 3px 10px rgba(0,0,0,0.55)",
                              pointerEvents: "none",
                            }}
                          >
                            {spot.label}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  background: `linear-gradient(135deg, ${artwork.palette[0]}, ${artwork.palette[1]}, ${artwork.palette[2]})`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#FFFFFF",
                  fontWeight: 800,
                }}
              >
                🎨 {artwork.title} ({artwork.artist})
              </div>
            )}
          </div>

          {/* 인터랙티브 확대 상태일 때 우측 하단 안내 뱃지 */}
          {interactive && zoom > 1.05 && (
            <div
              style={{
                position: "absolute",
                right: "8px",
                bottom: "8px",
                background: "rgba(15, 23, 42, 0.8)",
                color: "#FDE68A",
                padding: "3px 8px",
                borderRadius: "999px",
                fontSize: "10px",
                fontWeight: 800,
                pointerEvents: "none",
              }}
            >
              ✋ 드래그하여 이동 · {zoom.toFixed(1)}x
            </div>
          )}

          {/* 비인터랙티브 카드 목록에서만 좌측 하단에 작고 깔끔한 사조 캡션 표시 */}
          {!interactive && (
            <div
              style={{
                position: "absolute",
                bottom: "8px",
                left: "8px",
                background: "rgba(15, 23, 42, 0.78)",
                backdropFilter: "blur(6px)",
                color: "#F8FAFC",
                padding: "3px 8px",
                borderRadius: "999px",
                fontSize: "10.5px",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: "5px",
                pointerEvents: "none",
              }}
            >
              <span>🎨 {artwork.movement}</span>
              <span style={{ opacity: 0.5 }}>·</span>
              <span style={{ color: "#FDE68A" }}>{artwork.year}</span>
            </div>
          )}
        </div>
      </div>

      {/* 인터랙티브 돋보기 슬라이더 & 비율 액자 컨트롤 바 */}
      {interactive && (
        <div
          style={{
            marginTop: "10px",
            background: "#F2F4F6",
            padding: "10px 12px",
            borderRadius: "14px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {/* 1행: 돋보기 배율 + 비율 액자 토글 + 원클릭 배율 버튼 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "6px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "12px", fontWeight: 800, color: "#333D4B", whiteSpace: "nowrap" }}>
                🔍 돋보기
              </span>
              <span
                style={{
                  background: "#3182F6",
                  color: "#FFFFFF",
                  padding: "2px 7px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                {zoom.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={handleToggleFitMode}
                style={{
                  border: "1px solid #D1D6DB",
                  background: "#FFFFFF",
                  color: "#334155",
                  borderRadius: "8px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {fitMode === "fill" ? "🖼️ 컴팩트 액자" : "↔ 원화 비율 채우기"}
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "4px", width: "100%" }}>
              {[1, 2, 3, 4].map((level) => {
                const active = Math.abs(zoom - level) < 0.25;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      handleZoomChange(level);
                      if (level === 1) onSelectHotspot?.(null);
                    }}
                    style={{
                      border: "none",
                      borderRadius: "8px",
                      padding: "6px 0",
                      fontSize: "11.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      background: active ? "#191F28" : "#FFFFFF",
                      color: active ? "#FFFFFF" : "#4E5968",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
                    }}
                  >
                    {level === 1 ? "원본" : `${level}x`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2행: 한 손 엄지 미세 확대 슬라이더 (- / 슬라이더 / +) */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              onClick={() => {
                const next = Math.max(MIN_ZOOM, zoom - 0.5);
                handleZoomChange(next);
                if (next <= 1.05) onSelectHotspot?.(null);
              }}
              aria-label="그림 축소"
              style={{
                width: "26px",
                height: "26px",
                borderRadius: "8px",
                border: "1px solid #D1D6DB",
                background: "#FFFFFF",
                color: "#191F28",
                fontSize: "15px",
                fontWeight: 800,
                cursor: "pointer",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              −
            </button>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.1}
              value={zoom}
              aria-label="명화 확대 배율"
              onChange={(e) => {
                const next = Number(e.target.value);
                handleZoomChange(next);
                if (next <= 1.05) onSelectHotspot?.(null);
              }}
              style={{
                flex: 1,
                height: "6px",
                borderRadius: "999px",
                cursor: "pointer",
                background: `linear-gradient(to right, #3182F6 0%, #3182F6 ${zoomSliderPct}%, #D1D6DB ${zoomSliderPct}%, #D1D6DB 100%)`,
              }}
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.5)}
              aria-label="그림 확대"
              style={{
                width: "26px",
                height: "26px",
                borderRadius: "8px",
                border: "1px solid #D1D6DB",
                background: "#FFFFFF",
                color: "#191F28",
                fontSize: "15px",
                fontWeight: 800,
                cursor: "pointer",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
