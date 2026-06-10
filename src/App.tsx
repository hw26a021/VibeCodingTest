import React, { useState, useEffect } from 'react';
import { GameState, HexCell, Faction, FactionId, GameLog, SelectionState, HexType } from './types';
import { HexGrid } from './components/HexGrid';
import { GameDashboard } from './components/GameDashboard';
import { GameGuide } from './components/GameGuide';
import { sound } from './audio';
import {
  Flag,
  Castle,
  Play,
  RotateCcw,
  Sparkles,
  Sword,
  Trophy,
  Skull,
  User,
  Shield,
} from 'lucide-react';

const ROWS = 7;
const COLS = 7;
const MAX_TURNS = 25;

// Proc terrain name generator to make the map incredibly immersive
const LAND_NAMES_FIRST = ['蒼穹の', '翡翠の', '緋焔の', '深淵の', '黄金の', '白銀の', '紫煙の', '氷晶の', '常闇の', '明星の', '古えの', '王者の'];
const LAND_NAMES_SECOND = ['丘陵', '荒野', '大森林', '高原', '渓谷', '大平原', 'オアシス', '砦跡', '神殿地', '湿原', '砂丘', '旧鉱山'];

const generateCellName = (r: number, c: number, type: HexType): string => {
  if (type === 'capital') {
    if (r === 5 && c === 0) return '蒼き暁の聖峰 (プレイヤー首都)';
    if (r === 1 && c === 6) return '緋色に燃ゆる砦 (レッド首都)';
    if (r === 1 && c === 0) return '常緑の深緑宮 (グリーン首都)';
    if (r === 5 && c === 6) return '黄金の雷霆峰 (イエロー首都)';
  }
  if (type === 'flag') {
    if (r === 3 && c === 3) return '【中央大聖杯の金旗】';
    if (r === 1 && c === 3) return '【北厳の神聖旗】';
    if (r === 5 && c === 3) return '【南離の輝焔旗】';
    if (r === 3 && c === 1) return '【西境の嵐風旗】';
    if (r === 3 && c === 5) return '【東天の震電旗】';
  }
  if (type === 'mountain') return '不帰の連峰 (通行不能)';

  const idx1 = (r * 13 + c * 7) % LAND_NAMES_FIRST.length;
  const idx2 = (r * 5 + c * 17) % LAND_NAMES_SECOND.length;
  return `${LAND_NAMES_FIRST[idx1]}${LAND_NAMES_SECOND[idx2]}`;
};

