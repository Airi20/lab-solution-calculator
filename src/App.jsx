import { useState } from "react";
import "./App.css";

const concentrationUnits = [
  "M",
  "mM",
  "µM",
  "mg/mL",
  "g/L",
  "µg/mL",
];

const initialReagents = [
  {
    id: 1,
    name: "インスリン",
    mode: "stock",
    target: "20",
    targetUnit: "mg/mL",
    stock: "20",
    stockUnit: "mg/mL",
    mw: "5808",
  },
  {
    id: 2,
    name: "シリカ",
    mode: "stock",
    target: "0.2",
    targetUnit: "mg/mL",
    stock: "25",
    stockUnit: "mg/mL",
    mw: "",
  },
  {
    id: 3,
    name: "HCl",
    mode: "stock",
    target: "27.6",
    targetUnit: "mM",
    stock: "4",
    stockUnit: "M",
    mw: "36.46",
  },
  {
    id: 4,
    name: "NaCl",
    mode: "stock",
    target: "100",
    targetUnit: "mM",
    stock: "1",
    stockUnit: "M",
    mw: "58.44",
  },
];

function toMgPerMl(value, unit, mw) {
  const n = Number(value);

  if (unit === "mg/mL") return n;
  if (unit === "g/L") return n;
  if (unit === "µg/mL") return n / 1000;

  if (!mw || Number(mw) <= 0) return null;

  const molecularWeight = Number(mw);

  if (unit === "M") return n * molecularWeight;
  if (unit === "mM") return (n * molecularWeight) / 1000;
  if (unit === "µM") return (n * molecularWeight) / 1000000;

  return null;
}

function calculate(reagent, volume) {
  const target = toMgPerMl(
    reagent.target,
    reagent.targetUnit,
    reagent.mw
  );

  if (target === null || !Number.isFinite(target) || target < 0) {
    return { error: "濃度または分子量を確認してください" };
  }

  const totalVolume = volume / 1000;

  if (reagent.mode === "powder") {
    const mass = target * totalVolume;

    return {
      type: "powder",
      amount: mass * 1000,
      unit: "µg",
    };
  }

  const stock = toMgPerMl(
    reagent.stock,
    reagent.stockUnit,
    reagent.mw
  );

  if (stock === null || !Number.isFinite(stock) || stock <= 0) {
    return { error: "ストック濃度または分子量を確認してください" };
  }

  if (target > stock) {
    return { error: "最終濃度がストック濃度を超えています" };
  }

  const amount = (target / stock) * volume;

  return {
    type: "stock",
    amount,
    unit: "µL",
  };
}

