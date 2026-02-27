const markets = [
  {
    id: "US-PRES-2028",
    venue: "Polymarket",
    name: "US President 2028",
    yesAsk: 0.43,
    yesBid: 0.42,
    noAsk: 0.56,
    noBid: 0.55,
    liquidity: 1680,
    momentum: 34.5,
  },
  {
    id: "FED-RATE-MAY",
    venue: "Kalshi",
    name: "Fed Hike by May",
    yesAsk: 0.36,
    yesBid: 0.35,
    noAsk: 0.63,
    noBid: 0.62,
    liquidity: 980,
    momentum: 20.2,
  },
  {
    id: "BTC-120K-DEC",
    venue: "Polymarket",
    name: "BTC > 120k by Dec",
    yesAsk: 0.29,
    yesBid: 0.28,
    noAsk: 0.70,
    noBid: 0.69,
    liquidity: 2360,
    momentum: 61.7,
  },
  {
    id: "CPI-HOT-NEXT",
    venue: "Kalshi",
    name: "CPI > 3.5% Next Print",
    yesAsk: 0.41,
    yesBid: 0.4,
    noAsk: 0.58,
    noBid: 0.57,
    liquidity: 760,
    momentum: -9.2,
  },
  {
    id: "ETH-ETF-Q3",
    venue: "Polymarket",
    name: "New ETH ETF by Q3",
    yesAsk: 0.54,
    yesBid: 0.53,
    noAsk: 0.45,
    noBid: 0.44,
    liquidity: 840,
    momentum: 14.8,
  },
  {
    id: "GDP-RECESSION",
    venue: "Kalshi",
    name: "US Recession This Year",
    yesAsk: 0.38,
    yesBid: 0.37,
    noAsk: 0.61,
    noBid: 0.6,
    liquidity: 1260,
    momentum: -16.4,
  },
];

const state = {
  feeBps: 25,
  minEdgeBps: 18,
  maxCapitalPerTrade: 600,
  maxExposure: 7000,
  scanCycles: 0,
  opportunitiesSeen: 88,
  lockedProfit: 1824.39,
  avgSlippageBps: 3.2,
  stagedTrades: 2,
  queueLatencyMs: 112,
  pipeline: [
    { stage: "WebSocket Ingest", lag: "41ms", status: "OK" },
    { stage: "Schema Normalize", lag: "16ms", status: "OK" },
    { stage: "Signal Ranking", lag: "27ms", status: "BUSY" },
    { stage: "Webhook Dispatch", lag: "59ms", status: "OK" },
  ],
};

const marketGrid = document.querySelector("#marketGrid");
const signalRows = document.querySelector("#signalRows");
const pipelineList = document.querySelector("#pipelineList");

const opportunitiesCount = document.querySelector("#opportunitiesCount");
const opportunitiesTrend = document.querySelector("#opportunitiesTrend");
const lockedProfit = document.querySelector("#lockedProfit");
const profitTrend = document.querySelector("#profitTrend");
const slippageBps = document.querySelector("#slippageBps");
const slippageTrend = document.querySelector("#slippageTrend");
const queueLatency = document.querySelector("#queueLatency");
const latencyTrend = document.querySelector("#latencyTrend");
const scannerStatus = document.querySelector("#scannerStatus");

const bestEvValue = document.querySelector("#bestEvValue");
const bestMarket = document.querySelector("#bestMarket");
const stagedTrades = document.querySelector("#stagedTrades");

const allocationFill = document.querySelector("#allocationFill");
const allocationLabel = document.querySelector("#allocationLabel");

const activeVenues = document.querySelector("#activeVenues");
const marketsTracked = document.querySelector("#marketsTracked");
const btTrades = document.querySelector("#btTrades");
const btHitRate = document.querySelector("#btHitRate");
const btSharpe = document.querySelector("#btSharpe");
const btDrawdown = document.querySelector("#btDrawdown");
const momentumBias = document.querySelector("#momentumBias");
const confidenceBand = document.querySelector("#confidenceBand");
const backtestSummary = document.querySelector("#backtestSummary");

