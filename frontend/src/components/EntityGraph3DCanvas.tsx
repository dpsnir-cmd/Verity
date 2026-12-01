/**
 * frontend/src/components/EntityGraph3DCanvas.tsx
 * WebGL Three.js 3D force-directed entity graph with glowing spheres,
 * crisp floating labels, smooth spring/damping physics, OrbitControls inertia,
 * camera fly-to focus, fluid hover-to-highlight lerp, and directional flow particles.
 */

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GraphNode, GraphEdge } from "../types/verity";

export interface TypeStyle {
  bg: string;
  text: string;
  border: string;
  accent: string;
}

interface EntityGraph3DCanvasProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  hoveredEdgeIdx: number | null;
  focusNodeId: string | null;
  neighborSet: Set<string>;
  pathNodeIds?: Set<string>;
  pathEdgeIndices?: Set<number>;
  onSelectNode: (id: string | null) => void;
  onHoverNode: (id: string | null) => void;
  onHoverEdge: (idx: number | null) => void;
  typeColors: Record<string, TypeStyle>;
  resetSignal: number;
  zoomAction: { seq: number; factor: number } | null;
  theme?: "dark" | "light";
}

interface SimNode {
  id: string;
  data: GraphNode;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  baseRadius: number;
  accentHex: string;
  accentColor: THREE.Color;
  group: THREE.Group;
  coreMesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhysicalMaterial>;
  glowSprite: THREE.Sprite;
  ringMesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  labelSprite: THREE.Sprite;
  labelBaseScale: THREE.Vector2;
  currentOpacity: number;
  currentScale: number;
  currentEmissive: number;
  currentGlow: number;
}

const CURVE_SEGMENTS = 22;

