import React, { useState } from 'react';
import { HexCell, Faction, FactionId, SelectionState } from '../types';
import { sound } from '../audio';
import { Shield, Sword, Flag, Castle, Trees, ArrowUpRight } from 'lucide-react';

interface HexGridProps {
  grid: HexCell[];
  factions: Record<FactionId, Faction>;
  selection: SelectionState;
  onCellClick: (id: string) => void;
  soundEnabled: boolean;
}

export const HexGrid: React.FC<HexGridProps> = ({
  grid,
  factions,
  selection,
  onCellClick,
  soundEnabled,
}) => {
  const [hoveredCellId, setHoveredCellId] = useState<string | null>(null);

  // Hex size configurations
  const hexSize = 42; // Radius of a single hexagon
  const colSpacing = hexSize * Math.sqrt(3);
  const rowSpacing = hexSize * 1.5;

  // Find map dimensions to dynamically adjust SVG dimensions and center it
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  const hexCoords = grid.map((cell) => {
    const cx = cell.col * colSpacing + (cell.row % 2 === 1 ? colSpacing / 2 : 0);
    const cy = cell.row * rowSpacing;
    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;
    return { cell, cx, cy };
  });

  const padding = hexSize * 1.5;
  const width = Math.max(800, maxX - minX + padding * 2);
  const height = Math.max(500, maxY - minY + padding * 2);

  // Center alignment offset
  const offsetX = padding - minX;
  const offsetY = padding - minY;

  // Helper to compile vertices for polygon path
  const getHexPoints = (cx: number, cy: number, size: number) => {
    const points = [];
    for (let i = 0; i < 6; i++) {
      const angleRad = (Math.PI / 180) * (60 * i - 30);
      const x = cx + size * Math.cos(angleRad);
      const y = cy + size * Math.sin(angleRad);
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return points.join(' ');
  };

  const handleCellSelect = (id: string, isTarget: boolean, isMountain: boolean) => {
    if (isMountain && !isTarget) return; // Cannot click impassable mountains unless special
    if (soundEnabled) {
      sound.playClick();
    }
    onCellClick(id);
  };

  // Get active hovered cell details
  const hoveredCell = grid.find((c) => c.id === hoveredCellId);

  return (
    <div className="relative w-full flex flex-col items-center">
      {/* Interactive Legend / Heading */}
      <div className="flex flex-wrap gap-4 items-center justify-center mb-4 bg-slate-900/60 p-3 rounded-xl border border-slate-700/50 backdrop-blur-md w-full">
        <div className="text-xs text-slate-400 font-mono tracking-wider uppercase mr-2">地形・要塞:</div>
        <div className="flex items-center gap-1.5 text-xs text-slate-200">
          <span className="w-3.5 h-3.5 bg-slate-800 border border-slate-600 rounded"></span> 平原 (通常)
        </div>
        <div className="flex items-center gap-1.5 text-xs text-amber-400">
          <Flag className="w-3.5 h-3.5" /> 旗 (領土＋資源)
        </div>
        <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-semibold">
          <Castle className="w-3.5 h-3.5" /> 本部 (防衛力強)
        </div>
        <div className="flex items-center gap-1.5 text-xs text-emerald-400">
          <Trees className="w-3.5 h-3.5" /> 森林 (防衛+2強化)
        </div>
        <div className="flex items-center gap-1.5 text-xs text-rose-500">
          <span className="inline-block w-3.5 h-1.5 bg-gradient-to-r from-red-500 to-amber-500 border border-red-700 rounded-sm"></span> 山脈 (通行不能)
        </div>
      </div>

      <div className="relative w-full overflow-x-auto p-2 bg-slate-950/80 rounded-2xl border border-slate-800 shadow-2xl max-h-[600px] flex justify-center items-center scrollbar-thin scrollbar-thumb-slate-800">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="user-select-none select-none max-w-full drop-shadow-xl p-2 transition-all duration-300"
          style={{ minWidth: '700px' }}
        >
          {/* Definitions for glows & patterns */}
          <defs>
            <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="unit-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <radialGradient id="hex-center" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.15)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
          </defs>

          {/* Render Connections / Borders / Paths first to keep under tiles */}
          {selection.selectedId &&
            hexCoords
              .filter(({ cell }) => selection.targetIds.includes(cell.id))
              .map(({ cell, cx, cy }) => {
                const origin = hexCoords.find((hc) => hc.cell.id === selection.selectedId);
                if (!origin) return null;
                const fx = origin.cx + offsetX;
                const fy = origin.cy + offsetY;
                const tx = cx + offsetX;
                const ty = cy + offsetY;

                return (
                  <g key={`path-${cell.id}`}>
                    {/* Pulsing action line connecting selection */}
                    <line
                      x1={fx}
                      y1={fy}
                      x2={tx}
                      y2={ty}
                      stroke={factions.player.color}
                      strokeWidth={4}
                      strokeDasharray="6 4"
                      className="animate-[dash_1.5s_linear_infinite]"
                      opacity={0.7}
                    />
                    <circle
                      cx={tx}
                      cy={ty}
                      r={6}
                      fill={factions.player.color}
                      className="animate-ping"
                      opacity={0.8}
                    />
                  </g>
                );
              })}

          {/* Hex cells */}
          {hexCoords.map(({ cell, cx, cy }) => {
            const rx = cx + offsetX;
            const ry = cy + offsetY;
            const faction = factions[cell.ownerId];

            const isSelected = selection.selectedId === cell.id;
            const isTarget = selection.targetIds.includes(cell.id);
            const isHovered = hoveredCellId === cell.id;

            // Compute visual aesthetics based on terrain type and faction ownership
            let fill = '#0a0f1d'; // default deep space/navy
            let stroke = '#1e293b'; // standard subtle border
            let strokeWidth = 1.5;

            if (cell.type === 'mountain') {
              fill = '#1e293a'; // Rugged stone dark slate background
              stroke = '#475569'; // Distinct slate mountain rim border
              strokeWidth = 2.0;
            } else if (cell.ownerId !== 'neutral') {
              // どの種類のタイルも、誰かの土地になれば、その勢力の色をベースにする！
              fill = faction.color;
              stroke = faction.accentColor;
              strokeWidth = cell.type === 'capital' ? 3.0 : 2.2;
            } else {
              // 中立（neutral）の土地
              if (cell.type === 'forest') {
                fill = '#052e16'; // 森の中立ダークグリーン
                stroke = '#047857';
                strokeWidth = 1.8;
              } else if (cell.type === 'flag') {
                fill = '#1c1917'; // 旗の中立ウォームブロンズ
                stroke = '#fbbf24';
                strokeWidth = 2.0;
              } else if (cell.type === 'capital') {
                fill = '#0b0f19'; // 首都
                stroke = '#64748b';
                strokeWidth = 2.5;
              } else {
                // 平原の中立
                fill = '#0a0f1d';
                stroke = '#1e293b';
                strokeWidth = 1.5;
              }
            }

            // Highlighting based on user interaction states
            if (isTarget) {
              stroke = '#f43f5e'; // Highlight targets in neon-red/crimson for sword clashing
              strokeWidth = 3;
            }

            if (isSelected) {
              stroke = '#38bdf8'; // Sky glow for origin selection
              strokeWidth = 4.5;
            }

            return (
              <g
                key={cell.id}
                id={`hex-cell-${cell.id}`}
                className="cursor-pointer group transition-all duration-300"
                onClick={() => handleCellSelect(cell.id, isTarget, cell.type === 'mountain')}
                onMouseEnter={() => setHoveredCellId(cell.id)}
                onMouseLeave={() => setHoveredCellId(null)}
              >
                {/* Visual shadow layer under selected or active cells */}
                {(isSelected || isTarget) && (
                  <polygon
                    points={getHexPoints(rx, ry, hexSize + 3)}
                    fill="none"
                    stroke={isSelected ? '#38bdf8' : '#f43f5e'}
                    strokeWidth={isSelected ? 6 : 4}
                    opacity={0.6}
                    filter="url(#neon-glow)"
                    className="animate-pulse"
                  />
                )}

                {/* Main Hexagon Body */}
                <polygon
                  points={getHexPoints(rx, ry, hexSize)}
                  fill={fill}
                  fillOpacity={
                    cell.type === 'mountain'
                      ? 0.95
                      : cell.ownerId === 'neutral'
                      ? 0.85
                      : 0.4
                  }
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  className="transition-all duration-300 group-hover:fill-opacity-95"
                />

                {/* Inner border ring representing faction ownership (Prevents confusion completely) */}
                {cell.ownerId !== 'neutral' && cell.type !== 'mountain' && (
                  <polygon
                    points={getHexPoints(rx, ry, hexSize - 3.5)}
                    fill="none"
                    stroke={faction.color}
                    strokeWidth={2.0}
                    opacity={0.8}
                  />
                )}

                {/* Tactical glowing overlay for tiles */}
                {cell.ownerId !== 'neutral' && !isSelected && (
                  <polygon
                    points={getHexPoints(rx, ry, hexSize - 2)}
                    fill="url(#hex-center)"
                    opacity={0.7}
                  />
                )}

                {/* Sub-visual details depending on terrain type */}
                {cell.type === 'mountain' && (
                  <g className="pointer-events-none" transform="translate(0, 1)">
                    {/* Left Small Peak */}
                    <polygon
                      points={`${rx - 14},${ry + 10} ${rx - 6},${ry - 6} ${rx + 2},${ry + 10}`}
                      fill="#334155"
                      stroke="#1e293b"
                      strokeWidth={1.2}
                    />
                    {/* Right Small Peak */}
                    <polygon
                      points={`${rx - 2},${ry + 10} ${rx + 8},${ry - 3} ${rx + 18},${ry + 10}`}
                      fill="#1e293b"
                      stroke="#0f172a"
                      strokeWidth={1.2}
                    />
                    {/* Center Major Peak (Larger and highlighted) */}
                    <polygon
                      points={`${rx - 10},${ry + 12} ${rx + 2},${ry - 15} ${rx + 13},${ry + 12}`}
                      fill="#475569"
                      stroke="#1e293b"
                      strokeWidth={1.5}
                    />
                    {/* Snow Caps for major peak */}
                    <polygon
                      points={`${rx + 2},${ry - 15} ${rx - 2},${ry - 5} ${rx + 6},${ry - 5}`}
                      fill="#ffffff"
                      fillOpacity={0.95}
                    />
                    {/* Shading detail on the mountain slide to give it depth */}
                    <polygon
                      points={`${rx + 2},${ry - 15} ${rx + 13},${ry + 12} ${rx + 2},${ry + 12}`}
                      fill="#334155"
                      fillOpacity={0.5}
                    />
                  </g>
                )}

                {cell.type === 'forest' && (
                  <g transform={`translate(${rx}, ${ry - 5})`} className="pointer-events-none">
                    {/* Left pine tree */}
                    <g transform="translate(-8, 3) scale(0.8)">
                      <polygon points="0,-16 -8,-4 -4,-4 -11,8 11,8 4,-4 8,-4" fill="#065f46" stroke="#047857" strokeWidth={1} />
                      <rect x="-1" y="8" width="2" height="4" fill="#78350f" />
                    </g>
                    {/* Right pine tree */}
                    <g transform="translate(8, 3) scale(0.8)">
                      <polygon points="0,-16 -8,-4 -4,-4 -11,8 11,8 4,-4 8,-4" fill="#065f46" stroke="#047857" strokeWidth={1} />
                      <rect x="-1" y="8" width="2" height="4" fill="#78350f" />
                    </g>
                    {/* Main center pine tree (layered in front) */}
                    <g transform="translate(0, -2) scale(1.05)">
                      <polygon points="0,-16 -8,-4 -4,-4 -11,8 11,8 4,-4 8,-4" fill="#047857" stroke="#10b981" strokeWidth={1.2} />
                      <rect x="-1.5" y="8" width="3" height="4.5" fill="#78350f" />
                    </g>
                  </g>
                )}

                {cell.type === 'flag' && (
                  <g transform={`translate(${rx}, ${ry - 7})`} className="pointer-events-none">
                    {/* Golden altar base pad to signify high value */}
                    <ellipse cx={0} cy={14} rx={12} ry={5} fill="#1e293b" stroke="#fbbf24" strokeWidth={1.5} />
                    <ellipse cx={0} cy={12} rx={8} ry={3} fill="#fbbf24" fillOpacity={0.3} />
                    
                    {/* Sturdy flag pole */}
                    <line x1={-3} y1={14} x2={-3} y2={-13} stroke="#e2e8f0" strokeWidth={2.2} strokeLinecap="round" />
                    <line x1={-3} y1={14} x2={-3} y2={-13} stroke="#94a3b8" strokeWidth={0.8} strokeLinecap="round" />
                    {/* Pole top gold orb */}
                    <circle cx={-3} cy={-14} r={2} fill="#fbbf24" stroke="#d97706" strokeWidth={0.5} />

                    {/* Waved Double-pointed Banner cloth - takes on faction's exact colors */}
                    <path
                      d="M-2,-11 L12,-8 L6,-3 L12,2 L-2,-1 Z"
                      fill={cell.ownerId === 'neutral' ? '#fbbf24' : faction.color}
                      stroke={cell.ownerId === 'neutral' ? '#d97706' : faction.accentColor}
                      strokeWidth={1.2}
                      strokeLinejoin="round"
                    />
                    {/* Crown crest inside banner cloth */}
                    <path
                      d="M1,-6 L3,-4 L5,-6 L4,-2 L2,-2 Z"
                      fill="#ffffff"
                      opacity={0.8}
                    />
                  </g>
                )}

                {cell.type === 'capital' && (
                  <g transform={`translate(${rx}, ${ry - 5})`} className="pointer-events-none">
                    {/* Citadel Fort Ground Foundation */}
                    <ellipse cx={0} cy={10} rx={13} ry={5} fill="#1e293b" stroke={faction.accentColor} strokeWidth={1} />
                    
                    {/* Fortress Wall Center Tower */}
                    <rect x={-5} y={-8} width={10} height={17} fill={faction.color} stroke={faction.accentColor} strokeWidth={1.5} rx={1} />
                    {/* Side Towers */}
                    <rect x={-11} y={-3} width={4} height={12} fill={faction.color} stroke={faction.accentColor} strokeWidth={1.2} rx={0.5} />
                    <rect x={7} y={-3} width={4} height={12} fill={faction.color} stroke={faction.accentColor} strokeWidth={1.2} rx={0.5} />
                    
                    {/* Battlements details on center tower */}
                    <rect x={-5} y={-11} width={3} height={4} fill={faction.color} stroke={faction.accentColor} strokeWidth={1} rx={0.5} />
                    <rect x={2} y={-11} width={3} height={4} fill={faction.color} stroke={faction.accentColor} strokeWidth={1} rx={0.5} />
                    
                    {/* Inner Gold gate */}
                    <path d="M-2,9 L-2,4 C-2,2 2,2 2,4 L2,9 Z" fill="#fbbf24" stroke="#d97706" strokeWidth={1} />
                  </g>
                )}

                {/* Military strength badge (Units rating) / Label inside cell */}
                {cell.type !== 'mountain' && cell.units > 0 && (
                  <g transform={`translate(${rx}, ${ry + 14})`}>
                    <circle
                      cx={0}
                      cy={0}
                      r={10.5}
                      fill="#0b0f19"
                      stroke={cell.ownerId === 'neutral' ? '#64748b' : faction.accentColor}
                      strokeWidth={2}
                      filter="url(#unit-glow)"
                    />
                    <text
                      x={0}
                      y={3.8}
                      textAnchor="middle"
                      fill={cell.ownerId === 'neutral' ? '#94a3b8' : '#ffffff'}
                      fontSize="11px"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="bold"
                    >
                      {cell.units}
                    </text>
                  </g>
                )}

                {/* Subtle Coordinate labeling for tactile map feel */}
                {isHovered && (
                  <text
                    x={rx}
                    y={ry - 26}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9px"
                    fontFamily="monospace"
                    className="pointer-events-none"
                  >
                    ({cell.row},{cell.col})
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 領域詳細情報（マップの下に配置して重なりを防止） */}
      <div className="w-full mt-4 p-4 bg-slate-900/80 border border-slate-800 rounded-2xl shadow-xl backdrop-blur-md min-h-[140px] flex flex-col justify-center transition-all duration-300">
        {hoveredCell ? (
          <div className="flex flex-col md:grid md:grid-cols-12 gap-4 animate-fade-in">
            {/* 左側: 地形と名前 */}
            <div className="md:col-span-4 flex items-center gap-3 border-b md:border-b-0 md:border-r border-slate-800 pb-3 md:pb-0 md:pr-4">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 shrink-0 text-2xl flex items-center justify-center w-12 h-12">
                {hoveredCell.type === 'capital' && <Castle className="w-6 h-6 text-cyan-400" />}
                {hoveredCell.type === 'flag' && <Flag className="w-6 h-6 text-amber-400" />}
                {hoveredCell.type === 'mountain' && <span>⛰️</span>}
                {hoveredCell.type === 'forest' && <Trees className="w-6 h-6 text-emerald-400" />}
                {hoveredCell.type === 'plains' && <span className="text-slate-400 text-sm">⬜</span>}
              </div>
              <div className="overflow-hidden">
                <h4 className="font-extrabold text-white text-sm truncate flex items-center gap-1.5">
                  {hoveredCell.name}
                </h4>
                <div className="flex gap-2 text-[11px] text-slate-500 font-mono mt-0.5 whitespace-nowrap overflow-hidden truncate">
                  <span>座標:行 {hoveredCell.row}, 列 {hoveredCell.col}</span>
                  <span>•</span>
                  <span className={`${factions[hoveredCell.ownerId].textColor} font-bold`}>
                    {factions[hoveredCell.ownerId].name}
                  </span>
                </div>
              </div>
            </div>

            {/* 中央: 統計数値 */}
            <div className="md:col-span-5 grid grid-cols-3 gap-2 py-1">
              <div className="bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/60 flex flex-col items-center justify-center">
                <span className="text-[10px] text-slate-500 font-mono uppercase">駐留部隊</span>
                <span className="font-mono text-xs font-extrabold text-slate-200 mt-0.5">
                  {hoveredCell.type === 'mountain' ? 'N/A' : `${hoveredCell.units} 兵力`}
                </span>
              </div>
              <div className="bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/60 flex flex-col items-center justify-center">
                <span className="text-[10px] text-slate-500 font-mono uppercase">金収入</span>
                <span className="font-mono text-xs font-extrabold text-yellow-400 flex items-center gap-0.5 mt-0.5">
                  +{hoveredCell.type === 'capital' ? 3 : hoveredCell.type === 'flag' ? 8 : hoveredCell.type === 'forest' ? 1 : 1} 🫅
                </span>
              </div>
              <div className="bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/60 flex flex-col items-center justify-center">
                <span className="text-[10px] text-slate-500 font-mono uppercase">防御力補正</span>
                <span className="font-mono text-xs font-extrabold text-emerald-400 mt-0.5">
                  {hoveredCell.type === 'capital' ? '+4 (城壁)' : hoveredCell.type === 'forest' ? '+2 (森林)' : 'なし'}
                </span>
              </div>
            </div>

            {/* 右側: 作戦指南 */}
            <div className="md:col-span-3 flex items-center pl-2 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-4 text-[11px] text-slate-400 leading-normal md:min-h-[60px]">
              <p>
                {hoveredCell.type === 'mountain' ? (
                  '険しい山脈のため、部隊の通行や占領はできません。天然の防壁として機能します。'
                ) : hoveredCell.ownerId === 'player' ? (
                  '自領土です。選択して隣接セルへ進軍・攻撃するか、「部隊を増強」で守備を強められます。'
                ) : selection.targetIds.includes(hoveredCell.id) ? (
                  <span className="text-rose-400 font-bold flex items-center gap-1 animate-pulse">
                    ⚔️ 攻撃可能！ここをクリックして侵攻・部隊を移動できます。
                  </span>
                ) : (
                  '中立地域または他国領土です。自領土で隣接かつ部隊が2名以上いるタイルを選択後に攻撃できます。'
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-slate-500 flex flex-col items-center justify-center gap-1.5 animate-pulse">
            <span className="text-xl">🗺️</span>
            <p className="text-xs font-mono tracking-wider">
              マップ上のタイルにカーソルを合わせると、領域詳細・地形補正・戦略ガイダンスがここに表示されます。
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