function App() {
  const [volume, setVolume] = useState("1000");
  const [reagents, setReagents] = useState(initialReagents);

  const updateReagent = (id, key, value) => {
    setReagents((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, [key]: value } : r
      )
    );
  };

  const addReagent = () => {
    setReagents((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: "新しい試薬",
        mode: "stock",
        target: "",
        targetUnit: "mM",
        stock: "",
        stockUnit: "M",
        mw: "",
      },
    ]);
  };

  const removeReagent = (id) => {
    setReagents((prev) => prev.filter((r) => r.id !== id));
  };

  const validVolume =
    Number(volume) > 0 && Number.isFinite(Number(volume));

  const results = validVolume
    ? reagents.map((r) => calculate(r, Number(volume)))
    : [];

  const totalStockVolume = results.reduce((sum, result) => {
    return result.type === "stock" && Number.isFinite(result.amount)
      ? sum + result.amount
      : sum;
  }, 0);

  const solventVolume = Number(volume) - totalStockVolume;

  const hasError = results.some((r) => r.error);

  return (
    <div className="app">
      <header className="header">
        <div className="logo">🧪</div>
        <div>
          <h1>Lab Solution Calculator</h1>
          <p>Laboratory Solution Preparation Assistant</p>
        </div>
      </header>

      <main>
        <section className="volume-card">
          <h2>01. 調製条件</h2>

          <label>最終液量</label>

          <div className="volume-input">
            <input
              type="number"
              min="0"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
            />
            <span>µL</span>
          </div>
        </section>

        <section className="reagent-section">
          <div className="section-heading">
            <div>
              <h2>02. 試薬の設定</h2>
              <p>最終濃度とストック濃度を入力してください。</p>
            </div>

            <button className="add-button" onClick={addReagent}>
              ＋ 試薬を追加
            </button>
          </div>

          {reagents.map((r, index) => {
            const result = validVolume
              ? calculate(r, Number(volume))
              : null;

            return (
              <div className="reagent-card" key={r.id}>
                <div className="reagent-top">
                  <h3>試薬 {index + 1}</h3>

                  <button
                    className="delete-button"
                    onClick={() => removeReagent(r.id)}
                  >
                    削除
                  </button>
                </div>

                <div className="form-grid">
                  <div className="field full">
                    <label>試薬名</label>
                    <input
                      value={r.name}
                      onChange={(e) =>
                        updateReagent(r.id, "name", e.target.value)
                      }
                    />
                  </div>

                  <div className="field">
                    <label>調製方法</label>
                    <select
                      value={r.mode}
                      onChange={(e) =>
                        updateReagent(r.id, "mode", e.target.value)
                      }
                    >
                      <option value="stock">ストック溶液から添加</option>
                      <option value="powder">粉末から直接調製</option>
                    </select>
                  </div>

                  <div className="field">
                    <label>最終濃度</label>
                    <div className="input-unit">
                      <input
                        type="number"
                        min="0"
                        value={r.target}
                        onChange={(e) =>
                          updateReagent(r.id, "target", e.target.value)
                        }
                      />

                      <select
                        value={r.targetUnit}
                        onChange={(e) =>
                          updateReagent(
                            r.id,
                            "targetUnit",
                            e.target.value
                          )
                        }
                      >
                        {concentrationUnits.map((u) => (
                          <option key={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {r.mode === "stock" && (
                    <div className="field">
                      <label>ストック濃度</label>
                      <div className="input-unit">
                        <input
                          type="number"
                          min="0"
                          value={r.stock}
                          onChange={(e) =>
                            updateReagent(r.id, "stock", e.target.value)
                          }
                        />

                        <select
                          value={r.stockUnit}
                          onChange={(e) =>
                            updateReagent(
                              r.id,
                              "stockUnit",
                              e.target.value
                            )
                          }
                        >
                          {concentrationUnits.map((u) => (
                            <option key={u}>{u}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="field">
                    <label>分子量 (g/mol)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="例：58.44"
                      value={r.mw}
                      onChange={(e) =>
                        updateReagent(r.id, "mw", e.target.value)
                      }
                    />
                    <small>
                      モル濃度と質量濃度の変換に必要
                    </small>
                  </div>
                </div>

                <div className="result">
                  <span>必要な添加量・秤量</span>

                  {result?.error ? (
                    <strong className="error">
                      {result.error}
                    </strong>
                  ) : result ? (
                    <strong>
                      {result.amount.toFixed(4)} {result.unit}
                    </strong>
                  ) : (
                    <strong>液量を入力してください</strong>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        <section className="summary">
          <h2>03. 調製結果</h2>

          {!validVolume ? (
            <p className="error">最終液量を正しく入力してください。</p>
          ) : (
            <>
              <div className="summary-row">
                <span>最終液量</span>
                <strong>{Number(volume).toLocaleString()} µL</strong>
              </div>

              <div className="summary-row">
                <span>ストック溶液の合計</span>
                <strong>{totalStockVolume.toFixed(4)} µL</strong>
              </div>

              <div className="summary-row highlight">
                <span>溶媒の必要量（残量調整）</span>
                <strong>
                  {solventVolume.toFixed(4)} µL
                </strong>
              </div>

              {hasError && (
                <p className="error">
                  一部の試薬にエラーがあります。計算結果を確認してください。
                </p>
              )}

              {solventVolume < 0 && (
                <p className="error">
                  ストック溶液の合計量が最終液量を超えています。
                </p>
              )}
            </>
          )}
        </section>

        <footer>
          <p>Lab Solution Calculator ver.1.0</p>
          <p>Check all calculated values before laboratory use.</p>
        </footer>
      </main>
    </div>
  );
}

export default App;