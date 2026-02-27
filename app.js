const markets = [
  {
    id: "US-PRES-2028",
    venue: "Polymarket",
    name: "US President 2028",
    yesAsk: 0.43,
    yesBid: 0.42,
    noAsk: 0.56,
    noBid: 0.55,
    liquidity: 1480,
  },
  {
    id: "FED-RATE-MAR",
    venue: "Kalshi",
    name: "Fed Hike by March",
    yesAsk: 0.36,
    yesBid: 0.35,
    noAsk: 0.63,
    noBid: 0.62,
    liquidity: 920,
  },
  {
    id: "BTC-120K-DEC",
    venue: "Polymarket",
    name: "BTC > 120k by Dec",
    yesAsk: 0.29,
    yesBid: 0.28,
    noAsk: 0.70,
    noBid: 0.69,
    liquidity: 2350,
  },
  {
    id: "CPI-HOT-NEXT",
    venue: "Kalshi",
    name: "CPI > 3.5% Next Print",
    yesAsk: 0.41,
    yesBid: 0.4,
    noAsk: 0.58,
    noBid: 0.57,
    liquidity: 670,
  },
  {
    id: "ETH-ETF-Q3",
    venue: "Polymarket",
    name: "New ETH ETF by Q3",
    yesAsk: 0.54,
    yesBid: 0.53,
    noAsk: 0.45,
    noBid: 0.44,
    liquidity: 780,
  },
  {
    id: "GDP-RECESSION",
    venue: "Kalshi",
    name: "US Recession This Year",
    yesAsk: 0.38,
    yesBid: 0.37,
    noAsk: 0.61,
    noBid: 0.6,
    liquidity: 1110,
  },
];

const state = {
  feeBps: 30,
  minEdgeBps: 20,
  maxCapitalPerTrade: 500,
  maxExposure: 5000,
  scanCycles: 0,
  opportunitiesSeen: 46,
  lockedProfit: 912.42,
  avgSlippageBps: 3.8,
};

const marketGrid = document.querySelector("#marketGrid");
const radarList = document.querySelector("#radarList");

const opportunitiesCount = document.querySelector("#opportunitiesCount");
const opportunitiesTrend = document.querySelector("#opportunitiesTrend");
const lockedProfit = document.querySelector("#lockedProfit");
const profitTrend = document.querySelector("#profitTrend");
const slippageBps = document.querySelector("#slippageBps");
const slippageTrend = document.querySelector("#slippageTrend");

const allocationFill = document.querySelector("#allocationFill");
const allocationLabel = document.querySelector("#allocationLabel");
const btTrades = document.querySelector("#btTrades");
const btHitRate = document.querySelector("#btHitRate");
const btSharpe = document.querySelector("#btSharpe");
const btDrawdown = document.querySelector("#btDrawdown");

const scanBtn = document.querySelector("#scanBtn");
const backtestBtn = document.querySelector("#backtestBtn");
const refreshBtn = document.querySelector("#refreshBtn");
const riskForm = document.querySelector("#riskForm");

const maxCapitalInput = document.querySelector("#maxCapitalInput");
const maxExposureInput = document.querySelector("#maxExposureInput");
const minEdgeInput = document.querySelector("#minEdgeInput");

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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function nudge(price, magnitude = 0.012) {
  const drift = (Math.random() - 0.5) * magnitude;
  return clamp(price + drift, 0.02, 0.98);
}

