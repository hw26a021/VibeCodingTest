import React from 'react';
import { HelpCircle, Star, Shield, Flag, Castle, Coins, Zap, Sword } from 'lucide-react';

interface GameGuideProps {
  onClose?: () => void;
}

export const GameGuide: React.FC<GameGuideProps> = ({ onClose }) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 text-slate-100 shadow-2xl backdrop-blur-md max-w-2xl w-full">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
        <h2 className="text-xl font-bold text-amber-400 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-amber-400" />
          ゲームルール & 兵術指南書
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-xs transition"
          >
            閉じる
          </button>
        )}
      </div>

      <div className="space-y-4 text-sm leading-relaxed max-h-[450px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
        <div>
          <h3 className="font-bold text-sky-400 mb-1 border-l-2 border-sky-500 pl-2">1. ゲーム概要</h3>
          <p className="text-slate-300 text-xs">
            あなた（<span className="text-blue-400 font-semibold">ブルー帝国</span>）の目的は、ヘックス（六角形）マップ上に散らばる 
            <span className="text-amber-400 font-semibold">5本の旗 (旗)</span> を奪い合い、領土を広げ、
            他国（赤、緑、黄のAI国家）を制圧することです。
          </p>
        </div>

        <div>
          <h3 className="font-bold text-sky-400 mb-1 border-l-2 border-sky-500 pl-2">2. 基本操作の流れ</h3>
          <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-300">
            <li>自領土（ブルーのヘックス）の任意のタイルをクリックして<strong>選択</strong>します。</li>
            <li>選択したタイルに <strong>隣接するタイル（赤くハイライトされます）</strong> から進出先を決定します。</li>
            <li>
              進出先をクリックすると、部隊が移動してそのタイルを<strong>占領</strong>、または敵対タイルであれば<strong>戦闘</strong>が行われます。
            </li>
            <li>
              資金がある場合、選択した自領土のタイルに追加の部隊を<strong>「増強」</strong>（ゴールド消費）することができます。
            </li>
            <li>
              やるべきアクションを完了したら、画面右下の<strong>「ターン終了」</strong>をクリックして敵国のフェーズ（AIターン）へ移行します。
            </li>
          </ol>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            <h4 className="font-bold text-amber-400 text-xs flex items-center gap-1.5 mb-1.5">
              <Coins className="w-4 h-4" /> 資金（ゴールド）の獲得
            </h4>
            <ul className="list-disc pl-4 text-[11px] text-slate-400 space-y-1">
              <li>毎ターン、あなたの支配している領土数に応じてゴールドを獲得します。</li>
              <li>一般平原: ＋1ゴールド/ターン</li>
              <li>森林: ＋1ゴールド/ターン</li>
              <li><strong>本部（首都）: ＋3ゴールド/ターン</strong></li>
              <li><strong>占領した旗: ＋8ゴールド/ターン (最重要!)</strong></li>
            </ul>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            <h4 className="font-bold text-rose-400 text-xs flex items-center gap-1.5 mb-1.5">
              <Sword className="w-4 h-4" /> 戦闘・占領システム
            </h4>
            <ul className="list-disc pl-4 text-[11px] text-slate-400 space-y-1">
              <li>
                <strong>進出:</strong> 中立のタイルへ移動すると、移動元に1部隊を残し、残りの兵力が対象タイルを自動占領します。
              </li>
              <li>
                <strong>戦闘:</strong> 相手の駐留部隊と戦います。
                <code className="text-yellow-400 font-semibold bg-slate-900 px-1 py-0.5 rounded ml-1">自軍兵力 ＞ 敵軍兵力 ＋ 地形防衛ボーナス</code>
                のとき勝利となり、残り兵数で占領できます。
              </li>
              <li><strong>防衛ボーナス:</strong> 森林（＋2防衛）、本部（＋4防衛）。敵の本部を落とすには大量の兵を集めましょう！</li>
            </ul>
          </div>
        </div>

        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          <h4 className="font-bold text-purple-400 text-xs flex items-center gap-1.5 mb-2">
            <Flag className="w-4 h-4 text-purple-400" /> 旗の電撃占領 (テリトリーエクスパンション)
          </h4>
          <p className="text-xs text-slate-300">
            中立または敵国の<strong>旗（フラッグ）</strong>を占領すると、
            生命力の共振による衝撃波が発生します！
            <strong className="text-purple-300 font-semibold">旗の周囲1マスの全通常タイルが、即座にあなたの領土に塗り替わり、自軍2兵力が自動展開</strong>されます。
            これを利用して劣勢からの一発逆転が狙えます！
          </p>
        </div>

        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          <h4 className="font-bold text-cyan-400 text-xs flex items-center gap-1.5 mb-2">
            <Castle className="w-4 h-4 text-cyan-400" /> 本部陥落と滅亡
          </h4>
          <p className="text-xs text-slate-300">
            誰かに<strong>「本部（首都）」を奪われた国家は即座に滅亡</strong>します。
            滅亡した国家の全領土は自動的に中立の荒野に戻り、元いた部隊は雲散消滅します。
            自分の本部を奪われないよう厳重に防衛部隊を「増強」で配備しつつ、隙を見て敵の本部を電撃作戦で強襲しましょう！
          </p>
        </div>

        <div className="border-t border-slate-800 pt-3 text-xs text-slate-400 flex justify-between items-center bg-slate-950/40 p-3 rounded-lg">
          <span className="flex items-center gap-1 text-[11px]">
            <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
            勝利条件: 25ターン終了時に最大の支配率を誇るか、全5本の旗を独占、もしくは他国を全滅させること！
          </span>
        </div>
      </div>
    </div>
  );
};