interface SimEdge {
  index: number;
  sourceId: string;
  targetId: string;
  weight: number;
  label: string;
  curvature: number;
  curveNormal: THREE.Vector3;
  controlPoint: THREE.Vector3;
  line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  labelSprite: THREE.Sprite | null;
  currentOpacity: number;
  currentHighlight: number;
  color: THREE.Color;
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.22, "rgba(255, 255, 255, 0.72)");
  grad.addColorStop(0.5, "rgba(255, 255, 255, 0.22)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.35, "rgba(221, 214, 254, 0.85)");
  grad.addColorStop(0.7, "rgba(139, 92, 246, 0.25)");
  grad.addColorStop(1, "rgba(139, 92, 246, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createNodeLabelSprite(
  label: string,
  accentHex: string,
  theme: "dark" | "light" = "dark"
): { sprite: THREE.Sprite; baseScale: THREE.Vector2 } {
  const dpr = 2;
  const fontSize = 11.5 * dpr;
  const padX = 9 * dpr;
  const padY = 4 * dpr;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `500 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;

  const displayLabel = label.length > 24 ? `${label.slice(0, 22)}…` : label;
  const textWidth = Math.ceil(ctx.measureText(displayLabel).width);
  const width = Math.max(56, textWidth + padX * 2);
  const height = fontSize + padY * 2 + 2 * dpr;

  canvas.width = width;
  canvas.height = height;

  // Lightweight glassmorphic label (translucent frosted fill + subtle hairline border)
  const r = 6 * dpr;
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (theme === "light") {
    grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    grad.addColorStop(1, "rgba(241, 245, 249, 0.88)");
  } else {
    grad.addColorStop(0, "rgba(24, 24, 30, 0.54)");
    grad.addColorStop(1, "rgba(12, 12, 16, 0.42)");
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(1, 1, width - 2, height - 2, r);
  ctx.fill();

  // Subtle top glass sheen + hairline border
  ctx.strokeStyle = theme === "light" ? "rgba(15, 23, 42, 0.14)" : "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.0 * dpr;
  ctx.stroke();

  // Tiny accent dot on left for entity type cue
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(padX * 0.55, height / 2, 2.2 * dpr, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `500 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = theme === "light" ? "rgba(15, 23, 42, 0.94)" : "rgba(250, 250, 250, 0.94)";
  ctx.fillText(displayLabel, width / 2 + 2 * dpr, height / 2 + 0.5 * dpr);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 10;
  const aspect = width / height;
  const worldH = 5.4;
  const baseScale = new THREE.Vector2(worldH * aspect, worldH);
  sprite.scale.set(baseScale.x, baseScale.y, 1);
  return { sprite, baseScale };
}

function createEdgeLabelSprite(label: string): THREE.Sprite {
  const dpr = 2;
  const fontSize = 11 * dpr;
  const padX = 8 * dpr;
  const padY = 4 * dpr;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;

  const displayLabel = label.length > 24 ? `${label.slice(0, 22)}…` : label;
  const textWidth = Math.ceil(ctx.measureText(displayLabel).width);
  const width = Math.max(48, textWidth + padX * 2);
  const height = fontSize + padY * 2 + 2 * dpr;

  canvas.width = width;
  canvas.height = height;

  ctx.fillStyle = "rgba(9, 9, 11, 0.92)";
  ctx.beginPath();
  ctx.roundRect(1, 1, width - 2, height - 2, 5 * dpr);
  ctx.fill();

  ctx.strokeStyle = "rgba(139, 92, 246, 0.55)";
  ctx.lineWidth = 1.1 * dpr;
  ctx.stroke();

  ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#DDD6FE";
  ctx.fillText(displayLabel, width / 2, height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 12;
  const aspect = width / height;
  const worldH = 5.0;
  sprite.scale.set(worldH * aspect, worldH, 1);
  sprite.visible = false;
  return sprite;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 48, 360);
const BASE_EDGE_COLOR = new THREE.Color("#94A3B8");
const LIGHT_BASE_EDGE_COLOR = new THREE.Color("#64748B");
const HIGHLIGHT_EDGE_COLOR = new THREE.Color("#A78BFA");
const PATH_EDGE_COLOR = new THREE.Color("#22D3EE");
const DIM_EDGE_COLOR = new THREE.Color("#3F3F46");
const LIGHT_DIM_EDGE_COLOR = new THREE.Color("#CBD5E1");

const PARTICLES_PER_EDGE = 3;
const MAX_FLOW_PARTICLES = 1200;

export const EntityGraph3DCanvas: React.FC<EntityGraph3DCanvasProps> = ({
  nodes,
  edges,
  selectedNodeId,
  hoveredNodeId,
  hoveredEdgeIdx,
  focusNodeId,
  neighborSet,
  pathNodeIds,
  pathEdgeIndices,
  onSelectNode,
  onHoverNode,
  onHoverEdge,
  typeColors,
  resetSignal,
  zoomAction,
  theme = "dark",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Latest props in refs so the 60fps animation loop reads fresh state without re-mounting WebGL
  const stateRef = useRef({
    selectedNodeId,
    hoveredNodeId,
    hoveredEdgeIdx,
    focusNodeId,
    neighborSet,
    pathNodeIds,
    pathEdgeIndices,
    onSelectNode,
    onHoverNode,
    onHoverEdge,
    theme,
  });

  useEffect(() => {
    stateRef.current = {
      selectedNodeId,
      hoveredNodeId,
      hoveredEdgeIdx,
      focusNodeId,
      neighborSet,
      pathNodeIds,
      pathEdgeIndices,
      onSelectNode,
      onHoverNode,
      onHoverEdge,
      theme,
    };
  });

  const simRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    nodeMap: Map<string, SimNode>;
    simNodes: SimNode[];
    simEdges: SimEdge[];
    glowTex: THREE.CanvasTexture;
    sphereGeo: THREE.SphereGeometry;
    ringGeo: THREE.TorusGeometry;
    flowPoints: THREE.Points;
    flowPositions: Float32Array;
    flyTo: {
      active: boolean;
      progress: number;
      startCam: THREE.Vector3;
      endCam: THREE.Vector3;
      startTarget: THREE.Vector3;
      endTarget: THREE.Vector3;
    };
  } | null>(null);

  // Initialize Three.js scene, renderer, OrbitControls, and animation loop
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#09090B");
    scene.fog = new THREE.FogExp2(0x09090b, 0.00145);

    const camera = new THREE.PerspectiveCamera(48, width / height, 1, 2500);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.95;
    controls.panSpeed = 0.75;
    controls.minDistance = 48;
    controls.maxDistance = 950;

    // Lighting for rich 3D sphere shading
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(140, 190, 160);
    scene.add(keyLight);

    const violetFill = new THREE.PointLight(0x8b5cf6, 1.5, 750);
    violetFill.position.set(-140, -90, 150);
    scene.add(violetFill);

    const cyanRim = new THREE.PointLight(0x06b6d4, 1.0, 750);
    cyanRim.position.set(160, -110, -140);
    scene.add(cyanRim);

    // Subtle spatial depth dust / starfield
    const dustCount = 260;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 210 + Math.random() * 440;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dustPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      dustPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      dustPos[i * 3 + 2] = r * Math.cos(phi);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xa1a1aa,
      size: 2.1,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    scene.add(new THREE.Points(dustGeo, dustMat));

    // Shared geometries & textures
    const glowTex = createGlowTexture();
    const particleTex = createParticleTexture();
    const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
    const ringGeo = new THREE.TorusGeometry(1.42, 0.045, 8, 48);

    // Directional flow particles pool
    const flowPositions = new Float32Array(MAX_FLOW_PARTICLES * 3);
    const flowGeo = new THREE.BufferGeometry();
    flowGeo.setAttribute("position", new THREE.BufferAttribute(flowPositions, 3));
    flowGeo.setDrawRange(0, 0);
    const flowMat = new THREE.PointsMaterial({
      map: particleTex,
      color: 0xc4b5fd,
      size: 6.5,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const flowPoints = new THREE.Points(flowGeo, flowMat);
    flowPoints.frustumCulled = false;
    flowPoints.renderOrder = 8;
    scene.add(flowPoints);

    const flyTo = {
      active: false,
      progress: 0,
      startCam: new THREE.Vector3(),
      endCam: new THREE.Vector3(),
      startTarget: new THREE.Vector3(),
      endTarget: new THREE.Vector3(),
    };

    controls.addEventListener("start", () => {
      flyTo.active = false;
    });

    simRef.current = {
      scene,
      camera,
      renderer,
      controls,
      nodeMap: new Map(),
      simNodes: [],
      simEdges: [],
      glowTex,
      sphereGeo,
      ringGeo,
      flowPoints,
      flowPositions,
      flyTo,
    };

    // Pointer interaction: hover raycasting, 3D node dragging, click selection
    const raycaster = new THREE.Raycaster();
    raycaster.params.Line = { threshold: 4.5 };
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const planeIntersect = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();

    let draggedNodeId: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let pointerMoved = false;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      pointerMoved = false;
      updatePointerNdc(e.clientX, e.clientY);

      const sim = simRef.current;
      if (!sim) return;

      raycaster.setFromCamera(pointerNdc, camera);
      const meshes = sim.simNodes.map((n) => n.coreMesh);
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.nodeId as string | undefined;
        const simNode = hitId ? sim.nodeMap.get(hitId) : undefined;
        if (simNode) {
          draggedNodeId = simNode.id;
          controls.enabled = false;
          flyTo.active = false;
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), simNode.pos);
          if (raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
            dragOffset.copy(simNode.pos).sub(planeIntersect);
          } else {
            dragOffset.set(0, 0, 0);
          }
          renderer.domElement.style.cursor = "grabbing";
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const sim = simRef.current;
      if (!sim) return;

      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        pointerMoved = true;
      }

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      if (draggedNodeId) {
        const simNode = sim.nodeMap.get(draggedNodeId);
        if (simNode && raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
          simNode.pos.copy(planeIntersect).add(dragOffset);
          simNode.vel.set(0, 0, 0);
        }
        return;
      }

      // Hover detection: nodes first, then edges
      const meshes = sim.simNodes.map((n) => n.coreMesh);
      const nodeHits = raycaster.intersectObjects(meshes, false);
      if (nodeHits.length > 0) {
        const hitId = nodeHits[0].object.userData.nodeId as string;
        if (stateRef.current.hoveredNodeId !== hitId) {
          stateRef.current.onHoverNode(hitId);
        }
        if (stateRef.current.hoveredEdgeIdx !== null) {
          stateRef.current.onHoverEdge(null);
        }
        renderer.domElement.style.cursor = "pointer";
        return;
      }

      if (stateRef.current.hoveredNodeId !== null) {
        stateRef.current.onHoverNode(null);
      }

      const lines = sim.simEdges.map((edge) => edge.line);
      const edgeHits = raycaster.intersectObjects(lines, false);
      if (edgeHits.length > 0) {
        const hitIdx = edgeHits[0].object.userData.edgeIdx as number;
        if (stateRef.current.hoveredEdgeIdx !== hitIdx) {
          stateRef.current.onHoverEdge(hitIdx);
        }
        renderer.domElement.style.cursor = "pointer";
      } else {
        if (stateRef.current.hoveredEdgeIdx !== null) {
          stateRef.current.onHoverEdge(null);
        }
        renderer.domElement.style.cursor = "grab";
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const sim = simRef.current;
      if (draggedNodeId) {
        draggedNodeId = null;
        controls.enabled = true;
        renderer.domElement.style.cursor = "grab";
      }

      if (!pointerMoved && sim) {
        updatePointerNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const meshes = sim.simNodes.map((n) => n.coreMesh);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.nodeId as string;
          const next = stateRef.current.selectedNodeId === hitId ? null : hitId;
          stateRef.current.onSelectNode(next);
        } else {
          stateRef.current.onSelectNode(null);
        }
      }
    };

    const handlePointerLeave = () => {
      if (stateRef.current.hoveredNodeId !== null) {
        stateRef.current.onHoverNode(null);
      }
      if (stateRef.current.hoveredEdgeIdx !== null) {
        stateRef.current.onHoverEdge(null);
      }
    };

    const domEl = renderer.domElement;
    domEl.style.cursor = "grab";
    domEl.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    domEl.addEventListener("pointerleave", handlePointerLeave);

    // ResizeObserver for crisp layout when sidebar/inspector opens or closes
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Physics + Render loop
    let animId = 0;
    let lastTime = performance.now();
    const diffVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      if (!sim) return;

      const { simNodes, simEdges, nodeMap } = sim;
      const {
        focusNodeId: fId,
        neighborSet: nSet,
        pathNodeIds: pNodes,
        pathEdgeIndices: pEdges,
        hoveredEdgeIdx: hEdgeIdx,
        selectedNodeId: sId,
        hoveredNodeId: hId,
      } = stateRef.current;
      const hasPathMode = Boolean(pNodes && pNodes.size > 0);

      // 1. 3D Force-Directed Physics Step (stronger charge repulsion, wider link distance, per-node collision)
      const count = simNodes.length;
      const repulsion = 14500;
      const springRest = 120;
      const springK = 2.0;
      const gravity = 0.28;
      const damping = Math.pow(0.055, dt); // smooth frame-rate independent damping

      for (let i = 0; i < count; i++) {
        const a = simNodes[i];
        if (a.id === draggedNodeId) continue;

        // Gentle center gravity
        a.vel.x += -a.pos.x * gravity * dt;
        a.vel.y += -a.pos.y * gravity * dt;
        a.vel.z += -a.pos.z * gravity * dt;

        for (let j = i + 1; j < count; j++) {
          const b = simNodes[j];
          diffVec.subVectors(a.pos, b.pos);
          let distSq = diffVec.lengthSq();
          if (distSq < 0.25) {
            diffVec.set(
              (i % 2 === 0 ? 1 : -1) * 0.5,
              (j % 2 === 0 ? 1 : -1) * 0.5,
              ((i + j) % 2 === 0 ? 1 : -1) * 0.5
            );
            distSq = diffVec.lengthSq();
          }
          const dist = Math.sqrt(distSq);
          diffVec.divideScalar(dist);

          // Collision radius based on node sizes so spheres & labels never clump or overlap
          const minCollisionDist = (a.baseRadius + b.baseRadius) * 4.2 + 26;
          let force = repulsion / distSq;
          if (dist < minCollisionDist) {
            force += (minCollisionDist - dist) * 2.4;
          }

          const impulse = force * dt;
          if (a.id !== draggedNodeId) a.vel.addScaledVector(diffVec, impulse);
          if (b.id !== draggedNodeId) b.vel.addScaledVector(diffVec, -impulse);
        }
      }

      // Edge spring attraction
      for (const e of simEdges) {
        const a = nodeMap.get(e.sourceId);
        const b = nodeMap.get(e.targetId);
        if (!a || !b) continue;
        diffVec.subVectors(b.pos, a.pos);
        const dist = Math.max(0.5, diffVec.length());
        const weightBoost = Math.min(2.1, 1 + Math.log10(Math.max(1, e.weight)) * 0.45);
        const targetRest = springRest / weightBoost;
        const disp = dist - targetRest;
        const force = disp * springK * weightBoost * dt;
        diffVec.divideScalar(dist);

        if (a.id !== draggedNodeId) a.vel.addScaledVector(diffVec, force);
        if (b.id !== draggedNodeId) b.vel.addScaledVector(diffVec, -force);
      }

      // Integrate positions
      for (const n of simNodes) {
        if (n.id !== draggedNodeId) {
          n.vel.multiplyScalar(damping);
          const speed = n.vel.length();
          if (speed > 260) n.vel.multiplyScalar(260 / speed);
          n.pos.addScaledVector(n.vel, dt);
        }
        n.group.position.copy(n.pos);
      }

      // 2. Fluid Hover-to-Highlight & Shortest-Path Lerp on Nodes
      const lerpAlpha = Math.min(1, dt * 10.5);
      for (const n of simNodes) {
        const isOnPath = hasPathMode && Boolean(pNodes?.has(n.id));
        const isPrimary = n.id === fId;
        const isNeighbor = nSet.has(n.id);
        const isSelectedOrHovered = n.id === sId || n.id === hId || isOnPath;

        let targetOpacity = 1.0;
        let targetScale = 1.0;
        let targetEmissive = 0.48;
        let targetGlow = 0.52;

        if (hasPathMode) {
          if (isOnPath) {
            targetOpacity = 1.0;
            targetScale = isPrimary ? 1.28 : 1.2;
            targetEmissive = 1.3;
            targetGlow = 0.98;
          } else {
            targetOpacity = 0.1;
            targetScale = 0.78;
            targetEmissive = 0.12;
            targetGlow = 0.05;
          }
        } else if (fId !== null) {
          if (isPrimary) {
            targetOpacity = 1.0;
            targetScale = 1.24;
            targetEmissive = 1.2;
            targetGlow = 0.95;
          } else if (isNeighbor) {
            targetOpacity = 1.0;
            targetScale = 1.12;
            targetEmissive = 0.85;
            targetGlow = 0.78;
          } else {
            targetOpacity = 0.14;
            targetScale = 0.82;
            targetEmissive = 0.15;
            targetGlow = 0.08;
          }
        }

        n.currentOpacity += (targetOpacity - n.currentOpacity) * lerpAlpha;
        n.currentScale += (targetScale - n.currentScale) * lerpAlpha;
        n.currentEmissive += (targetEmissive - n.currentEmissive) * lerpAlpha;
        n.currentGlow += (targetGlow - n.currentGlow) * lerpAlpha;

        const r = n.baseRadius * n.currentScale;
        n.coreMesh.scale.setScalar(r);
        n.coreMesh.material.opacity = n.currentOpacity;
        n.coreMesh.material.emissiveIntensity = n.currentEmissive;

        n.glowSprite.scale.setScalar(r * 4.4);
        n.glowSprite.material.opacity = n.currentGlow;

        n.labelSprite.position.set(0, -(r + 6.8), 0);
        // Scale and fade labels subtly based on camera distance (full detail on active/neighbors)
        const camDist = camera.position.distanceTo(n.group.position);
        const distFactor =
          isPrimary || isNeighbor
            ? 1.0
            : THREE.MathUtils.clamp(1.18 - (camDist - 220) / 520, 0.35, 1.0);
        const labelOpacity =
          fId !== null && !isNeighbor
            ? Math.max(0.06, n.currentOpacity)
            : Math.max(0.18, n.currentOpacity * distFactor);
        n.labelSprite.material.opacity = labelOpacity;
        const labelZoomScale = isPrimary ? 1.12 : THREE.MathUtils.clamp(0.75 + 180 / Math.max(120, camDist), 0.78, 1.12);
        n.labelSprite.scale.set(
          n.labelBaseScale.x * labelZoomScale,
          n.labelBaseScale.y * labelZoomScale,
          1
        );

        n.ringMesh.visible = isSelectedOrHovered || n.ringMesh.material.opacity > 0.02;
        const ringTarget = isSelectedOrHovered ? 0.9 : 0;
        n.ringMesh.material.opacity += (ringTarget - n.ringMesh.material.opacity) * lerpAlpha;
        n.ringMesh.scale.setScalar(r);
        n.ringMesh.rotation.z += dt * 1.1;
        n.ringMesh.rotation.x = Math.sin(now * 0.0012) * 0.45;
      }

      // 3. Curved Edge Geometry Updates, Highlight Lerp & Directional Flow Particles
      let particleCount = 0;
      const timeSec = now * 0.001;

      for (const e of simEdges) {
        const a = nodeMap.get(e.sourceId);
        const b = nodeMap.get(e.targetId);
        if (!a || !b) continue;

        midVec.addVectors(a.pos, b.pos).multiplyScalar(0.5);
        const chordLen = a.pos.distanceTo(b.pos);
        e.controlPoint.copy(midVec).addScaledVector(e.curveNormal, chordLen * e.curvature);

        const posAttr = e.line.geometry.getAttribute("position") as THREE.BufferAttribute;
        for (let s = 0; s <= CURVE_SEGMENTS; s++) {
          const t = s / CURVE_SEGMENTS;
          const invT = 1 - t;
          const x = invT * invT * a.pos.x + 2 * invT * t * e.controlPoint.x + t * t * b.pos.x;
          const y = invT * invT * a.pos.y + 2 * invT * t * e.controlPoint.y + t * t * b.pos.y;
          const z = invT * invT * a.pos.z + 2 * invT * t * e.controlPoint.z + t * t * b.pos.z;
          posAttr.setXYZ(s, x, y, z);
        }
        posAttr.needsUpdate = true;

        const isOnPathEdge = hasPathMode && Boolean(pEdges?.has(e.index));
        const isEdgeHovered = hEdgeIdx === e.index;
        const isFocusConnected =
          !hasPathMode && fId !== null && (e.sourceId === fId || e.targetId === fId);
        const isHighlighted = hasPathMode ? isOnPathEdge : isEdgeHovered || isFocusConnected;
        const isDimmed = hasPathMode ? !isOnPathEdge : fId !== null && !isHighlighted;

        const isLightTheme = stateRef.current.theme === "light";
        const targetOpacity = isHighlighted ? 0.94 : isDimmed ? 0.05 : isLightTheme ? 0.28 : 0.18;
        const targetColor = isOnPathEdge
          ? PATH_EDGE_COLOR
          : isHighlighted
            ? HIGHLIGHT_EDGE_COLOR
            : isDimmed
              ? (isLightTheme ? LIGHT_DIM_EDGE_COLOR : DIM_EDGE_COLOR)
              : (isLightTheme ? LIGHT_BASE_EDGE_COLOR : BASE_EDGE_COLOR);

        e.currentOpacity += (targetOpacity - e.currentOpacity) * lerpAlpha;
        e.currentHighlight += ((isHighlighted ? 1 : 0) - e.currentHighlight) * lerpAlpha;
        e.color.lerp(targetColor, lerpAlpha);

        e.line.material.opacity = e.currentOpacity;
        e.line.material.color.copy(e.color);

        if (e.labelSprite) {
          // Place label at midpoint of the quadratic bezier curve (t = 0.5)
          e.labelSprite.position.set(
            0.25 * a.pos.x + 0.5 * e.controlPoint.x + 0.25 * b.pos.x,
            0.25 * a.pos.y + 0.5 * e.controlPoint.y + 0.25 * b.pos.y + 2.8,
            0.25 * a.pos.z + 0.5 * e.controlPoint.z + 0.25 * b.pos.z
          );
          const labelTarget = isHighlighted ? 0.96 : 0;
          e.labelSprite.material.opacity +=
            (labelTarget - e.labelSprite.material.opacity) * lerpAlpha;
          e.labelSprite.visible = e.labelSprite.material.opacity > 0.03;
        }

        // Emit animated directional light particles along the curved Bezier arc
        if (e.currentHighlight > 0.08 && particleCount + PARTICLES_PER_EDGE <= MAX_FLOW_PARTICLES) {
          const speed = 0.42 + Math.min(0.45, Math.log10(Math.max(1, e.weight)) * 0.15);
          for (let p = 0; p < PARTICLES_PER_EDGE; p++) {
            const t = (timeSec * speed + p / PARTICLES_PER_EDGE + e.index * 0.13) % 1;
            const invT = 1 - t;
            const px = invT * invT * a.pos.x + 2 * invT * t * e.controlPoint.x + t * t * b.pos.x;
            const py = invT * invT * a.pos.y + 2 * invT * t * e.controlPoint.y + t * t * b.pos.y;
            const pz = invT * invT * a.pos.z + 2 * invT * t * e.controlPoint.z + t * t * b.pos.z;
            flowPositions[particleCount * 3] = px;
            flowPositions[particleCount * 3 + 1] = py;
            flowPositions[particleCount * 3 + 2] = pz;
            particleCount++;
          }
        }
      }

      const flowAttr = sim.flowPoints.geometry.getAttribute("position") as THREE.BufferAttribute;
      flowAttr.needsUpdate = true;
      sim.flowPoints.geometry.setDrawRange(0, particleCount);

      // 4. Smooth Camera Fly-To Animation
      if (sim.flyTo.active) {
        sim.flyTo.progress = Math.min(1, sim.flyTo.progress + dt / 0.65);
        const ease = 1 - Math.pow(1 - sim.flyTo.progress, 3);
        camera.position.lerpVectors(sim.flyTo.startCam, sim.flyTo.endCam, ease);
        controls.target.lerpVectors(sim.flyTo.startTarget, sim.flyTo.endTarget, ease);
        if (sim.flyTo.progress >= 1) {
          sim.flyTo.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      domEl.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      domEl.removeEventListener("pointerleave", handlePointerLeave);
      controls.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      flowGeo.dispose();
      flowMat.dispose();
      glowTex.dispose();
      particleTex.dispose();
      sphereGeo.dispose();
      ringGeo.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
      simRef.current = null;
    };
  }, []);

  // Sync nodes & edges into the Three.js scene when filtered graph changes
  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;

    const { scene, nodeMap, glowTex, sphereGeo, ringGeo } = sim;

    // Remove old edges
    for (const e of sim.simEdges) {
      scene.remove(e.line);
      e.line.geometry.dispose();
      e.line.material.dispose();
      if (e.labelSprite) {
        scene.remove(e.labelSprite);
        e.labelSprite.material.map?.dispose();
        e.labelSprite.material.dispose();
      }
    }
    sim.simEdges = [];

    // Compute degree for subtle size scaling
    const degreeMap = new Map<string, number>();
    for (const edge of edges) {
      degreeMap.set(edge.source, (degreeMap.get(edge.source) || 0) + 1);
      degreeMap.set(edge.target, (degreeMap.get(edge.target) || 0) + 1);
    }

    const nextIds = new Set(nodes.map((n) => n.id));
    // Remove nodes no longer visible
    for (const [id, existing] of nodeMap.entries()) {
      if (!nextIds.has(id)) {
        scene.remove(existing.group);
        existing.coreMesh.material.dispose();
        existing.glowSprite.material.dispose();
        existing.ringMesh.material.dispose();
        existing.labelSprite.material.map?.dispose();
        existing.labelSprite.material.dispose();
        nodeMap.delete(id);
      }
    }

    // Add or update nodes, preserving settled positions for existing nodes
    const nextSimNodes: SimNode[] = [];
    nodes.forEach((node, idx) => {
      const existing = nodeMap.get(node.id);
      const styling = typeColors[node.type] || typeColors.person;
      const deg = degreeMap.get(node.id) || 0;
      const baseRadius =
        (node.type === "person" ? 7.2 : 5.8) + Math.min(3.4, Math.sqrt(deg) * 0.75);

      if (existing) {
        existing.data = node;
        existing.baseRadius = baseRadius;
        nextSimNodes.push(existing);
        return;
      }

      // Deterministic 3D Fibonacci-sphere initialization with generous spread
      const phi = Math.acos(1 - (2 * (idx + 0.5)) / Math.max(1, nodes.length));
      const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
      const radius = 75 + Math.sqrt(idx + 1) * 32;
      const pos = new THREE.Vector3(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi)
      );

      const accentColor = new THREE.Color(styling.accent);
      const group = new THREE.Group();
      group.position.copy(pos);

      const coreMat = new THREE.MeshPhysicalMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.42,
        roughness: 0.18,
        metalness: 0.1,
        clearcoat: 0.85,
        clearcoatRoughness: 0.15,
        ior: 1.45,
        transparent: true,
        opacity: 1,
      });
      const coreMesh = new THREE.Mesh(sphereGeo, coreMat);
      coreMesh.scale.setScalar(baseRadius);
      coreMesh.userData = { nodeId: node.id };
      group.add(coreMesh);

      const glowMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: accentColor,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glowSprite = new THREE.Sprite(glowMat);
      glowSprite.scale.setScalar(baseRadius * 4.4);
      group.add(glowSprite);

      const ringMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.scale.setScalar(baseRadius);
      ringMesh.visible = false;
      group.add(ringMesh);

      const { sprite: labelSprite, baseScale: labelBaseScale } = createNodeLabelSprite(
        node.label,
        styling.accent,
        stateRef.current.theme
      );
      labelSprite.position.set(0, -(baseRadius + 6.8), 0);
      group.add(labelSprite);

      scene.add(group);

      const simNode: SimNode = {
        id: node.id,
        data: node,
        pos,
        vel: new THREE.Vector3(),
        baseRadius,
        accentHex: styling.accent,
        accentColor,
        group,
        coreMesh,
        glowSprite,
        ringMesh,
        labelSprite,
        labelBaseScale,
        currentOpacity: 1,
        currentScale: 1,
        currentEmissive: 0.42,
        currentGlow: 0.52,
      };
      nodeMap.set(node.id, simNode);
      nextSimNodes.push(simNode);
    });

    sim.simNodes = nextSimNodes;

    // Create curved 3D edge arcs (curvature 0.18) & optional floating relationship labels
    const nextSimEdges: SimEdge[] = [];
    edges.forEach((edge, idx) => {
      const a = nodeMap.get(edge.source);
      const b = nodeMap.get(edge.target);
      if (!a || !b) return;

      // Deterministic perpendicular normal so multiple edges fan out gracefully
      const chord = new THREE.Vector3().subVectors(b.pos, a.pos);
      const refAxis =
        Math.abs(chord.y) > Math.abs(chord.x)
          ? new THREE.Vector3(1, 0, 0)
          : new THREE.Vector3(0, 1, 0);
      const curveNormal = new THREE.Vector3().crossVectors(chord, refAxis).normalize();
      if (curveNormal.lengthSq() < 0.01) curveNormal.set(0, 1, 0);
      const sign = idx % 2 === 0 ? 1 : -1;
      const curvature = 0.18 * sign;
      const controlPoint = new THREE.Vector3()
        .addVectors(a.pos, b.pos)
        .multiplyScalar(0.5)
        .addScaledVector(curveNormal, chord.length() * curvature);

      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array((CURVE_SEGMENTS + 1) * 3);
      for (let s = 0; s <= CURVE_SEGMENTS; s++) {
        const t = s / CURVE_SEGMENTS;
        const invT = 1 - t;
        positions[s * 3] = invT * invT * a.pos.x + 2 * invT * t * controlPoint.x + t * t * b.pos.x;
        positions[s * 3 + 1] = invT * invT * a.pos.y + 2 * invT * t * controlPoint.y + t * t * b.pos.y;
        positions[s * 3 + 2] = invT * invT * a.pos.z + 2 * invT * t * controlPoint.z + t * t * b.pos.z;
      }
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.LineBasicMaterial({
        color: BASE_EDGE_COLOR.clone(),
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.userData = { edgeIdx: idx };
      scene.add(line);

      let labelSprite: THREE.Sprite | null = null;
      if (edge.label) {
        labelSprite = createEdgeLabelSprite(edge.label);
        scene.add(labelSprite);
      }

      nextSimEdges.push({
        index: idx,
        sourceId: edge.source,
        targetId: edge.target,
        weight: edge.weight || 1,
        label: edge.label || "",
        curvature,
        curveNormal,
        controlPoint,
        line,
        labelSprite,
        currentOpacity: 0.18,
        currentHighlight: 0,
        color: BASE_EDGE_COLOR.clone(),
      });
    });

    sim.simEdges = nextSimEdges;
  }, [nodes, edges, typeColors]);

  // Smooth camera fly-to when an entity is selected
  useEffect(() => {
    const sim = simRef.current;
    if (!sim || !selectedNodeId) return;

    const targetNode = sim.nodeMap.get(selectedNodeId);
    if (!targetNode) return;

    const dir = new THREE.Vector3().subVectors(sim.camera.position, sim.controls.target);
    if (dir.lengthSq() < 1) dir.set(0, 0.2, 1);
    dir.normalize();

    sim.flyTo.startCam.copy(sim.camera.position);
    sim.flyTo.startTarget.copy(sim.controls.target);
    sim.flyTo.endTarget.copy(targetNode.pos);
    sim.flyTo.endCam.copy(targetNode.pos).addScaledVector(dir, 118);
    sim.flyTo.progress = 0;
    sim.flyTo.active = true;
  }, [selectedNodeId]);

  // Reset camera & reheat 3D physics when resetSignal increments
  useEffect(() => {
    const sim = simRef.current;
    if (!sim || resetSignal === 0) return;

    sim.flyTo.startCam.copy(sim.camera.position);
    sim.flyTo.startTarget.copy(sim.controls.target);
    sim.flyTo.endCam.copy(DEFAULT_CAMERA_POS);
    sim.flyTo.endTarget.set(0, 0, 0);
    sim.flyTo.progress = 0;
    sim.flyTo.active = true;

    sim.simNodes.forEach((n, idx) => {
      const angle = idx * 2.39996323;
      n.vel.set(Math.cos(angle) * 28, Math.sin(angle) * 28, ((idx % 3) - 1) * 24);
    });
  }, [resetSignal]);

  // HUD Zoom In / Zoom Out buttons
  useEffect(() => {
    const sim = simRef.current;
    if (!sim || !zoomAction) return;

    const offset = new THREE.Vector3().subVectors(sim.camera.position, sim.controls.target);
    const nextDist = Math.min(950, Math.max(48, offset.length() * zoomAction.factor));
    offset.normalize().multiplyScalar(nextDist);

    sim.flyTo.startCam.copy(sim.camera.position);
    sim.flyTo.startTarget.copy(sim.controls.target);
    sim.flyTo.endTarget.copy(sim.controls.target);
    sim.flyTo.endCam.copy(sim.controls.target).add(offset);
    sim.flyTo.progress = 0;
    sim.flyTo.active = true;
  }, [zoomAction]);

  // Sync WebGL scene background, fog, and node label pills when theme toggles
  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;
    const isLight = theme === "light";
    sim.scene.background = new THREE.Color(isLight ? "#F8FAFC" : "#09090B");
    sim.scene.fog = new THREE.FogExp2(isLight ? 0xf8fafc : 0x09090b, isLight ? 0.00105 : 0.00145);

    for (const n of sim.simNodes) {
      const oldPos = n.labelSprite.position.clone();
      n.group.remove(n.labelSprite);
      n.labelSprite.material.map?.dispose();
      n.labelSprite.material.dispose();

      const { sprite: nextSprite, baseScale } = createNodeLabelSprite(
        n.data.label,
        n.accentHex,
        theme
      );
      nextSprite.position.copy(oldPos);
      n.group.add(nextSprite);
      n.labelSprite = nextSprite;
      n.labelBaseScale = baseScale;
    }
  }, [theme]);

  return <div ref={containerRef} className="w-full h-full relative select-none touch-none" />;
};