function computeOpportunities() {
  return markets
    .map((market) => {
      const longCombined = market.yesAsk + market.noAsk;
      const shortCombined = market.yesBid + market.noBid;
      const longNet = 1 - longCombined - longCombined * (state.feeBps / 10000);
      const shortNet = shortCombined - 1 - shortCombined * (state.feeBps / 10000);

      const longEdgeBps = (longNet / Math.max(longCombined, 0.0001)) * 10000;
      const shortEdgeBps = (shortNet / 1) * 10000;

      if (longEdgeBps < state.minEdgeBps && shortEdgeBps < state.minEdgeBps) {
        return null;
      }

      const side = longEdgeBps >= shortEdgeBps ? "LONG YES+NO" : "SHORT YES+NO";
      const chosenBps = Math.max(longEdgeBps, shortEdgeBps);
      const capitalPerContract = side === "LONG YES+NO" ? longCombined : 1;
      const maxContractsByCapital = Math.floor(state.maxCapitalPerTrade / capitalPerContract);
      const maxContractsByExposure = Math.floor(state.maxExposure / capitalPerContract);
      const contracts = Math.max(
        1,
        Math.min(
          Math.floor(market.liquidity / 20),
          maxContractsByCapital,
          maxContractsByExposure,
          220
        )
      );
      const estProfit = (chosenBps / 10000) * capitalPerContract * contracts;

      return {
        id: market.id,
        venue: market.venue,
        name: market.name,
        side,
        edgeBps: chosenBps,
        contracts,
        estProfit,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.edgeBps - a.edgeBps)
    .slice(0, 8);
}

function renderMarkets() {
  marketGrid.innerHTML = markets
    .map((m) => {
      const combinedAsk = m.yesAsk + m.noAsk;
      const combinedBid = m.yesBid + m.noBid;
      return `
        <article class="market-card">
          <div>
            <p class="market-title">${m.name}</p>
            <p class="market-meta">${m.venue} · ${m.id}</p>
          </div>
          <div class="price-grid">
            <div class="price-chip">
              <p>YES Ask / Bid</p>
              <strong>${fmtPct(m.yesAsk)} / ${fmtPct(m.yesBid)}</strong>
            </div>
            <div class="price-chip no">
              <p>NO Ask / Bid</p>
              <strong>${fmtPct(m.noAsk)} / ${fmtPct(m.noBid)}</strong>
            </div>
          </div>
          <p class="market-meta">
            Combined Ask: ${combinedAsk.toFixed(3)} · Combined Bid: ${combinedBid.toFixed(3)} ·
            Liq: ${m.liquidity}
          </p>
        </article>
      `;
    })
    .join("");
}

function renderRadar() {
  const opportunities = computeOpportunities();
  if (opportunities.length === 0) {
    radarList.innerHTML = `<p class="market-meta">No opportunities above ${state.minEdgeBps} bps.</p>`;
    allocationFill.style.width = "0%";
    allocationLabel.textContent = "No active recommendation yet.";
    return;
  }

  radarList.innerHTML = opportunities
    .map((opp, index) => {
      const tierClass = opp.edgeBps >= 90 ? "edge-hot" : "edge-good";
      return `
        <article class="radar-item">
          <div>
            <strong>#${index + 1} ${opp.name}</strong>
            <span>${opp.venue} · ${opp.side} · ${opp.contracts} contracts · Est ${fmtUsd(opp.estProfit)}</span>
          </div>
          <span class="edge-pill ${tierClass}">${opp.edgeBps.toFixed(1)} bps</span>
        </article>
      `;
    })
    .join("");

  const best = opportunities[0];
  const allocationPct = clamp(
    (best.contracts * 100) /
      Math.max(1, Math.floor(state.maxExposure / (best.side === "LONG YES+NO" ? 0.95 : 1))),
    4,
    100
  );
  allocationFill.style.width = `${allocationPct.toFixed(1)}%`;
  allocationLabel.textContent = `Allocate ${best.contracts} contracts to ${best.id} (${best.edgeBps.toFixed(1)} bps expected edge).`;
}

function renderStats() {
  opportunitiesCount.textContent = String(state.opportunitiesSeen);
  opportunitiesTrend.textContent = `+${(2 + Math.random() * 4).toFixed(1)}%`;
  lockedProfit.textContent = fmtUsd(state.lockedProfit);
  profitTrend.textContent = `+${(1 + Math.random() * 3).toFixed(2)}%`;
  slippageBps.textContent = `${state.avgSlippageBps.toFixed(1)} bps`;
  slippageTrend.textContent = `${(Math.random() * 1.6 + 0.3).toFixed(1)} bps`;
}

function runBacktestAnimation() {
  backtestBtn.disabled = true;
  backtestBtn.textContent = "Running Backtest...";
  let step = 0;
  const totalSteps = 18;
  const startTrades = 42 + Math.floor(Math.random() * 10);
  const endTrades = startTrades + 65 + Math.floor(Math.random() * 30);

  const timer = setInterval(() => {
    step += 1;
    const progress = step / totalSteps;
    const trades = Math.round(startTrades + (endTrades - startTrades) * progress);
    const hitRate = 63 + Math.random() * 18;
    const sharpe = 1.2 + progress * 1.5 + Math.random() * 0.25;
    const drawdown = 3.5 + (1 - progress) * 2.2 + Math.random() * 0.8;

    btTrades.textContent = String(trades);
    btHitRate.textContent = `${hitRate.toFixed(1)}%`;
    btSharpe.textContent = sharpe.toFixed(2);
    btDrawdown.textContent = `${drawdown.toFixed(2)}%`;

    if (step >= totalSteps) {
      clearInterval(timer);
      backtestBtn.disabled = false;
      backtestBtn.textContent = "Start Backtest";
      state.lockedProfit += 35 + Math.random() * 160;
      renderStats();
    }
  }, 120);
}

function simulateTick() {
  for (const market of markets) {
    market.yesAsk = nudge(market.yesAsk);
    market.yesBid = clamp(market.yesAsk - (0.01 + Math.random() * 0.02), 0.01, 0.97);
    market.noAsk = clamp(1 - market.yesBid - Math.random() * 0.015, 0.01, 0.98);
    market.noBid = clamp(market.noAsk - (0.01 + Math.random() * 0.02), 0.01, 0.97);
    market.liquidity = Math.max(250, Math.round(market.liquidity + (Math.random() - 0.5) * 120));
  }
  state.scanCycles += 1;
  state.opportunitiesSeen += Math.round(Math.random() * 2);
  state.avgSlippageBps = clamp(state.avgSlippageBps + (Math.random() - 0.5) * 0.2, 1.1, 8.5);
  state.lockedProfit += Math.random() * 3.6;
  renderMarkets();
  renderRadar();
  renderStats();
}

function applyRiskSettings(event) {
  event.preventDefault();
  state.maxCapitalPerTrade = Math.max(50, Number(maxCapitalInput.value) || 500);
  state.maxExposure = Math.max(500, Number(maxExposureInput.value) || 5000);
  state.minEdgeBps = Math.max(1, Number(minEdgeInput.value) || 20);
  renderRadar();
}

scanBtn.addEventListener("click", () => {
  for (let i = 0; i < 4; i += 1) {
    setTimeout(simulateTick, i * 120);
  }
});

refreshBtn.addEventListener("click", simulateTick);
backtestBtn.addEventListener("click", runBacktestAnimation);
riskForm.addEventListener("submit", applyRiskSettings);

renderMarkets();
renderRadar();
renderStats();
runBacktestAnimation();
setInterval(simulateTick, 2800);
