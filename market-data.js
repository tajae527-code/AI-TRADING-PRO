// Public market-price display for AI TRADING PRO.
// Crypto prices: CoinGecko public API. Forex reference rates: Frankfurter (ECB data).
// This module displays prices only; it does not generate trading signals.
const marketItems = [
  { symbol: "BTC/USD", type: "crypto", id: "bitcoin" },
  { symbol: "ETH/USD", type: "crypto", id: "ethereum" },
  { symbol: "DOGE/USD", type: "crypto", id: "dogecoin" },
  { symbol: "PEPE/USD", type: "crypto", id: "pepe" }
];

const formatPrice = (value) => value < 1 ? value.toFixed(8).replace(/0+$/, "").replace(/\.$/, "") : value.toLocaleString("en-US", {maximumFractionDigits: 2});

async function refreshMarketPrices() {
  const status = document.getElementById("market-status");
  const prices = {};
  try {
    const ids = marketItems.map(item => item.id).join(",");
    const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=" + ids + "&vs_currencies=usd", {cache:"no-store"});
    if (!response.ok) throw new Error("Crypto feed unavailable (" + response.status + ")");
    const data = await response.json();
    for (const item of marketItems) {
      if (data[item.id]?.usd != null) prices[item.symbol] = data[item.id].usd;
    }
  } catch (error) {
    console.warn("Crypto prices could not be refreshed:", error);
  }

  const forex = [
    ["EUR/USD", "EUR"],
    ["GBP/USD", "GBP"]
  ];
  for (const [symbol, from] of forex) {
    try {
      const response = await fetch("https://api.frankfurter.dev/v1/latest?from=" + from + "&to=USD", {cache:"no-store"});
      if (!response.ok) throw new Error("Forex feed unavailable");
      const data = await response.json();
      if (data.rates?.USD != null) prices[symbol] = data.rates.USD;
    } catch (error) {
      console.warn(symbol + " reference rate unavailable:", error);
    }
  }

  const rows = document.querySelectorAll("#markets .row");
  let available = 0;
  rows.forEach(row => {
    const symbol = row.querySelector(".symbol")?.textContent.trim();
    const price = row.querySelector(".price");
    if (!price || !symbol) return;
    if (prices[symbol] != null) {
      price.innerHTML = formatPrice(prices[symbol]) + '<br><span class="signal">LIVE PRICE · signal unavailable</span>';
      available++;
    } else {
      price.innerHTML = 'Unavailable<br><span class="signal">Feed unavailable</span>';
    }
  });
  if (status) {
    const stamp = new Date().toLocaleTimeString();
    status.textContent = available ? "Price feed updated " + stamp + " · " + available + "/6 markets" : "Live feeds unavailable · retrying";
  }
}

refreshMarketPrices();
setInterval(refreshMarketPrices, 60000);