// Initial state of factions
const initialFactions = (): Record<FactionId, Faction> => ({
  player: {
    id: 'player',
    name: 'ブルー帝国',
    color: '#2563eb', // Indigo 600
    accentColor: '#38bdf8', // Sky 400
    textColor: 'text-sky-400',
    bgClass: 'bg-blue-600',
    glowClass: 'shadow-blue-500/50',
    borderColor: 'border-blue-500',
    gold: 24, // Starting gold
    isEliminated: false,
    initialCapitalRow: 5,
    initialCapitalCol: 0,
  },
  red: {
    id: 'red',
    name: 'レッドレイダース',
    color: '#dc2626', // Red 600
    accentColor: '#f87171', // Red 400
    textColor: 'text-red-400',
    bgClass: 'bg-red-600',
    glowClass: 'shadow-red-500/50',
    borderColor: 'border-red-500',
    gold: 20,
    isEliminated: false,
    initialCapitalRow: 1,
    initialCapitalCol: 6,
  },
  green: {
    id: 'green',
    name: 'グリーンフォレスト',
    color: '#16a34a', // Green 600
    accentColor: '#4ade80', // Green 400
    textColor: 'text-emerald-400',
    bgClass: 'bg-green-600',
    glowClass: 'shadow-green-500/50',
    borderColor: 'border-green-500',
    gold: 20,
    isEliminated: false,
    initialCapitalRow: 1,
    initialCapitalCol: 0,
  },
  yellow: {
    id: 'yellow',
    name: 'イエローライトニング',
    color: '#ca8a04', // Yellow 600
    accentColor: '#facc15', // Yellow 400
    textColor: 'text-yellow-400',
    bgClass: 'bg-yellow-600',
    glowClass: 'shadow-yellow-500/50',
    borderColor: 'border-yellow-500',
    gold: 20,
    isEliminated: false,
    initialCapitalRow: 5,
    initialCapitalCol: 6,
  },
  neutral: {
    id: 'neutral',
    name: '中立勢力',
    color: '#475569', // Slate 600
    accentColor: '#94a3b8',
    textColor: 'text-slate-400',
    bgClass: 'bg-slate-700',
    glowClass: 'shadow-slate-500/20',
    borderColor: 'border-slate-600',
    gold: 0,
    isEliminated: false,
    initialCapitalRow: -1,
    initialCapitalCol: -1,
  },
});

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [difficulty, setDifficulty] = useState<'easy' | 'normal' | 'hard'>('normal');
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Initialize game state
  const initializeGrid = (): HexCell[] => {
    const list: HexCell[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const id = `r${r}-c${c}`;
        let type: HexType = 'plains';
        let ownerId: FactionId = 'neutral';
        let units = 0;

        // Position specific Special Landmarks
        // Capitals
        if (r === 5 && c === 0) {
          type = 'capital';
          ownerId = 'player';
          units = 6;
        } else if (r === 1 && c === 6) {
          type = 'capital';
          ownerId = 'red';
          units = 6;
        } else if (r === 1 && c === 0) {
          type = 'capital';
          ownerId = 'green';
          units = 6;
        } else if (r === 5 && c === 6) {
          type = 'capital';
          ownerId = 'yellow';
          units = 6;
        }
        // Flags
        else if (
          (r === 3 && c === 3) ||
          (r === 1 && c === 3) ||
          (r === 5 && c === 3) ||
          (r === 3 && c === 1) ||
          (r === 3 && c === 5)
        ) {
          type = 'flag';
          ownerId = 'neutral';
          units = 2; // Flags start guarded by neutral rogue units
        }
        // Mountains (Impassable borders)
        else if (
          (r === 2 && c === 2) ||
          (r === 4 && c === 4) ||
          (r === 3 && c === 2) ||
          (r === 3 && c === 4)
        ) {
          type = 'mountain';
          ownerId = 'neutral';
          units = 0;
        }
        // Forest cells
        else if (
          (r === 0 && c === 2) ||
          (r === 0 && c === 4) ||
          (r === 6 && c === 2) ||
          (r === 6 && c === 4) ||
          (r === 2 && c === 5) ||
          (r === 4 && c === 1)
        ) {
          type = 'forest';
          ownerId = 'neutral';
          units = 1;
        }
        // General Plains
        else {
          type = 'plains';
          ownerId = 'neutral';
          units = 0;
        }

        // Starter surrounding clusters to guarantee every faction starts with some surrounding areas
        if (type === 'plains') {
          if ((r === 4 && c === 0) || (r === 5 && c === 1) || (r === 6 && c === 0)) {
            ownerId = 'player';
            units = 2;
          } else if ((r === 0 && c === 6) || (r === 1 && c === 5) || (r === 2 && c === 6)) {
            ownerId = 'red';
            units = 2;
          } else if ((r === 0 && c === 0) || (r === 1 && c === 1) || (r === 2 && c === 0)) {
            ownerId = 'green';
            units = 2;
          } else if ((r === 6 && c === 6) || (r === 5 && c === 5) || (r === 4 && c === 6)) {
            ownerId = 'yellow';
            units = 2;
          }
        }

        list.push({
          id,
          row: r,
          col: c,
          ownerId,
          type,
          units,
          maxUnits: 20,
          name: generateCellName(r, c, type),
        });
      }
    }
    return list;
  };

  // Check LocalStorage on mount to recover previous state
  useEffect(() => {
    try {
      const saved = localStorage.getItem('territory_flag_conquest_save');
      if (saved) {
        const parsed = JSON.parse(saved);
        setGameState(parsed);
      }
    } catch (e) {
      console.warn('Could not restore saved game state', e);
    }
  }, []);

  const createNewGame = () => {
    const freshFactions = initialFactions();
    // Add difficulty modifiers
    if (difficulty === 'easy') {
      freshFactions.player.gold = 35;
      freshFactions.red.gold = 12;
      freshFactions.green.gold = 12;
      freshFactions.yellow.gold = 12;
    } else if (difficulty === 'hard') {
      freshFactions.player.gold = 16;
      freshFactions.red.gold = 30;
      freshFactions.green.gold = 30;
      freshFactions.yellow.gold = 30;
    }

    const state: GameState = {
      grid: initializeGrid(),
      factions: freshFactions,
      currentTurn: 1,
      maxTurns: MAX_TURNS,
      logs: [
        {
          id: 'log-start',
          turn: 1,
          factionId: 'neutral',
          message: `戦乱の時代が始まりました！難易度: ${
            difficulty === 'easy' ? 'イージー' : difficulty === 'hard' ? 'ハード' : 'ノーマル'
          }。5本すべての旗を確保するか、最大25期終了時に版図の過半数を支配してください。`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'system',
        },
      ],
      status: 'playing',
      winnerId: null,
      soundEnabled: true,
      selectedCellId: null,
      targetCells: [],
    };
    setGameState(state);
    localStorage.setItem('territory_flag_conquest_save', JSON.stringify(state));
    if (state.soundEnabled) {
      sound.playSuccess();
    }
  };

  // Hex Coordinates Adjacency math helper relative to pointy-topped offsets
  const getNeighbors = (r: number, c: number): { r: number; c: number }[] => {
    const relativeCoords =
      r % 2 === 0
        ? [
            [-1, -1],
            [-1, 0],
            [0, -1],
            [0, 1],
            [1, -1],
            [1, 0],
          ]
        : [
            [-1, 0],
            [-1, 1],
            [0, -1],
            [0, 1],
            [1, 0],
            [1, 1],
          ];

    return relativeCoords
      .map(([dr, dc]) => ({ r: r + dr, c: c + dc }))
      .filter(({ r, c }) => r >= 0 && r < ROWS && c >= 0 && c < COLS);
  };

  const getTargetCellIds = (gridCells: HexCell[], originId: string): string[] => {
    const cell = gridCells.find((c) => c.id === originId);
    if (!cell || cell.units <= 1) return [];

    const neighbors = getNeighbors(cell.row, cell.col);
    return neighbors
      .map((n) => {
        const found = gridCells.find((gc) => gc.row === n.r && gc.col === n.c);
        return found ? found : null;
      })
      .filter((gc): gc is HexCell => gc !== null && gc.type !== 'mountain')
      .map((gc) => gc.id);
  };

  const handleCellClick = (id: string) => {
    if (!gameState || gameState.status !== 'playing') return;

    const clicked = gameState.grid.find((c) => c.id === id);
    if (!clicked) return;

    const { selectedCellId, targetCells } = gameState;

    // Clicked a highlighted valid target neighbor -> Move / Attack action!
    if (selectedCellId && targetCells.includes(id)) {
      executeTacticalAction(selectedCellId, id);
      return;
    }

    // Clicked an owned cell -> Select it
    if (clicked.ownerId === 'player') {
      const targets = getTargetCellIds(gameState.grid, id);
      const updatedState = {
        ...gameState,
        selectedCellId: id,
        targetCells: targets,
      };
      setGameState(updatedState);
      return;
    }

    // Otherwise, click on neutral or elsewhere -> Unselect
    setGameState({
      ...gameState,
      selectedCellId: null,
      targetCells: [],
    });
  };

  // Perform Flag explosion expansion sequence when a faction captures a Flag
  const executeFlagExplosion = (gridList: HexCell[], flagCell: HexCell, factionId: FactionId, newLogs: GameLog[]) => {
    const fac = gameState!.factions[factionId];
    const neighbors = getNeighbors(flagCell.row, flagCell.col);

    let convertedCount = 0;
    const nextGrid = gridList.map((c) => {
      // Find if cell is neighbor of the conquered flag
      const isNeighbor = neighbors.some((n) => n.r === c.row && n.c === c.col);
      if (isNeighbor && c.type !== 'mountain' && c.type !== 'capital') {
        const isAlreadyStrongLeader = c.ownerId === factionId;
        if (!isAlreadyStrongLeader) {
          convertedCount++;
          // Subjugate normal terrain under dynamic explosion
          return {
            ...c,
            ownerId: factionId,
            units: 2, // Deploy garrison of strength 2 instantly
          };
        }
      }
      return c;
    });

    newLogs.push({
      id: `log-flag-exp-${Date.now()}-${Math.random()}`,
      turn: gameState!.currentTurn,
      factionId,
      message: `💥 旗の力共鳴！ ${fac.name} が ${flagCell.name} の「旗」を獲得した衝撃波により、周囲 ${convertedCount} 箇所が自領土に強制同化、防衛2兵力が自動展開されました！`,
      timestamp: new Date().toLocaleTimeString(),
      type: 'conquest',
    });

    if (gameState?.soundEnabled) {
      sound.playFlagCaptured();
    }

    return nextGrid;
  };

  // Core movement/combat solver
  const executeTacticalAction = (originId: string, destId: string) => {
    if (!gameState) return;

    const currentGrid = [...gameState.grid];
    const originIdx = currentGrid.findIndex((c) => c.id === originId);
    const destIdx = currentGrid.findIndex((c) => c.id === destId);

    if (originIdx === -1 || destIdx === -1) return;

    const origin = { ...currentGrid[originIdx] };
    const dest = { ...currentGrid[destIdx] };

    // Player attempts to move troops
    const movingTroopsCount = origin.units - 1; // Leave exactly 1 sentinel behind
    if (movingTroopsCount < 1) return;

    const attackerFac = gameState.factions[origin.ownerId];
    const defenderFac = gameState.factions[dest.ownerId];

    let nextGrid = currentGrid;
    const newLogs = [...gameState.logs];

    // Case 1: Destination is friendly territory -> Merge troops
    if (dest.ownerId === origin.ownerId) {
      const remainingRoom = dest.maxUnits - dest.units;
      const mergedCount = Math.min(movingTroopsCount, remainingRoom);

      origin.units -= mergedCount;
      dest.units += mergedCount;

      nextGrid[originIdx] = origin;
      nextGrid[destIdx] = dest;

      newLogs.push({
        id: `log-move-${Date.now()}`,
        turn: gameState.currentTurn,
        factionId: origin.ownerId,
        message: `🚚 ${origin.name} から ${dest.name} へ ${mergedCount} 部隊を再配置、部隊を合流させました。`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'deploy',
      });

      if (gameState.soundEnabled) sound.playDeploy();
    }
    // Case 2: Destination is Neutral plains/forest/flag -> Direct immediate capture
    else if (dest.ownerId === 'neutral' && dest.units === 0) {
      dest.ownerId = origin.ownerId;
      dest.units = movingTroopsCount;
      origin.units = 1; // Left guarding

      nextGrid[originIdx] = origin;
      nextGrid[destIdx] = dest;

      newLogs.push({
        id: `log-cap-${Date.now()}`,
        turn: gameState.currentTurn,
        factionId: origin.ownerId,
        message: `🚩 ${dest.name} へ進軍し、無血開城させ支配権を獲得しました。駐留兵力: ${movingTroopsCount}`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'conquest',
      });

      if (dest.type === 'flag') {
        nextGrid = executeFlagExplosion(nextGrid, dest, origin.ownerId, newLogs);
      } else {
        if (gameState.soundEnabled) sound.playCapture();
      }
    }
    // Case 3: Destination holds enemy garrison or neutral guards -> Combat calculation splits up
    else {
      // Attacking force vs defending force with bonus modifications
      const atkBase = movingTroopsCount;
      const defBase = dest.units;

      const defBonus = dest.type === 'capital' ? 4 : dest.type === 'forest' ? 2 : 0;

      // Realtime randomized battle roll element (1 to 3 extra dice value)
      const atkRollBonus = Math.floor(Math.random() * 3) + 1;
      const defRollBonus = Math.floor(Math.random() * 3) + 1;

      const atkFinalForce = atkBase + atkRollBonus;
      const defFinalForce = defBase + defBonus + defRollBonus;

      newLogs.push({
        id: `log-battle-init-${Date.now()}`,
        turn: gameState.currentTurn,
        factionId: origin.ownerId,
        message: `⚔️ 進攻戦闘開始：${attackerFac.name} (${atkBase}部隊 突撃ロール +${atkRollBonus}) が、${defenderFac.name} が堅守する ${dest.name} (防衛 ${defBase}部隊 守護ロール +${defRollBonus} 地形防衛 +${defBonus}) へ斬り込みました。`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'battle',
      });

      if (gameState.soundEnabled) sound.playBattle();

      // Attacker Wins!
      if (atkFinalForce > defFinalForce) {
        const originalDefenderId = dest.ownerId; // Save before mutation
        const survivingAttackers = Math.max(1, atkBase - defBase);

        dest.ownerId = origin.ownerId;
        dest.units = survivingAttackers;
        origin.units = 1; // Left sentinel

        nextGrid[originIdx] = origin;
        nextGrid[destIdx] = dest;

        newLogs.push({
          id: `log-battle-win-${Date.now()}`,
          turn: gameState.currentTurn,
          factionId: origin.ownerId,
          message: `🔥 進擊成功！${attackerFac.name} が敵を殲滅し、境界線 ${dest.name} を強奪！自慢の ${survivingAttackers} 部隊がそのまま城内に駐屯しました。`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'battle',
        });

        // Trigger Flag event
        if (dest.type === 'flag') {
          nextGrid = executeFlagExplosion(nextGrid, dest, origin.ownerId, newLogs);
        }

        // Trigger Capital conquest death penalty!
        if (dest.type === 'capital') {
          nextGrid = handleCapitalFallen(nextGrid, originalDefenderId, origin.ownerId, newLogs);
        }
      }
      // Defender Holds!
      else {
        // Defender drops some troops representing conflict losses but stands firm
        const defRemainingGarrison = Math.max(1, Math.round((defBase + defBonus) - atkBase / 1.5));

        dest.units = defRemainingGarrison;
        origin.units = 1; // Left sentinel (the marching squad got defeated)

        nextGrid[originIdx] = origin;
        nextGrid[destIdx] = dest;

        newLogs.push({
          id: `log-battle-fail-${Date.now()}`,
          turn: gameState.currentTurn,
          factionId: dest.ownerId,
          message: `🛡️ 鉄壁の防衛：${defenderFac.name} が強襲の撃退に成功。${dest.name} の守衛隊は激闘の果て残り ${defRemainingGarrison} 名で防衛。敗残兵は散り散りとなりました。`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'battle',
        });
      }
    }

    const updatedState = {
      ...gameState,
      grid: nextGrid,
      logs: newLogs,
      selectedCellId: null, // Clear choice
      targetCells: [],
    };

    setGameState(updatedState);
    localStorage.setItem('territory_flag_conquest_save', JSON.stringify(updatedState));

    // Verify instant-win sweep condition (like if player captured all 5 flags)
    checkVictoryStatus(updatedState);
  };

  // Faction Capital has fallen -> That faction is ELIMINATED!
  // All remaining owned territory of the fallen faction immediately converts to neutral, units vacate.
  const handleCapitalFallen = (
    gridList: HexCell[],
    defeatedId: FactionId,
    conquerorId: FactionId,
    newLogs: GameLog[]
  ) => {
    const defFac = gameState!.factions[defeatedId];
    const conFac = gameState!.factions[conquerorId];

    newLogs.push({
      id: `log-elim-${Date.now()}-${Math.random()}`,
      turn: gameState!.currentTurn,
      factionId: defeatedId,
      message: `💀 亡国激震：${defFac.name} の本部城塞が陥落したため、${defFac.name} は滅亡しました。遺産領土の全境界は中立となり、軍勢は雲散霧消しました！`,
      timestamp: new Date().toLocaleTimeString(),
      type: 'elimination',
    });

    if (gameState?.soundEnabled) {
      sound.playDefeat();
    }

    // Convert their structures
    return gridList.map((c) => {
      if (c.ownerId === defeatedId) {
        return {
          ...c,
          ownerId: 'neutral' as FactionId,
          units: c.type === 'capital' ? 0 : c.type === 'flag' ? 2 : 0, // Fallen capital goes blank, flags retain neutral renegades
        };
      }
      return c;
    });
  };

  // Purchase troop enhancements / Deploy units
  const handleDeployUnits = (cellId: string) => {
    if (!gameState || gameState.status !== 'playing') return;

    const playerFac = gameState.factions.player;
    if (playerFac.gold < 8) return;

    const nextGrid = [...gameState.grid];
    const cellIdx = nextGrid.findIndex((c) => c.id === cellId);
    if (cellIdx === -1) return;

    const target = { ...nextGrid[cellIdx] };
    if (target.ownerId !== 'player') return;
    if (target.units >= 20) return; // Clamp limit

    target.units = Math.min(20, target.units + 2);
    nextGrid[cellIdx] = target;

    const nextFactions = {
      ...gameState.factions,
      player: {
        ...playerFac,
        gold: playerFac.gold - 8,
      },
    };

    const newLogs = [
      ...gameState.logs,
      {
        id: `deploy-${Date.now()}`,
        turn: gameState.currentTurn,
        factionId: 'player' as FactionId,
        message: `📢 新規常備兵召集：自領土 ${target.name} に２つの増強軍を緊急編入・展開しました。 (残金: ${playerFac.gold - 8} 金)`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'deploy',
      },
    ];

    const updatedState = {
      ...gameState,
      grid: nextGrid,
      factions: nextFactions,
      logs: newLogs,
    };

    setGameState(updatedState);
    localStorage.setItem('territory_flag_conquest_save', JSON.stringify(updatedState));

    if (gameState.soundEnabled) {
      sound.playDeploy();
    }
  };

  // Turn ending flow -> Triggers AI sequences
  const handleEndTurn = async () => {
    if (!gameState || gameState.status !== 'playing') return;

    // Transition to AI Calculation state
    const preAIState = {
      ...gameState,
      status: 'ai-turn' as const,
      selectedCellId: null,
      targetCells: [],
    };
    setGameState(preAIState);

    // AI logic is calculated with a visual asynchronous loop to show step-by-step turns!
    // This looks incredible and provides real battle presence.
    setTimeout(async () => {
      let currentGrid = [...gameState.grid];
      let currentFactions = { ...gameState.factions };
      const currentLogs = [...gameState.logs];

      const aiFactionsList: FactionId[] = ['red', 'green', 'yellow'];

      for (const aiId of aiFactionsList) {
        // Double-check if the faction was eliminated on previous steps
        // Refresh eliminated statuses from grid ownership (just in case they lost their capital)
        const hasCapital = currentGrid.some((c) => c.ownerId === aiId && c.type === 'capital');
        if (!hasCapital) {
          currentFactions[aiId].isEliminated = true;
        }

        if (currentFactions[aiId].isEliminated) {
          continue;
        }

        // --- PHASE 1: Collect passive revenues
        const myCells = currentGrid.filter((c) => c.ownerId === aiId);
        const myPlainsCount = myCells.filter((c) => c.type === 'plains' || c.type === 'forest').length;
        const myCapitalCount = myCells.filter((c) => c.type === 'capital').length;
        const myFlagCount = myCells.filter((c) => c.type === 'flag').length;

        // Formula: 1 per plain/forest + 3 per capital + 8 per flag
        const aiRevenue = myPlainsCount * 1 + myCapitalCount * 3 + myFlagCount * 8;
        currentFactions[aiId].gold += aiRevenue;

        currentLogs.push({
          id: `log-ai-rev-${aiId}-${Date.now()}`,
          turn: gameState.currentTurn,
          factionId: aiId,
          message: `📊 ${currentFactions[aiId].name}: 年期経済報告。所有領地より ${aiRevenue} ゴールドの税収を金蔵に組み入れました (合計金: ${currentFactions[aiId].gold})。`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'system',
        });

        // --- PHASE 2: Deploy reinforcements autonomously
        // Spend gold until they don't have enough to reinforce (cost 8 gold per +2 units)
        // AI chooses random cells, with a major weighting to reinforce Capitals, Flags or border areas
        while (currentFactions[aiId].gold >= 8) {
          const deployableCells = currentGrid.filter((c) => c.ownerId === aiId && c.units < 18);
          if (deployableCells.length === 0) break;

          // Weighting: preferring capitals or flags first!
          const priorityCells = deployableCells.filter((c) => c.type === 'capital' || c.type === 'flag');
          const targetCellRef = priorityCells.length > 0
            ? priorityCells[Math.floor(Math.random() * priorityCells.length)]
            : deployableCells[Math.floor(Math.random() * deployableCells.length)];

          const cellIdx = currentGrid.findIndex((c) => c.id === targetCellRef.id);
          if (cellIdx !== -1) {
            currentGrid[cellIdx].units += 2;
            currentFactions[aiId].gold -= 8;

            currentLogs.push({
              id: `log-ai-dep-${aiId}-${Date.now()}-${Math.random()}`,
              turn: gameState.currentTurn,
              factionId: aiId,
              message: `🛡️ 国防強化：${currentFactions[aiId].name} が重要な拠点 ${currentGrid[cellIdx].name} へ軍勢2部隊を増派し包囲備えに組み込みました。`,
              timestamp: new Date().toLocaleTimeString(),
              type: 'deploy',
            });
          }
        }

        // --- PHASE 3: Move / Conquest Sequence
        // AI reviews each of their cells. If units > 1, it tries to capture or attack surroundings.
        // To avoid total map sweeps, each AI can do up to 2 strategic expansion moves per Turn.
        let movesLeft = difficulty === 'easy' ? 1 : difficulty === 'hard' ? 3 : 2;
        const myActiveCells = currentGrid.filter((c) => c.ownerId === aiId && c.units > 2);

        // Sort descending by units level to process strength centers first
        myActiveCells.sort((a, b) => b.units - a.units);

        for (const actorCell of myActiveCells) {
          if (movesLeft <= 0) break;

          // Look up raw cells and match them with board
          const neighborsCoords = getNeighbors(actorCell.row, actorCell.col);
          const targets = neighborsCoords
            .map((nc) => currentGrid.find((g) => g.row === nc.r && g.col === nc.c))
            .filter((g): g is HexCell => g !== null && g.type !== 'mountain' && g.ownerId !== aiId);

          if (targets.length === 0) continue;

          // Priority sorting for target search:
          // 1. Enemy Capitals (Ultimate blow!)
          // 2. Flags (Strategic focus!)
          // 3. Unoccupied / Weak neutral cells
          // 4. Other players
          targets.sort((a, b) => {
            const valA = a.type === 'capital' ? 100 : a.type === 'flag' ? 80 : a.ownerId === 'neutral' ? 40 : 10;
            const valB = b.type === 'capital' ? 100 : b.type === 'flag' ? 80 : b.ownerId === 'neutral' ? 40 : 10;
            return valB - valA;
          });

          const chosenTarget = targets[0];
          const actorIdxInGrid = currentGrid.findIndex((gc) => gc.id === actorCell.id);
          const targetIdxInGrid = currentGrid.findIndex((gc) => gc.id === chosenTarget.id);

          if (actorIdxInGrid !== -1 && targetIdxInGrid !== -1) {
            const nextActor = { ...currentGrid[actorIdxInGrid] };
            const nextTarget = { ...currentGrid[targetIdxInGrid] };

            const marchForce = nextActor.units - 1;

            // Direct unoccupied capture
            if (nextTarget.ownerId === 'neutral' && nextTarget.units === 0) {
              nextTarget.ownerId = aiId;
              nextTarget.units = marchForce;
              nextActor.units = 1;

              currentGrid[actorIdxInGrid] = nextActor;
              currentGrid[targetIdxInGrid] = nextTarget;

              currentLogs.push({
                id: `log-ai-move-${aiId}-${Date.now()}-${Math.random()}`,
                turn: gameState.currentTurn,
                factionId: aiId,
                message: `🚩 辺境制覇：${currentFactions[aiId].name} が未開の ${nextTarget.name} に侵攻し国旗を掲揚。駐留: ${marchForce}`,
                timestamp: new Date().toLocaleTimeString(),
                type: 'conquest',
              });

              if (nextTarget.type === 'flag') {
                currentGrid = executeFlagExplosion(currentGrid, nextTarget, aiId, currentLogs);
              }

              movesLeft--;
            }
            // Strike/Attack! Ensure AI only attacks if they hold reasonable combat hope
            else {
              const defBonus = nextTarget.type === 'capital' ? 4 : nextTarget.type === 'forest' ? 2 : 0;
              const survivalThreshold = nextTarget.units + defBonus;

              // AI strikes if their force satisfies a portion of chance ratio
              if (marchForce >= survivalThreshold - 2) {
                const defFac = currentFactions[nextTarget.ownerId];

                const extraAtkRoll = Math.floor(Math.random() * 3) + 1;
                const extraDefRoll = Math.floor(Math.random() * 3) + 1;

                const finalAtk = marchForce + extraAtkRoll;
                const finalDef = nextTarget.units + defBonus + extraDefRoll;

                currentLogs.push({
                  id: `log-ai-fight-init-${aiId}-${Date.now()}-${Math.random()}`,
                  turn: gameState.currentTurn,
                  factionId: aiId,
                  message: `⚔️ 接境交戦：${currentFactions[aiId].name} (${marchForce}兵 突撃ロール +${extraAtkRoll}) が、${defFac.name} が堅守守衛する遺跡 ${nextTarget.name} (${nextTarget.units}駐留 守護ロール +${extraDefRoll} 地形防衛 +${defBonus}) へ激しく攻城しました。`,
                  timestamp: new Date().toLocaleTimeString(),
                  type: 'battle',
                });

                if (gameState.soundEnabled) sound.playBattle();

                // AI Wins
                if (finalAtk > finalDef) {
                  const originalDefenderId = nextTarget.ownerId; // Save before mutation
                  const remainingInvaders = Math.max(1, marchForce - nextTarget.units);

                  nextTarget.ownerId = aiId;
                  nextTarget.units = remainingInvaders;
                  nextActor.units = 1;

                  currentGrid[actorIdxInGrid] = nextActor;
                  currentGrid[targetIdxInGrid] = nextTarget;

                  currentLogs.push({
                    id: `log-ai-fight-win-${aiId}-${Date.now()}-${Math.random()}`,
                    turn: gameState.currentTurn,
                    factionId: aiId,
                    message: `🔥 攻門陥落：${currentFactions[aiId].name} が突破。防御塔を焼き払い、残兵 ${remainingInvaders} 名が侵入・軍政配置しました。`,
                    timestamp: new Date().toLocaleTimeString(),
                    type: 'battle',
                  });

                  if (nextTarget.type === 'flag') {
                    currentGrid = executeFlagExplosion(currentGrid, nextTarget, aiId, currentLogs);
                  }

                  if (nextTarget.type === 'capital') {
                    currentGrid = handleCapitalFallen(currentGrid, originalDefenderId, aiId, currentLogs);
                  }
                }
                // AI Blocked
                else {
                  const revisedDefenders = Math.max(1, Math.round((nextTarget.units + defBonus) - marchForce / 1.5));

                  nextTarget.units = revisedDefenders;
                  nextActor.units = 1;

                  currentGrid[actorIdxInGrid] = nextActor;
                  currentGrid[targetIdxInGrid] = nextTarget;

                  currentLogs.push({
                    id: `log-ai-fight-fail-${aiId}-${Date.now()}-${Math.random()}`,
                    turn: gameState.currentTurn,
                    factionId: nextTarget.ownerId,
                    message: `🛡️ 強撃死守：${defFac.name} が戦術を耐え抜き防衛線の死守に大成功！ ${nextTarget.name} 駐留兵力は奮戦の末 ${revisedDefenders} 軍を残しました。`,
                    timestamp: new Date().toLocaleTimeString(),
                    type: 'battle',
                  });
                }
                movesLeft--;
              }
            }
          }
        }
      }

      // --- PHASE 4: Check if Player was eliminated by capitals check!
      const playerCapitalIsAlive = currentGrid.some((c) => c.ownerId === 'player' && c.type === 'capital');
      if (!playerCapitalIsAlive) {
        currentFactions.player.isEliminated = true;
      }

      // --- PHASE 5: Return turn back to the player with income collection
      const nextTurnNum = gameState.currentTurn + 1;

      // Filter player grid assets
      const playerCells = currentGrid.filter((c) => c.ownerId === 'player');
      const playerPlainsCount = playerCells.filter((c) => c.type === 'plains' || c.type === 'forest').length;
      const playerCapitalCount = playerCells.filter((c) => c.type === 'capital').length;
      const playerFlagCount = playerCells.filter((c) => c.type === 'flag').length;

      const playerIncome = playerPlainsCount * 1 + playerCapitalCount * 3 + playerFlagCount * 8;
      currentFactions.player.gold += playerIncome;

      currentLogs.push({
        id: `turn-info-${nextTurnNum}`,
        turn: nextTurnNum,
        factionId: 'player' as FactionId,
        message: `🌟 第 ${nextTurnNum} 期開戦（ブルー帝国フェーズ）：領土より ＋${playerIncome} ゴールドの歳入を獲得しました！新たな作戦指示を待機しています。`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'system',
      });

      const finalState = {
        ...gameState,
        grid: currentGrid,
        factions: currentFactions,
        currentTurn: nextTurnNum,
        logs: currentLogs,
        status: 'playing' as const,
      };

      setGameState(finalState);
      localStorage.setItem('territory_flag_conquest_save', JSON.stringify(finalState));

      if (gameState.soundEnabled) sound.playSuccess();

      // Check final victory statuses at the end of the full round
      checkVictoryStatus(finalState);
    }, 1500); // Dynamic latency calculation creates a premium procedural simulation turn feel
  };

  // Inspect map for victory or defeat
  const checkVictoryStatus = (currentState: GameState) => {
    // 1. All flags owned by single faction
    const flagsCount = currentState.grid.filter((c) => c.type === 'flag');
    const firstFlagOwner = flagsCount[0]?.ownerId;
    const isAllFlagsCapturedBySame =
      firstFlagOwner !== 'neutral' && flagsCount.every((c) => c.ownerId === firstFlagOwner);

    // 2. Elimination check
    const activeFactions = (Object.keys(currentState.factions) as FactionId[]).filter(
      (fId) => fId !== 'neutral' && !currentState.factions[fId].isEliminated
    );

    // 3. Max Turn limit count reached -> Highest territory percentage wins
    const isMaxTurnsReached = currentState.currentTurn > currentState.maxTurns;

    let ultimateWinner: FactionId | null = null;

    if (isAllFlagsCapturedBySame) {
      ultimateWinner = firstFlagOwner;
    } else if (activeFactions.length === 1) {
      ultimateWinner = activeFactions[0];
    } else if (isMaxTurnsReached) {
      // Calculate highest territory controller
      const playable = currentState.grid.filter((c) => c.type !== 'mountain');
      const counts = playable.reduce((acc, cell) => {
        acc[cell.ownerId] = (acc[cell.ownerId] || 0) + 1;
        return acc;
      }, {} as Record<FactionId, number>);

      let maxCount = -1;
      let winningFId: FactionId = 'neutral';
      (Object.keys(currentState.factions) as FactionId[]).forEach((fId) => {
        if (fId !== 'neutral' && (counts[fId] || 0) > maxCount) {
          maxCount = counts[fId] || 0;
          winningFId = fId;
        }
      });
      ultimateWinner = winningFId;
    }

    if (ultimateWinner) {
      setGameState({
        ...currentState,
        status: 'game-over',
        winnerId: ultimateWinner,
      });
      localStorage.removeItem('territory_flag_conquest_save'); // Clear save upon closure

      if (currentState.soundEnabled) {
        if (ultimateWinner === 'player') {
          sound.playSuccess();
        } else {
          sound.playDefeat();
        }
      }
    }
  };

  const handleToggleSound = () => {
    if (!gameState) return;
    const nextVal = !gameState.soundEnabled;
    sound.enabled = nextVal;
    setGameState({
      ...gameState,
      soundEnabled: nextVal,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center p-4 md:p-8 font-sans transition-all selection:bg-indigo-500/30">
      {/* Dynamic Header & Background Canvas Glow */}
      <header className="relative w-full max-w-7xl flex flex-col md:flex-row items-center justify-between border-b border-slate-900 pb-5 mb-6 gap-4 z-10">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-950/80 border border-indigo-700/50 rounded-2xl shadow-xl flex items-center justify-center animate-pulse">
            <Flag className="w-7 h-7 text-indigo-400 fill-indigo-400" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-indigo-400 font-mono tracking-widest uppercase font-black">
              Tactical Hex-Grid Conquest
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              フラッグ領土争奪戦
              <span className="text-[11px] bg-slate-900 border border-slate-800 text-slate-400 font-normal px-2 py-0.5 rounded-full font-mono">
                v1.1 Stable Client
              </span>
            </h1>
          </div>
        </div>

        <div className="text-center md:text-right text-xs text-slate-500 flex flex-col gap-1">
          <p className="font-mono">国取りフラッグストラテジーゲーム</p>
          <div className="flex gap-2 justify-center md:justify-end">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Live Node
            </span>
            <span>•</span>
            <span className="text-slate-400">4大勢力シミュレータ</span>
          </div>
        </div>
      </header>

      {/* Main Game Interface Board State Engine Router */}
      <main className="w-full flex justify-center flex-1 max-w-7xl z-10 relative">
        {!gameState ? (
          /* SECTION A: Majestic Starter Game Gate Screen */
          <div className="max-w-xl w-full bg-slate-900/60 ring-1 ring-slate-800/80 p-8 rounded-3xl backdrop-blur-md shadow-2xl flex flex-col items-center gap-6 text-center my-auto transition-all duration-300">
            <div className="relative">
              <div className="absolute inset-0 bg-indigo-500/10 rounded-full blur-2xl animate-pulse" />
              <div className="w-20 h-20 bg-gradient-to-tr from-sky-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-950/50 border border-sky-400/30">
                <Castle className="w-10 h-10 text-white fill-white/10" />
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">
                六角グリッドを制し、覇王となれ！
              </h2>
              <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto leading-relaxed">
                ヘックスマップ上の拠点を支配し、黄金の戦術旗を奪い合う、ターン制国取り戦略ボードシミュレーションゲーム。AI国家群の包囲網を突破せよ！
              </p>
            </div>

            {/* Selection Difficulty panel */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850 w-full flex flex-col gap-3">
              <span className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                AI敵国難易度 (戦略モデル)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'normal', 'hard'] as const).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => {
                      sound.playClick();
                      setDifficulty(diff);
                    }}
                    className={`py-2 px-3 text-xs font-black rounded-lg border uppercase transition-all duration-200 cursor-pointer ${
                      difficulty === diff
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-900/40 font-black'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {diff === 'easy' && '初等 (Easy)'}
                    {diff === 'normal' && '中等 (Normal)'}
                    {diff === 'hard' && '覇王 (Hard)'}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                {difficulty === 'easy' && 'プレイヤー：初期資産 ＋15金ボーナス。AI経済が少し制限されます。推奨：初心者用'}
                {difficulty === 'normal' && 'バランスの取れた標準のAI。対等な資源配分と標準戦略。推奨：標準レベル'}
                {difficulty === 'hard' && 'プレイヤー：初期資産減少。AI：初期資産 ＋10金および毎ターン補填。推奨：熟練者用'}
              </p>
            </div>

            <button
              onClick={createNewGame}
              className="w-full py-4 text-sm font-black bg-gradient-to-r from-sky-500 to-indigo-600 text-white tracking-widest uppercase rounded-xl shadow-xl shadow-indigo-950/40 active:scale-98 transition-all hover:brightness-110 cursor-pointer border border-sky-400/20 flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5 fill-white" />
              ゲームを開始する (征服開始)
            </button>

            <button
              onClick={() => setShowGuide(true)}
              className="text-xs font-bold text-slate-400 hover:text-white underline transition underline-offset-4 cursor-pointer"
            >
              詳細ルール & 兵科システムを閲覧
            </button>
          </div>
        ) : (
          /* SECTION B: Active Conquest Board Grid Dashboard */
          <div className="w-full flex flex-col items-center gap-6">
            {gameState.status === 'game-over' ? (
              /* SUBSECTION C: High Contrast Final Stats Screen */
              <div className="max-w-2xl w-full bg-slate-900/80 ring-2 ring-indigo-500/30 p-8 rounded-3xl backdrop-blur-md shadow-2xl flex flex-col items-center gap-6 text-center my-auto">
                <div className="relative">
                  <div className="absolute inset-0 bg-indigo-500/10 rounded-full blur-2xl animate-pulse" />
                  <div
                    className={`w-20 h-20 rounded-2xl flex items-center justify-center shadow-2xl border ${
                      gameState.winnerId === 'player'
                        ? 'bg-amber-600/20 border-amber-500 text-amber-500'
                        : 'bg-rose-950/40 border-rose-800 text-rose-500'
                    }`}
                  >
                    {gameState.winnerId === 'player' ? (
                      <Trophy className="w-10 h-10 fill-amber-500/20" />
                    ) : (
                      <Skull className="w-10 h-10" />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] text-indigo-400 font-mono tracking-widest uppercase font-black">
                    Conquest Simulation Ended
                  </span>
                  <h2 className="text-3xl font-black text-white tracking-tight">
                    {gameState.winnerId === 'player'
                      ? '👑 勝利！大陸を栄光で包め！'
                      : '💀 敗退... 王国は歴史の闇へと消え去った'}
                  </h2>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    第{gameState.currentTurn - 1}期、激烈な国取り戦争は終わりを告げ、覇権国家が決定されました。
                  </p>
                </div>

                <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-850 w-full flex flex-col gap-3 text-left">
                  <h4 className="font-bold text-slate-200 text-xs border-b border-slate-800 pb-2 flex justify-between">
                    <span>最終各国家統計</span>
                    <span className="font-mono">支配ヘックス数</span>
                  </h4>
                  <div className="flex flex-col gap-2.5">
                    {(Object.keys(gameState.factions) as FactionId[])
                      .filter((fId) => fId !== 'neutral')
                      .map((fId) => {
                        const fac = gameState.factions[fId];
                        const count = gameState.grid.filter((c) => c.ownerId === fId && c.type !== 'mountain')
                          .length;
                        const pct = Math.round(
                          (count / gameState.grid.filter((c) => c.type !== 'mountain').length) * 100
                        );
                        return (
                          <div key={fId} className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1.5 font-bold">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: fac.color }} />
                              {fac.name} {fId === 'player' && '(あなた)'}
                            </span>
                            <span className="text-slate-400 font-mono">
                              {count}マス ({pct}%)
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full">
                  <button
                    onClick={createNewGame}
                    className="flex-1 py-3 text-xs font-black bg-gradient-to-r from-sky-500 to-indigo-600 text-white tracking-widest uppercase rounded-xl transition"
                  >
                    もう一度挑戦する
                  </button>
                  <button
                    onClick={() => setGameState(null)}
                    className="flex-1 py-3 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition border border-slate-700"
                  >
                    設定に戻る
                  </button>
                </div>
              </div>
            ) : (
              <GameDashboard
                factions={gameState.factions}
                grid={gameState.grid}
                logs={gameState.logs}
                currentTurn={gameState.currentTurn}
                maxTurns={gameState.maxTurns}
                status={gameState.status}
                winnerId={gameState.winnerId}
                selection={{
                  selectedId: gameState.selectedCellId,
                  targetIds: gameState.targetCells,
                }}
                soundEnabled={gameState.soundEnabled}
                onToggleSound={handleToggleSound}
                onDeployUnits={handleDeployUnits}
                onEndTurn={handleEndTurn}
                onResetGame={createNewGame}
                onShowGuide={() => setShowGuide(true)}
              >
                {/* Embedded Hex Grid inside the dashboard layout */}
                <HexGrid
                  grid={gameState.grid}
                  factions={gameState.factions}
                  selection={{
                    selectedId: gameState.selectedCellId,
                    targetIds: gameState.targetCells,
                  }}
                  onCellClick={handleCellClick}
                  soundEnabled={gameState.soundEnabled}
                />
              </GameDashboard>
            )}
          </div>
        )}
      </main>

      {/* FOOTER credit rails */}
      <footer className="w-full max-w-7xl border-t border-slate-900 mt-12 pt-6 pb-6 flex flex-col md:flex-row items-center justify-between gap-4 text-[10px] text-slate-600 font-mono z-10 select-none">
        <p>© 2026 Grid Tactics. All Rights Reserved. Pure Client-Side Implementation.</p>
        <p>Built with React & Vite & Tailwind CSS</p>
      </footer>

      {/* Guide dialog / Slide-over modal */}
      {showGuide && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <GameGuide onClose={() => setShowGuide(false)} />
        </div>
      )}
    </div>
  );
}