const scanBtn = document.querySelector("#scanBtn");
const backtestBtn = document.querySelector("#backtestBtn");
const refreshBtn = document.querySelector("#refreshBtn");
const riskForm = document.querySelector("#riskForm");

const maxCapitalInput = document.querySelector("#maxCapitalInput");
const maxExposureInput = document.querySelector("#maxExposureInput");
const minEdgeInput = document.querySelector("#minEdgeInput");

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function fmtUsd(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function fmtPct(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function fmtSigned(value, suffix = "") {
  const sign = value >= 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}${suffix}`;
}

function confidenceLabel(score) {
  if (score >= 0.75) return "High";
  if (score >= 0.45) return "Medium";
  return "Low";
}

function nudge(price, magnitude = 0.012) {
  const drift = (Math.random() - 0.5) * magnitude;
  return clamp(price + drift, 0.02, 0.98);
}

function computeSignals() {
  return markets
    .map((market) => {
      const longCombined = market.yesAsk + market.noAsk;
      const shortCombined = market.yesBid + market.noBid;
      const longNet = 1 - longCombined - longCombined * (state.feeBps / 10000);
      const shortNet = shortCombined - 1 - shortCombined * (state.feeBps / 10000);
      const longEdgeBps = (longNet / Math.max(0.0001, longCombined)) * 10000;
      const shortEdgeBps = shortNet * 10000;
      const direction = longEdgeBps >= shortEdgeBps ? "LONG_BOTH" : "SHORT_BOTH";
      const edgeBps = Math.max(longEdgeBps, shortEdgeBps);
      if (edgeBps < state.minEdgeBps) return null;

      const liquidityContracts = Math.floor(market.liquidity / 16);
      const capitalPerContract = direction === "LONG_BOTH" ? longCombined : 1;
      const capContracts = Math.floor(state.maxCapitalPerTrade / Math.max(0.1, capitalPerContract));
      const exposureContracts = Math.floor(state.maxExposure / Math.max(0.1, capitalPerContract));
      const contracts = Math.max(1, Math.min(liquidityContracts, capContracts, exposureContracts, 260));

      const imbalance =
        (market.yesBid + market.noBid - market.yesAsk - market.noAsk) /
        Math.max(0.0001, market.yesBid + market.noBid + market.yesAsk + market.noAsk);
      const momentum = market.momentum;
      const confidence = clamp(
        0.52 * clamp(contracts / 150, 0, 1) +
          0.33 * clamp(Math.abs(momentum) / 190, 0, 1) +
          0.15 * clamp(Math.abs(imbalance), 0, 1),
        0,
        1
      );
      const expectedValue = (edgeBps / 10000) * contracts * (1 + confidence);

      return {
        id: market.id,
        venue: market.venue,
        name: market.name,
        direction,
        edgeBps,
        momentum,
        imbalance,
        contracts,
        expectedValue,
        confidence,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.expectedValue - a.expectedValue)
    .slice(0, 8);
}

function renderMarkets() {
  marketGrid.innerHTML = markets
    .map((market) => {
      const pressure = clamp(((market.yesBid + market.noBid) / Math.max(0.001, market.yesAsk + market.noAsk)) * 55, 6, 100);
      return `
        <article class="market-card">
          <div class="market-head">
            <h3>${market.name}</h3>
            <span class="venue-tag">${market.venue}</span>
          </div>
          <p class="market-meta">${market.id} · Liq ${market.liquidity} · Momentum ${fmtSigned(market.momentum, "bps")}</p>
          <div class="book-grid">
            <div class="book-cell">
              <small>YES Ask / Bid</small>
              <strong>${fmtPct(market.yesAsk)} / ${fmtPct(market.yesBid)}</strong>
            </div>
            <div class="book-cell">
              <small>NO Ask / Bid</small>
              <strong>${fmtPct(market.noAsk)} / ${fmtPct(market.noBid)}</strong>
            </div>
          </div>
          <div class="bar"><span style="width:${pressure.toFixed(1)}%"></span></div>
        </article>
      `;
    })
    .join("");
}

function edgeClass(edgeBps) {
  if (edgeBps >= 115) return "value-hot";
  if (edgeBps >= 70) return "value-good";
  return "value-warn";
}

function renderSignals() {
  const signals = computeSignals();
  if (signals.length === 0) {
    signalRows.innerHTML = `
      <tr>
        <td colspan="7">No candidates above ${state.minEdgeBps.toFixed(1)} bps.</td>
      </tr>
    `;
    bestEvValue.textContent = fmtUsd(0);
    bestMarket.textContent = "n/a";
    allocationFill.style.width = "0%";
    allocationLabel.textContent = "No active recommendation.";
    confidenceBand.textContent = "Low";
    return;
  }

  signalRows.innerHTML = signals
    .map((signal) => {
      return `
        <tr>
          <td class="market-cell">
            <strong>${signal.name}</strong>
            <span>${signal.venue} · ${signal.id}</span>
          </td>
          <td>${signal.direction}</td>
          <td><span class="value-pill ${edgeClass(signal.edgeBps)}">${signal.edgeBps.toFixed(1)} bps</span></td>
          <td>${fmtSigned(signal.momentum, " bps")}</td>
          <td>${fmtSigned(signal.imbalance * 100, "%")}</td>
          <td>${signal.contracts}</td>
          <td>${fmtUsd(signal.expectedValue)}</td>
        </tr>
      `;
    })
    .join("");

  const best = signals[0];
  bestEvValue.textContent = fmtUsd(best.expectedValue);
  bestMarket.textContent = best.id;
  confidenceBand.textContent = confidenceLabel(best.confidence);

  const allocationPct = clamp((best.contracts * 100) / Math.max(1, Math.floor(state.maxExposure / 0.95)), 5, 100);
  allocationFill.style.width = `${allocationPct.toFixed(1)}%`;
  allocationLabel.textContent = `Queue ${best.contracts} contracts on ${best.id} (${best.direction}, ${best.edgeBps.toFixed(1)} bps).`;
}

function renderPipeline() {
  pipelineList.innerHTML = state.pipeline
    .map((item) => {
      const statusClass =
        item.status === "OK" ? "state-ok" : item.status === "BUSY" ? "state-busy" : "state-warn";
      return `
        <article class="pipeline-item">
          <div>
            <strong>${item.stage}</strong>
            <span>Lag ${item.lag}</span>
          </div>
          <span class="pipeline-state ${statusClass}">${item.status}</span>
        </article>
      `;
    })
    .join("");
}

function renderStats() {
  opportunitiesCount.textContent = String(state.opportunitiesSeen);
  opportunitiesTrend.textContent = `${fmtSigned(1.8 + Math.random() * 4, "%")}`;
  lockedProfit.textContent = fmtUsd(state.lockedProfit);
  profitTrend.textContent = `${fmtSigned(0.9 + Math.random() * 2.4, "%")}`;
  slippageBps.textContent = `${state.avgSlippageBps.toFixed(1)} bps`;
  slippageTrend.textContent = fmtSigned(Math.random() * 1.8, " bps");
  queueLatency.textContent = `${Math.round(state.queueLatencyMs)} ms`;
  latencyTrend.textContent = state.queueLatencyMs < 120 ? "stable" : "watch";
  scannerStatus.textContent = state.scanCycles % 11 === 0 ? "Scanner Syncing" : "Scanner Live";

  stagedTrades.textContent = String(state.stagedTrades);
  activeVenues.textContent = String(new Set(markets.map((market) => market.venue)).size);
  marketsTracked.textContent = String(markets.length);
}

function renderBacktestSnapshot() {
  const positiveMomentum = markets.filter((m) => m.momentum >= 0).length;
  momentumBias.textContent =
    positiveMomentum > markets.length / 2 ? "Long Bias" : positiveMomentum === markets.length / 2 ? "Balanced" : "Short Bias";
}

function runBacktestAnimation() {
  backtestBtn.disabled = true;
  backtestBtn.textContent = "Backtesting...";
  let step = 0;
  const steps = 20;
  const startTrades = 58 + Math.floor(Math.random() * 12);
  const endTrades = startTrades + 70 + Math.floor(Math.random() * 35);
  const timer = setInterval(() => {
    step += 1;
    const progress = step / steps;
    const trades = Math.round(startTrades + (endTrades - startTrades) * progress);
    const hitRate = 61 + Math.random() * 20;
    const sharpe = 1.1 + progress * 1.9 + Math.random() * 0.16;
    const drawdown = 4.9 - progress * 2 + Math.random() * 0.6;

    btTrades.textContent = String(trades);
    btHitRate.textContent = `${hitRate.toFixed(1)}%`;
    btSharpe.textContent = sharpe.toFixed(2);
    btDrawdown.textContent = `${Math.max(1.2, drawdown).toFixed(2)}%`;
    backtestSummary.textContent = `Processed ${(progress * 100).toFixed(0)}% of historical quote windows...`;

    if (step >= steps) {
      clearInterval(timer);
      backtestBtn.disabled = false;
      backtestBtn.textContent = "Run Backtest";
      backtestSummary.textContent = "Backtest complete. Filtered signal quality improved after risk constraints.";
      state.lockedProfit += 50 + Math.random() * 140;
      renderStats();
    }
  }, 120);
}

function simulateTick() {
  for (const market of markets) {
    market.yesAsk = nudge(market.yesAsk);
    market.yesBid = clamp(market.yesAsk - (0.01 + Math.random() * 0.02), 0.01, 0.97);
    market.noAsk = clamp(1 - market.yesBid - Math.random() * 0.02, 0.01, 0.98);
    market.noBid = clamp(market.noAsk - (0.01 + Math.random() * 0.02), 0.01, 0.97);
    market.liquidity = Math.max(260, Math.round(market.liquidity + (Math.random() - 0.5) * 160));
    market.momentum = clamp(market.momentum + (Math.random() - 0.5) * 16, -170, 170);
  }

  state.scanCycles += 1;
  state.opportunitiesSeen += Math.round(Math.random() * 2);
  state.avgSlippageBps = clamp(state.avgSlippageBps + (Math.random() - 0.5) * 0.25, 1.1, 8.4);
  state.lockedProfit += Math.random() * 4.8;
  state.queueLatencyMs = clamp(state.queueLatencyMs + (Math.random() - 0.5) * 25, 70, 210);
  state.stagedTrades = clamp(state.stagedTrades + Math.round((Math.random() - 0.5) * 2), 0, 9);

  for (const stage of state.pipeline) {
    const lagMs = Math.round(clamp(Number(stage.lag.replace("ms", "")) + (Math.random() - 0.5) * 22, 8, 190));
    stage.lag = `${lagMs}ms`;
    if (lagMs > 135) {
      stage.status = "WARN";
    } else if (lagMs > 60) {
      stage.status = "BUSY";
    } else {
      stage.status = "OK";
    }
  }

  renderMarkets();
  renderSignals();
  renderPipeline();
  renderStats();
  renderBacktestSnapshot();
}

function applyRiskSettings(event) {
  event.preventDefault();
  state.maxCapitalPerTrade = Math.max(50, Number(maxCapitalInput.value) || 600);
  state.maxExposure = Math.max(500, Number(maxExposureInput.value) || 7000);
  state.minEdgeBps = Math.max(1, Number(minEdgeInput.value) || 18);
  renderSignals();
}

scanBtn.addEventListener("click", () => {
  for (let i = 0; i < 4; i += 1) {
    setTimeout(simulateTick, i * 110);
  }
});

refreshBtn.addEventListener("click", simulateTick);
backtestBtn.addEventListener("click", runBacktestAnimation);
riskForm.addEventListener("submit", applyRiskSettings);

renderMarkets();
renderSignals();
renderPipeline();
renderStats();
renderBacktestSnapshot();
runBacktestAnimation();
setInterval(simulateTick, 2600);
