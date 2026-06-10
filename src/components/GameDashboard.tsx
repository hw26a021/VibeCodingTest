import React, { useRef, useEffect, useState } from 'react';
import { Faction, FactionId, HexCell, GameLog, SelectionState } from '../types';
import { sound } from '../audio';
import {
  Coins,
  Shield,
  Zap,
  Flag,
  RotateCcw,
  Volume2,
  VolumeX,
  PlusCircle,
  HelpCircle,
  Heart,
  BarChart2,
  BookOpen,
  Sword,
  TrendingUp,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface GameDashboardProps {
  factions: Record<FactionId, Faction>;
  grid: HexCell[];
  logs: GameLog[];
  currentTurn: number;
  maxTurns: number;
  status: 'start' | 'playing' | 'ai-turn' | 'game-over';
  winnerId: FactionId | null;
  selection: SelectionState;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onDeployUnits: (cellId: string) => void;
  onEndTurn: () => void;
  onResetGame: () => void;
  onShowGuide: () => void;
  children?: React.ReactNode;
}

export const GameDashboard: React.FC<GameDashboardProps> = ({
  factions,
  grid,
  logs,
  currentTurn,
  maxTurns,
  status,
  winnerId,
  selection,
  soundEnabled,
  onToggleSound,
  onDeployUnits,
  onEndTurn,
  onResetGame,
  onShowGuide,
  children,
}) => {
  const logEndRef = useRef<HTMLDivElement>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [logsExpanded, setLogsExpanded] = useState(true);

  // Auto-scroll action log to bottom when additions occur or when expanded
  useEffect(() => {
    if (logsExpanded && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, logsExpanded]);

  // Statistics calculation
  const totalPlayableCells = grid.filter((c) => c.type !== 'mountain').length;
  const territoryCounts = grid.reduce(
    (acc, cell) => {
      if (cell.type !== 'mountain') {
        acc[cell.ownerId] = (acc[cell.ownerId] || 0) + 1;
      }
      return acc;
    },
    {} as Record<FactionId, number>
  );

  const getPercent = (count: number) => {
    if (totalPlayableCells === 0) return 0;
    return Math.round((count / totalPlayableCells) * 100);
  };

  const selectedCell = grid.find((c) => c.id === selection.selectedId);
  const playerFaction = factions.player;

  // Cost to buy +2 troops on a cell
  const REINFORCE_COST = 8;
  const REINFORCE_AMOUNT = 2;
  const MAX_UNITS_PER_CELL = 20;

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 w-full max-w-7xl">
      {/* Dynamic Upper Metrics / Territory Share Bar */}
      <div className="col-span-12 bg-slate-900/60 ring-1 ring-slate-800/80 p-4 rounded-2xl backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-slate-950 px-4 py-2 rounded-xl border border-slate-800 flex flex-col items-center min-w-[100px]">
            <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">現在の時期</span>
            <span className="text-xl font-black text-amber-400 font-mono">
              {currentTurn} <span className="text-xs text-slate-400">/ {maxTurns} 期</span>
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-xs text-slate-400 font-semibold mb-1 flex items-center gap-1">
              <BarChart2 className="w-3.5 h-3.5 text-sky-400" />
              支配領土の比率 (山脈を除く {totalPlayableCells} タイル)
            </span>
            {/* Multi-segmented visual progress bar of territory ownership */}
            <div className="w-64 md:w-80 h-4 rounded-full bg-slate-950 flex overflow-hidden border border-slate-800">
              {(Object.keys(factions) as FactionId[]).map((fId) => {
                const count = territoryCounts[fId] || 0;
                const pct = getPercent(count);
                if (pct === 0) return null;
                return (
                  <div
                    key={fId}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: factions[fId].color,
                    }}
                    className="h-full transition-all duration-500 hover:brightness-125 cursor-help"
                    title={`${factions[fId].name}: ${pct}% (${count}箇所)`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onShowGuide}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 active:bg-slate-700/80 text-amber-400 border border-slate-700 rounded-xl transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            ルール説明
          </button>

          <button
            onClick={onToggleSound}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition cursor-pointer"
            title={soundEnabled ? '音声をミュートにする' : '音声をオンにする'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {!showConfirm ? (
            <button
              onClick={() => {
                sound.playClick?.();
                setShowConfirm(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-rose-950/40 hover:bg-rose-950/70 border border-rose-800 text-rose-300 rounded-xl transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              リセット
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-rose-900/60 animate-fade-in shrink-0">
              <span className="text-[11px] text-rose-400 font-bold">リセット？</span>
              <button
                onClick={() => {
                  sound.playClick?.();
                  onResetGame();
                  setShowConfirm(false);
                }}
                className="px-2 py-1 text-[10px] font-black bg-rose-600 hover:bg-rose-500 text-white rounded-md cursor-pointer transition uppercase"
              >
                はい
              </button>
              <button
                onClick={() => {
                  sound.playClick?.();
                  setShowConfirm(false);
                }}
                className="px-2 py-1 text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md cursor-pointer transition"
              >
                いいえ
              </button>
            </div>
          )}
        </div>
      </div>

      {/* LEFT: Factions lists / Status board (col-span-4) */}
      <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
        <div className="bg-slate-900/60 ring-1 ring-slate-800/80 p-5 rounded-2xl backdrop-blur-md flex flex-col gap-4">
          <h3 className="font-extrabold text-slate-200 text-xs tracking-wider uppercase border-b border-slate-800 pb-2.5 flex items-center justify-between">
            <span>各国の情勢</span>
            <span className="text-[10px] text-slate-500 normal-case font-mono">リアルタイム集計</span>
          </h3>

          <div className="flex flex-col gap-3">
            {(Object.keys(factions) as FactionId[])
              .filter((fId) => fId !== 'neutral')
              .map((fId) => {
                const fac = factions[fId];
                const territoryCount = territoryCounts[fId] || 0;
                const pct = getPercent(territoryCount);
                const isPlayer = fId === 'player';

                return (
                  <div
                    key={fId}
                    className={`p-3 rounded-xl border transition-all duration-300 flex flex-col gap-2 ${
                      fac.isEliminated
                        ? 'bg-slate-950/45 border-slate-950 text-slate-600 opacity-40 line-through'
                        : isPlayer
                        ? 'bg-slate-900 border-sky-800 shadow-md'
                        : 'bg-slate-950/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full ring-2 ring-offset-2 ring-offset-slate-950 animate-pulse"
                          style={{
                            backgroundColor: fac.color,
                            boxShadow: `0 0 8px ${fac.color}`,
                          }}
                        />
                        <span className={`font-bold text-sm ${isPlayer ? 'text-sky-300' : 'text-slate-200'}`}>
                          {fac.name} {isPlayer && <span className="text-[10px] bg-sky-950 text-sky-400 px-1.5 py-0.5 rounded border border-sky-800/80 ml-1">You</span>}
                        </span>
                      </div>

                      {/* Capital Status indicator */}
                      <span className="text-xs flex items-center gap-1 font-semibold">
                        {fac.isEliminated ? (
                          <span className="text-rose-500 text-[10px] px-1.5 py-0.5 bg-rose-950/20 border border-rose-950 rounded">
                            本部陥落
                          </span>
                        ) : (
                          <span className="text-cyan-400 text-[10px] px-1.5 py-0.5 bg-cyan-950/40 border border-cyan-800/50 rounded flex items-center gap-1">
                            <Heart className="w-2.5 h-2.5 text-cyan-400 fill-cyan-400" />
                            本部存続
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Stats Grid for this faction */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center justify-between bg-slate-900/40 p-1.5 rounded border border-slate-800/20">
                        <span className="text-slate-500 font-medium">保有特権:</span>
                        <span className="text-amber-400 font-bold flex items-center gap-0.5 font-mono">
                          {fac.gold} 🫅
                        </span>
                      </div>
                      <div className="flex items-center justify-between bg-slate-900/40 p-1.5 rounded border border-slate-800/20">
                        <span className="text-slate-500 font-medium">支配率:</span>
                        <span className="text-slate-300 font-bold font-mono">
                          {pct}% ({territoryCount}マス)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Tactical Actions Panel for currently selected tile */}
        <div className="bg-slate-900/60 ring-1 ring-slate-800/80 p-5 rounded-2xl backdrop-blur-md flex flex-col gap-4">
          <h3 className="font-extrabold text-slate-200 text-xs tracking-wider uppercase border-b border-slate-800 pb-2.5 flex items-center gap-1">
            <Zap className="w-4 h-4 text-sky-400 animate-pulse" />
            <span>戦術コマンド</span>
          </h3>

          {selectedCell ? (
            <div className="flex flex-col gap-3">
              <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">現在選択中の領域:</span>
                  <span className="text-xs text-slate-500 font-mono">ID: {selectedCell.id}</span>
                </div>
                <div className="text-sm font-bold text-sky-300 border-b border-slate-800 pb-2 mb-1 flex items-center justify-between">
                  <span>{selectedCell.name}</span>
                  <span className="text-xs bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-slate-400">
                    R:{selectedCell.row} C:{selectedCell.col}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 block">駐留部隊</span>
                    <span className="text-slate-100 font-extrabold font-mono text-sm">{selectedCell.units} 兵力</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">土地種別</span>
                    <span className="text-emerald-400 font-bold">
                      {selectedCell.type === 'capital' && '首都本部'}
                      {selectedCell.type === 'flag' && '戦術旗'}
                      {selectedCell.type === 'forest' && '森林地帯'}
                      {selectedCell.type === 'plains' && '平原'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Button: Reinforce / Deploy units */}
              {selectedCell.ownerId === 'player' ? (
                <div className="flex flex-col gap-2">
                  <button
                    disabled={
                      playerFaction.gold < REINFORCE_COST ||
                      selectedCell.units >= MAX_UNITS_PER_CELL ||
                      status !== 'playing'
                    }
                    onClick={() => onDeployUnits(selectedCell.id)}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-extrabold transition-all duration-300 cursor-pointer ${
                      playerFaction.gold < REINFORCE_COST || selectedCell.units >= MAX_UNITS_PER_CELL
                        ? 'bg-slate-950 border-slate-900 text-slate-500 cursor-not-allowed'
                        : 'bg-amber-600 hover:bg-amber-500 active:scale-98 border-amber-500 text-white shadow-lg shadow-amber-900/30'
                    }`}
                  >
                    <PlusCircle className="w-5 h-5" />
                    部隊を増強する (実費 8ゴールド)
                  </button>

                  <div className="text-[11px] text-slate-400 leading-normal bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/40">
                    {playerFaction.gold < REINFORCE_COST ? (
                      <span className="text-rose-400 font-semibold block">⚠️ ゴールドが不足しています。領土や旗を増やして経済力を強化しましょう。</span>
                    ) : selectedCell.units >= MAX_UNITS_PER_CELL ? (
                      <span className="text-rose-400 font-semibold block">⚠️ タイルの兵数上限({MAX_UNITS_PER_CELL})に達しています。</span>
                    ) : (
                      <span>
                        このタイルに <strong className="text-amber-400">+{REINFORCE_AMOUNT} 部隊</strong> を追加します 
                        (現在: {playerFaction.gold} ゴールド所持)。
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-rose-400 bg-rose-950/20 border border-rose-950/50 rounded-xl p-3">
                  この領域は他国の領土です。自部隊に隣接している場合は、自軍タイルをクリックした後に、ここを攻撃先として指定できます。
                </div>
              )}

              {/* Movement indicator helping text */}
              {selectedCell.ownerId === 'player' && selectedCell.units > 1 && (
                <div className="border border-sky-900/30 bg-sky-950/25 p-3 rounded-xl flex items-start gap-2 text-xs text-sky-300">
                  <Sword className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>進軍・攻撃の指示:</strong> マップ上の
                    <span className="text-red-400 font-bold mx-1">赤い点滅枠</span>の隣接ヘックスを直接タップすると、
                    1部隊を防衛に置いて残りの全部隊を率いて移動・突撃できます。
                  </div>
                </div>
              )}
              {selectedCell.ownerId === 'player' && selectedCell.units <= 1 && (
                <div className="border border-amber-900/30 bg-amber-950/25 p-3 rounded-xl text-xs text-amber-300 flex items-start gap-2">
                  <span className="shrink-0 text-amber-400">🛡️</span>
                  <span>
                    駐留が1部隊のときは移動できません。自軍を守るために最低1名の最低守備隊が必要です。
                    「部隊を増強する」で強固にしてから覇道を進めましょう。
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6 px-4 bg-slate-950/40 rounded-xl border border-slate-900 flex flex-col items-center justify-center gap-2">
              <span className="text-3xl text-slate-700 animate-pulse">🎯</span>
              <p className="text-xs text-slate-500 leading-relaxed">
                ヘックスマップ上であなたの領土（青）をクリックして部隊を選択すると、増強や移動等の指示が出せます。
              </p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT/BOTTOM: Game map (col-span-8) and logs below (split into map and log layout) */}
      <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
        {/* Render child elements of layout - Map is rendered in parent App.tsx */}
        <div className="bg-slate-900/40 p-4 rounded-2xl border border-slate-800 shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
              戦術局地戦略マップ
            </span>
            <div className="flex gap-2 text-[11px] text-slate-400 font-mono">
              <span>中立旗: {grid.filter((c) => c.type === 'flag' && c.ownerId === 'neutral').length}基</span>
              <span>•</span>
              <span>支配旗: {grid.filter((c) => c.type === 'flag' && c.ownerId !== 'neutral').length}/5基</span>
            </div>
          </div>

          {/* HexGrid insertion point */}
          <div className="flex justify-center items-center">
            {/* The actual board render is provided inside children */}
            {children}
          </div>
        </div>

        {/* Scrolling Action Tactical Log Panel */}
        <div className={`bg-slate-900/60 ring-1 ring-slate-800/80 p-5 rounded-2xl backdrop-blur-md flex flex-col gap-3 transition-all duration-300 ${logsExpanded ? 'min-h-[220px]' : 'min-h-0 pb-3'}`}>
          <h3
            onClick={() => {
              sound.playClick?.();
              setLogsExpanded(!logsExpanded);
            }}
            className={`font-extrabold text-slate-200 text-xs tracking-wider uppercase flex items-center justify-between cursor-pointer select-none py-1 hover:text-slate-100 transition ${
              logsExpanded ? 'border-b border-slate-800 pb-2.5' : ''
            }`}
          >
            <span className="flex items-center gap-1.5 text-amber-500">
              <TrendingUp className="w-4 h-4" />
              作戦実況記録 (戦況ログ)
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">全自動記録中</span>
              {logsExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </div>
          </h3>

          {logsExpanded && (
            <div className="flex-1 max-h-[200px] overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-slate-800 text-xs animate-fade-in">
              {logs.length === 0 ? (
                <p className="text-slate-600 text-center py-6 font-mono text-[11px]">
                  --- 命令待機中。旗を占領し領土を拡大していきましょう ---
                </p>
              ) : (
                logs.map((log) => {
                  let textStyle = 'text-slate-300';
                  let icon = '🛡️';

                  if (log.factionId === 'player') {
                    textStyle = 'text-sky-300 font-semibold bg-sky-950/20 px-2 py-1 rounded border border-sky-900/20';
                    icon = '🔵';
                  } else if (log.factionId === 'red') {
                    textStyle = 'text-rose-300 font-medium bg-rose-950/10 px-2 py-1 rounded border border-rose-900/10';
                    icon = '🔴';
                  } else if (log.factionId === 'green') {
                    textStyle = 'text-emerald-300 font-medium bg-emerald-950/10 px-2 py-1 rounded border border-emerald-900/10';
                    icon = '🟢';
                  } else if (log.factionId === 'yellow') {
                    textStyle = 'text-yellow-300 font-medium bg-yellow-950/10 px-2 py-1 rounded border border-yellow-900/10';
                    icon = '🟡';
                  } else if (log.factionId === 'neutral') {
                    textStyle = 'text-slate-400 bg-slate-950/20 px-2 py-1 rounded border border-slate-800/20';
                    icon = '⛰️';
                  }

                  return (
                    <div key={log.id} className={`flex items-start gap-2 leading-relaxed transition-all duration-300 ${textStyle}`}>
                      <span className="text-[10px] font-mono text-slate-500 mt-0.5 shrink-0 select-none">
                        第{log.turn}期:
                      </span>
                      <span className="shrink-0">{icon}</span>
                      <span className="flex-1">{log.message}</span>
                      <span className="text-[9px] text-slate-600 font-mono select-none mt-0.5 whitespace-nowrap">
                        {log.timestamp}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={logEndRef} />
            </div>
          )}

          {/* Massive, glorious, glowing END TURN button */}
          {status === 'playing' ? (
            <button
              onClick={onEndTurn}
              className="w-full mt-2 py-3 px-6 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-extrabold text-base tracking-widest rounded-xl shadow-xl shadow-indigo-950/40 active:scale-99 transition-all cursor-pointer border border-sky-400/40 uppercase relative overflow-hidden group flex items-center justify-center gap-2"
            >
              <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              <span>本ターンの戦略を完了（フェーズ終了）</span>
              <ArrowUpRight className="w-5 h-5 text-indigo-200 group-hover:translate-x-1 duration-200" />
            </button>
          ) : status === 'ai-turn' ? (
            <div className="w-full mt-2 py-3 px-6 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center gap-3 text-slate-400 font-bold text-center">
              {/* Strategic loader indicating AI calculation progress */}
              <div className="w-5 h-5 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
              <span>対抗勢力が戦術を策定及び進軍中...</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
